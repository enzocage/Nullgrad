// A paused campaign can survive eviction of a mobile tab. Keep one local
// slot, separate from scores. Rebuild scenery from Blood on every load.
import {K,World,bytes} from './layout.js';
import {guns} from '../ui/content.js';
const key='nullgrad.pause.1';
const invalid=()=>{throw Error('Dieser Zwischenstand kann nicht mehr geöffnet werden.');};
const require=condition=>{if(!condition)invalid();};
const range=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;

// The three ranges omit the consumed event buffer and all static props.
// Derive offsets from the generated view, never from a saved file.
function ranges(w){
  return [[0,w.events[0].offset-w.offset-1],
    [w.events.at(-1).offset-w.offset+(w.events[1].offset-w.events[0].offset),w.props[0].offset-w.offset],
    [w.path.offset-w.offset,bytes/4]];
}
function snapshot(w){
  const words=w.u.subarray(w.offset,w.offset+bytes/4);
  return ranges(w).map(([a,b])=>btoa(String.fromCharCode(...new Uint8Array(words.buffer,words.byteOffset+a*4,(b-a)*4))));
}
function decode(state){
  require(state?.version===bytes&&Array.isArray(state.blocks)&&state.blocks.length===3);
  const buffer=new ArrayBuffer(bytes);
  const w=new World(new Uint32Array(buffer),new Float32Array(buffer),0);
  for(const [i,[a,b]] of ranges(w).entries()){
    const raw=atob(state.blocks[i]);
    require(raw.length===(b-a)*4);
    const part=new Uint8Array(buffer,a*4,raw.length);
    for(let j=0;j<part.length;j++)part[j]=raw.charCodeAt(j);
    // The PRNG seed is the only unconstrained 32-bit word.
    for(let j=a;j<b;j++)if(j!==3)require(Math.abs(w.f[j])<1e8);
  }
  const p=w.player,h=w.highlight;
  require(w.state===K.PLAY&&w.mission>0&&w.mission<=5&&w.time>0&&w.difficulty<=2);
  require(w.actor_count<=w.actors.length&&w.path.count<=w.path.turns.length&&w.path.link<=w.actor_count);
  require(w.trail_count<=w.trail.length&&w.trail_head<w.trail.length&&p.aiming_at<=w.actor_count);
  require(w.done<=w.total&&w.picked<=1&&w.shots<1e7&&w.hits<=w.shots&&w.stars===0);
  require(w.deadline>=0&&w.deadline<=90&&w.departure>=0&&w.departure<=180);
  require(range(p.kit,3)&&(p.weapon===3||p.weapon===p.kit)&&p.capacity===guns[p.weapon].capacity);
  require(p.rounds<=p.capacity&&p.saved_rounds<=12&&p.hp>0&&p.hp<=100&&p.zoom>=1&&p.zoom<=12);
  require(p.scoped<=1&&p.crouching<=1&&p.visor<=1&&h.index<w.actor_count&&h.weapon<4);
  require(Math.max(Math.abs(p.pos.x),Math.abs(p.pos.z))<120&&w.rounds.every(b=>b.weapon<4));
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
      return {world:decode(state),calls:state.calls};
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
    const fresh=game.begin(w.mission,w.player.kit,w.difficulty);
    require(fresh.actor_count===w.actor_count&&fresh.prop_count===w.prop_count&&fresh.total===w.total);
    let complete=0;
    for(let i=0;i<w.actor_count;i++){
      const actor=w.actors[i],expected=fresh.actors[i];
      require(actor.kind===expected.kind&&actor.goal===expected.goal&&actor.hp<=expected.hp);
      if(actor.hp<=0)complete+=actor.goal;
    }
    require(complete===w.done&&w.extract.x===fresh.extract.x&&w.extract.z===fresh.extract.z);
    for(const [a,b] of ranges(fresh))fresh.u.set(w.u.subarray(a,b),fresh.offset+a);
    return fresh;
  }
}
