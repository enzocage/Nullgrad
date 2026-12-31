import test from 'node:test';
import assert from 'node:assert/strict';
import { Pilot, fresh } from './pilot.mjs';
import { K, bytes } from '../web/host/layout.js';
import { guns, chapters, isUse } from '../web/ui/content.js';
import { sceneFor, memories, returns } from '../web/host/story.js';
const {deepEqual,equal,ok}=assert;

test('The Blood ABI and loadouts agree with the menu',()=>{
  const s=fresh();
  equal(s.api.ng_size(),bytes);
  for(let k=0;k<3;k++){
    const w=s.begin(4,k,1),p=w.player;
    equal(w.mission,4);equal(w.difficulty,1);
    equal(w.state,K.PLAY);equal(w.event_count,0);
    equal(p.capacity,guns[k].capacity);
    equal(p.rounds,p.capacity);
    equal(p.saved_rounds,guns[3].capacity);
    s.step(.001,0,0,0,0,K.FIRE);
    ok(Math.abs(p.cooldown-guns[k].cycle)<.00001);
    const v=w.rounds[0].velocity;
    ok(Math.abs(Math.hypot(v.x,v.y,v.z)-guns[k].speed)<.012);
  }
  equal(s.begin(6,89,99).mission,5);
  equal(s.world.player.kit,2);
  equal(s.world.difficulty,2);
});

for(let m=0;m<chapters.length;m++){
  test('Full route · '+chapters[m].name+' · all primary weapons',()=>{
    for(const [kit,difficulty] of [[0,0],[1,1],[2,2]]){
      const pilot=new Pilot(m,kit,difficulty);
      const w=pilot.campaign({clear:true,optional:true});
      const trace=pilot.events;
      equal(w.state,K.WON,'kit '+kit+' difficulty '+difficulty);
      equal(w.done,w.total);
      ok(w.stars>=2&&w.stars<=3);
      ok(w.player.hp>0);
      equal(trace.filter(e=>e.kind===K.END).length,1);
      const radio=trace.filter(e=>e.kind===K.RADIO).map(e=>e.arg);
      equal(new Set(radio).size,radio.length,'repeated radio call');
      equal(sceneFor(m,K.CALL_EXIT),returns[m]);
      equal(trace.filter(e=>e.kind===K.OBJECTIVE).length,w.total);
      ok(radio.includes(K.CALL_EXIT));
      if(m===0){
        equal(w.shots,5);
        equal(w.stars,3);
      }else{
        equal(w.picked,1);
        equal(sceneFor(m,K.CALL_INTEL),memories[m]);
        ok(radio.includes(K.CALL_INTEL));
        ok(w.extracted>=1);
        equal(w.stars,2+Number(!w.spotted_count));
        if(m>=3){
          ok(radio.includes(K.CALL_OPEN));
          const pickup=trace.find(e=>e.kind===K.PICKUP&&[K.TERMINAL,K.GUIDE_BOT].includes(e.arg));
          ok(pickup&&isUse(pickup.arg));
          const contact=trace.find(e=>e.kind===K.CONTACT_START&&e.arg===pickup.arg);
          ok(pickup.time-contact.time>2.2);
        }
        if(m===5)ok(w.deadline>0&&w.deadline<90);
      }
      const elapsed=w.time;
      pilot.step(K.FIRE);
      equal(w.time,elapsed);
      equal(w.event_count,0);
    }
  });
}

test('A direct run through an alerted station can be fatal',()=>{
  const pilot=new Pilot(5,1,1);
  const w=pilot.campaign();
  equal(w.state,K.DEAD);equal(w.player.hp,0);
  ok(w.spotted_count>0);
  const dangers=pilot.events.filter(e=>e.kind===K.RADIO&&e.arg===K.CALL_DANGER);
  equal(dangers.length,1);
  ok(pilot.events.some(e=>e.kind===K.INCOMING));
  ok(pilot.events.some(e=>e.kind===K.WOUND));
  equal(w.stars,0);
});

test('Night rescue fails when a pulse strikes the unarmed repair drone',()=>{
  const pilot=new Pilot(4,0,0);
  const lumo=pilot.actors.find(a=>a.kind===K.GUIDE_BOT);
  ok(lumo);
  for(const a of pilot.actors)if(a.goal&&a.kind!==K.GUIDE_BOT)pilot.shoot(a);
  pilot.shoot(lumo);
  equal(pilot.w.state,K.LINK_LOST);
  equal(pilot.w.stars,0);
});

test('A stationary exit is locked until all objectives are complete',()=>{
  const s=new Pilot(1);
  s.walk(s.w.extract);s.wait(2);
  equal(s.w.done,0);equal(s.w.state,K.PLAY);equal(s.w.extracted,0);
});

test('Thermal vision, decoys, breathing and zoom have limits',()=>{
  const s=new Pilot(0),p=s.p;
  s.step(K.ADS|K.HEAT|K.DECOY,0,0,0,0,21);
  equal(p.visor,1);equal(p.zoom,12);equal(p.distractions,2);
  s.step(K.DECOY,0,0,0,0,-36);
  ok(Math.abs(p.zoom-2.4)<.0001);equal(p.distractions,2);
  s.wait(5.36,K.STEADY);
  ok(p.exhausted>0);equal(p.steady,0);
  s.wait(13.3);
  equal(p.visor,0);ok(p.battery<.12);
  s.wait(6);ok(p.battery>.15);
  s.step(K.HEAT|K.DECOY);equal(p.visor,1);equal(p.distractions,1);
});

test('Identical controls produce identical snapshots after restart',()=>{
  const s=fresh();
  const take=()=>{
    const w=s.begin(2,2,1);
    for(let i=0;i<220;i++)s.step(.02,Math.sin(i)*.005,0,.7,-.32,i%22?K.RUN:K.FIRE);
    return w.u.slice(w.offset,w.offset+bytes/4);
  };
  deepEqual(take(),take());
});
