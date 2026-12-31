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
  event(e,w){
    const m=w.mission;
    if(e.kind===K.END){
      this.result=true;
      if(e.arg!==K.WON||m===5||!m){
        this.clear();this.result=true;
        this.enqueue(e.arg===K.WON?(m?'homecoming':'coffee'):endings[e.arg]);
      }else{
        this.queue=this.queue.filter(c=>c.id===memories[m]||c.id===returns[m]);
        if(this.current&&this.current.id!==returns[m]&&this.current.id!==memories[m])this.advance();
      }
      return;
    }
    if(e.kind!==K.RADIO)return;
    const id=sceneFor(m,e.arg);
    if(!id)return;
    this.onRecord(id);
    if(fleeting.has(id)&&!urgent.has(id)&&this.current)return;
    if(id===approach[m]&&w.done===w.total)return;
    if(id===returns[m]){
      if(!m)return; // The training win immediately follows the last target.
      this.queue=this.queue.filter(c=>c.id===memories[m]);
    }
    if(urgent.has(id)&&this.current){
      if(id===this.current.id||id==='danger'&&this.current.id==='hurt')return;
      if(this.current.id===returns[m]&&id!=='hurt')return;
      // Retain a discovered personal exchange to finish after the danger.
      if(this.current.id===memories[m]) {
        const pos=this.position();
        const lines=dialogue[this.current.id].lines;
        const line=lines.find(l=>l.end>=pos);
        if(line)this.queue.unshift({id:this.current.id,start:line.at});
      }
      this.stop();this.current=null;
      this.queue.unshift({id,start:0});
      this.next();return;
    }
    if(this.current&&(id===returns[m]||id===approach[m])){
      const now=this.position();
      const seq=dialogue[this.current.id];
      const row=seq.lines.find(l=>l.end>now);
      // Finish the current sentence before switching to a new objective.
      if(this.current.id!==memories[m]||id==='gates')this.current.until=row?.end??now+.04;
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
    this.onCaption(line||null,cur.id,t);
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
      src.stop(c.currentTime+.05);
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
