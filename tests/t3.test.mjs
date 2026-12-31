import test from 'node:test';
import {strict as assert} from 'node:assert';
import {Expedition} from './expedition.mjs';
import {fresh} from './pilot.mjs';
import {K} from '../web/host/layout.js';
import {Interruption} from '../web/host/interruption.js';
import {chartTap,destinations,cyclePin,pinLabel} from '../web/ui/map.js';
import {priority,markerName,located,searchArea} from '../web/ui/objectives.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const memory=()=>({getItem(){return this.value;},setItem(_,data){this.value=data;}});
function resume(a){
  const storage=memory(),slot=new Interruption(storage),game=fresh();
  assert.ok(slot.save(a.w,{interrupted:()=>[]}));
  assert.ok(storage.value.length<32000);
  const entry=slot.read();
  assert.ok(entry);
  const w=slot.restore(game,entry);
  assert.equal(w.ops.primary,a.o.primary);
  assert.equal(w.ops.rogue,a.o.rogue);
  assert.equal(w.ops.seed,a.o.seed);
  assert.equal(w.ops.stage,a.o.stage);
  assert.equal(w.ops.checkpoint,a.o.checkpoint);
  assert.equal(w.ops.ladder,a.o.ladder);
  assert.equal(w.actor_count,a.list.length);
  assert.equal(w.prop_count,a.w.prop_count);
  return game;
}

// Apply the structural minimum to every new sector, even before its route
// test is scripted. No cumulative counters across multiple maps.
for(let m=K.T3;m<=K.LAST_MISSION;m++)test(`T3 standard · sector ${m}: map, garrison, usable roofs, lanes and concealment`,()=>{
  const a=new Expedition(m),w=a.w;
  assert.ok(w.tactics.linked&&w.ops.active);
  assert.ok(w.total>=3&&w.ops.stage===1&&w.ops.required>=2);
  assert.ok(w.prop_count<w.props.length&&w.actor_count<w.actors.length);
  assert.ok(w.prop_count-w.field.cover_start>=250);
  const props=w.props.slice(0,w.prop_count);
  const roofs=props.filter(b=>b.kind===K.DECK);
  const ladders=a.list.filter(b=>b.kind===K.LADDER);
  assert.ok(roofs.length>=8);
  assert.ok(a.list.filter(b=>b.kind===K.PAD).length>=4);
  assert.ok(a.list.filter(b=>b.kind===K.SENTRY).length>=6);
  assert.ok(a.list.filter(b=>b.kind===K.DRONE).length>=3);
  assert.ok(w.ops.reserve&&w.ops.systems.slice(w.ops.reserve-1,w.ops.reserve+3).every(s=>s.dormant));
  assert.ok(new Set(roofs.map(b=>b.pos.y+b.half.y-a.sim.elevation(b.pos.x,b.pos.z))).size>=3);
  for(const b of roofs){
    const l=ladders.filter(l=>gap(l.pos,b.pos)<18);
    assert.equal(l.length,1);
    assert.ok(Math.abs(l[0].pos.y+l[0].route-b.pos.y-b.half.y)<.06);
    assert.ok(a.sim.waypoint(l[0].pos.x,l[0].pos.z,a.list.indexOf(l[0])+1));
    assert.ok(gap(w.path.turns[0],l[0].pos)<3);
    assert.ok(a.sim.waypoint(b.pos.x,b.pos.z));
    assert.ok(gap(w.path.turns[0],b.pos)<3);
  }
  assert.ok(w.site.count>=21);
  const active=a.list.map((_,i)=>a.o.systems[i]).filter(s=>s.lane);
  assert.ok(active.length>=34);
  assert.ok(active.filter(s=>s.follower).length>=13);
  for(const s of active)if(s.mate){
    const pair=w.ops.systems[s.mate-1];
    assert.equal(pair.lane,s.lane);
    assert.notEqual(pair.follower,s.follower);
    assert.equal(w.ops.systems[pair.mate-1],s);
  }
  const lanes=w.site.lanes.slice(0,w.site.count);
  assert.ok(lanes.every(l=>l.count>=7));
  assert.equal(new Set(lanes.map(l=>l.stops.slice(0,l.count).map(p=>p.x+','+p.z).join(' '))).size,w.site.count);
  assert.ok(!a.sim.waypoint(-300.5,0)&&!a.sim.waypoint(0,301));
  assert.ok(a.sim.waypoint(293,286)&&a.sim.waypoint(-293,286));
});

test('Two unnamed directors share priority, the live carrier changes, and recovery preserves the assignment',()=>{
  const roles=new Set();
  for(const seed of [0,1,7,65534]){
    const a=new Expedition(12,seed);
    const twins=a.list.map((u,i)=>u.kind===K.DIRECTOR?i:-1).filter(i=>i>=0);
    assert.equal(twins.length,2);
    assert.equal(markerName(a.w,twins[0]),markerName(a.w,twins[1]));
    for(const i of twins)assert.ok(priority(a.w,i));
    assert.ok(twins.includes(a.o.primary-1));
    assert.equal(a.list[a.o.primary-1].goal,1);
    roles.add(a.o.primary);
    a.stance(2);
    a.bank(a.kind(K.PAD));
    const game=resume(a);
    assert.equal(game.world.ops.systems[a.o.checkpoint-1].identified,1);
  }
  assert.equal(roles.size,2);
});

test('A search area survives jamming without a moving pin or identity leak',()=>{
  const a=new Expedition(12);
  const w=a.w,real=a.o.primary-1;
  const maps=()=>destinations(w);
  const twins=()=>maps().filter(q=>q.link&&w.actors[q.link-1].kind===K.DIRECTOR);
  assert.equal(w.ops.disrupted,1);
  assert.equal(twins().length,0);
  assert.ok(!located(w,real));
  const area=searchArea(w);
  assert.equal(area,w.site.west);
  const pin=maps().find(e=>e.pos===area);
  assert.ok(pin&&!pin.link&&a.sim.waypoint(area.x,area.z,0));
  assert.equal(pinLabel(w),'Search west yard');
  assert.ok(cyclePin(w).pos!==pin.pos);
  const moved=w.actors[real];
  const before={x:moved.pos.x,z:moved.pos.z};
  a.wait(4);
  assert.ok(gap(before,moved.pos)>1&&gap(w.path.pin,area)<.1);
  assert.equal(twins().length,0);
  // A local, short-lived scan can show an anonymous twin even when the
  // longer radio mark is jammed. Render both possible seeds identically.
  const mask={tagged:1,identified:0};
  const systems=w.ops.systems.slice();
  systems[real]=mask;
  const snapshot={mission:12,player:w.player,site:w.site,actors:w.actors,actor_count:w.actor_count,
    ops:{systems,rogue:a.o.rogue,primary:a.o.primary,stage:a.o.stage},tactics:w.tactics,picked:1};
  const tracked=()=>destinations(snapshot).filter(q=>q.link&&w.actors[q.link-1].kind===K.DIRECTOR);
  assert.equal(tracked().length,1);
  assert.equal(tracked()[0].link,real+1);
  assert.ok(searchArea(snapshot));
  mask.identified=1;
  assert.equal(searchArea(snapshot),null);
  mask.tagged=0;
  assert.equal(tracked().length,0);
  assert.ok(searchArea(snapshot));
  assert.ok(!destinations(snapshot).some(q=>q.link===a.o.rogue));
});

test('A tap on the ship plots a land approach, a second tap clears it',()=>{
  const a=new Expedition(15);
  const target=destinations(a.w).find(s=>s.link&&a.list[s.link-1].kind===K.BATTERY);
  const tap=()=>chartTap(a.w,.5+target.pos.x*1.013/700,.5+(target.pos.z+5)*1.013/700,345);
  const command=tap();
  assert.equal(command.link,target.link);
  assert.ok(a.sim.waypoint(command.pos.x,command.pos.z,command.link));
  assert.equal(a.w.path.pin.z,-271);
  assert.equal(tap(),null);
});

test('A ladder climb survives an interruption with no firing and no snap to ground',()=>{
  const a=new Expedition(12,1),ladder=a.kind(K.LADDER);
  a.stance(2);a.shoot(a.kind(K.JAMMER));a.clear(150);a.stance(0);
  a.to(ladder,{distance:1.42,guard:true});
  a.step(K.USE);a.wait(.82);
  assert.ok(a.o.ladder);
  const game=resume(a),shots=a.w.shots;
  for(let i=0;i<80;i++){
    const buttons=a.o.ladder?K.FIRE:0;
    a.step(buttons);
    const w=game.step(.05,0,0,0,0,buttons);
    assert.equal(w.shots,shots);
    assert.equal(w.ops.ladder,a.o.ladder);
    assert.equal(w.player.pos.y,a.pos.y);
  }
  assert.ok(game.world.ops.perched);
  a.ladder(ladder,true);
});
test('Jammer outage, backup countdown and patrol radio survive a mobile reload',()=>{
  const a=new Expedition(12,1),base=a.kind(K.JAMMER);
  a.stance(2);
  assert.ok(a.shoot(base)&&!base.hp);
  assert.equal(a.o.fallback,1);
  assert.ok(a.o.handover>75&&a.o.handover<78);
  const game=resume(a),w=game.world;
  assert.equal(w.ops.handover,a.o.handover);
  assert.equal(w.ops.backup,a.o.backup);
  assert.equal(w.tactics.nodes,0);
  for(let i=0;i<1590;i++)game.step(.05);
  assert.equal(w.ops.fallback,2);
  assert.equal(w.tactics.nodes,1);
  assert.equal(w.ops.disrupted,0);
  assert.equal(w.spotted_count,0);
});
