import test from 'node:test';
import {strict as assert} from 'node:assert';
import {fresh,Pilot} from './pilot.mjs';
import {Interruption} from '../web/host/interruption.js';
import {K} from '../web/host/layout.js';
import {downlink} from '../web/host/downlink.js';
import {Mixer} from '../web/host/audio.js';
import {xyz,camera,transform} from '../web/view/math.js';

test('Powered flight accelerates, brakes and trims altitude without moving the observer',()=>{
  const p=new Pilot(6),o=p.w.ops,v=o.air.velocity;
  const body=xyz(p.p.pos);
  p.step(K.FLY);
  for(let i=0;i<5;i++)p.step(0,0,0,1);
  assert.ok(v.z<0&&v.z>-6);
  for(let i=0;i<32;i++)p.step(0,0,0,1);
  assert.ok(v.z<-12&&v.z>=-12.81);
  const at=o.optic.z;
  p.wait(.9);
  assert.ok(at-o.optic.z>1&&at-o.optic.z<3);
  assert.ok(Math.abs(v.z)<.03);
  p.wait(1.6,K.ASCEND);p.wait(1.3);
  assert.ok(o.air.agl>24&&o.air.agl<27);
  p.wait(4,K.DESCEND);p.wait(1.5);
  assert.ok(o.air.agl>=1.48&&o.air.agl<1.6);
  const height=o.optic.y-p.sim.elevation(o.optic.x,o.optic.z);
  assert.ok(Math.abs(height-o.air.agl)<.005);
  assert.deepEqual(xyz(p.p.pos),body);
  p.step(K.FIRE);
  assert.equal(o.lens,0);assert.equal(p.w.shots,0);
});

test('A moving gimbal and rotor velocity survive an interruption and resolve to the original target',()=>{
  const p=new Pilot(6),w=p.w,o=w.ops;
  p.step(K.FLY);
  p.step(0,.82,.22,0,1,2);
  assert.ok(o.zoom>1&&o.zoom<3);
  assert.ok(o.air.pan>0&&o.air.tilt>0&&o.bearing<o.air.target_yaw);
  assert.ok(o.air.roll<0);
  const slot=new Interruption({getItem(){return this.value;},setItem(k,data){this.value=data;}});
  assert.ok(slot.save(w,{interrupted:()=>[]}));
  const other=fresh(),b=slot.restore(other,slot.read());
  for(let i=0;i<70;i++){
    p.step();other.step(.025);
    assert.deepEqual(xyz(o.optic),xyz(b.ops.optic));
    assert.deepEqual(xyz(o.air.velocity),xyz(b.ops.air.velocity));
    assert.equal(o.bearing,b.ops.bearing);
    assert.equal(o.elevation,b.ops.elevation);
    assert.equal(o.air.roll,b.ops.air.roll);
  }
  assert.ok(Math.abs(o.bearing-o.air.target_yaw)<.0001);
  assert.ok(Math.abs(o.elevation-o.air.target_pitch)<.0001);
  assert.equal(o.zoom,3);
  p.step(0,0,10);p.wait(1.3);
  assert.ok(Math.abs(o.elevation-Math.PI/2)<.0001);
  p.step(0,0,-12);p.wait(1.5);
  assert.ok(Math.abs(o.elevation+Math.PI/2)<.0001);
});

test('Flight time accounts for real elapsed time and a blocked channel cannot consume the battery',()=>{
  const p=new Pilot(6),o=p.w.ops;
  p.step(K.FLY);p.wait(42);
  assert.ok(o.lens===2&&o.drone<3&&o.air.strength<.91);
  p.wait(3.2);
  assert.ok(o.lens===0&&o.drone===0);
  assert.ok(p.events.some(e=>e.kind===K.ABORT_VIEW&&e.arg===K.DRONE));
  const a=new Pilot(12);
  a.step(K.FLY);
  assert.equal(a.w.ops.lens,0);assert.equal(a.w.ops.drone,45);
  assert.ok(a.events.some(e=>e.kind===K.ABORT_VIEW&&e.arg===K.JAMMER));
});

test('Sensor drones do not teleport to the midpoint of a moving patrol on spawn or reversal',()=>{
  for(const mission of [3,10,12]){
    const p=new Pilot(mission),o=p.w.ops;
    const index=p.actors.findIndex(a=>a.kind===K.DRONE);
    assert.ok(index>=0);
    const a=p.actors[index],v=o.motors[index];
    assert.ok(Math.hypot(v.x,v.z)<.45);
    for(let i=0;i<320;i++){
      const before=xyz(a.pos);
      p.step();
      const step=xyz(a.pos).map((x,i)=>x-before[i]);
      assert.ok(Math.hypot(step[0],step[2])<=7.41*.025);
      assert.ok(Math.abs(step[1])<=7.01*.025);
      assert.ok(Math.hypot(v.x,v.z)<=7.41);
    }
    assert.ok(Math.hypot(v.x,v.z)>.1);
  }
});
test('The gimbal, projected labels and clip matrix agree through bank and vertical flight',()=>{
  for(const pitch of [Math.PI/2,1.08,-1.2,-Math.PI/2])for(const roll of [-.09,0,.09]){
    const c=camera([5,12,-7],.673,pitch,.49,1.8,roll);
    for(const [x,y] of [[0,0],[.84,.77],[1.12,-.01],[-.7,-1.14]]){
      const p=c.eye.map((v,i)=>v+100*(c.F[i]+c.R[i]*c.tx*x+c.U[i]*c.tan*y));
      const [u,v,z]=c.project(...p),q=transform(c.matrix,...p);
      assert.ok(Math.abs(u-x)+Math.abs(v-y)+Math.abs(q[0]/z-x)+Math.abs(q[1]/z-y)<1e-5);
      assert.equal(c.visible(...p,0),Math.max(Math.abs(x),Math.abs(y))<1);
    }
  }
});
test('Signal loss, collision noise and rotor pitch share the flight state, with one click per damaged packet',()=>{
  const p=new Pilot(6),o=p.w.ops,v=o.air.velocity;
  const sound=new Mixer({muted:false});
  sound.ctx={currentTime:0};
  const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
  const rpm=param(),gain=param();
  sound.layers.scout={name:'fan',src:{playbackRate:rpm},fader:{gain}};
  const clips=[];
  sound.play=(name,volume,rate,pan,offset,length)=>clips.push({name,volume,rate,offset,length});
  p.step(K.FLY,.38,-.05);
  assert.ok(downlink(o.air).acquire>.8);
  p.wait(2.4);
  const hover=downlink(o.air);
  assert.equal(hover.burst,0);assert.ok(hover.power<.01);
  sound.flightAudio(p.w);
  const idle=rpm.value,quiet=gain.value;
  for(let i=0;i<32;i++)p.step(K.ASCEND,0,0,1);
  sound.flightAudio(p.w);
  assert.ok(rpm.value>idle+.18&&gain.value>quiet&&v.y>3);
  const weak=new Pilot(6);
  weak.step(K.FLY,.38,-.05);sound.layers.scout.next=0;
  let last=-1,bursts=0;
  for(let i=0;i<340;i++){
    weak.step(i<64?K.DESCEND:0,0,0,1);
    const packet=downlink(weak.w.ops.air);
    if(packet.burst>.06&&last!==packet.age){bursts++;last=packet.age;}
    sound.flightAudio(weak.w);sound.flightAudio(weak.w);
  }
  assert.ok(bursts>0);
  assert.equal(clips.length,bursts);
  assert.ok(clips.every(c=>c.name==='link'&&c.offset>=2.1&&c.offset+c.length<=3.69));
});
