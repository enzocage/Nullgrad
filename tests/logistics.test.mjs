import test from 'node:test';
import {strict as assert} from 'node:assert';
import {K} from '../web/host/layout.js';
import {fresh,Pilot} from './pilot.mjs';
import {Interruption} from '../web/host/interruption.js';
import {Profile} from '../web/host/profile.js';
import {balance,selectKit} from '../web/host/logistics.js';

const storage=()=>({getItem(){return this.value;},setItem(k,data){this.value=data;}});
test('Two distinct loads, three instruments and refundable upgrades persist without duplicating currency',()=>{
  const data=storage(),p=new Profile(data);
  assert.deepEqual(balance(p),[0,0,0,0]);
  selectKit(p,'perk',1);
  assert.equal(p.pack.perks,0);
  selectKit(p,'round-b',K.PIERCER);
  assert.equal(p.pack.type_a,K.EMP);
  selectKit(p,'instrument',6);assert.equal(p.pack.tools,7);
  selectKit(p,'instrument',2);selectKit(p,'instrument',6);
  assert.equal(p.pack.tools,37);
  const win={state:K.WON,mission:2,stars:3,score:5999,time:125,tactics:{linked:1,order:K.ORDER_MET}};
  p.record(win);p.record(win);
  assert.deepEqual(balance(p),[5,1,1,1]);
  selectKit(p,'perk',1);assert.deepEqual(balance(p),[2,1,0,1]);
  const q=new Profile(data);assert.deepEqual(q.pack,p.pack);
  selectKit(q,'perk',1);assert.deepEqual(balance(q),[5,1,1,1]);
  data.value=JSON.stringify({pack:{type_a:1,type_b:1,tools:63,perks:63}});
  assert.deepEqual(new Profile(data).pack,{type_a:1,type_b:2,tools:7,perks:0});
});

test('Binoculars, pilot drone, scan and bipod use separate clocks and leave the body in place',()=>{
  const a=new Pilot(6),{w,p}=a;
  const z=p.pos.z;
  a.step(K.BINOCULARS);assert.equal(w.ops.lens,1);
  a.step(0,.1,0,1,0,2);assert.equal(w.ops.zoom,6);
  a.step(K.ADS);assert.equal(w.ops.lens,0);assert.equal(p.scoped,0);
  a.step(K.FLY);
  for(let i=0;i<36;i++)a.step(0,0,0,1);
  assert.equal(p.pos.z,z);assert.ok(w.ops.optic.z<z-7&&w.ops.drone<45);
  const slot=new Interruption(storage());
  assert.ok(slot.save(w,{interrupted:()=>[]}));
  const resumed=slot.restore(fresh(),slot.read());
  assert.equal(resumed.ops.optic.z,w.ops.optic.z);assert.equal(resumed.ops.lens,2);
  a.step(K.FIRE);assert.equal(w.shots,0);assert.equal(w.ops.lens,0);
  a.step(K.SCAN|K.PRONE);a.wait(.8);assert.ok(w.ops.scan>4);
  a.step(K.ADS|K.ZERO);assert.ok(w.ops.bipod);assert.equal(w.ops.zeroing,75);
  for(let i=0;i<5;i++)a.step(K.ZERO);
  assert.equal(w.ops.zeroing,0);
  a.step(K.EMITTER);assert.equal(w.ops.emitter,1);assert.equal(w.ops.tools,3);
  assert.ok(w.ops.tripod.y>p.pos.y);
});

test('An EMP payload leaves the range disk powered down only temporarily and changing slots does not change it mid-flight',()=>{
  const a=new Pilot(0), target=a.actors[0];
  a.step(K.LOAD_B);
  assert.equal(a.w.ops.ammo,2);
  const fire=a.step.bind(a);
  a.step=(buttons,...args)=>{
    const state=fire(buttons,...args);
    if(buttons&K.FIRE)fire(K.LOAD_A);
    return state;
  };
  a.shoot(target);
  assert.equal(a.w.ops.count_b,2);
  assert.ok(a.w.ops.systems[0].disrupted>14&&target.hp>0);
  a.step=fire;assert.equal(a.w.ops.ammo,1);
  a.shoot(target);assert.ok(target.hp<=0);
  assert.equal(a.w.ops.count_a,2);
});
test('The unlinked rules keep field instruments unavailable',()=>{
  const a=new Pilot(1,1,0,false);
  a.step(K.SCAN|K.BINOCULARS|K.LOAD_A|K.EMITTER);
  assert.equal(a.w.ops.active+a.w.ops.lens+a.w.ops.scan+a.w.ops.ammo+a.w.ops.emitter,0);
});
