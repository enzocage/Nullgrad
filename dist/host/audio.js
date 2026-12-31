import { t as tr } from './language.js';
import { songs, menuSong } from './menu.js';
import { media } from './media.js';
import { K } from './layout.js';
import { downlink } from './downlink.js';
import { clamp } from '../view/math.js';
import { Radio, openings, music } from './story.js';

const names=['foley','pulse','boots','bolt','arc','surge','servo','fjord','link'];
// Match the uploaded stereo mix (-14.5 LUFS) to the menu reference (-19.9).
// Preserve the original MP3 frames, including the final piano decay.
const menuGain=.92*10**(-5.4/20);
const missionTrack=m=>music[m]||'music/nord';

// A small bank of effects stays in memory. Voices and scores are loaded by
// chapter. A retired track has its buffer released when the crossfade ends.
export class Mixer {
  constructor(options,caption,record) {
    this.options=options;
    this.samples={};
    this.layers={};
    this.pending=new Map();
    this.sources=new Set();
    this.envelopes=new WeakMap();
    this.screen='home';
    this.step=0;
    this.pulse=0;
    this.hidden=false;
    this.radio=new Radio(this,caption,record);
    this.strides=new Int8Array(K.MAX_ACTORS).fill(-1);
    this.menuPaused=false;
    this.positions=new Map();
    this.prepared=new Set();
  }
  unlock(menu=true){
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Context||this.options.muted)return;
    if(!this.ctx){
      try {this.ctx=new Context({latencyHint:'interactive',sampleRate:32000});}
      catch {try {this.ctx=new Context();}catch{return;}}
      const c=this.ctx;
      this.bus=c.createGain();
      this.bus.gain.value=0;
      this.speech=c.createGain();this.speech.connect(this.bus);
      this.effects=c.createGain();this.effects.connect(this.bus);
      const compressor=c.createDynamicsCompressor();
      compressor.threshold.value=-7;compressor.knee.value=9;compressor.ratio.value=8;
      compressor.attack.value=.002;compressor.release.value=.24;
      this.bus.connect(compressor).connect(c.destination);
      this.ready=Promise.all(names.map(name=>this.obtain(name,true)));
      this.layer('wind','fjord');
      if(['play','pause'].includes(this.screen))this.atmosphere(this.mission);
      c.onstatechange=()=>{
        if(!this.hidden)this.radio.sync();
        this.menuChanged?.();
      };
      if(!songs[this.screen])this.selectScore();
      this.update();
    }
    // A cancelled direct navigation may have created the graph with no
    // menu source. Recover on the next gesture, respecting explicit pause.
    if(menu&&songs[this.screen]&&!this.layers.score?.name&&!this.menuPaused)this.selectScore();
    this.radio.sync();
    if(this.ctx.state!=='running'&&!this.hidden)this.ctx.resume().catch(()=>{});
  }
  obtain(name,retain=false){
    if(!this.ctx)return Promise.resolve();
    if(this.samples[name])return Promise.resolve(this.samples[name]);
    let request=this.pending.get(name);
    if(!request){
      request=media('assets/audio/'+name+'.mp3')
        .then(file=>{if(!file.ok)throw Error(tr("Missing recording · ","Aufnahme fehlt · ")+name);return file.arrayBuffer();})
        .then(bytes=>this.ctx.decodeAudioData(bytes))
        .catch(err=>{console.warn(tr("Failed to load audio","Ton konnte nicht geladen werden"),name,err.message);})
        .finally(()=>this.pending.delete(name));
      this.pending.set(name,request);
    }
    if(retain)request.then(buf=>{if(buf)this.samples[name]=buf;});
    return request;
  }
  prefetch(name){
    if(!this.ctx||this.options.muted||this.prepared.has(name))return;
    this.prepared.add(name);
    this.obtain(name).then(buf=>{if(this.prepared.has(name)&&buf)this.samples[name]=buf;});
  }
  release(){
    for(const k of this.prepared)delete this.samples[k];
    this.prepared.clear();
  }
  prepare(m){
    this.release();
    this.mission=m;this.countdown=0;
    this.ending=0;this.urgent=false;this.alarm=false;this.unmooring=false;
    this.step=0;this.strides.fill(-1);
    if(this.options.speech)this.prefetch('radio/'+openings[m]);
    if(this.options.music)this.prefetch(missionTrack(m));
    if(m===2)this.prefetch('port');
    this.prefetch('fan');
    this.linkAge=-1;this.hitAt=0;
  }
  begin(m,resume){
    if(resume){
      const w=resume.world;
      this.urgent=w.deadline>0;
      this.countdown=this.urgent?90-w.deadline:0;
      this.unmooring=w.departure>0&&w.departure<=27;
      this.alarm=w.alarm>0;
      this.radio.restore(m,resume.calls);
    }else this.radio.begin(m);
    this.pulse=0;
    if((m===5||m===11||m===15)&&this.options.music)this.prefetch('music/deadline');
    this.atmosphere(m);
    this.selectScore();
    this.update();
  }
  atmosphere(m){
    this.layer('pier',m===2?'port':null);
    this.layer('rotor',m>=3?'fan':null);
  }
  fade(layer,seconds=.32){
    if(!layer?.src)return;
    const c=this.ctx;
    layer.fader.gain.setTargetAtTime(0,c.currentTime,seconds*.24);
    layer.src.stop(c.currentTime+seconds);
  }
  async layer(slot,name,loop=true,rate=1){
    const c=this.ctx;
    if(!c||this.layers[slot]?.name===name)return;
    const old=this.layers[slot];
    const song=slot==='score'&&menuSong(name);
    // Keep at most one audible menu source while the next file decodes.
    // Leaving for the game, pausing or losing a race retires it immediately.
    if(song&&name===this.carry?.name){
      // A quick Back before the incoming buffer is ready keeps the original
      // source alive. Its clock and analyser never skip or double up.
      this.layers[slot]=this.carry;
      this.carry=null;
      this.menuChanged?.();
      return;
    }
    if(old?.song&&old.src){
      this.positions.set(old.name,this.position(old));
      if(song)this.carry=old;
      else this.fade(old,.28);
    }else this.fade(old,.65);
    if(slot==='score'&&!song)this.retireCarry();
    const layer=this.layers[slot]={name,song};
    if(slot==='score')this.menuChanged?.();
    if(!name)return;
    const buffer=await this.obtain(name);
    // The pending song may have been replaced, paused, or abandoned.
    if(this.layers[slot]!==layer)return;
    if(song)this.retireCarry();
    if(!buffer){
      this.layers[slot]=null;
      if(song)this.menuChanged?.('error');
      return;
    }
    const src=c.createBufferSource(),fader=c.createGain();
    src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate;
    fader.gain.value=0;
    if(song&&c.createAnalyser){
      // Listen only to the soundtrack. Wind, UI clicks and radio traffic
      // are on separate branches and never animate the display.
      const meter=layer.meter=c.createAnalyser();
      meter.fftSize=2048;meter.minDecibels=-87;meter.maxDecibels=-20;
      meter.smoothingTimeConstant=.65;
      src.connect(meter).connect(fader);
    }else if(slot==='rotor'||slot==='scout'){
      let node=src;
      if(c.createBiquadFilter){
        const filter=layer.filter=c.createBiquadFilter();
        filter.type='lowpass';filter.frequency.value=3100;filter.Q.value=.15;
        node=node.connect(filter);
      }
      if(c.createStereoPanner){
        layer.stereo=c.createStereoPanner();
        node=node.connect(layer.stereo);
      }
      node.connect(fader);
    }else src.connect(fader);
    fader.connect(slot==='rotor'||slot==='scout'?this.effects:this.bus);
    layer.fader=fader;layer.src=src;
    src.onended=()=>{
      layer.meter?.disconnect();
      fader.disconnect();
      if(this.layers[slot]===layer){
        this.layers[slot]=null;
        if(name==='music/homecoming'&&(this.ending===K.WON||this.screen==='film'))this.layer('score','music/nord');
      }
    };
    const elapsed=song?(this.positions.get(name)||0)%buffer.duration:name==='music/deadline'?this.countdown||0:name==='music/homecoming'?this.filmOffset||0:0;
    layer.began=c.currentTime-elapsed;
    src.start(c.currentTime,Math.min(elapsed,buffer.duration));
    this.update();
    if(song)this.menuChanged?.();
  }
  position(layer){
    return Math.max(0,this.ctx.currentTime-layer.began)%layer.src.buffer.duration;
  }
  retireCarry(){
    if(!this.carry)return;
    const prev=this.carry;
    this.positions.set(prev.name,this.position(prev));
    this.fade(prev,this.layers.score?.song?.82:.28);
    this.carry=null;
  }
  menuTime(){
    const a=this.layers.score;
    const file=songs[this.screen]?.file;
    if(!file||a?.name!==file||!a.src)return this.positions.get(file)||0;
    return this.position(a);
  }
  get menuPlaying(){
    return !!this.layers.score?.song&&!this.menuPaused&&!this.options.muted&&
      !!this.options.volume&&!!this.options.music&&!!this.ctx&&this.ctx.state==='running'&&!this.hidden;
  }
  toggleMenu(){
    if(!songs[this.screen])return;
    const o=this.options;
    if(this.menuPlaying)this.menuPaused=true;
    else{
      this.menuPaused=false;
      o.muted=false;
      if(!o.volume)o.volume=82;
      if(!o.music)o.music=44;
      this.unlock();
    }
    this.selectScore();
    this.update();
    this.menuChanged?.();
  }
  selectScore(){
    if(!this.ctx)return;
    let track=this.menuPaused||this.options.muted||!this.options.volume?null:songs[this.screen]?.file;
    if(this.screen==='play'||this.screen==='pause'){
      track=this.urgent?'music/deadline':(this.alarm||this.unmooring)?'music/chase':missionTrack(this.mission);
    } else if(this.screen==='result'){
      track=this.ending===K.WON?this.mission===5?'music/homecoming':'music/nord':'theme';
    } else if(this.screen==='archive')track=missionTrack(this.archiveNo);
    if(this.screen==='film')track=this.filmPaused?null:'music/homecoming';
    if(this.options.music===0||this.screen==='loading'||this.urgent&&this.screen==='pause')track=null;
    this.layer('score',track,!['music/homecoming','music/deadline'].includes(track));
  }
  update(){
    if(!this.ctx)return;
    const o=this.options;
    const mix=(node,v,time)=>node?.gain.setTargetAtTime(v,this.ctx.currentTime,time);
    const playing=this.screen==='play',paused=this.screen==='pause';
    const speaking=this.radio.sounding&&o.speech>0;
    const duck=speaking?.52:1;
    const score=this.layers.score;
    const base=score?.song?menuGain:score?.name==='music/homecoming'?1.27:score?.name==='music/chase'?.81:playing?1:.92;
    mix(this.bus,o.muted||this.hidden?0:(o.volume/100)**1.35,.035);
    mix(this.speech,o.speech*.0114,.035);
    mix(this.effects,speaking?.63:.94,.043);
    mix(score?.fader,o.music*.01*(paused?.13:base)*duck,speaking?.094:.36);
    mix(this.layers.wind?.fader,playing?.27*duck:paused?.055:.035,.23);
    mix(this.layers.pier?.fader,playing?.31*duck:0,.14);
    if(!playing){
      mix(this.layers.rotor?.fader,0,.06);
      mix(this.layers.scout?.fader,0,.06);
    }
  }
  holdFilm(value){
    this.filmPaused=value;
    this.radio.pause(value);
    const score=this.layers.score;
    if(value&&score?.name==='music/homecoming'&&score.src){
      this.filmOffset=Math.max(0,this.ctx.currentTime-score.began);
    }
    this.selectScore();
    this.update();
  }
  show(screen){
    if(screen==='film'||screen==='loading'){
      this.filmPaused=false;this.filmOffset=0;
    }
    if(screen!=='play'&&this.screen==='play'&&!['result','film'].includes(screen)){
      for(const src of this.sources)this.fadeOut(src);
    }
    if(screen==='pause'||screen==='play')this.radio.pause(screen==='pause');
    else if(screen!=='result'&&screen!=='film'){
      this.radio.clear();this.release();
    }
    if(!['play','pause'].includes(screen)){
      this.layer('pier',null);this.layer('rotor',null);this.layer('scout',null);
    }
    this.screen=screen;
    this.pulse=0;
    this.selectScore();
    if(screen==='loading')this.positions.clear();
    this.update();
  }
  visibility(hidden){
    if(hidden===this.hidden)return;
    this.hidden=hidden;
    if(hidden){
      this.restoreTape=this.radio.active&&['archive','result','film'].includes(this.screen);
      if(this.restoreTape)this.radio.pause(true);
    }else if(this.restoreTape){
      this.restoreTape=false;
      this.radio.pause(false);
    }
    if(!this.ctx)return;
    this.update();
    if(hidden)this.ctx.suspend().catch(()=>{});
    else if(!this.options.muted)this.ctx.resume().catch(()=>{});
  }
  play(name,gain=1,rate=1,pan=0,offset=0,length=Infinity,delay=0,lowpass=0) {
    const buffer=this.samples[name],c=this.ctx;
    if(!c||!buffer||this.options.muted||this.hidden||gain<.003||this.sources.size>=36)return;
    const src=c.createBufferSource(),amp=c.createGain();
    src.buffer=buffer;
    src.playbackRate.value=rate;
    const dur=Math.min(length,buffer.duration-offset);
    if(dur<=0)return;
    const start=c.currentTime+delay,end=start+dur/rate;
    amp.gain.value=0;
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(gain,start+.003);
    amp.gain.setValueAtTime(gain,Math.max(start+.004,end-.032));
    amp.gain.linearRampToValueAtTime(0,end);
    let node=src;
    if(lowpass) {
      const fx=c.createBiquadFilter(); fx.type='lowpass'; fx.frequency.value=lowpass; fx.Q.value=.15;
      node=node.connect(fx);
    }
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner(); p.pan.value=clamp(pan,-1,1);
      node=node.connect(p);
    }
    node.connect(amp).connect(this.effects);
    this.envelopes.set(src,amp.gain);
    this.sources.add(src);
    src.onended=()=>{this.sources.delete(src);amp.disconnect();};
    src.start(start,offset,dur);
  }
  cue(id,volume=.58,rate=1,pan=0,delay=0) {
    this.play('foley',volume*1.35,rate,pan,id*1.5,1.49,delay);
  }
  playFlight(t,kind,impact){
    this.endFlight();
    const before=new Set(this.sources);
    const start=(name,at,gain,rate,pan,offset,length,low=0)=>{
      const spent=Math.max(0,t-at)*rate;
      if(spent<length)this.play(name,gain,rate,pan,offset+spent,length-spent,Math.max(0,at-t),low);
    };
    start('pulse',0,.57,.56,-.39,.015,1.66,4800);
    start('servo',.45,.32,.72,.24,.14,1.74,3400);
    start('arc',.25,.24,.81,-.19,.14,1.94);
    start('arc',impact,.69,.66,.08,.063,1.6);
    if(kind===K.DISK)start('foley',impact,.86,.83,0,7.5,1.49);
    else{
      start('surge',impact,.58,.82,0,0,2.14);
      start('servo',impact+.48,.53,.6,-.12,.1,1.06);
    }
    this.filmSounds=[...this.sources].filter(s=>!before.has(s));
  }
  fadeOut(src){
    if(!this.sources.delete(src))return;
    const gain=this.envelopes.get(src),now=this.ctx.currentTime;
    // A scheduled pulse may still be in the future when the user seeks.
    const value=gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(value,now);
    gain.linearRampToValueAtTime(0,now+.017);
    src.stop(now+.018);
  }
  endFlight(){
    for(const src of this.filmSounds||[])this.fadeOut(src);
    this.filmSounds=null;
  }
  flightAudio(w){
    const o=w.ops,active=o?.lens===2;
    if(active!==!!this.layers.scout?.name)this.layer('scout',active?'fan':null,true,.83);
    if(!(o?.lens>1))return;
    const a=o.air,radio=downlink(a);
    if(a.contact>.3&&this.hitAt<=w.time){
      this.play('link',.39,.68,0,0,.34);
      this.hitAt=w.time+.55;
    }
    if(radio.burst>.06&&this.linkAge!==radio.age){
      this.linkAge=radio.age;
      this.play('link',.11+.30*radio.burst,.89+radio.burst*.3,0,
        radio.age%2?2.16:2.9,.13+.4*radio.burst);
    }
    const l=this.layers.scout;
    if(!active||!l?.src||w.time<(l.next||0))return;
    const v=a.velocity,load=clamp(Math.hypot(v.x,v.z)/12.8);
    const lift=v.y/10,turn=clamp(Math.abs(a.pan)*.26);
    const spool=clamp(a.elapsed/.58);
    const now=this.ctx.currentTime;
    const rpm=.80+spool*.31+load*.155+lift*.196+turn*.026;
    l.src.playbackRate.setTargetAtTime(rpm,now,.095);
    l.fader.gain.setTargetAtTime((.198+.068*load+.054*lift)*spool*(1-radio.power*.59),now,.076);
    l.filter?.frequency.setTargetAtTime(1750+load*1100+lift*530,now,.104);
    l.stereo?.pan.setTargetAtTime(clamp(-a.roll*2.9,-.24,.24),now,.12);
    l.next=w.time+.046;
  }
  pulseAt(w){
    if(!this.ctx)return;
    const p=w.player;
    if(w.time>=this.pulse){
      const fear=1-p.hp/100;
      if(p.steady||fear>.64){
        this.cue(12,.21+fear*.52,1+fear*.19);
        this.pulse=w.time+1.02-fear*.40;
      }
    }
    if(w.deadline>0)this.countdown=90-w.deadline;
    const rush=w.departure>0&&w.departure<=27||w.field.pair>0||w.tactics.sweep>0;
    if(rush!==this.unmooring){this.unmooring=rush;this.selectScore();}
    this.flightAudio(w);
    const rotor=this.layers.rotor;
    let hum=0,stereo=0,rpm=1,cutoff=1900;
    for(let i=0;i<w.actor_count;i++){
      const a=w.actors[i];
      if(w.ops?.systems[i].dormant||w.ops?.systems[i].disrupted>0)continue;
      if(a.hp<=0&&!(a.kind===K.GUIDE_BOT&&a.progress>=1))continue;
      const drone=a.kind===K.DRONE||a.kind===K.GUIDE_BOT;
      if(!drone&&a.draw<=.42)continue;
      const stride=a.stride<Math.PI?0:1;
      const prev=this.strides[i];
      this.strides[i]=stride;
      if(!drone&&(prev<0||stride===prev))continue;
      const dx=a.pos.x-p.pos.x,dz=a.pos.z-p.pos.z;
      const distance=Math.hypot(dx,dz,a.pos.y-p.pos.y);
      if(distance>(drone?75:24))continue;
      const pan=(Math.cos(p.yaw)*dx+Math.sin(p.yaw)*dz)/Math.max(1,distance);
      if(drone){
        const level=(a.kind===K.DRONE?.52:.25)*(a.visible?1:.61)*(1-distance/75)/(1+.0024*distance*distance);
        if(level>hum){
          const v=w.ops?.motors?.[i];
          const radial=v?(dx*v.x+dz*v.z+(a.pos.y-p.pos.y)*v.y)/Math.max(1,distance):0;
          const throttle=v?Math.hypot(v.x,v.z)*.011+v.y*.017:0;
          rpm=(a.kind===K.DRONE?.91+throttle:1.27)*343/(343+radial);
          cutoff=(a.visible?5100:1900)/(1+distance*.022);
          hum=level;stereo=pan;
        }
      }else{
        const gain=(1-distance/24)**2*a.draw*.61;
        this.play('servo',gain,(a.kind===K.WARDEN?.82:1.04)+stride*.066,pan,[0,1.76,3.54][(i+stride)%3],.65);
      }
    }
    if(rotor?.src&&w.time>(rotor.next||0)){
      rotor.fader.gain.setTargetAtTime(hum,this.ctx.currentTime,.11);
      rotor.stereo?.pan.setTargetAtTime(stereo,this.ctx.currentTime,.12);
      rotor.src.playbackRate.setTargetAtTime(rpm,this.ctx.currentTime,.112);
      rotor.filter?.frequency.setTargetAtTime(cutoff,this.ctx.currentTime,.126);
      rotor.next=w.time+.077;
    }
  }
  event(e,w) {
    if(e.kind===K.RADIO||e.kind===K.END)this.radio.event(e,w);
    if(e.kind===K.RADIO){
      if(e.arg===K.CALL_EXIT&&w.deadline>0){
        this.countdown=90-w.deadline;
        this.urgent=true;this.selectScore();
        if(w.mission!==5)return;
        if(this.options.music)this.prefetch('music/homecoming');
        if(this.options.speech)this.prefetch('radio/homecoming');
      }
      return;
    }
    if(e.kind===K.END)this.ending=e.arg;
    if(e.kind===K.SPOTTED||e.kind===K.CLEAR){
      this.alarm=e.kind===K.SPOTTED;this.selectScore();
    }
    if(!this.ctx||this.options.muted)return;
    const p=w.player;
    const dx=e.pos.x-p.pos.x,dz=e.pos.z-p.pos.z;
    const dist=Math.hypot(dx,dz);
    const pan=(Math.cos(p.yaw)*dx+Math.sin(p.yaw)*dz)/Math.max(dist,1)*.84;
    const volume=1/(1+dist*.017);
    const k=e.arg,variation=.953+Math.random()*.086;
    switch(e.kind) {
      case K.SHOT:{
        const quiet=k===1||k===3;
        this.play('pulse',quiet?.56:.91,variation*[.76,.94,1.08,1.35][k],0,0,1.6,0,quiet?3920:0);
        this.cue(6,k===0?.73:k===2?.41:.25,k===0?.71:1.03);
        this.play('arc',.26,1.22,0,1.23,.29);
        if(!quiet)this.play('pulse',.18,.74,pan*.5,0,.85,.155,1680);
        break;
      }
      case K.RACK:this.play('bolt',.73,variation,.21,0,.48);break;
      case K.RELOAD_BEGIN:
        this.cue(15,.48,.74);
        this.play('bolt',.84,1.5/e.value,.27,1.02,1.46,.06);
        this.play('bolt',.76,variation,.12,0,.55,e.value-.49);
        break;
      case K.ACTION:this.cue(0,.29);break;
      case K.EMPTY:this.play('bolt',.56,1.2,.15,1.21,.2);break;
      case K.HIT:
        this.cue(6,.57,variation,pan*.5);
        if(k!==K.DISK)this.play('arc',.42+.37*volume,.91*variation,pan,.063,1.54,dist/612);
        else this.cue(5,.54,variation,pan,dist/560);
        break;
      case K.POWER_DOWN:
        if([K.PATROL,K.SENTRY,K.DIRECTOR,K.WARDEN].includes(k)){
          this.play('surge',.30+volume*.29,.97*variation,pan,0,3.78,dist/606);
          this.play('servo',.44*volume,.68,pan,0,.85,.44+dist/606);
        }
        break;
      case K.RICOCHET:this.cue(k?17:4,volume*.75,variation*.78,pan,dist/490);break;
      case K.SURGE:
        this.play('surge',.51+volume*.39,.79*variation,pan,0,Infinity,dist/520);
        this.cue(7,volume*.63,variation,pan);
        this.play('arc',.74,.72,pan,.09,2.52,dist/520);
        break;
      case K.IMPACT:
        this.play('surge',.26+volume*.29,1.32*variation,pan,0,2.68,dist/549);
        this.cue(5,.29,.82,pan);
        break;
      case K.INCOMING:
        this.play('pulse',.67*volume,variation*(k===K.SENTRY?1.28:1.74),pan,0,1.13,dist/453,5470);
        break;
      case K.DISCHARGE:
        this.play('arc',.62*volume,variation*1.14,pan,1.23,.49);
        if(dist<8)this.cue(16,.34,variation,-pan);
        break;
      case K.WOUND:
        this.cue(9,.88,variation,pan);
        this.play('arc',.56,1.4*variation,pan*.65,.12,.63);
        break;
      case K.CONTACT_START:if(k===K.GUIDE_BOT)this.cue(18,.47,.88);else this.cue(0,.35);break;
      case K.UNMOOR:this.cue(8,.46,.58,-.16,.54);break;
      case K.SYSTEM_ON:
        if(k===5||k===11){
          this.play('surge',.42,.78,0,0,2.3,.28);
          this.cue(2,.29,.88,-.35,.96);
          this.cue(2,.29,1.08,.35,1.4);
        } else if(k===3){
          this.play('servo',.47,.65,0,1.76,1.35,.3);
        } else if(k===2)this.cue(1,.45,.82,.16,.51);
        break;
      case K.HEARD:this.cue(8,.32,1.66,pan);break;
      case K.TOWER_LOCK:this.cue(8,.5,1.24,pan);break;
      case K.PROTECTED:this.cue(3,.51,.73,pan);break;
      case K.VAULT:this.cue(8,.43,1.12,pan,.17);break;
      case K.IDENTIFIED:this.cue(2,.44,k===2?1.31:.96,pan,.16);break;
      case K.UPLINK:this.cue(8,.37,1.42,pan);this.cue(8,.34,1.46,pan,.27);break;
      case K.SWEEP:this.cue(8,.61,.72);break;
      case K.AUXILIARY:this.cue(k===3?2:8,.48,k===1?.93:1.19);break;
      case K.JAMMED:this.play('arc',.34,.78,0,.92,.72);this.cue(2,.52,.78,0,.12);break;
      case K.LOW_POWER:this.cue(3,.52,.58);break;
      case K.ISOLATED:this.cue(2,.51,.73,0,.2);break;
      case K.INTERRUPT:this.cue(2,.48,1.11);break;
      case K.SPOTTED:this.cue(8,.72);break;
      case K.CLEAR:this.cue(2,.46,.74);break;
      case K.MARKED:this.cue(2,.33,1.18);break;
      case K.PICKUP:this.cue(1,.50);break;
      case K.OBJECTIVE:this.cue(10,.62,1,0,.08);break;
      case K.DISTRACT:this.cue(11,.66,variation,pan,.15);break;
      case K.TOGGLE:
        if(k===4||k===5){
          this.linkAge=-1;
          if(k===4)this.play('link',.62,1,.08,0,.716);
          this.play('link',.48,k===4?1:1.22,0,.72,.57,k===4?.077:0);
        }else this.cue(k===2?2:3,.38,k===0?.81:1);
        break;
      case K.ABORT_VIEW:
        if(k||e.value>1)this.play('link',k?.66:.36,k?.82:1.15,0,1.3,.793);
        else this.cue(3,.24,.89);
        if(e.value===2){
          this.layers.scout?.src?.playbackRate.setTargetAtTime(.57,this.ctx.currentTime,.19);
          this.play('link',.32,.82,-.10,.046,.33,.15);
        }
        break;
      case K.GEAR:this.cue(15,.60,variation);break;
      case K.END:this.cue(k===K.WON?13:14,.70,1,0,.22);break;
      case K.FOOT:{
        const offset=[.65,1.44,2.24,3.10,3.89,4.69,5.5][this.step++%7];
        this.play('boots',.20+clamp(e.value/7)*.64,variation*(.89+e.value*.032),k?.18:-.18,offset,.55);
        break;
      }
    }
  }
}
