import test from 'node:test';
import {strict as assert} from 'node:assert';
import {fresh} from './pilot.mjs';
import {K} from '../web/host/layout.js';
import {ChartView} from '../web/ui/chart.js';
import {chartPoint,chartTap,destinations,cyclePin,pinLabel,patrolPaths} from '../web/ui/map.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const tap=(w,p,width)=>chartTap(w,.5+p.x*3.08/700,.5+(p.z+5)*3.08/700,width);

test('Each map symbol can be pinned, cleared and selected by keyboard',()=>{
  const game=fresh();
  for(let m=0;m<6;m++){
    const w=game.begin(m);
    const seed=w.random;
    const visited=new Set();
    for(const entry of destinations(w)){
      const choice=cyclePin(w);
      assert.equal(choice.link,entry.link);
      const {x,z}=choice.pos;
      assert.equal(tap(w,choice.pos,207).link,entry.link);
      assert.ok(game.waypoint(x,z,choice.link));
      const path=w.path;
      assert.ok(path.count>=1&&path.count<=48);
      assert.ok(path.distance>=gap(w.player.pos,choice.pos)-1.5);
      assert.ok(gap(path.turns[0],entry.pos)<2.1);
      assert.equal(tap(w,choice.pos,440),null);
      assert.notEqual(pinLabel(w),'Waypoint');
      assert.ok(!visited.has(choice.link));
      visited.add(choice.link);
    }
    assert.equal(cyclePin(w).link,destinations(w)[0].link);
    assert.ok(!game.waypoint(NaN,0));
    assert.ok(!game.waypoint(0,-153));
    assert.ok(!game.waypoint(1,1,87));
    assert.ok(w.path.count);
    game.clearWaypoint();
    assert.equal(w.path.count,0);
    assert.equal(w.time,0);
    assert.equal(w.random,seed);
    assert.equal(w.event_count,0);
  }
});

test('Following compass turns reaches supplies, recordings and pickup points',()=>{
  const game=fresh();
  for(let m=0;m<6;m++){
    const w=game.begin(m,0,2);
    const points=destinations(w).filter(({link})=>!link||[K.SUPPLY,K.INTEL].includes(w.actors[link-1].kind))
      .map(({pos,link})=>[pos.x,pos.z,link]);
    for(const [x,z,id] of [...points,[-42,67,0],[39,79,0]]){
      const world=game.begin(m,0,2);
      assert.equal(world.path.count,0);
      assert.ok(game.waypoint(x,z,id));
      const route=world.path, p=world.player;
      for(let j=0;j<1800&&route.count&&world.state===K.PLAY;j++){
        const turn=route.turns[route.count-1];
        const heading=Math.atan2(turn.x-p.pos.x,p.pos.z-turn.z);
        game.step(.025,heading-p.yaw,0,1,0,K.RUN);
        assert.equal(route.pin.x===x||route.count===0,true);
      }
      assert.equal(route.count,0,'Mission '+m+', pin '+x+', '+z);
      assert.ok(gap(p.pos,{x,z})<3.2);
      assert.equal(world.state,K.PLAY);
    }
  }
});

test('A marked position remains fixed while a target is moving',()=>{
  const game=fresh(),w=game.begin(3);
  const a=destinations(w).find(q=>w.actors[q.link-1].kind===K.DRONE);
  const {x,z}=a.pos;
  assert.ok(game.waypoint(x,z,a.link));
  for(let j=0;j<132;j++)game.step(.04);
  assert.ok(gap(w.path.pin,a.pos)>1);
  assert.equal(gap(w.path.pin,{x,z}),0);
  assert.equal(game.begin(3).path.count,0);
});
test('T3 pinch keeps its anchor, pans within the coastline and maps taps to the highlighted POI',()=>{
  const game=fresh(),w=game.begin(12),view=new ChartView();
  const finger=[.39,.65],end=[.56,.36];
  const anchor=view.world(...finger);
  view.transform(finger,end,3.8);
  assert.deepEqual(view.world(...end),anchor);
  assert.equal(view.zoom,3.8);
  view.transform([.4,.4],[.97,.91],8);
  assert.equal(view.zoom,7);
  assert.ok(view.world(0,0).every(v=>v>=0));
  for(const entry of destinations(w)){
    const pt=chartPoint(w,entry.pos);
    view.focus(pt[0],pt[1],5);
    const u=.5+(pt[0]-view.x)*view.zoom,v=.5+(pt[1]-view.y)*view.zoom;
    const touch=chartTap(w,u,v,201,view);
    assert.equal(touch.link,entry.link);
  }
  assert.deepEqual(patrolPaths(w),[]);
  view.focus(0,0,1);
  assert.deepEqual(view.world(0,0),[0,0]);
});
