import { K } from '../host/layout.js';
import { clamp, TAU } from '../view/math.js';
import { chapters, guns, clock, pad, isUse, sensor, targetName } from './content.js';
import { markerColor } from './map.js';
import { drawLens, drawCompass } from './optics.js';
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
const markup=`
  <button class="map-hotspot" data-press="map" aria-label="Karte und Pause">
    ${icon('pause')}<span><strong><span id="zone"></span><b id="count"></b></strong><small id="cue"></small></span>
  </button>
  <div class="devices">
    <button data-press="HEAT" aria-label="Wärmebild umschalten">
      <span class="charge">Wärme<i id="battery"></i></span>${icon('heat')}
    </button>
    <button data-press="DECOY" aria-label="Ablenkung einsetzen">
      <span>Echo</span><strong id="echo"></strong>${icon('radio')}
    </button>
  </div>
  <div class="vitals">
    <div class="stealth">${icon('eye')}<span id="alert"></span></div>
    <div class="topline">${icon('cross')}<strong id="hp"></strong><i class="health"></i></div>
  </div>
  <div class="weapon">
    <button class="switch-gun" data-press="SWAP" aria-label="Waffe wechseln"><strong id="rifle"></strong>${icon('switch')}</button>
    <button class="reload" data-press="RELOAD" aria-label="Nachladen"><span id="ammo"></span>
      <span class="slash">/</span><strong id="reserve"></strong></button>
    <div class="magazine"></div><div class="cooldown"></div>
  </div>`;

export class Hud {
  constructor(input,options) {
    this.input=input;this.options=options;
    const root=document.getElementById('readouts');
    root.innerHTML=markup;
    root.addEventListener('click',e=>{
      const key=e.target.closest('button')?.dataset.press;
      if(key)input.hud(key);
    });
    this.el={};
    for(const node of root.querySelectorAll('[id]'))this.el[node.id]=node;
    for(const k of ['topline','health','stealth','magazine','cooldown'])this.el[k]=root.querySelector('.'+k);
    this.canvas=document.getElementById('optics');
    this.c=this.canvas.getContext('2d',{alpha:true});
    this.markers=[];
    this.root=root;
    this.cache={};
  }
  reset(w){
    this.message='';
    this.until=0;
    this.markers.length=0;
    this.flash=0;
    this.hideHint=false;
    this.prevGun=-1;
    this.exit=false;
    text(this.el.zone,chapters[w.mission].name);
    text(this.el.cue,chapters[w.mission].cue);
    this.read(w);
  }
  resize(width,height) {
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2950000/(width*height)));
    const canvas=this.canvas;
    this.width=width;this.height=height;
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
      case K.SHOT:this.flash=arg===1||arg===3?.025:.068;this.hideHint=true;break;
      case K.HIT:
        if(e.value)this.notify(w,'Sensor getroffen',amber,1.21);
        break;
      case K.POWER_DOWN:
        this.notify(w,targetName(w.mission,arg)+'  /  '+Math.round(e.value)+' m',ice,1.36);
        break;
      case K.OBJECTIVE:
        if(e.value===0&&w.mission){
          this.notify(w,'Ziele erfüllt  ·  Zur Abholung',mint,3.8,4);
        } else this.notify(w,targetName(w.mission,arg)+'  /  '+w.done+' von '+w.total,amber,1.91,2);
        break;
      case K.UNMOOR:this.notify(w,'Der Frachter legt ab',amber,2.4,4);break;
      case K.SYSTEM_ON:{
        const msg=['','Verbindung steht','Frachter gestoppt','Signal frei  ·  Zum Terminal','Lumo folgt dir','Stromnetz aktiv'];
        const text=msg[arg]+(arg!==3?'  ·  Zur Abholung':'');
        this.notify(w,text,mint,3.8,4);
        break;
      }
      case K.EMPTY:this.notify(w,'Keine Munition',amber);break;
      case K.SPOTTED:this.notify(w,'Position entdeckt',red,2.4,3);break;
      case K.CLEAR:this.notify(w,'Signal verloren',ice);break;
      case K.PICKUP:
        if(arg===K.SUPPLY)this.notify(w,'Vorräte aufgefüllt',mint);
        if(arg===K.INTEL)this.notify(w,'Blackbox geborgen',mint,2.65,2);
        break;
      case K.DISTRACT:this.notify(w,'Echo aktiv',ice,1.46);break;
      case K.TOGGLE:if(arg===2)this.notify(w,w.player.visor?'Wärmebild aktiv':'Wärmebild aus',ice,1);break;
      case K.GEAR:if(arg===4)this.notify(w,w.player.crouching?'Geduckt':'Aufgestanden',ice,.84);break;
    }
  }
  read(w){
    const p=w.player,e=this.el;
    const gun=guns[p.weapon],back=w.done===w.total&&w.mission!==0;
    text(e.count,w.done+' / '+w.total);
    text(e.hp,Math.ceil(p.hp));
    text(e.echo,p.distractions);
    text(e.ammo,pad(p.rounds));
    text(e.reserve,pad(p.reserve));
    text(e.rifle,gun.name);
    text(e.alert,w.alarm>0?'Entdeckt':w.detection>.08?'Verdacht':p.crouching?'Geduckt':'Verborgen');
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
      text(e.cue,back?'Abholpunkt erreichen':chapters[w.mission].cue);
    }
    if(!back&&w.mission&&w.total-w.done===1){
      for(let j=0;j<w.actor_count;j++){
        const a=w.actors[j];
        if(!a.goal||a.hp<=0)continue;
        const k=a.kind;
        text(e.cue,k===K.GUIDE_BOT?'Lumo erreichen':k===K.TERMINAL?'Zum Terminal gehen':targetName(w.mission,k)+' ausschalten');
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
    const lens=zoom>.43;
    const r=Math.min(cx,cy)*.935;
    c.save();
    const shade=this.cache.shade??=this.shade();
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    if(lens)drawLens(this,w,cam,r,zoom);
    else {
      this.cross(w);
      drawCompass(this,w);
    }
    this.actorMarkers(w,cam,lens,r);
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
    if(this.exit){
      this.marker(cam,w.extract,K.EXIT,2.4,1,true,true,scope,r,'Abholung');
      if(w.extracted>0){this.progress=w.extracted;this.intent='Abholung';}
    }
    for(let i=0;i<w.actor_count;i++){
      const a=w.actors[i],k=a.kind;
      if(a.hp<=0)continue;
      if(a.progress>this.progress){
        this.progress=a.progress;
        this.intent=k===K.TERMINAL?'Daten laden':k===K.GUIDE_BOT?'Code empfangen':'Aufnehmen';
      }
      if(!a.goal&&!a.marked&&!isUse(k))continue;
      const d=distance(p.pos,a.pos);
      if(!a.goal&&!a.marked&&(k===K.SUPPLY?d>38:d>74))continue;
      const color=markerColor(k);
      this.marker(cam,a.pos,k,sensor(k),a.visible,a.goal,!!a.marked,scope,r,
        targetName(w.mission,k),color,(k===K.GUIDE_BOT||k===K.TERMINAL)&&w.done+1<w.total);
    }
  }
  marker(cam,pos,k,h,visible,goal,tagged,scope,r,title,color=markerColor(k),locked=false){
    const {c,cx,cy,scale,markers}=this;
    const loc=cam.project(pos.x,pos.y+h,pos.z);
    const size=(goal?7.3:5.7)*scale;
    let x=loc[0]*cx, y=-loc[1]*cy-12*scale;
    const d=Math.round(Math.hypot(pos.x-cam.eye[0],pos.y-cam.eye[1],pos.z-cam.eye[2]));
    const mag=Math.hypot(x,y);
    const off=loc[2]<.1||!Number.isFinite(mag)||(scope?mag>r*.86:Math.abs(x)>cx*.90||Math.abs(y)>cy*.65);
    const exit=k===K.EXIT;
    if(off){
      if(!goal||scope)return;
      const dx=pos.x-cam.eye[0], dz=pos.z-cam.eye[2];
      const az=Math.atan2(dx,-dz)-cam.yaw;
      const side=Math.sin(az)>=0?1:-1;
      if(loc[2]<=0 || !Number.isFinite(mag)){
        x=cx*.90*side;y=cy*.14;
      } else {
        const f=1/Math.max(Math.abs(x)/(cx*.90),Math.abs(y)/(cy*.65));x*=f;y*=f;
      }
    }
    x+=cx;y+=cy;
    if(!Number.isFinite(x+y))return;
    if(!goal&&(!visible&&!tagged||scope&&mag<r*.13))return;
    let label=scope?title.toUpperCase():d+' m';
    if(locked&&d<14)label=k===K.TERMINAL?'GESPERRT':'ERST DIE TURMBOTS';
    else if(exit)label='ABHOLUNG  '+d+' m';
    else if(!goal&&(tagged||d<26))label=title.toUpperCase();
    const compact=!exit&&(off||scope&&mag<r*.21||!goal&&!tagged&&d>=26||!goal&&scope);
    let suppress=compact;
    if(!scope&&d<4&&isUse(k)&&!locked)return;
    for(const entry of markers) {
      if(Math.abs(x-entry.x)<size*2.35&&Math.abs(y-entry.y)<size*2.35) {
        if(off||!goal)return;
        y-=size*3.2;
      }
      if(Math.abs(x-entry.x)<this.font*5.2&&Math.abs(y-entry.y)<this.font*3.7)suppress=true;
    }
    markers.push({x,y});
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
    if(!suppress) {
      const row=off?0:-size-1.11*this.font;
      const shift=off?(x>cx?-1:1)*this.font*5.43:0;
      this.label(label,shift,row,exit?mint:'#fff','center',this.font,true);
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
    const y=portrait?cy+r*.57:lens?cy+r*(this.caption?.41:.55):height*(this.caption?.712:small?.874:.89);
    let status=this.intent,progress=this.progress;
    if(p.reload>0){progress=1-p.reload/p.reload_time;status='Nachladen';}
    else if(p.switch_time>0){progress=1-p.switch_time/.48;status='Waffenwechsel';}
    const remaining=w.deadline||w.departure;
    if(remaining>0){
      const what=w.departure?'FRACHTER':'ABHOLUNG';
      this.label(what+'  '+clock(Math.ceil(remaining)),cx,portrait?Math.min(83,Math.max(98,height*.134)-19):small?53:77,
        remaining<=20?red:w.departure?amber:mint,'center',font+2,true);
    }
    if(this.until>w.time) {
      c.save();c.globalAlpha=clamp((this.until-w.time)*4);
      this.label(this.message.toUpperCase(),cx,lens?cy-r*.62:cy-r*.51,this.color,'center',font,true);
      c.restore();
    }
    if(status){
      this.label(status.toUpperCase(),cx,y,ice,'center',font,true);
      const width=font*11;
      c.fillStyle='#061521a3';c.fillRect(cx-width*.5,y+font*1.12,width,3);
      c.fillStyle=amber;c.fillRect(cx-width*.5,y+font*1.12,progress*width,3);
    } else if(hint){
      let tipY=this.caption?portrait?height*.659:height*.723:portrait?height*.81:height*.902;
      if(lens&&!portrait)tipY=cy+r*(this.caption?.388:.51);
      this.label(hint,cx,tipY,ice,'center',font,true);
    }
  }
  tip(w,lens){
    if(!this.options.hints)return '';
    const p=w.player,I=this.input,t=w.time;
    const touch=I.touch,left=this.options.lefty?'Rechts':'Links',right=this.options.lefty?'Links':'Rechts';
    if(this.exit&&!lens&&!I.seenMove)return touch?left+' ziehen zum Gehen':'W A S D  ·  Gehen';
    if(t>14||this.hideHint||w.alarm>0||p.reload>0)return '';
    if(lens){
      if(I.seenShot)return '';
      if(t<10)return touch?right+' tippen  ·  Schuss':'Linksklick  ·  Schuss';
      return touch?'Zwei Finger  ·  Zoom':'Mausrad  ·  Zoom';
    }
    if(!I.seenScope){
      if(t>5.8&&!I.seenLook)return touch?right+' ziehen zum Zielen':'Maus ziehen zum Zielen';
      return touch?right+' tippen  ·  Visier':'Rechtsklick  ·  Visier';
    }
    if(!I.seenMove)return touch?left+' ziehen  ·  Gehen':'W A S D  ·  Gehen';
    return '';
  }
}
