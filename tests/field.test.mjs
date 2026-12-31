import test from 'node:test';
import {strict as assert} from 'node:assert';
import {K} from '../web/host/layout.js';
import {chapters,fieldOrder} from '../web/ui/content.js';
import {Pilot} from './pilot.mjs';
import {Profile} from '../web/host/profile.js';
import {sceneFor,memories,approach,returns} from '../web/host/story.js';
import {destinations} from '../web/ui/map.js';

for(let m=6;m<=11;m++){
  test('Reserve campaign · '+chapters[m].name+' · field order and extraction',()=>{
    const a=new Pilot(m,1,0,false);
    const w=a.reserve();
    assert.ok(w.tactics.linked&&fieldOrder(m));
    assert.equal(w.state,K.WON);
    assert.equal(w.spotted_count,0);
    assert.equal(w.player.hp,100);
    assert.equal(w.tactics.order,K.ORDER_MET);
    assert.equal(w.stars,m===7?2:3);
    const calls=a.events.filter(e=>e.kind===K.RADIO).map(e=>sceneFor(m,e.arg));
    assert.ok(calls.includes(returns[m])&&calls.includes(approach[m]));
    if(w.picked)assert.ok(calls.includes(memories[m]));
    if(m===7)assert.equal(w.shots,0);
    if(m===8)assert.equal(w.field.pair,0);
    if(m===10)assert.equal(w.field.verified,2);
    if(m===11)assert.ok(w.deadline>=20);
    const p=new Profile({getItem(){},setItem(){}});
    p.record(w);assert.ok(p.orders[m]);
  });
}

test('Muzzle flash is screened by foliage while prone, including on veteran',()=>{
  for(let m=1;m<=11;m++){
    const a=new Pilot(m,0,1,true),{w,p}=a;
    const start=w.field.visibility,eye=p.pos.y;
    assert.ok(w.field.cover>.45);
    a.wait(8);assert.equal(w.spotted_count,0);assert.equal(p.hp,100);
    a.step(K.CROUCH);a.wait(.3);
    const crouched=w.field.visibility;
    a.step(K.PRONE);a.wait(.5);
    assert.ok(start>crouched&&w.field.visibility<crouched*.56&&p.pos.y<eye-1.2);
    const concealed=w.field.visibility;
    a.step(K.FIRE);assert.ok(w.field.visibility>concealed&&w.field.visibility<.32);
    a.wait(1.05);assert.ok(w.field.visibility<.16);
  }
});
test('Nearby partner reports the wreck, not an unseen launch site. Jamming denies the link',()=>{
  for(const jam of [false,true]){
    const a=new Pilot(6,1),{w,actors}=a;
    assert.ok(destinations(w).find(e=>e.link===3));
    if(jam)a.step(K.JAM);
    a.shoot(actors[0],true);
    assert.equal(actors[0].hp,0);
    assert.equal(a.events.some(e=>e.kind===K.CLOSE_ALARM),!jam);
    assert.equal(w.tactics.reports,jam?0:1);
    assert.equal(w.spotted_count,0);
    if(jam){assert.ok(w.player.battery<.42);continue;}
    const source=w.tactics.search.z;
    assert.ok(Math.abs(source-actors[0].pos.z)<.1&&Math.abs(w.tactics.search.x-actors[0].pos.x)<.1);
    for(const b of actors.filter(b=>b.hp&&(b.kind===K.PATROL||b.kind===K.SENTRY))){
      assert.equal(b.noise.z,source);assert.ok(b.investigate>10);
    }
    for(let i=0;i<45;i++)a.step(0,0,0,0,1);
    assert.equal(w.tactics.search.z,source);assert.equal(w.spotted_count,0);
  }
});
test('A mistimed archive raid has a distinct failure and the two shields enforce their prerequisites',()=>{
  const a=new Pilot(8,1);
  a.step(K.CROUCH);a.wait(.33);a.step(K.JAM);
  a.shoot(a.actors[0]);assert.ok(a.w.field.pair>11);
  a.wait(12.1);assert.equal(a.w.state,K.SYNC_LOST);
  for(const m of [10,11]){
    const p=new Pilot(m,1);
    p.step(K.CROUCH);p.wait(.33);p.step(K.JAM);
    const target=p.actors[m===10?0:2];
    p.shoot(target,m===11);
    assert.ok(p.events.some(e=>e.kind===K.PROTECTED));
    assert.ok(target.hp>0);
    assert.equal(p.w.done,0);
  }
});
test('The tactical tier reflects mission design, separate from the AI setting',async()=>{
  const {tacticalTier,tierName,tierDetail}=await import('../web/ui/content.js');
  const {missions}=await import('../web/ui/screens.js');
  const p=new Profile({getItem(){},setItem(){}});
  assert.equal(tacticalTier(0),0);
  for(let m=1;m<=K.LAST_MISSION;m++){
    const tier=m<=5?1:m<=11?2:3;
    assert.equal(tacticalTier(m),tier);
    p.options.mission=m;
    for(const difficulty of [0,1,2]){
      p.options.difficulty=difficulty;
      const ui=missions(p);
      assert.ok(ui.includes('Tactics '+tier+' / 3')&&ui.includes(tierName(m))&&ui.includes(tierDetail(m)));
      assert.ok(ui.includes('data-tier="'+tier+'"'));
    }
  }
});
