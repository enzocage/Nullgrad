// T3 end-to-end checks exercise movement, optics and ammunition by buttons
// alone. Explicit points are visible landmarks and routes on the pause map.
import assert from 'node:assert/strict';
import {fresh} from './pilot.mjs';
import {K} from '../web/host/layout.js';
import {isWalker} from '../web/ui/content.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const point=p=>({x:p.x,y:p.y,z:p.z});
const dt=.05;
const hostile=k=>isWalker(k)||k===K.CAMERA||k===K.TURRET||k===K.DRONE;
const height=k=>isWalker(k)?1.58:k===K.CAMERA?3.18:k===K.BATTERY?1.75:k===K.MINE?.13:k===K.DRONE?0:1.18;
const watch=new Set([K.SPOTTED,K.CHECKPOINT,K.OBJECTIVE,K.END,K.WOUND,K.DECOY_HIT,K.AREA_CLEAR,K.POWER_CUT,K.LIFT,K.REINFORCE,K.BARRAGE]);
export class Expedition{
  constructor(m=12,seed=0,difficulty=0,kit=0,perks=0){
    this.sim=fresh();
    this.w=this.sim.begin(m,kit,difficulty,true,{type_a:K.PIERCER,type_b:K.GUIDED,tools:7,perks,seed});
    this.o=this.w.ops;this.p=this.w.player;this.m=m;
    this.list=this.w.actors.slice(0,this.w.actor_count);
    this.log=[];this.step();
  }
  kind(k){return this.list.find(a=>a.kind===k);}
  get pos(){return this.p.pos;}
  say(...args){if(this.debug)console.log(Math.round(this.w.time),Math.round(this.pos.x),Math.round(this.pos.z),'HP',Math.round(this.p.hp),'shots',this.w.shots,...args);}
  step(buttons=0,yaw=0,pitch=0,f=0,r=0,zoom=0){
    const w=this.sim.step(dt,yaw,pitch,f,r,buttons,zoom);
    for(let i=0;i<w.event_count;i++){
      const e=w.events[i];
      this.log.push({kind:e.kind,arg:e.arg,time:w.time,value:e.value});
      if(watch.has(e.kind))this.say('event',e.kind,e.arg,e.value.toFixed(1));
    }
    return w.state===K.PLAY;
  }
  wait(t,buttons=0){for(let i=0;i<Math.ceil(t/dt);i++)if(!this.step(buttons))return;}
  stance(k){
    if(k===this.p.crouching)return;
    this.step(k===2||k===0&&this.p.crouching===2?K.PRONE:K.CROUCH);this.wait(.5);
  }
  aim(a,y=height(a.kind),buttons=K.STEADY,offset=0){
    const p=this.pos,x=a.pos.x-p.x,z=a.pos.z-p.z;
    this.step(buttons,Math.atan2(x,-z)-this.p.look_yaw,Math.atan2(a.pos.y+y-p.y,Math.hypot(x,z))-this.p.look_pitch+offset);
  }
  scope(on){if(!!this.p.scoped!==!!on)this.step(K.ADS);}
  shoot(a,mode=0,blind=false){
    const p=this.p,w=this.w;
    if(w.state!==K.PLAY||a.hp<=0)return false;
    this.scope(true);
    for(let j=0;j<90&&(p.reload>0||p.cooldown>0||p.switch_time>0);j++)this.step(K.STEADY);
    if(w.state!==K.PLAY||!p.rounds)return false;
    if(mode!==this.o.ammo)this.step((mode||this.o.ammo)===1?K.LOAD_A:K.LOAD_B);
    const before=point(a.pos);
    this.aim(a);
    this.aim(a);
    if(!blind&&p.aiming_at!==this.list.indexOf(a)+1)return false;
    const h=height(a.kind),t=Math.hypot(gap(p.pos,a.pos),a.pos.y+h-p.pos.y)/[318,250,350,185][p.weapon];
    const factor=(t+dt)/(dt*2);
    const x=a.pos.x-p.pos.x+(a.pos.x-before.x)*factor-(this.o.ammo===2?0:w.wind*t*t*.5);
    const z=a.pos.z-p.pos.z+(a.pos.z-before.z)*factor;
    const y=a.pos.y+h-p.pos.y+(this.o.ammo===2?0:4.8*t*t);
    const n=w.shots;
    this.step(K.STEADY|K.FIRE,Math.atan2(x,-z)-p.yaw,Math.atan2(y,Math.hypot(x,z))-p.pitch);
    this.wait(t+.11,K.STEADY);
    this.say('shot',this.list.indexOf(a),a.kind,Math.round(gap(a.pos,p.pos)),a.hp);
    return w.shots>n;
  }
  clear(limit=80,tries=9){
    for(let j=0;j<tries&&this.w.state===K.PLAY;j++){
      const enemies=this.list.filter((a,i)=>a.hp>0&&a.visible&&!this.o.systems[i].dormant&&
          !this.o.systems[i].disrupted&&hostile(a.kind)&&!(a.kind===K.DIRECTOR&&this.m===12)&&
          gap(this.pos,a.pos)<(a.kind===K.SENTRY?limit+57:limit))
        .sort((a,b)=>gap(this.pos,a.pos)-gap(this.pos,b.pos)+90*(b.suspicion-a.suspicion));
      if(!enemies.some(a=>this.shoot(a)))break;
    }
    this.scope(false);
  }
  go(x,z,options={}){
    const {guard=false,run=true,link=0,distance=1.94}=options;
    const w=this.w,p=this.p;
    this.scope(false);
    const target={x,z};
    if(gap(target,p.pos)<distance)return;
    this.say('route',x,z);
    const ok=this.sim.waypoint(x,z,link);
    if(!ok&&gap(p.pos,target)>3.2)throw Error('No route to '+x+', '+z);
    let stall=0;
    for(let j=0;j<9000&&w.state===K.PLAY&&gap(target,p.pos)>distance;j++){
      if(guard&&j%6===0&&w.detection>.11)this.clear(61,5);
      if(guard&&p.hp<65&&this.o.tools&K.KIT_PATCH)this.step(K.PATCH);
      const old=point(this.pos);
      const q=w.path.count?w.path.turns[w.path.count-1]:target;
      const yaw=Math.atan2(q.x-old.x,old.z-q.z);
      this.step(run?K.RUN:0,yaw-p.yaw,0,1);
      if(gap(old,p.pos)<.008)stall++;else stall=0;
      if(stall>20||j===8999)throw Error('Stuck at '+JSON.stringify(old)+' to '+[x,z]+', path '+w.path.count);
    }
    this.sim.clearWaypoint();
    assert.equal(w.state,K.PLAY,'Route to '+[x,z]);
    assert.ok(gap(p.pos,target)<distance+.08);
  }
  to(a,options={}){this.go(a.pos.x,a.pos.z,{...options,link:this.list.indexOf(a)+1});}
  ladder(a,down=false){
    const old=this.pos.y;
    if(down){
      this.go(a.pos.x,a.pos.z-2.36,{distance:.71});
    }else this.to(a,{distance:1.44});
    this.step(K.USE);
    assert.ok(this.o.ladder,'No ladder at '+[this.pos.x,this.pos.z,this.o.near]);
    const shots=this.w.shots;
    this.wait(1.05,K.FIRE);
    assert.equal(this.w.shots,shots);
    assert.ok(this.o.ladder&&(this.pos.y-old)*(down?-1:1)>.55);
    this.wait(2.6);
    assert.ok(!this.o.ladder);
    assert.equal(!!this.o.perched,!down);
  }
  bank(a){
    this.to(a);this.wait(.2);this.step(K.USE);
    assert.equal(this.o.checkpoint,this.list.indexOf(a)+1);
  }
  access(a){
    this.to(a);this.wait(2.5);
    assert.ok(a.hp<=0,'Access '+a.kind+' at '+[this.pos.x,this.pos.z]);
  }
  upload(){
    const a=this.kind(K.TERMINAL);
    const ladder=this.list.find(u=>u.kind===K.LADDER&&gap(a.pos,u.pos)<21);
    this.ladder(ladder);
    this.access(a);
    this.ladder(ladder,true);
    assert.equal(this.w.done,this.w.total);
  }
}
