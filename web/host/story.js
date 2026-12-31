import { K } from './layout.js';
import { dialogue } from './dialogue.js';

export const openings=['check','kaldvik','harbor','array','night','power'];
export const music=['theme','music/kaldvik','music/harbor','music/array','music/night','music/power'];
export const returns=['coffee','ridge','harborcode','coordinates','key','gates'];
export const approach=[null,null,null,'light','rescue','restart'];
export const memories=[null,'lanterns','sketch','blueprint','film','shift'];
const signals={
  [K.CALL_NEAR]:'contact',[K.CALL_TIMER]:'countdown',[K.CALL_HURT]:'hurt',
  [K.CALL_LEAD]:'lead',[K.CALL_DANGER]:'danger',[K.CALL_SAFE]:'safe'
};
export const endings={ [K.LINK_LOST]:'broken',[K.DEAD]:'lost',[K.EXPIRED]:'closed' };
export const titles={
  check:'Funkprobe',lead:'Vorhalt',coffee:'Der Wetteinsatz',
  kaldvik:'Morgenrot',ridge:'Am Osthang',harbor:'Die letzten Akkus',harborcode:'Ein fremdes Signal',
  array:'Zwei kurze, ein langer',light:'Die Laterne',coordinates:'Koordinaten',
  night:'Erster Winter',rescue:'Unter den Türmen',key:'Der Startcode',
  power:'Das Küchenlicht',restart:'Neustart',gates:'Die Schleusen',homecoming:'Unser Fenster',
  lanterns:'Die Papierlaternen',sketch:'Die Zeichnung',blueprint:'Der Bauplan',film:'Die Aufnahme',shift:'Nachtschicht',
  danger:'Entdeckt',safe:'Entwarnung',hurt:'Ich bleib bei dir',contact:'Bleib auf dem Kanal',
  countdown:'Dreißig Sekunden',closed:'Zu spät',broken:'Kein Signal',lost:'Bitte melde dich'
};

export function sceneFor(m,signal){
  if(signal===K.CALL_INTEL)return memories[m];
  if(signal===K.CALL_EXIT)return returns[m];
  if(signal===K.CALL_OPEN)return approach[m];
  return signals[signal];
}

// A mission introduction is always available to listen to. Black boxes
// unlock their own recordings even when the journey home went wrong.
export function recordings(m,profile){
  const won=profile.best[m].wins;
  const scene=(id,available=false)=>id&&{id,available:!!(available||profile.heard.has(id)),title:titles[id]};
  return [
    scene(openings[m],true),
    scene(approach[m],won),
    scene(memories[m]),
    scene(returns[m],won),
    m===5&&scene('homecoming',won),
    m===0&&scene('lead',won),
  ].filter(Boolean);
}
export const incidents=['danger','safe','hurt','contact','countdown','closed','broken','lost'];
const urgent=new Set(['countdown','hurt','danger']);
const fleeting=new Set([...urgent,'lead','safe','contact']);

// One voice at a time. The Web Audio transport owns the clock for both the
// samples and their captions. When sound is unavailable the transcript
// continues against the local monotonic clock.
export class Radio {
  constructor(mixer,onCaption,onRecord){
    this.mixer=mixer;
    this.onCaption=onCaption||(()=>{});
    this.onRecord=onRecord||(()=>{});
    this.clear();
  }
  clear(){
    this.stop();
    this.queue=[];
    this.paused=false;
    this.current=null;
    this.result=false;
    this.onCaption(null);
  }
  begin(m){
    this.clear();
    this.mission=m;
    this.enqueue(openings[m]);
  }
  interrupted(){
    const calls=this.current?[{...this.current,start:this.position()},...this.queue]:this.queue;
    return calls.map(({id,start,until,personal})=>({id,start,until,personal}));
  }
  restore(m,calls){
    this.clear();this.mission=m;
    if(!Array.isArray(calls))return;
    for(const cue of calls.slice(0,20)){
      if(!cue||typeof cue.id!=='string'||!Object.hasOwn(dialogue,cue.id))continue;
      const {id,start}=cue,seq=dialogue[id];
      if(!Number.isFinite(start)||start<0||start>=seq.duration)continue;
      const item={id,start,personal:cue.personal===true};
      if(id===openings[m]&&Number.isFinite(cue.until)&&cue.until>start&&cue.until<=seq.duration){
        item.until=cue.until;
        if(m===1)item.shortLine={...seq.lines[2],speech:'Die Heizung ist aus.'};
      }
      this.queue.push(item);
    }
    this.next();
  }
  enqueue(id,start=0){
    if(!dialogue[id]||this.current?.id===id||this.queue.some(call=>call.id===id))return;
    this.onRecord(id);
    this.queue.push({id,start});
    this.next();
  }
  next(){
    if(this.current||!this.queue.length||this.paused)return;
    this.current=this.queue.shift();
    this.play();
  }
  // A fast player can finish a task during the briefing. Cut only in
  // recorded gaps so the personal part of the call still makes sense.
  transition(m,id){
    const cur=this.current;
    const start=openings[m],exit=returns[m],memory=memories[m];
    if(id===exit){
      // Never send the player back to a console after using it.
      this.queue=this.queue.filter(c=>c.id===memory||c.id===start&&c.personal);
    }
    if(!cur)return;
    const now=this.position();
    const lines=dialogue[cur.id].lines;
    const row=lines.find(l=>l.end>now);
    if(id==='gates'){
      // The race has already started. Do not bury it under a memory.
      this.queue=this.queue.filter(c=>c.id===memory);
      if(cur.id===memory&&row)this.queue.unshift({id:memory,start:row.at});
      this.stop();this.current=null;this.onCaption(null);
      this.queue.unshift({id,start:0});this.next();
      return;
    }
    if(cur.id!==start||cur.personal||cur.until)return;
    const tail=n=>({id:start,start:lines[n].at,personal:true});
    if(id==='ridge'&&now<12.15){
      // "Die Heizung ist aus." is followed by 380 ms of room tone.
      cur.until=12.19;
      cur.shortLine={...lines[2],speech:'Die Heizung ist aus.'};
      this.queue.unshift(tail(3));
    }
    if(id==='harborcode'&&now<lines[0].end){
      cur.until=lines[0].end;
      this.queue.unshift(tail(3));
    }
    if(id==='rescue'&&now<lines[0].end){
      cur.until=lines[0].end;
      this.queue.unshift({id,start:0},tail(2));
    }
    this.trim();
  }
  trim(){
    // Web Audio stops on the original phrase boundary, even if a slow
    // renderer delays the JavaScript timer servicing the queue.
    if(this.node&&this.current?.until){
      this.node.src.stop(this.anchor+this.current.until);
    }
  }
  event(e,w){
    const m=w.mission;
    if(e.kind===K.END){
      this.result=true;
      if(e.arg!==K.WON||m===5||!m){
        this.clear();this.result=true;
        this.enqueue(e.arg===K.WON?(m?'homecoming':'coffee'):endings[e.arg]);
      }else{
        const keep=c=>c.id===memories[m]||c.id===returns[m]||c.personal;
        this.queue=this.queue.filter(keep);
        if(this.current&&!keep(this.current))this.advance();
      }
      return;
    }
    if(e.kind!==K.RADIO)return;
    const id=sceneFor(m,e.arg);
    if(!id)return;
    this.onRecord(id);
    if(fleeting.has(id)&&!urgent.has(id)&&this.current)return;
    if(id===approach[m]&&w.done===w.total)return;
    if(!m&&id===returns[m])return;
    if(id===returns[m]||id===approach[m])this.transition(m,id);
    if(urgent.has(id)&&this.current){
      if(id===this.current.id||id==='danger'&&this.current.id==='hurt')return;
      if(this.current.id===returns[m]&&id!=='hurt')return;
      // Retain a discovered personal exchange to finish after the danger.
      if(this.current.id===memories[m]||this.current.id===openings[m]||this.current.personal) {
        const pos=this.position();
        const lines=dialogue[this.current.id].lines;
        const line=lines.find(l=>l.end>=pos);
        if(line)this.queue.unshift({...this.current,start:line.at});
      }
      this.stop();this.current=null;this.onCaption(null);
      this.queue.unshift({id,start:0});
      this.next();return;
    }
    this.enqueue(id);
  }
  archive(id,start=0){
    this.clear();
    this.enqueue(id,start);
  }
  async play(){
    const a=this.mixer,cur=this.current;
    const ticket=this.ticket={};
    const sound=a.ctx&&!a.options.muted&&a.options.speech>0;
    let buffer;
    if(sound) {
      // Captions remain usable if an individual network request fails.
      buffer=await a.obtain('radio/'+cur.id);
      if(this.ticket!==ticket||this.paused)return;
    }
    const c=a.ctx;
    this.sounding=!!(buffer&&c?.state==='running'&&!a.options.muted&&a.options.speech>0);
    cur.unavailable=!!sound&&!buffer;
    this.clock=this.sounding?()=>c.currentTime:()=>performance.now()/1000;
    this.anchor=this.clock()-cur.start;
    if(this.sounding){
      const src=c.createBufferSource(),amp=c.createGain();
      src.buffer=buffer;
      src.connect(amp).connect(a.speech);
      amp.gain.setValueAtTime(0,c.currentTime);
      amp.gain.linearRampToValueAtTime(1,c.currentTime+.012);
      src.start(c.currentTime,Math.min(cur.start,buffer.duration));
      this.node={src,amp};
      this.trim();
    }
    a.update();
    this.tick();
  }
  // A muted start runs on a virtual clock. Reattach the voice at the
  // current syllable when the listener unlocks audio, including on iOS.
  sync(){
    if(!this.active||!this.clock||this.current.unavailable)return;
    const a=this.mixer,ready=a.ctx?.state==='running'&&!a.options.muted&&a.options.speech>0;
    if(ready===this.sounding)return;
    this.current.start=this.position();
    this.stop();
    this.play();
  }
  get active(){return !!this.current&&!this.paused;}
  position(){return this.clock?this.clock()-this.anchor:this.current?.start||0;}
  tick(){
    const cur=this.current;
    if(!cur||this.paused||!this.clock)return;
    const seq=dialogue[cur.id],t=this.position();
    if(t>=(cur.until??seq.duration)){
      this.advance();
      return;
    }
    const line=seq.lines.find(l=>t>=l.at&&t<l.end+.08);
    const caption=line&&line.at===cur.shortLine?.at?cur.shortLine:line;
    this.onCaption(caption||null,cur.id,t);
    this.timer=setTimeout(()=>this.tick(),50);
  }
  stop(){
    this.ticket=null;
    this.clock=null;
    clearTimeout(this.timer);
    if(this.node){
      const {src,amp}=this.node,c=this.mixer.ctx;
      amp.gain.cancelScheduledValues(c.currentTime);
      amp.gain.setTargetAtTime(0,c.currentTime,.009);
      const end=this.current?.until?this.anchor+this.current.until:Infinity;
      src.stop(Math.min(c.currentTime+.05,end));
      this.node=null;
    }
    this.sounding=false;
  }
  advance(){
    this.stop();
    this.current=null;
    this.onCaption(null);
    this.next();
    this.mixer.update();
  }
  pause(value){
    if(value===this.paused)return;
    this.paused=value;
    if(value){
      if(this.current)this.current.start=this.position();
      this.stop();this.onCaption(null);
    }else if(this.current)this.play();
    else this.next();
  }
}
