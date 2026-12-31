import { t as tr } from './language.js';
// A paused campaign can survive eviction of a mobile tab. Keep one local
// slot, separate from scores. Rebuild scenery from Blood on every load.
import {K,World,bytes} from './layout.js';
import {guns} from '../ui/content.js';
const key='nullgrad.pause.1';
const invalid=()=>{throw Error(tr("Unable to restore this mission.","Dieser Zwischenstand kann nicht mehr geöffnet werden."));};
const require=condition=>{if(!condition)invalid();};
const range=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;

// Preserve the earlier layouts without ever trusting an offset or
// length from local storage. All offsets are in 32-bit words. Static
// scenery, the itinerary table and the consumed event buffer are omitted.
const preLink=31712,firstLink=32620,firstTide=98052;
const modern=v=>v===bytes||v===firstTide;
function ranges(w,version=bytes){
  const at=v=>v.offset-w.offset;
  const header=[[0,at(w.events[0])-1]];
  if(modern(version))return [header,[[at(w.actors[0])-2,at(w.props[0])-at(w.actors[0])+2]],[[at(w.path),at(version===firstTide?w.ops.air:w.site)-at(w.path)]]];
  const second=[[at(w.actors[0])-2,2+32*26],[at(w.rounds[0]),12*16],[at(w.pulses[0]),32*11],[at(w.props[0])-1,1]];
  const third=[[at(w.path),154]];
  if(version===firstLink)third.push([at(w.tactics),20+32*6],[at(w.ops)-15,15]);
  return [header,second,third];
}
// Runs of zero bytes are common in inactive pulses and patrol memories.
// Decode into fixed-size buffers only, even when a save is malformed.
function pack(data){
  const out=[];
  for(let i=0;i<data.length;i++){
    const v=data[i];out.push(v);
    if(v===0){
      let n=1;
      while(n<255&&data[i+1]===0){i++;n++;}
      out.push(n);
    }
  }
  return btoa(String.fromCharCode(...out));
}
function unpack(s,n,packed){
  const src=atob(s);
  const bytes=new Uint8Array(n);
  let k=0;
  for(let i=0;i<src.length;i++){
    const b=src.charCodeAt(i);
    if(b===0&&packed){
      const size=src.charCodeAt(++i);require(size>0);k+=size;
    }else bytes[k++]=b;
    require(k<=n);
  }
  require(k===n);
  return bytes;
}
function snapshot(w){
  return ranges(w).map(([[at,n]])=>pack(new Uint8Array(w.u.buffer,w.u.byteOffset+(w.offset+at)*4,n*4)));
}
function decode(state){
  require(Array.isArray(state?.blocks)&&state.blocks.length===3);
  const buffer=new ArrayBuffer(bytes);
  const w=new World(new Uint32Array(buffer),new Float32Array(buffer),0);
  require(modern(state.version)||[preLink,firstLink].includes(state.version));
  for(const [i,parts] of ranges(w,state.version).entries()){
    const n=parts.reduce((sum,[,count])=>sum+count,0);
    const raw=unpack(state.blocks[i],n*4,modern(state.version));
    let at=0;
    for(const [index,count] of parts){
      new Uint8Array(buffer,index*4,count*4).set(raw.subarray(at,at+count*4));
      for(let j=index;j<index+count;j++)if(j!==3)require(Math.abs(w.f[j])<1e8);
      at+=count*4;
    }
  }
  const p=w.player,h=w.highlight;
  require(w.state===K.PLAY&&w.mission>0&&w.mission<=K.LAST_MISSION&&w.time>0&&w.difficulty<=2);
  require(w.actor_count<=w.actors.length&&w.path.count<=w.path.turns.length&&w.path.link<=w.actor_count);
  require(w.trail_count<=w.trail.length&&w.trail_head<w.trail.length&&p.aiming_at<=w.actor_count);
  require(w.done<=w.total&&w.picked<=1&&w.shots<1e7&&w.hits<=w.shots&&w.stars===0);
  require(w.deadline>=0&&w.deadline<=90&&w.departure>=0&&w.departure<=180);
  require(range(p.kit,3)&&(p.weapon===3||p.weapon===p.kit)&&p.capacity===guns[p.weapon].capacity);
  require(p.rounds<=p.capacity&&p.saved_rounds<=12&&p.hp>0&&p.hp<=100&&p.zoom>=1&&p.zoom<=12);
  require(p.scoped<=1&&p.crouching<=2&&p.stance>=0&&p.stance<=2&&p.visor<=1&&h.index<w.actor_count&&h.weapon<4);
  require(Math.max(Math.abs(p.pos.x),Math.abs(p.pos.z))<(w.mission>=K.T3?K.BORDER+1:120)&&w.rounds.every(b=>b.weapon<4));
  const t=w.tactics;
  require(t.linked<=1&&t.nodes<=2&&t.transmitter<=w.actor_count&&t.order<=K.ORDER_MET);
  require(t.countdown>=0&&t.countdown<=7&&!!t.transmitter===(t.countdown>0));
  require(t.jam>=0&&t.jam<=K.JAM_DURATION&&t.sweep>=0&&t.sweep<=11&&t.window>=0&&t.window<=25);
  require(t.signature<K.TRACE_LIMIT&&t.expiry>=0&&t.expiry<=K.TRACE_WINDOW&&!!t.signature===(t.expiry>0));
  require(!t.transmitter||t.nodes&&t.jam===0&&w.actors[t.transmitter-1].hp>0);
  require(t.linked||!w.u.subarray(t.offset,w.field.offset).some(v=>v!==0));
  const f=w.field;
  require(f.verified<=2&&f.pair>=0&&f.pair<=12&&f.cover>=0&&f.cover<=1&&f.exposed>=0&&f.exposed<=2);
  require(f.cover_start<=w.prop_count&&w.prop_count<=w.props.length);
  require(w.mission<=5||t.linked===1);
  require(f.mind.every(x=>x.reported<=1&&x.detour>=0&&x.detour<=2&&x.scan<=1));
  if(modern(state.version)){
    const o=w.ops;
    if(state.version===bytes){
      const a=o.air;
      require(a.height>=1.5&&a.height<=36&&a.strength>=0&&a.strength<=1&&a.elapsed>=0);
      require(a.target_zoom>=1&&a.target_zoom<=6&&Math.abs(a.roll)<.2&&a.contact>=0&&a.contact<=1);
      const safe=v=>v.x*v.x+v.z*v.z<=225&&Math.abs(v.y)<=12;
      require(safe(a.velocity)&&o.motors.every(safe));
    }
    require(o.active<=1&&o.lens<=3&&o.camera<=w.actor_count&&!!o.camera===(o.lens===3));
    require(o.zoom>=1&&o.zoom<=14&&o.perks<=63&&o.tools<=63&&o.ammo<3);
    require(o.type_a>=1&&o.type_b>=1&&o.type_a<=K.GUIDED&&o.type_b<=K.GUIDED&&o.type_a!==o.type_b);
    require(o.count_a<=3&&o.count_b<=3&&o.drone>=0&&o.drone<=45&&o.seed<=65535);
    require([o.near,o.drag,o.lock,o.primary,o.rogue,o.reserve,o.ladder,o.rearguard,o.checkpoint,o.panel,o.travel].every(v=>v<=w.actor_count));
    require(o.systems.every(s=>s.hunker>=0&&s.hunker<=34&&s.lane<=32&&s.mate<=w.actor_count&&s.stop<8&&s.dormant<=1&&s.identified<=1&&s.concealed<=1));
    require(o.perched<=w.prop_count&&o.ascent>=0&&o.ascent<=1&&o.falling>=0&&o.falling<=100);
    require(!o.reserve||o.reserve+3<=w.actor_count);
    require(o.reinforcements>=0&&o.reinforcements<=5&&!!o.reinforcements===!!o.rearguard);
    require(o.fallback<=3&&o.handover>=0&&o.handover<=108&&o.backup<=w.actor_count);
    require(!!o.backup===(o.fallback===1||o.fallback===2)&&!!o.handover===(o.fallback===1));
    require(!o.backup||w.actors[o.backup-1].kind===K.AEGIS&&w.actors[o.backup-1].hp>0);
    require(o.stage<=5&&o.sortie<3&&o.danger<=2&&o.shell>=0&&o.shell<=5.25);
    require(!o.ladder||w.actors[o.ladder-1].kind===K.LADDER);
    require(!o.checkpoint||w.actors[o.checkpoint-1].kind===K.PAD);
    require(!o.camera||w.actors[o.camera-1].kind===K.CAMERA);
    require(o.payloads.every(s=>s.mode<=K.GUIDED&&s.through<=w.actor_count&&s.sync<=1));
    require(o.banked<=w.done&&o.carried<=w.done&&o.banked+o.carried<=w.done);
  }
  return w;
}

export class Interruption{
  constructor(storage,slot=key){
    this.slot=slot;
    this.storage=null;
    try{this.storage=storage||globalThis.localStorage;}catch{}
  }
  read(){
    try{
      const data=this.storage?.getItem(this.slot);
      if(!data||data.length>85000)return null;
      const state=JSON.parse(data);
      const world=decode(state);
      return {world,calls:state.calls,legacy:state.version===preLink,version:state.version};
    }catch{return null;}
  }
  save(w,radio){
    if(w.state!==K.PLAY||!w.mission)return false;
    try{
      if(!this.storage)return false;
      this.storage.setItem(this.slot,JSON.stringify({version:bytes,blocks:snapshot(w),calls:radio.interrupted()}));
      return true;
    }catch{return false;}
  }
  clear(){
    try{this.storage?.removeItem(this.slot);}catch{}
  }
  restore(game,entry){
    const w=entry.world;
    const fresh=game.begin(w.mission,w.player.kit,w.difficulty,!!w.tactics.linked,modern(entry.version)?w.ops:null);
    const count=fresh.prop_count;
    require(fresh.actor_count===w.actor_count&&(entry.legacy?fresh.field.cover_start===w.prop_count:count===w.prop_count&&fresh.field.cover_start===w.field.cover_start)&&fresh.total===w.total);
    if(w.mission>=K.T3){
      require(w.ops.primary===fresh.ops.primary&&w.ops.rogue===fresh.ops.rogue&&w.ops.reserve===fresh.ops.reserve);
      require(w.ops.banked+w.ops.carried===w.done&&w.ops.stage>=1&&w.ops.active===1);
      const deck=fresh.props[w.ops.perched-1];
      require(!w.ops.perched||!!deck?.solid);
      for(const sys of w.ops.systems)if(sys.lane)require(sys.lane<=fresh.site.count&&sys.stop<fresh.site.lanes[sys.lane-1].count);
    }
    let complete=0;
    for(let i=0;i<w.actor_count;i++){
      const actor=w.actors[i],expected=fresh.actors[i];
      require(actor.kind===expected.kind&&actor.goal===expected.goal&&actor.hp<=expected.hp);
      if(actor.hp<=0)complete+=actor.goal;
    }
    require(complete===w.done&&w.extract.x===fresh.extract.x&&w.extract.z===fresh.extract.z);
    for(const group of ranges(fresh,entry.version||bytes))for(const [a,n] of group)
      fresh.u.set(w.u.subarray(a,a+n),fresh.offset+a);
    if(entry.legacy)fresh.u[fresh.props[0].offset-1]=count;
    return fresh;
  }
}
