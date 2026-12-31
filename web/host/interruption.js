import { t as tr } from './language.js';
// A paused campaign can survive eviction of a mobile tab. Keep one local
// slot, separate from scores. Rebuild scenery from Blood on every load.
import {K,World,bytes} from './layout.js';
import {guns} from '../ui/content.js';
const key='nullgrad.pause.1';
const invalid=()=>{throw Error(tr("Unable to restore this mission.","Dieser Zwischenstand kann nicht mehr geöffnet werden."));};
const require=condition=>{if(!condition)invalid();};
const range=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;

// The three ranges omit the consumed event buffer and all static props.
// Derive offsets from the generated view, never from a saved file.
function ranges(w,size=bytes){
  return [[0,w.events[0].offset-w.offset-1],
    [w.events.at(-1).offset-w.offset+(w.events[1].offset-w.events[0].offset),w.props[0].offset-w.offset],
    [w.path.offset-w.offset,size/4]];
}
function snapshot(w){
  const words=w.u.subarray(w.offset,w.offset+bytes/4);
  return ranges(w).map(([a,b])=>btoa(String.fromCharCode(...new Uint8Array(words.buffer,words.byteOffset+a*4,(b-a)*4))));
}
function decode(state){
  require(Array.isArray(state?.blocks)&&state.blocks.length===3);
  const buffer=new ArrayBuffer(bytes);
  const w=new World(new Uint32Array(buffer),new Float32Array(buffer),0);
  // Pre-link saves end at the Route struct. Their zero-filled tail keeps
  // the original rules until a new deployment is started.
  require(state.version===bytes||state.version===w.tactics.offset*4);
  for(const [i,[a,b]] of ranges(w,state.version).entries()){
    const raw=atob(state.blocks[i]);
    require(raw.length===(b-a)*4);
    const part=new Uint8Array(buffer,a*4,raw.length);
    for(let j=0;j<part.length;j++)part[j]=raw.charCodeAt(j);
    // The PRNG seed is the only unconstrained 32-bit word.
    for(let j=a;j<b;j++)if(j!==3)require(Math.abs(w.f[j])<1e8);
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
  require(Math.max(Math.abs(p.pos.x),Math.abs(p.pos.z))<120&&w.rounds.every(b=>b.weapon<4));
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
  return w;
}

export class Interruption{
  constructor(storage){
    this.storage=null;
    try{this.storage=storage||globalThis.localStorage;}catch{}
  }
  read(){
    try{
      const data=this.storage?.getItem(key);
      if(!data||data.length>32768)return null;
      const state=JSON.parse(data);
      return {world:decode(state),calls:state.calls,legacy:state.version!==bytes};
    }catch{return null;}
  }
  save(w,radio){
    if(w.state!==K.PLAY||!w.mission)return false;
    try{
      if(!this.storage)return false;
      this.storage.setItem(key,JSON.stringify({version:bytes,blocks:snapshot(w),calls:radio.interrupted()}));
      return true;
    }catch{return false;}
  }
  clear(){
    try{this.storage?.removeItem(key);}catch{}
  }
  restore(game,entry){
    const w=entry.world;
    const fresh=game.begin(w.mission,w.player.kit,w.difficulty,!!w.tactics.linked);
    const count=fresh.prop_count;
    require(fresh.actor_count===w.actor_count&&(entry.legacy?fresh.field.cover_start===w.prop_count:count===w.prop_count&&fresh.field.cover_start===w.field.cover_start)&&fresh.total===w.total);
    let complete=0;
    for(let i=0;i<w.actor_count;i++){
      const actor=w.actors[i],expected=fresh.actors[i];
      require(actor.kind===expected.kind&&actor.goal===expected.goal&&actor.hp<=expected.hp);
      if(actor.hp<=0)complete+=actor.goal;
    }
    require(complete===w.done&&w.extract.x===fresh.extract.x&&w.extract.z===fresh.extract.z);
    for(const [a,b] of ranges(fresh,entry.legacy?w.tactics.offset*4:bytes))fresh.u.set(w.u.subarray(a,b),fresh.offset+a);
    if(entry.legacy)fresh.u[fresh.props[0].offset-1]=count;
    return fresh;
  }
}
