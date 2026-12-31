import {missionCue,markerName,priority,stageLabel,linkTarget,located,searchArea,searchTitle} from './objectives.js';
import { commands, prompt, payloadName } from './gear.js';
import { t as tr } from '../host/language.js';
import { K } from '../host/layout.js';
import { clamp, TAU } from '../view/math.js';
import { chapters, guns, clock, pad, isUse, sensor, targetName, fieldOrder } from './content.js';
import { markerColor } from './map.js';
import { drawLens, drawCompass, sightRow } from './optics.js';
import { binoculars, eyepieces, glassLimit, videoOverlay } from './survey.js';
import { icon as icon } from './icons.js';

const amber='#ff773b',ice='#d6e5ec',mint='#6bffcf',red='#ff5a47';
const shadow='#081520';
const text=(el,v)=>{v=String(v);if(el.textContent!==v)el.textContent=v;};
const fill=(el,v)=>{
  const amount=Math.round(v*100);
  if(el.current!==amount){el.current=amount;el.style.setProperty('--fill',amount+'%');}
};
function line(c,x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
const markup=()=>`
  <button class="map-hotspot" data-press="map" aria-label="${tr("Map and pause","Karte und Pause")}">
    ${icon('pause')}<span><strong><span id="zone"></span><b id="count"></b></strong><small id="cue"></small></span>
  </button>
  <div class="devices">
    <button data-press="HEAT" aria-label="${tr("Toggle thermal vision","Wärmebild umschalten")}">
      <span class="charge">${tr("Thermal","Wärme")}<i id="battery"></i></span>${icon('heat')}
    </button>
    <button data-press="DECOY" aria-label="${tr("Deploy decoy","Ablenkung einsetzen")}">
      <span>Echo</span><strong id="echo"></strong>${icon('radio')}
    </button>
    <button id="jam" data-press="JAM" aria-label="${tr('Jam CROWN Link for 6 seconds','CROWN Link 6 Sekunden stören')}" hidden>
      <span>${tr('Jam','Stören')}</span><strong id="power"></strong>${icon('jam')}
    </button>
  </div>
  <div class="field-kit">
    <button id="kit" data-press="kit" aria-label="${tr('Field kit','Feldset')}" aria-expanded="false">${icon('briefcase')} Kit</button>
    <button id="use" data-press="USE" hidden></button>
  </div>
  <div id="drawer" data-press="drawer" hidden></div>
  <div class="vitals">
    <div class="network" id="network" hidden>${icon('radio')}<span id="link"></span><i id="trace"></i></div>
    <div class="stealth">${icon('eye')}<span id="alert"></span><span id="visibility"></span><span id="steps"></span></div>
    <div class="topline">${icon('cross')}<strong id="hp"></strong><i class="health"></i></div>
  </div>
  <div class="altitude">
    <button data-press="ASCEND" aria-label="${tr('Ascend','Steigen')}"><i></i><kbd>E</kbd></button>
    <button data-press="DESCEND" aria-label="${tr('Descend','Sinken')}"><i></i><kbd>C</kbd></button>
  </div>
  <div class="weapon">
    <button class="switch-gun" data-press="SWAP" aria-label="${tr("Switch weapons","Waffe wechseln")}"><strong id="rifle"></strong>${icon('switch')}</button>
    <button class="reload" data-press="RELOAD" aria-label="${tr("Reload","Nachladen")}"><span id="ammo"></span>
      <span class="slash">/</span><strong id="reserve"></strong></button>
    <div class="magazine"></div><div class="cooldown"></div>
  </div>`;

const stance=p=>p.crouching===2?tr('Prone','Liegend'):p.crouching?tr('Crouched','Geduckt'):tr('Standing','Stehend');

export class Hud {
  constructor(input,options) {
    this.input=input;this.options=options;
    const root=document.getElementById('readouts');
    this.root=root;
    this.localize();
    root.addEventListener('click',e=>{
      const key=e.target.closest('button')?.dataset.press;
      if(key==='ASCEND'||key==='DESCEND'){
        // Pointer holds are sampled directly. Keyboard and assistive
        // clicks with no pointer still make one trim adjustment.
        if(e.detail===0)input.hud(key);
        return;
      }
      if(key==='kit'){
        const open=this.el.drawer.hidden;
        this.el.drawer.hidden=!open;
        this.el.kit.setAttribute('aria-expanded',String(open));
        this.commandID='';
        return;
      }
      this.el.drawer.hidden=true;
      this.el.kit.setAttribute('aria-expanded','false');
      if(key)input.hud(key);
    });
    this.canvas=document.getElementById('optics');
    this.c=this.canvas.getContext('2d',{alpha:true});
    this.markers=[];
    this.cache={};
  }
  localize(w){
    this.root.innerHTML=markup();
    this.el={};
    for(const node of this.root.querySelectorAll('[id]'))this.el[node.id]=node;
    for(const k of ['topline','health','stealth','magazine','cooldown'])this.el[k]=this.root.querySelector('.'+k);
    this.lastScope=this.lastVisor=undefined;
    if(w)this.reset(w);
  }
  reset(w){
    this.el.drawer.hidden=true;
    this.el.kit.setAttribute('aria-expanded','false');
    this.message='';
    this.until=0;
    this.markers.length=0;
    this.flash=0;
    this.hideHint=false;
    this.prevGun=-1;
    this.el.trace.innerHTML='<b></b>'.repeat(K.TRACE_LIMIT);
    this.trace=-1;
    this.exit=false;
    text(this.el.zone,chapters[w.mission].name);
    text(this.el.cue,chapters[w.mission].cue);
    this.read(w);
  }
  // Radio checks the current line every 50 ms. Read the DOM only on a
  // new line or rotation, never in the per-frame rendering path.
  measureCaption(el,force=false){
    const tag=el?.lastElementChild;
    if(!force&&tag===this.caption)return;
    this.caption=tag;
    this.captionTop=tag?el.getBoundingClientRect().top:undefined;
  }
  resize(width,height) {
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2950000/(width*height)));
    const canvas=this.canvas;
    this.width=width;this.height=height;
    this.measureCaption(document.getElementById('caption'),true);
    this.cx=width*.5;this.cy=height*.5;
    this.portrait=height>width;
    this.small=height<=570||width<=760;
    this.scale=clamp(Math.min(width,height)/740,.78,1.66);
    this.font=Math.round(clamp(Math.min(width,height)*.016,10,19));
    this.dpr=dpr;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    this.c.setTransform(dpr,0,0,dpr,0,0);
    this.cache={};
  }
  notify(w,message,color=ice,seconds=1.96,priority=1) {
    if(this.until>w.time&&this.priority>priority)return;
    this.message=message;this.color=color;this.until=w.time+seconds;this.priority=priority;
  }
  event(e,w) {
    const arg=e.arg;
    switch(e.kind){
      case K.AREA_CLEAR:this.notify(w,stageLabel(w),mint,3.8,4);break;
      case K.TARGET_LOCK:this.notify(w,markerName(w,arg-1),mint,2.4,4);break;
      case K.DECOY_HIT:this.notify(w,tr('Decoy hit · carrier escaping','Attrappe · Träger flieht'),red,4.6,6);break;
      case K.CHECKPOINT:this.notify(w,tr('Checkpoint · ','Gesichert · ')+arg+'/'+w.total,mint,2.4,4);break;
      case K.RELOCATED:this.notify(w,tr('Transfer complete','Transfer erfolgt'),mint);break;
      case K.BOUNTY:this.notify(w,arg?tr('Bounty secured · +750','Prämie · +750'):tr('Bounty · interceptor','Prämie · Abfangbot'),mint,3.1,4);break;
      case K.REINFORCE:if(!arg)this.notify(w,tr('Backup deployed','Verstärkung vor Ort'),red,3.7,4);break;
      case K.POWER_CUT:this.notify(w,tr('Grid off · defenses dark','Strom aus · Abwehr aus'),mint,3.1,4);break;
      case K.TIDE_ALERT:this.notify(w,arg===2?tr('Freezing water · get out','Eiswasser · Land suchen'):tr('Coolant · close valve','Kühlmittel · Ventil zu'),red,3,5);break;
      case K.EXPOSED:this.notify(w,tr('Leak in the east hall','Leck in der Osthalle'),amber,3.4,4);break;
      case K.PAYLOAD:this.notify(w,payloadName(arg)+(arg?' ×'+e.value:''),mint);break;
      case K.TOOL:{
        const msg=arg===K.ZERO?tr('Zero · ','Visier · ')+e.value+'m':
          arg===K.EMITTER?e.value===1?tr('Emitter set · link a tag','Sender aktiv · Ziel koppeln'):tr('Synchronized','Synchronisiert'):
          arg===K.PATCH?tr('Health restored','Versorgt'):arg===K.MINE?tr('Mine disarmed','Mine entschärft'):
          arg===K.CAMERA_VIEW?tr('Camera access · J','Kamerazugriff · J'):
          arg===K.USE?e.value?tr('Moving wreck','Wrack ziehen'):tr('Wreck released','Wrack abgelegt'):
          arg===K.SCAN?tr('Scan · ','Scan · ')+e.value+'m':tr('Trip sensor armed','Sensormine aktiv');
        this.notify(w,msg,mint,1.56);break;
      }
      case K.HACK:this.notify(w,tr('Hack complete','Zugriff erfolgreich'),mint);break;
      case K.MASKED:this.notify(w,tr('Tags offline · jam or cut power','Markierungen gestört · Funk oder Strom kappen'),amber,3,2);break;
      case K.WRONG_WAY:this.notify(w,arg===K.PAD?tr('Area unsafe or clock running','Gefahr oder Zeitlimit aktiv'):arg===K.EMITTER?tr('Emitter blocked','Sender blockiert'):tr('Crouch and approach from behind','Geduckt von hinten nähern'),amber);break;
      case K.ABORT_VIEW:if(arg)this.notify(w,arg===K.SERVICE?tr('Use a service panel first','Erst Wartungskonsole nutzen'):
        arg===K.AEGIS?tr('Drone denied · Aegis','Drohne abgewehrt · Aegis'):
        arg===K.DRONE?tr('UAV battery depleted','Drohnenakku leer'):
        arg===K.JAMMER?tr('Feed jammed','Funk gestört'):tr('Feed lost','Signal verloren'),red);break;
      case K.SHOT:this.flash=arg===1||arg===3?.025:.068;this.hideHint=true;break;
      case K.HIT:
        if(e.value)this.notify(w,tr("Sensor hit","Sensor getroffen"),amber,1.21);
        break;
      case K.POWER_DOWN:
        this.notify(w,targetName(w.mission,arg)+'  /  '+Math.round(e.value)+' m',ice,1.36);
        break;
      case K.OBJECTIVE:
        if(e.value===0&&w.mission){
          this.notify(w,tr("Objectives complete  ·  Extract","Ziele erfüllt  ·  Zur Abholung"),mint,3.8,4);
        } else this.notify(w,targetName(w.mission,arg)+'  /  '+w.done+tr(' of ',' von ')+w.total,amber,1.91,2);
        break;
      case K.UNMOOR:this.notify(w,tr("Freighter underway","Der Frachter legt ab"),amber,2.4,4);break;
      case K.SYSTEM_ON:{
        const msg=['',tr("Channel open","Verbindung steht"),tr("Freighter stopped","Frachter gestoppt"),tr("Signal clear  ·  Reach terminal","Signal frei  ·  Zum Terminal"),tr("Lumo linked","Lumo folgt dir"),tr("Override sent","Werkscode gesendet"),
          tr('Key secured','Schlüssel gesichert'),tr('Recordings secured','Aufnahmen gesichert'),tr('Flight plan secured','Flugplan gesichert'),
          tr('Towers offline','Türme offline'),tr('Airspace clear  ·  Reach terminal','Luftraum frei  ·  Zum Terminal'),tr('Fleet grounded','Flotte gestoppt')];
        if(arg>=K.T3)break;
        const text=msg[arg]+(arg!==3&&arg!==10?tr("  ·  Extract","  ·  Zur Abholung"):'');
        this.notify(w,text,mint,3.8,4);
        break;
      }
      case K.UPLINK: this.hideHint=true;break;
      case K.CLOSE_ALARM:this.notify(w,tr('Partner alert  ·  Wreck search','Partneralarm  ·  Suche am Wrack'),red,2.4,5);break;
      case K.TOWER_LOCK:this.notify(w,tr('Tower scanning  ·  Get low','Turm erfasst dich  ·  Hinlegen'),amber,1.96,2);break;
      case K.HEARD:this.notify(w,tr('Footsteps heard','Schritte gehört'),amber,1.32,2);break;
      case K.NEED_COVER:this.notify(w,tr('Get low  ·  Wait for quiet','Ducken  ·  Ruhe abwarten'),amber,1.87,3);break;
      case K.VAULT:this.notify(w,tr('Reset armed  ·  Second cell','Reset aktiv  ·  Zweiter Speicher'),amber,1.7,3);break;
      case K.PROTECTED:this.notify(w,arg===K.DRONE?tr('Shield  ·  Tag both drones','Schild  ·  Beide Drohnen markieren'):
        tr('Shield  ·  Relays first','Schild  ·  Erst die Relais'),amber,2,3);break;
      case K.IDENTIFIED:this.notify(w,arg===2?tr('Shield down  ·  Fire','Schild aus  ·  Feuer frei'):tr('Drone ID  ·  1 / 2','Drohnen-ID  ·  1 / 2'),mint,1.9,3);break;
      case K.SWEEP:this.notify(w,arg===1?tr('Search area traced  ·  Relocate','Suchgebiet geortet  ·  Wechseln'):tr('Report sent  ·  Search underway','Meldung gesendet  ·  Suche läuft'),red,2.4,4);break;
      case K.INTERRUPT:this.notify(w,tr('Uplink cut','Meldung gestoppt'),mint,1.4,3);break;
      case K.JAMMED:this.notify(w,tr('CROWN jammed  ·  6 s','CROWN gestört  ·  6 s'),mint,1.4,3);break;
      case K.LOW_POWER:this.notify(w,tr('Jam needs 60% power','Stören erfordert 60 % Akku'),amber,1.63,3);break;
      case K.ISOLATED:this.notify(w,w.ops.fallback===1?tr('Use a panel to stop backup','Konsole stoppt Ersatzfunk'):tr('CROWN Link offline','CROWN Link getrennt'),mint,3.8,5);break;
      case K.AUXILIARY:this.notify(w,arg===1?tr('Backup in 20 s · use a panel','Ersatzfunk in 20 s · Konsole nutzen'):
        arg===2?tr('Aegis online · link restored','Aegis aktiv · Netz wieder da'):tr('Backup blocked','Ersatzfunk blockiert'),arg===3?mint:amber,3.6,4);break;
      case K.TRACE:if(arg>=K.TRACE_LIMIT/2)this.notify(w,tr('Trace  ·  Move 9 m or jam','Ortung  ·  9 m gehen oder stören'),amber,1.9,1);break;
      case K.ORDER:this.notify(w,arg===K.ORDER_MET?tr('Field order complete','Zusatzauftrag erfüllt'):tr('Field order missed','Zusatzauftrag verpasst'),arg===K.ORDER_MET?mint:amber,1.95,2);break;
      case K.EMPTY:this.notify(w,tr("Out of ammo","Keine Munition"),amber);break;
      case K.SPOTTED:this.notify(w,tr("Position exposed","Position entdeckt"),red,2.4,3);break;
      case K.CLEAR:this.notify(w,tr("Contact lost","Signal verloren"),ice);break;
      case K.PICKUP:
        if(arg===K.SUPPLY)this.notify(w,tr("Resupplied","Vorräte aufgefüllt"),mint);
        if(arg===K.INTEL)this.notify(w,tr("Black box recovered","Blackbox geborgen"),mint,2.65,2);
        break;
      case K.DISTRACT:this.notify(w,tr("Echo active","Echo aktiv"),ice,1.46);break;
      case K.TOGGLE:if(arg===2)this.notify(w,w.player.visor?tr("Thermal on","Wärmebild aktiv"):tr("Thermal off","Wärmebild aus"),ice,1);break;
      case K.GEAR:if(arg===4)this.notify(w,stance(w.player),ice,.84);break;
    }
  }
  linkStatus(w){
    const t=w.tactics,p=w.player,e=this.el;
    e.network.hidden=!t.linked;
    e.jam.hidden=!t.nodes;
    if(!t.linked)return;
    const jam=t.jam>0, pending=t.transmitter>0;
    const reserve=w.ops.fallback,aux=w.ops.backup?w.ops.systems[w.ops.backup-1]:null;
    const power=p.battery*100, low=power<K.JAM_COST;
    text(e.power,jam?Math.ceil(t.jam)+'s':Math.floor(power)+'%');
    e.jam.classList.toggle('disabled',low&&!jam);
    e.jam.classList.toggle('active',jam);
    e.jam.classList.toggle('urgent',pending&&!low);
    e.jam.setAttribute('aria-disabled',String(jam||low));
    const status=pending?tr('Uplink ','Meldung ')+t.countdown.toFixed(1)+'s':
      t.sweep>0?tr('Sweep ','Suche ')+Math.ceil(t.sweep)+'s':
      reserve===1?tr('Backup ','Reserve ')+Math.ceil(w.ops.handover)+'s':
      !t.nodes?tr('Link off','Netz aus'):jam||aux?.disrupted?tr('Jammed','Gestört'):
      t.signature?tr('Trace ','Ortung ')+Math.ceil(t.expiry)+'s':reserve===2?'AEGIS':'CROWN';
    text(e.link,status);
    e.network.classList.toggle('warning',pending||t.sweep>0||t.signature>=K.TRACE_LIMIT/2);
    e.network.classList.toggle('secure',!t.nodes&&reserve!==1||jam||!!aux?.disrupted);
    e.trace.hidden=!!(jam||pending||t.sweep||!t.nodes);
    if(this.trace!==t.signature){
      this.trace=t.signature;
      Array.from(e.trace.children).forEach((el,j)=>el.classList.toggle('lit',j<t.signature));
    }
  }
  read(w){
    const p=w.player,e=this.el;
    const gun=guns[p.weapon],back=w.done===w.total&&w.mission!==0;
    text(e.count,w.done+' / '+w.total);
    text(e.hp,Math.ceil(p.hp));
    text(e.echo,p.distractions);
    this.linkStatus(w);
    const o=w.ops, use=o.active?prompt(w):'';
    if(this.root.dataset.optic!==String(o.lens)){
      this.root.dataset.optic=String(o.lens);
      if(this.caption)this.measureCaption(document.getElementById('caption'),true);
    }
    e.kit.hidden=!o.active;
    e.use.hidden=!use;
    if(use){
      e.use.dataset.press=o.lens?'ADS':'USE';
      text(e.use,(o.lens||this.input.touch?'':'E · ')+use);
    }
    if(!e.drawer.hidden){
      const id=[o.tools,o.lens,o.feed,o.ammo,o.count_a,o.count_b,o.zeroing,o.emitter,o.travel,
        !!o.lock,p.hp===100,p.weapon,Math.ceil(o.drone),Math.ceil(o.scan_delay),o.scan>0].join('.');
      if(id!==this.commandID){e.drawer.innerHTML=commands(w);this.commandID=id;}
    }
    text(e.ammo,pad(p.rounds));
    text(e.reserve,pad(p.reserve));
    text(e.rifle,o.ammo&&p.weapon!==3?payloadName(o.ammo===1?o.type_a:o.type_b)+' · '+(o.ammo===1?o.count_a:o.count_b):gun.name);
    text(e.alert,w.alarm>0?tr("Detected","Entdeckt"):w.detection>.08?tr("Searching","Verdacht"):stance(p));
    const f=w.field;
    text(e.visibility,w.mission?Math.round(f.visibility*100)+'%':'');
    text(e.steps,f.audible>0?'♪ '+Math.round(f.audible)+'m':'');
    e.stealth.classList.toggle('covered',f.cover>.23);
    e.stealth.classList.toggle('heard',f.heard>0);
    e.stealth.classList.toggle('alert',w.alarm>0||w.detection>.08);
    e.ammo.classList.toggle('low',p.rounds<=1);
    e.topline.classList.toggle('low',p.hp<=34);
    fill(e.health,p.hp/100);fill(e.battery,p.battery);
    if(this.lastScope!==p.scoped){
      this.lastScope=p.scoped;
      this.root.dataset.scope=String(p.scoped);
    }
    const heat=e.battery.closest('button');
    if(this.lastVisor!==p.visor){
      this.lastVisor=p.visor;
      heat.setAttribute('aria-pressed',String(!!p.visor));
    }
    heat.classList.toggle('active',!!p.visor);
    heat.classList.toggle('disabled',!p.visor&&p.battery<.12);
    e.echo.closest('button').classList.toggle('disabled',p.decoy_time>0||!p.distractions);
    if(this.prevGun!==p.weapon){
      this.prevGun=p.weapon;
      e.magazine.innerHTML='<b></b>'.repeat(p.capacity);
      this.rounds=-1;
    }
    if(this.rounds!==p.rounds){
      this.rounds=p.rounds;
      Array.from(e.magazine.children).forEach((el,j)=>el.classList.toggle('loaded',j<p.rounds));
    }
    e.cooldown.hidden=p.cooldown===0&&p.reload===0;
    fill(e.cooldown,p.reload>0?1-p.reload/p.reload_time:1-p.cooldown/gun.cycle);
    if(back!==this.exit){
      this.exit=back;
      text(e.cue,back?tr("Reach extraction","Abholpunkt erreichen"):chapters[w.mission].cue);
    }
    if(w.mission>=K.T3){
      text(e.cue,missionCue(w));
      text(e.count,w.ops.stage+'/5');
      return;
    }
    if(w.mission===10&&!back&&w.done<2)text(e.cue,w.field.verified===2?tr('Disable both drones','Drohnen ausschalten'):
      tr('Tag drones','Drohnen markieren')+'  '+w.field.verified+' / 2');
    if(w.mission===11&&!back&&w.done===2)text(e.cue,tr('Disable the command unit','Leitroboter abschalten'));
    if(!back&&w.mission&&w.total-w.done===1){
      for(let j=0;j<w.actor_count;j++){
        const a=w.actors[j];
        if(!a.goal||a.hp<=0)continue;
        const k=a.kind;
        text(e.cue,k===K.GUIDE_BOT?tr("Reach Lumo","Lumo erreichen"):k===K.TERMINAL?tr("Reach terminal","Zum Terminal gehen"):tr('Disable '+targetName(w.mission,k),targetName(w.mission,k)+' ausschalten'));
      }
    }
  }
  label(str,x,y,clr=ice,align='center',size=this.font,panel=false){
    const c=this.c;
    c.font='500 '+size+'px Coord, monospace';
    c.textAlign=align;c.textBaseline='middle';
    if(panel){
      const w=c.measureText(str).width;
      c.fillStyle='#06121ec7';c.fillRect(Math.round(x-(align==='center'?w/2:align==='left'?0:w)-7),Math.round(y-size),w+14,size*2.08);
    }
    c.fillStyle=clr;c.fillText(str,Math.round(x),Math.round(y));
  }

  draw(w,cam,zoom,dt){
    const c=this.c,{width,height,cx,cy,scale}=this,p=w.player;
    c.clearRect(0,0,width,height);
    this.read(w);
    const lens=!w.ops.lens&&zoom>.43;
    const r=Math.min(cx,cy)*.935;
    c.save();
    const shade=this.cache.shade??=this.shade();
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    const o=w.ops;
    if(lens)drawLens(this,w,cam,r,zoom);
    else if(!o.lens){
      this.cross(w);
      drawCompass(this,w);
    }
    this.video=o.lens>1;
    this.glass=o.lens===1?(this.cache.glass??=eyepieces(width,height)):null;
    this.actorMarkers(w,cam,lens,r);
    if(o.lens===1)binoculars(this,w);
    if(o.lens>1)videoOverlay(this,w,cam);
    if(p.hit_flash>0){
      c.save();
      const f=clamp(p.hit_flash/.12);
      c.translate(cx,cy);c.globalAlpha=f;c.lineWidth=2.2*scale;
      c.strokeStyle=p.sensor_flag?amber:'#f5fbff';
      c.shadowColor=shadow;c.shadowBlur=3;
      for(let j=0;j<4;j++) {line(c,7*scale,7*scale,13*scale,13*scale);c.rotate(Math.PI/2);}
      c.restore();
    }
    if(this.flash>0&&!this.options.reduced){
      const flash=c.createRadialGradient(cx,cy,0,cx,cy,r*.52);
      flash.addColorStop(0,'rgba(255,235,167,'+clamp(this.flash*(lens?2.16:8.6))+')');
      flash.addColorStop(1,'#ffb30900');c.fillStyle=flash;c.fillRect(0,0,width,height);
    }
    this.flash=Math.max(0,this.flash-dt);
    this.signals(w,lens,r);
    this.feed(w,lens,r);
    c.restore();
  }
  shade(){
    const a=this.c.createLinearGradient(0,0,0,this.height);
    a.addColorStop(0,'rgba(0,10,20,.62)');a.addColorStop(.21,'rgba(0,8,18,0)');
    a.addColorStop(.72,'rgba(0,8,18,0)');a.addColorStop(1,'rgba(0,10,20,.6)');
    return a;
  }
  cross(w){
    const c=this.c,unit=this.scale,p=w.player;
    c.save();c.translate(this.cx,this.cy);
    c.strokeStyle='#f6fafb';c.shadowColor='#18232f';c.shadowBlur=4;c.lineWidth=1.6*unit;
    const gap=(6+p.speed*.54+p.kick*235)*unit;
    for(let i=0;i<4;i++){line(c,gap,0,gap+7.5*unit,0);c.rotate(Math.PI/2);}
    c.fillStyle='#f6fafb';c.beginPath();c.arc(0,0,1.42*unit,0,TAU);c.fill();
    c.restore();
  }
  actorMarkers(w,cam,scope,r){
    const p=w.player;
    this.markers.length=0;
    this.progress=0;
    this.intent='';
    const area=searchArea(w);
    if(area&&distance(w.player.pos,area)>52){
      this.marker(cam,area,K.DIRECTOR,3,0,true,false,scope,r,searchTitle(w),'#ffce78');
    }
    if(this.exit){
      this.marker(cam,w.extract,K.EXIT,2.4,1,true,true,scope,r,tr("Extraction","Abholung"));
      if(w.extracted>0){this.progress=w.extracted;this.intent=tr("Extraction","Abholung");}
    }
    for(let i=0;i<w.actor_count;i++){
      const a=w.actors[i],k=a.kind;
      if(a.hp<=0||w.ops.systems[i].dormant||w.ops.camera===i+1)continue;
      if(a.progress>this.progress){
        this.progress=a.progress;
        this.intent=k===K.TERMINAL?tr("Accessing terminal","Daten laden"):k===K.GUIDE_BOT?tr("Linking","Code empfangen"):tr("Collecting","Aufnehmen");
      }
      const tx=w.tactics.transmitter===i+1||w.ops.rearguard===i+1;
      const goal=priority(w,i);
      const node=linkTarget(w,i);
      const marked=!!a.marked||w.ops.systems[i].tagged>0;
      const bounty=w.picked&&w.ops.rogue===i+1&&marked;
      if(!goal&&!marked&&!isUse(k)&&!tx&&!node)continue;
      const d=distance(p.pos,a.pos);
      if(!tx&&!node&&!goal&&!marked&&(k===K.SUPPLY?d>38:d>74))continue;
      if(w.mission>=K.T3){
        if(!goal&&!marked&&!tx&&!node&&d>48)continue;
        if(k===K.TERMINAL&&w.done+1<w.total&&d>25)continue;
        if(!located(w,i)&&!(a.visible&&d<80))continue;
        if(k===K.LADDER&&w.ops.perched&&Math.abs(a.pos.y+a.route-p.pos.y)>3.0)continue;
      }
      const color=tx?red:bounty?'#e7c56e':markerColor(k);
      const label=tx?tr('Uplink','Sender'):node&&!goal&&w.mission<K.T3?tr('Optional node','Optionaler Knoten'):markerName(w,i);
      this.marker(cam,a.pos,k,sensor(k),a.visible,goal||tx,marked,scope,r,
        label,color,(k===K.GUIDE_BOT||k===K.TERMINAL)&&w.mission!==7&&w.done+1<w.total,tx,node);
    }
  }
  marker(cam,pos,k,h,visible,goal,tagged,scope,r,title,color=markerColor(k),locked=false,tx=false,node=false){
    const {c,cx,cy,scale,markers}=this;
    const loc=cam.project(pos.x,pos.y+h,pos.z);
    const size=(goal?7.3:5.7)*scale;
    let x=loc[0]*cx, y=-loc[1]*cy-12*scale;
    const d=Math.round(Math.hypot(pos.x-cam.eye[0],pos.y-cam.eye[1],pos.z-cam.eye[2]));
    const mag=Math.hypot(x,y);
    const glass=this.glass,limit=glass?glassLimit(glass,x,y)-size*2.9:0;
    const off=loc[2]<.1||!Number.isFinite(mag)||(glass?mag>limit:scope?mag>r*.86:Math.abs(x)>cx*.90||Math.abs(y)>cy*.65);
    const exit=k===K.EXIT;
    if(off){
      if(!goal||scope)return;
      const dx=pos.x-cam.eye[0], dz=pos.z-cam.eye[2];
      const az=Math.atan2(dx,-dz)-cam.yaw;
      const side=Math.sin(az)>=0?1:-1;
      if(loc[2]<=0 || !Number.isFinite(mag)){
        x=side*(glass?glass.r+glass.d-size*3:cx*.90);y=glass?0:cy*.14;
      } else {
        const f=glass?limit/mag:1/Math.max(Math.abs(x)/(cx*.90),Math.abs(y)/(cy*.65));x*=f;y*=f;
      }
    }
    x+=cx;y+=cy;
    if(!Number.isFinite(x+y))return;
    if(!goal&&(!visible&&!tagged||scope&&mag<r*.13))return;
    let label=scope?title.toUpperCase():d+' m';
    if(locked&&d<14)label=k===K.TERMINAL?tr("LOCKED","GESPERRT"):tr("SENTRIES FIRST","ERST DIE TURMBOTS");
    else if(exit)label=tr("EXTRACT  ","ABHOLUNG  ")+d+' m';
    else if(!goal&&(tagged||d<26))label=title.toUpperCase();
    if(tx)label=title.toUpperCase();
    const compact=!exit&&(off||scope&&mag<r*.21||!goal&&!tagged&&d>=26||!goal&&scope);
    let suppress=compact||(this.video||glass)&&mag<this.font*3.48;
    if(!scope&&d<4&&isUse(k)&&!locked)return;
    for(const entry of markers) {
      if(Math.abs(x-entry.x)<size*2.35&&Math.abs(y-entry.y)<size*2.35) {
        if(off||!goal)return;
        y-=size*3.2;
      }
      if(entry.label&&Math.abs(x-entry.x)<entry.span+size&&Math.abs(y-entry.row)<size+this.font*1.15){
        if(!goal)return;
        y=entry.row-this.font*1.32-size;
      }
      if(Math.abs(x-entry.x)<this.font*5.2&&Math.abs(y-entry.y)<this.font*3.7)suppress=true;
    }
    if(glass){
      const dx=x-cx,dy=y-cy;
      if(Math.hypot(dx,dy)>glassLimit(glass,dx,dy)-size*1.7)return;
      const span=this.font*label.length*.31+8;
      const row=Math.abs(dy-size-this.font*1.11)+this.font;
      const edge=Math.max(Math.min(glass.d,Math.abs(Math.abs(dx)-span-glass.d)),Math.abs(dx)+span-glass.d);
      if(off||Math.hypot(edge,row)>glass.r*.89)suppress=true;
    }
    const markerRow=y-size-1.11*this.font;
    if(this.video){
      const inTape=this.portrait?Math.max(145,cy*.49):Math.max(37,cy*.27);
      const base=Math.min(cy*(this.portrait?1.52:1.70),(this.captionTop??this.height)-this.font*1.55);
      if(Math.abs(y-inTape-this.font*1.36)<this.font*1.75||Math.abs(y-base+this.font*1.36)<this.font*1.75)return;
      if(Math.abs(markerRow-inTape-this.font*1.36)<this.font*2.35||markerRow>base-this.font*3.7)suppress=true;
    }
    markers.push({x,y,label:!suppress&&!off,row:markerRow,span:this.font*label.length*.31+9});
    c.save();c.translate(Math.round(x),Math.round(y));
    if(!visible)c.globalAlpha=.58;
    if(scope&&mag<r*.16)c.globalAlpha=.26;
    c.shadowColor='#0009';c.shadowBlur=3;
    c.fillStyle='#061521d9';c.strokeStyle=goal||isUse(k)?color:'#fdecd6';
    c.lineWidth=Math.max(1.7,2.15*scale);
    if(off){
      c.save();
      c.rotate(Math.atan2(y-cy,x-cx));
      c.fillStyle=color;
      c.beginPath();c.moveTo(size*1.6,0);c.lineTo(-size*.48,-size);c.lineTo(0,0);c.lineTo(-size*.48,size);c.closePath();c.fill();
      c.restore();
    } else if(k===K.SUPPLY){
      c.lineWidth=3.1*scale;
      line(c,0,-size,0,size);line(c,-size,0,size,0);
    } else {
      c.save();
      c.rotate(Math.PI*.25);
      c.fillRect(-size*.71,-size*.71,size*1.42,size*1.42);
      c.strokeRect(-size*.71,-size*.71,size*1.42,size*1.42);
      c.restore();
      if(tagged||exit){
        c.fillStyle=c.strokeStyle;
        c.beginPath();c.arc(0,0,size*.29,0,TAU);c.fill();
      }
    }
    if(!off&&(tx||node)){
      c.lineWidth=Math.max(1.3,1.75*scale);
      for(const side of [0,Math.PI]){
        c.beginPath();c.arc(0,0,size*1.52,side-.58,side+.58);c.stroke();
        if(tx){c.beginPath();c.arc(0,0,size*2.08,side-.54,side+.54);c.stroke();}
      }
    }
    if(!suppress) {
      const row=off?0:-size-1.11*this.font;
      const shift=off?(x>cx?-1:1)*this.font*5.43:0;
      this.label(label,shift,row,tx?'#ff9983':exit?mint:'#fff','center',this.font,true);
    }
    c.restore();
  }

  signals(w,lens,r) {
    const {c,cx,cy,width,height,scale}=this,p=w.player;
    c.save();c.translate(cx,cy);
    if(w.detection>.05) {
      const t=clamp(w.detection);
      c.lineWidth=3.65*scale;
      const len=(lens?.44:.37)*r;
      c.strokeStyle='#05090c8c';c.beginPath();c.arc(0,0,len,-2.16,-.98);c.stroke();
      c.strokeStyle=w.alarm>0?red:'#ffc271';c.beginPath();c.arc(0,0,len,-1.57-t*.59,-1.57+t*.59);c.stroke();
    }
    if(p.damage_time>4.05||p.hp<30){
      c.save();
      const shock=clamp((p.damage_time-4.05)*1.41);
      const shade=this.cache.wound??=this.wound();
      c.globalAlpha=clamp(shock*.87+(1-p.hp/100)*.29);
      c.fillStyle=shade;c.fillRect(-cx,-cy,width,height);
      if(shock>0){
        c.rotate(p.damage_angle-p.look_yaw);
        c.strokeStyle=red;c.globalAlpha=shock;c.lineWidth=4.2*scale;
        c.beginPath();c.arc(0,0,.61*r,-1.85,-1.29);c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  wound(){
    const a=this.c.createRadialGradient(0,0,Math.min(this.cx,this.cy)*.42,0,0,Math.max(this.cx,this.cy));
    a.addColorStop(0,'#26345a00');a.addColorStop(1,'#50449ac9');return a;
  }
  feed(w,lens,r){
    const c=this.c,p=w.player,{cx,cy,font,small,portrait,height}=this;
    const hint=this.tip(w,lens);
    const rifle=lens&&p.weapon!==3&&!w.ops.lens;
    const floor=rifle?cy+sightRow(this,r)-font*2.7:(this.captionTop??height)-font*1.9;
    const y=Math.min(floor,portrait?cy+r*.57:lens?cy+r*.49:height*(this.caption?.712:small?.874:.89));
    let status=this.intent,progress=this.progress;
    if(p.reload>0){progress=1-p.reload/p.reload_time;status=tr("Reload","Nachladen");}
    else if(p.switch_time>0){progress=1-p.switch_time/.48;status=tr("Switching","Waffenwechsel");}
    const o=w.ops;
    if(o.ladder){progress=o.ascent;status=tr('Ladder','Leiter');}
    if(o.shell>0){
      const meters=Math.round(Math.hypot(p.pos.x-o.strike.x,p.pos.z-o.strike.z));
      this.label(tr('INCOMING ','EINSCHLAG ')+o.shell.toFixed(1)+'s  ·  '+meters+' / 11m',cx,cy-r*.34,meters<11?red:mint,'center',font,true);
    }
    if(o.reinforcements>0)this.label(tr('BACKUP ','HILFE ')+o.reinforcements.toFixed(1)+'s  ·  '+tr('JAM','STÖREN'),cx,cy+r*.31,amber,'center',font,true);
    const reading=w.mission===12&&p.aiming_at&&w.actors[p.aiming_at-1].kind===K.DIRECTOR&&(o.lens||p.scoped);
    if(reading&&o.reinforcements<=0){
      const sys=o.systems[p.aiming_at-1];
      const id=sys.identified?markerName(w,p.aiming_at-1):o.disrupted?tr('Jammed · count flashes','Gestört · Blitze zählen'):tr('ID ','ID ')+Math.round(Math.min(1,p.tag_time/1.35)*100)+'%';
      this.label(id,cx,cy+r*.22,mint,'center',font,true);
    }
    const t=w.tactics;
    const remaining=w.deadline||w.departure||w.field.pair;
    if(remaining>0){
      const what=w.field.pair?'RESET':w.departure?tr("SHIP","FRACHTER"):tr("EXTRACT","ABHOLUNG");
      this.label(what+'  '+clock(Math.ceil(remaining))+(t.window>0?tr('  /  ORDER ','  /  EXTRA ')+Math.ceil(t.window)+'s':''),cx,portrait?Math.min(83,Math.max(98,height*.134)-19):small?53:77,
        remaining<=20?red:w.departure?amber:mint,'center',font+2,true);
    }
    if(t.countdown>0){
      const action=p.battery>=K.JAM_COST/100?(this.input.touch?tr('TAP JAM','STÖREN'):tr('X TO JAM','X STÖRT')):tr('STOP SENDER','SENDER STOPPEN');
      this.label(tr('UPLINK  ','MELDUNG  ')+t.countdown.toFixed(1)+'s  ·  '+action,cx,cy-r*.29,'#ffb386','center',font,true);
    }else if(this.until>w.time&&!(lens&&remaining>0&&small)) {
      c.save();c.globalAlpha=clamp((this.until-w.time)*4);
      const size=Math.max(9,Math.min(font,(this.width-18)/(this.message.length*.63)));
      const topInfo=rifle&&(p.steady||p.exhausted>0||o.zeroing||o.bipod);
      const row=topInfo?Math.max(-r*.56,-r*.77+font*4.12):lens?-r*.62:-r*.51;
      this.label(this.message.toUpperCase(),cx,cy+row,this.color,'center',size,true);
      c.restore();
    }
    if(status){
      this.label(status.toUpperCase(),cx,y,ice,'center',font,true);
      const width=font*11;
      c.fillStyle='#061521a3';c.fillRect(cx-width*.5,y+font*1.12,width,3);
      c.fillStyle=amber;c.fillRect(cx-width*.5,y+font*1.12,progress*width,3);
    } else if(hint&&!reading&&o.reinforcements<=0){
      const size=Math.max(9,Math.min(font,(this.width-18)/(hint.length*.63)));
      const tipY=lens?Math.min(floor,cy+r*.515):Math.min(floor,height*(this.caption?portrait?.659:.723:portrait?.81:.902));
      if(tipY>cy+r*.30)this.label(hint,cx,tipY,ice,'center',size,true);
    }
  }
  tip(w,lens){
    if(!this.options.hints||w.ops.lens||w.ops.ladder)return '';
    const p=w.player,I=this.input,t=w.time;
    const touch=I.touch,left=this.options.lefty?tr("Right","Rechts"):tr("Left","Links"),right=this.options.lefty?tr("Left","Links"):tr("Right","Rechts");
    if(!touch&&!I.mouseReady&&!I.seenShot&&!this.hideHint&&w.alarm<=0)return tr("Click to aim  ·  First click is safe","Zielen aktivieren  ·  Erster Klick ohne Schuss");
    if(this.exit&&!lens&&!I.seenMove)return touch?tr('Drag '+left+'  ·  Move',left+' ziehen zum Gehen'):tr("W A S D  ·  Move","W A S D  ·  Gehen");
    if(t>14||this.hideHint||w.alarm>0||p.reload>0)return '';
    if(lens){
      if(I.seenShot)return '';
      if(t<10)return touch?tr('Tap '+right+'  ·  Fire',right+' tippen  ·  Schuss'):tr("Left click  ·  Fire","Linksklick  ·  Schuss");
      return touch?tr("Pinch  ·  Zoom","Zwei Finger  ·  Zoom"):tr("Wheel  ·  Zoom","Mausrad  ·  Zoom");
    }
    if(!lens&&p.crouching!==2&&t<3.9&&(w.mission===7||w.mission===9))return touch?
      tr('Hold '+left+'  ·  Go prone',left+' halten  ·  Hinlegen'):tr('Z  ·  Go prone','Z  ·  Hinlegen');
    if(w.tactics.linked&&t>3.9&&t<8.9&&w.tactics.order===K.ORDER_PENDING){
      const order=fieldOrder(w.mission);
      if(order.length*this.font*.66<this.width*.68)return order;
    }
    if(!I.seenScope){
      if(t>5.8&&!I.seenLook)return touch?tr('Drag '+right+'  ·  Aim',right+' ziehen zum Zielen'):tr("Drag mouse to aim","Maus ziehen zum Zielen");
      return touch?tr('Tap '+right+'  ·  Scope',right+' tippen  ·  Visier'):tr("Right click  ·  Scope","Rechtsklick  ·  Visier");
    }
    if(!I.seenMove)return touch?tr('Drag '+left+'  ·  Move',left+' ziehen  ·  Gehen'):tr("W A S D  ·  Move","W A S D  ·  Gehen");
    return '';
  }
}
