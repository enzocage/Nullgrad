// Exercise the exported game as a player. All decisions use public camera,
// actor and prop snapshots. The only write operation is Simulation.step().
import fs from 'node:fs';
import { Simulation } from '../web/host/sim.js';
import { K } from '../web/host/layout.js';
import { guns, isWalker, isUse } from '../web/ui/content.js';
import assert from 'node:assert/strict';

const module=await WebAssembly.compile(fs.readFileSync(new URL('../web/engine.wasm',import.meta.url)));
export function fresh(){return new Simulation(new WebAssembly.Instance(module));}
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const position=p=>({x:p.x,y:p.y,z:p.z});
const dt=1/40;

export class Pilot {
  constructor(m=0,kit=0,difficulty=0,linked=false){
    this.sim=fresh();
    this.w=this.sim.begin(m,kit,difficulty,linked);
    this.p=this.w.player;
    this.actors=this.w.actors.slice(0,this.w.actor_count);
    this.events=[];
    this.step();
  }
  step(buttons=0,yaw=0,pitch=0,forward=0,right=0,zoom=0){
    const w=this.sim.step(dt,yaw,pitch,forward,right,buttons,zoom);
    for(let i=0;i<w.event_count;i++){
      const e=w.events[i];
      this.events.push({time:w.time,kind:e.kind,arg:e.arg,value:e.value});
    }
    return w;
  }
  wait(sec,flags=0){
    for(let j=0;j<Math.ceil(sec/dt)&&this.w.state===K.PLAY;j++)this.step(flags);
  }
  ready(){
    const p=this.p;
    for(let j=0;j<360&&(p.cooldown>0||p.reload>0);j++)this.step(K.STEADY);
    assert.ok(p.rounds,'empty magazine');
  }
  scope(on){
    if(!!this.p.scoped!==on)this.step(K.ADS);
  }
  shoot(a,sensorHit=false){
    this.scope(true);
    this.ready();
    const p=this.p,w=this.w;
    const h=isWalker(a.kind)?sensorHit?2.18:1.58:a.kind===K.GUIDE_BOT?1.08:
      a.kind===K.DRONE?0:a.kind===K.DISK?1.66:a.kind===K.CELL?.55:1.18;
    const before=position(a.pos);
    this.step(K.STEADY);
    const speed=guns[p.weapon].speed;
    const time=Math.hypot(gap(p.pos,a.pos),a.pos.y+h-p.pos.y)/speed;
    const lead=(time+dt)/dt;
    const x=a.pos.x-p.pos.x+(a.pos.x-before.x)*lead-w.wind*time*time/2;
    const y=a.pos.y+h-p.pos.y+(a.pos.y-before.y)*lead+4.8*time*time;
    const z=a.pos.z-p.pos.z+(a.pos.z-before.z)*lead;
    const shots=w.shots;
    this.step(K.STEADY|K.FIRE,Math.atan2(x,-z)-p.look_yaw,Math.atan2(y,Math.hypot(x,z))-p.look_pitch);
    assert.equal(w.shots,shots+1,'fire should spend one round');
    this.wait(time+.065,K.STEADY);
  }
  // Rasterise the same static rectangles the player can see on the map.
  // Search for a route with sufficient clearance from building corners.
  path(to){
    const size=183,N=size*size,grid=new Uint8Array(N);
    const index=(x,z)=>Math.round(x)+91+(Math.round(z)+91)*size;
    const cell=k=>({x:k%size-91,z:Math.floor(k/size)-91});
    for(const b of this.w.props.slice(0,this.w.prop_count)){
      if(!b.solid)continue;
      const r=b.half.x+.82,d=b.half.z+.82;
      for(let x=Math.ceil(b.pos.x-r);x<=b.pos.x+r;x++){
        for(let z=Math.ceil(b.pos.z-d);z<=b.pos.z+d;z++){
          if(Math.abs(x)<=91&&Math.abs(z)<=91)grid[index(x,z)]=1;
        }
      }
    }
    const start=index(this.p.pos.x,this.p.pos.z);
    const queue=[start],came=new Int32Array(N).fill(-1);
    came[start]=start;
    for(let n=0;n<queue.length;n++){
      const k=queue[n],p=cell(k);
      if(gap(to,p)<1.86){
        const path=[];
        for(let u=k;u!==start;u=came[u])path.push(cell(u));
        return path.reverse();
      }
      for(const dir of [1,-1,-size,size,size-1,size+1,-size-1,-size+1]){
        const next=k+dir;
        if(next<0||next>=N||grid[next]||came[next]!==-1)continue;
        if(Math.abs(p.x-cell(next).x)>1)continue;
        if(this.w.mission===2&&cell(next).z< -76)continue;
        came[next]=k;queue.push(next);
      }
    }
    throw Error('No path to '+JSON.stringify(position(to)));
  }
  visibleEnemies(limit){
    return this.actors.filter(a=>a.hp>0&&a.visible&&(isWalker(a.kind)||a.kind===K.DRONE)&&gap(a.pos,this.p.pos)<limit)
      .sort((a,b)=>gap(a.pos,this.p.pos)-gap(b.pos,this.p.pos));
  }
  clear(limit=160,attempts=17){
    for(let j=0;j<attempts&&this.w.state===K.PLAY;j++){
      if(this.p.rounds+this.p.reserve===0||!this.visibleEnemies(limit).length)break;
      this.ready();
      const [a]=this.visibleEnemies(limit);
      if(!a||this.w.state!==K.PLAY)break;
      this.wait(.18,K.STEADY);
      if(this.w.state===K.PLAY)this.shoot(a,a.kind===K.WARDEN);
    }
    this.scope(false);
  }
  walk(to,run=true){
    this.scope(false);
    const p=this.p;
    let stall=0;
    for(const waypoint of this.path(to)){
      if(this.watch&&this.w.state===K.PLAY&&this.visibleEnemies(72).length){
        this.wait(.27);
        this.clear(73,5);
      }
      while(gap(p.pos,waypoint)>.27&&this.w.state===K.PLAY){
        const x=waypoint.x-p.pos.x,z=waypoint.z-p.pos.z;
        const old=position(p.pos);
        const turn=Math.atan2(x,-z)-p.yaw;
        this.step(run?K.RUN:0,turn,0,1);
        stall=gap(old,p.pos)<.01?stall+1:0;
        if(stall>20)throw Error('Stuck at '+JSON.stringify(old));
      }
    }
    if(this.w.state===K.PLAY)assert.ok(gap(p.pos,to)<2.13);
  }
  followActor(a,sec=.51){
    this.scope(true);
    const p=this.p;
    for(let i=0;i<Math.ceil(sec/dt);i++){
      const dx=a.pos.x-p.pos.x,dz=a.pos.z-p.pos.z;
      const height=isWalker(a.kind)?1.58:a.kind===K.DRONE?0:1.18;
      this.step(K.STEADY,Math.atan2(dx,-dz)-p.look_yaw,
        Math.atan2(a.pos.y+height-p.pos.y,Math.hypot(dx,dz))-p.look_pitch);
    }
  }
  infiltrate(){
    // Take the wide approaches behind both dishes. Stay outside the
    // tower's arc crossing the basin. Use reeds beside each recorder.
    const go=(x,z)=>this.walk({x,z},false);
    this.step(K.CROUCH);this.wait(.35);
    go(-31,32);go(-53,12);
    this.step(K.PRONE);this.wait(.55);
    go(-52,-16);go(-43,-17);go(-28,-17);
    go(-24,-22);this.wait(3.2);
    go(-27,-17);go(-53,-17);go(-53,16);go(-30,20);go(30,20);
    go(53,16);go(53,-17);go(40,-17);go(28,-17);go(24,-22);this.wait(3.2);
    go(28,-17);go(42,-17);go(54,-17);go(55,-25);go(55,-49);
    this.walk(this.w.extract,false);this.wait(1.7);
    return this.w;
  }
  reserve(){
    const w=this.w;
    if(w.mission===7)return this.infiltrate();
    if(w.mission!==9){this.step(K.CROUCH);this.wait(.33);}
    else this.wait(.7);
    if(w.mission===10){
      for(const a of this.actors)if(a.kind===K.DRONE)this.followActor(a,.6);
      assert.equal(w.field.verified,2);
    }
    this.step(K.JAM);
    for(const a of this.actors){
      if(a.goal&&!isUse(a.kind)){
        for(let i=0;a.hp&&i<3;i++)this.shoot(a,a.kind===K.WARDEN||a.kind===K.DIRECTOR);
        assert.equal(a.hp,0);
      }
    }
    if(this.p.crouching)this.step(K.CROUCH);
    this.watch=true;this.clear();
    this.walk(this.actors.find(a=>a.kind===K.INTEL).pos);
    for(const a of this.actors){
      if(a.kind===K.TERMINAL){this.walk(a.pos);this.wait(2.5);}
    }
    this.walk(w.extract);this.wait(1.7);
    return w;
  }
  campaign({optional=false,clear=false}={}){
    const w=this.w;
    for(const a of this.actors){
      if(!a.goal||isUse(a.kind))continue;
      for(let i=0;a.hp>0&&i<3&&w.state===K.PLAY;i++)this.shoot(a,a.kind===K.DIRECTOR&&w.player.kit!==0);
      if(w.state===K.PLAY)assert.ok(a.hp===0,`Target ${a.kind} missed on ${w.mission}`);
    }
    if(w.state!==K.PLAY)return w;
    this.watch=clear;
    if(clear)this.clear();
    if(optional){
      this.walk(this.actors.find(a=>a.kind===K.INTEL).pos);
      this.wait(.5);
    }
    for(const a of this.actors){
      if(a.goal&&isUse(a.kind)&&w.state===K.PLAY){
        this.walk(a.pos);
        this.wait(2.36);
      }
    }
    if(w.state===K.PLAY){
      this.walk(w.extract);
      this.wait(1.7);
    }
    return w;
  }
}
