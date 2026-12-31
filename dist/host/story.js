import { t } from './language.js';
import { K } from './layout.js';
import { dialogue } from './dialogue.js';

const reserve=['pair','quiet','vault','tower','orbit','last','mirror','sluice','floe','channel'];
export const openings=['check','kaldvik','harbor','array','night','power',...reserve];
export const music=['theme','music/kaldvik','music/harbor','music/array','music/night','music/power',
  ...reserve.map((_,i)=>i<3?'music/current':i<6?'music/horizon':'music/tide')];
export const returns=['coffee','ridge','harborcode','coordinates','key','gates',...reserve.map(id=>id+'out')];
export const approach=[null,null,null,'light','rescue','restart',...reserve.map(id=>id+'key')];
export const memories=[null,'lanterns','sketch','blueprint','film','shift',...reserve.map(id=>id+'box')];
const signals={
  [K.CALL_NEAR]:'contact',[K.CALL_TIMER]:'countdown',[K.CALL_HURT]:'hurt',
  [K.CALL_LEAD]:'lead',[K.CALL_DANGER]:'danger',[K.CALL_SAFE]:'safe'
};
export const endings={ [K.LINK_LOST]:'broken',[K.DEAD]:'lost',[K.EXPIRED]:'closed',[K.DEPARTED]:'departed',[K.SYNC_LOST]:'reset' };
const labels={
  pair:['Reserve link','Reservenetz'],pairkey:['Two halves','Zwei Hälften'],
  pairbox:['Incident log','Ereignisprotokoll'],pairout:['Listening station','Horchstation'],
  quiet:['Listening grid','Horchfeld'],quietkey:['First recording','Erste Aufnahme'],
  quietbox:['Tracks','Spuren'],quietout:['Archive located','Archiv geortet'],
  vault:['Twelve seconds','Zwölf Sekunden'],vaultkey:['Reset stopped','Reset gestoppt'],
  vaultbox:['Launch records','Startdaten'],vaultout:['Flight plan','Flugplan'],
  tower:['The glint','Lichtreflex'],towerkey:['One left','Letzte Wache'],
  towerbox:['Tracking log','Ortungsdaten'],towerout:['Northeast pass','Nordostpass'],
  orbit:['Dual shield','Doppelschild'],orbitkey:['Clear skies','Luftraum frei'],
  orbitbox:['Reactivation','Reaktivierung'],orbitout:['Backup signal','Reservesignal'],
  last:['Protected core','Geschützter Kern'],lastkey:['Spillway','Stauwehr'],
  lastbox:['Receiver only','Nur Empfang'],lastout:['All sectors clear','Sektoren frei'],
  mirror:['Two codes','Zwei Codes'],mirrorkey:['First half','Erste Hälfte'],
  mirrorbox:['Service log','Wartungsbuch'],mirrorout:['Backflow','Rückstrom'],
  sluice:['Pressure line','Druckleitung'],sluicekey:['Controller released','Steuerung frei'],
  sluicebox:['Unknown patrol','Fremde Streife'],sluiceout:['Pumps stable','Pumpen stabil'],
  floe:['Mine belt','Minengürtel'],floekey:['Under the gate','Unter dem Tor'],
  floebox:['Registry','Werftliste'],floeout:['Underway','In Fahrt'],
  channel:['Last lock','Letzte Schleuse'],channelkey:['High tide','Flutwarnung'],
  channelbox:['Harbor radar','Hafenradar'],channelout:['Clear passage','Freie Fahrt'],
  reset:['Archive reset','Archiv gelöscht'],
  check:["Radio check","Funkprobe"],
  lead:["Moving plates","Vorhalt"],
  coffee:["Range clear","Freigabe"],
  kaldvik:["04:17 UTC","04:17 UTC"],
  ridge:["Open channel","Offener Kanal"],
  harbor:["Backup clock","Ersatzuhr"],
  harborcode:["The intercept","Abgefangen"],
  array:["Double pulse","Doppelimpuls"],
  light:["Signal clear","Empfang frei"],
  coordinates:["Factory override","Werkscode"],
  night:["Turquoise lights","Türkise Lichter"],
  rescue:["Link up","Verbindung"],
  key:["Clock location","Standort der Uhr"],
  power:["The last order","Der letzte Befehl"],
  restart:["Transmit","Übertragung"],
  gates:["East pass","Ostpass"],
  homecoming:["Going dark","Funkstille"],
  lanterns:["One second","Eine Sekunde"],
  sketch:["Cargo manifest","Frachtliste"],
  blueprint:["Service log","Wartungslog"],
  film:["Flight path","Flugroute"],
  shift:["Signal delay","Signallaufzeit"],
  danger:["Target lock","Ziel erfasst"],
  safe:["Contact lost","Kontakt verloren"],
  hurt:["Critical hit","Kritischer Treffer"],
  contact:["Position check","Standortmeldung"],
  countdown:["Thirty seconds","Dreißig Sekunden"],
  closed:["Gates sealed","Abgeriegelt"],
  broken:["Override lost","Code verloren"],
  lost:["Agent down","Agent gefallen"],
  departed:["Out of range","Außer Reichweite"],
};
export const titleFor=id=>t(...labels[id]);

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
  const scene=(id,available=false)=>id&&{id,available:!!(available||profile.heard.has(id)),title:titleFor(id)};
  return [
    scene(openings[m],true),
    scene(approach[m],won),
    scene(memories[m]),
    scene(returns[m],won),
    m===5&&scene('homecoming',won),
    m===0&&scene('lead',won),
  ].filter(Boolean);
}
export const incidents=['danger','safe','hurt','contact','countdown','closed','broken','lost','departed','reset'];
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
    return calls.map(({id,start,until})=>({id,start,until,edition:2}));
  }
  restore(m,calls){
    this.clear();this.mission=m;
    if(!Array.isArray(calls))return;
    for(const cue of calls.slice(0,20)){
      if(!cue||typeof cue.id!=='string'||!Object.hasOwn(dialogue,cue.id))continue;
      const {id}=cue,seq=dialogue[id];
      if(!Number.isFinite(cue.start)||cue.start<0)continue;
      // Old recordings have different lengths and line boundaries.
      const start=cue.edition===2?cue.start:0;
      if(start>=seq.duration)continue;
      const item={id,start};
      if(cue.edition===2&&cue.until>start&&seq.lines.some(l=>l.end===cue.until)){
        item.until=cue.until;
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
  // Finishing an objective can overtake a briefing. Finish the current
  // sentence, then move to the new order. Never replay a stale objective.
  transition(m,id){
    const cur=this.current,exit=id===returns[m],intel=memories[m];
    this.queue=this.queue.filter(c=>c.id!==openings[m]&&(!exit||c.id!==approach[m]));
    if(!cur)return;
    const now=this.position();
    const lines=dialogue[cur.id].lines;
    const row=lines.find(l=>l.end>now);
    if(id==='gates'||id==='lastout'){
      // The extraction clock has already started.
      this.queue=this.queue.filter(c=>c.id===intel);
      if(cur.id===intel&&row)this.queue.unshift({id:intel,start:row.at});
      this.stop();this.current=null;this.onCaption(null);
      this.queue.unshift({id,start:0});this.next();
      return;
    }
    if(cur.id!==openings[m]&&cur.id!==approach[m])return;
    if(!row||row.at>now){this.advance();return;}
    // Preserve the cause of the worldwide takeover even on a fast run.
    const last=cur.id==='kaldvik'&&now<lines[2].end?lines[2]:row;
    cur.until=Math.min(cur.until??Infinity,last.end);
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
        const keep=c=>c.id===memories[m]||c.id===returns[m];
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
    if(id===returns[m]||id===approach[m]){
      this.transition(m,id);
      if(this.current?.id===id)return;
    }
    if(urgent.has(id)&&this.current){
      if(id===this.current.id||id==='danger'&&this.current.id==='hurt')return;
      if(this.current.id===returns[m]&&id!=='hurt')return;
      // Retain discovered intelligence to finish after the danger.
      if(this.current.id===memories[m]||this.current.id===openings[m]) {
        const pos=this.position();
        const lines=dialogue[this.current.id].lines;
        const line=lines.find(l=>l.end>=pos&&l.at<(this.current.until??Infinity));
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
    const line=seq.lines.find(l=>t>=l.at&&t<l.end);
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
