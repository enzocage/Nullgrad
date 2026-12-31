// A failed localStorage write must never end a match (private browser tabs).
import { restorePack } from './logistics.js';
import { dialogue } from './dialogue.js';
import { K } from './layout.js';
const key='nullgrad.v1';
export const defaults={
  mission:1,kit:0,difficulty:0,volume:82,music:44,speech:92,captions:true,muted:false,
  sensitivity:100,scopeSpeed:80,assist:true,invert:false,quality:3,forest:0,
  language:0,subtitleLanguage:0,haptics:true,hints:true,reduced:false,ballistics:true,lefty:false,linked:true
};
const limits={mission:[1,K.LAST_MISSION],kit:[0,2],difficulty:[0,2],quality:[0,3],forest:[0,4],language:[0,1],subtitleLanguage:[0,2],
  volume:[0,100],music:[0,100],speech:[0,100],sensitivity:[20,200],scopeSpeed:[20,160]};
function integer(value,max=1000000) {
  return Number.isSafeInteger(value)&&value>=0&&value<=max ? value:0;
}
export class Profile {
  constructor(storage) {
    this.available=false;
    let data={};
    try {
      this.storage=storage||globalThis.localStorage;
      data=JSON.parse(this.storage.getItem(key))||{};
      this.available=true;
    } catch { /* use session data */ }
    this.options={...defaults,reduced:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches};
    for(const k in defaults) {
      const value=data.options?.[k];
      if(typeof value==='boolean'&&typeof defaults[k]==='boolean') this.options[k]=value;
      if(!(k in limits))continue;
      const [min,max]=limits[k];
      if(Number.isInteger(value)&&value>=min&&value<=max) this.options[k]=value;
    }
    this.heard=new Set((Array.isArray(data.heard)?data.heard:[]).filter(s=>typeof s==='string'&&Object.hasOwn(dialogue,s)));
    this.orders=Array.from({length:K.LAST_MISSION+1},(_,i)=>i>0&&data.orders?.[i]===true);
    this.best=Array.from({length:K.LAST_MISSION+1},(_,i)=>{
      const r=data.best?.[i];
      return {stars:integer(r?.stars,3),score:integer(r?.score),time:integer(r?.time),wins:integer(r?.wins)};
    });
    this.intel=this.best.map((_,i)=>data.intel?.[i]===true);
    this.bounties=this.best.map((_,i)=>data.bounties?.[i]===true);
    this.pack=restorePack(this,data.pack);
  }
  get stars(){ return this.best.reduce((n,r,i)=>i?n+r.stars:n,0); }
  remember(id){
    if(this.heard.has(id)||!Object.hasOwn(dialogue,id))return;
    this.heard.add(id);
    this.save();
  }
  record(w){
    if(w.state!==1)return false;
    const r=this.best[w.mission];
    const record=w.score>r.score;
    r.wins++;
    if(w.picked)this.intel[w.mission]=true;
    if(w.ops?.bounty)this.bounties[w.mission]=true;
    if(w.tactics?.linked&&w.tactics.order===K.ORDER_MET)this.orders[w.mission]=true;
    r.stars=Math.max(w.stars,r.stars);
    r.time=Math.min(Math.round(w.time),r.time||Infinity);
    r.score=Math.max(r.score,w.score);
    if(w.mission>0&&w.mission<K.LAST_MISSION)this.options.mission=w.mission+1;
    this.save();
    return record;
  }
  save(){
    try {
      this.storage.setItem(key,JSON.stringify({options:this.options,best:this.best,orders:this.orders,pack:this.pack,intel:this.intel,bounties:this.bounties,heard:[...this.heard]}));
      this.available=true;
    } catch {this.available=false;}
  }
}
