import test from 'node:test';
import assert from 'node:assert/strict';
import {Expedition} from './expedition.mjs';
import {K} from '../web/host/layout.js';

// Known objectives and waypoints, including the correct twin for this seed.
// The pilot can read the simulation but only moves or shoots through inputs.
for(let m=12;m<=15;m++)test(`T3 sector ${m}: complete on Standard without perks, restore or resupply cheats`,()=>{
  const a=new Expedition(m);
  const w=a.w;
  a.stance(2);
  a.scope(true);
  a.shoot(a.kind(K.JAMMER));
  a.clear(150);
  a.stance(0);
  a.wait(1.9);
  a.bank(a.kind(K.PAD));
  if(m!==13){
    // Intercept the backup network before leaving the first district.
    assert.equal(a.o.fallback,1);
    a.to(a.kind(K.SERVICE),{guard:true});a.step(K.USE);
    assert.equal(a.o.fallback,3);
  }
  if(m===12){
    const c=w.site.west;
    a.go(-78,93,{guard:true});
    a.clear(126);
    a.go(c.x+12,c.z+62,{guard:true});
    a.clear(92);
    const twin=w.actors[a.o.primary-1];
    for(const p of [[0,49],[42,37],[49,2],[49,-45],[-4,-52],[-49,-24],[-41,33]]){
      if(twin.hp<=0)break;
      a.go(c.x+p[0],c.z+p[1],{guard:true});
      a.clear(85);
      if(twin.visible)a.shoot(twin,2);
    }
    if(twin.hp>0)throw Error('twin');
    a.to(a.kind(K.SUPPLY),{guard:true});a.wait(.42);
    a.go(51,58,{guard:true});
    a.clear(111);
    const d=w.site.east;
    a.go(d.x-40,d.z+60,{guard:true});a.clear(120);
    a.go(d.x+1,d.z+14,{guard:true});a.clear(65);
    a.access(a.kind(K.CODE));
  }
  if(m===13){
    const panel=a.kind(K.SERVICE);
    a.to(panel,{guard:true});
    a.step(K.USE);
    const c=w.site.west;
    a.go(c.x+11,c.z+51,{guard:true});
    a.clear(88);
    const ctl=a.kind(K.DIRECTOR);if(ctl.hp>0)a.shoot(ctl,1,true);
    a.to(a.kind(K.SUPPLY),{guard:true});a.wait(.42);
    a.go(65,67,{guard:true});a.clear(109);
    a.to(a.kind(K.VALVE),{guard:true});
    a.wait(2.7)
  }
  if(m===14){
    a.go(-105,124,{guard:true});
    a.clear(88);
    a.to(a.kind(K.CHART),{guard:true});a.wait(2.7);
    a.to(a.kind(K.SUPPLY),{guard:true});a.wait(.42);
    a.go(84,17,{guard:true});a.clear(119);
    const d=a.kind(K.RELAY);
    a.go(d.pos.x-21,d.pos.z,{guard:true});a.shoot(d,1,true);
  }
  if(m===15){
    const b=a.kind(K.BATTERY);
    a.go(79,233,{guard:true});
    a.shoot(b,2);
    if(b.hp>0)a.shoot(b,2);
    for(const u of a.list.filter(u=>u.kind===K.SENTRY&&u.goal)){
      if(u.hp<=0)continue;
      a.go(u.pos.x,u.pos.z+67,{guard:true});a.clear(98);
      if(u.hp>0)a.shoot(u,1,true);
    }
  }
  if(a.p.reserve+a.p.rounds<19||a.p.hp<75){
    const q=a.list.filter(u=>u.kind===K.SUPPLY&&u.hp>0).sort((a,b)=>a.pos.x-b.pos.x).at(-1);
    if(q){a.to(q,{guard:true});a.wait(.5);}
  }
  const c=w.site.north;
  a.go(c.x+10,c.z+75,{guard:true});a.clear(112);
  a.go(c.x+32,c.z+36,{guard:true});a.clear(89);
  if(m===14)for(const b of a.list.filter(b=>b.kind===K.MINE&&Math.abs(c.x-b.pos.x)<40&&b.hp>0))a.shoot(b);
  a.go(c.x+9,c.z+15,{guard:true});a.clear(67);
  a.upload();
  a.go(w.extract.x,w.extract.z,{guard:true});
  a.wait(2);
  assert.equal(w.state,K.WON);
  assert.equal(w.done,w.total);
  assert.ok(a.p.hp>0);
  if(m===15)assert.ok(w.deadline>0&&w.deadline<80);
});
