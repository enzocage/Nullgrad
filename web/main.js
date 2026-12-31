import { selectKit } from './host/logistics.js';
import { t as tr, showLine } from './host/language.js';
import { Interruption } from './host/interruption.js';
import { Simulation } from './host/sim.js';
import { K } from './host/layout.js';
import { Offline } from './host/offline.js';
import { Controls } from './host/input.js';
import { musicScene, songs } from './host/menu.js';
import { Mixer } from './host/audio.js';
import { Title } from './ui/title.js';
import { dialogue } from './host/dialogue.js';
import { Profile, defaults } from './host/profile.js';
import { Renderer, loadResources } from './view/renderer.js';
import { clamp } from './view/math.js';
import { Recorder,Flight,duration,strikeAt } from './view/flight.js';
import { robots, localize } from './ui/content.js';
import { Hud } from './ui/hud.js';
import { mountChart } from './ui/chart.js';
import { drawMap, chartTap, cyclePin, chartPoint } from './ui/map.js';
import * as screens from './ui/screens.js';

const byId=id=>document.getElementById(id);
const field=byId('playfield'),scene=byId('scene'),panel=byId('screen');
const stayOnScore=action=>!['start','recover','training','archive','again'].includes(action)&&!Object.hasOwn(songs,action);
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

class Game {
  constructor(){
    this.offline=new Offline(message=>this.notify(message));
    this.profile=new Profile();
    this.slot=new Interruption();
    this.safeSlot=m=>new Interruption(null,'nullgrad.pad.'+m);
    this.checkpoint=m=>m>=K.T3&&this.safeSlot(m).read();
    this.recovery=this.slot.read();
    this.o=this.profile.options;
    this.language();
    this.audio=new Mixer(this.o,(l,id,t)=>this.caption(l,id,t),id=>this.profile.remember(id));
    this.title=new Title(byId('cover'),this.audio);
    this.input=new Controls(field,this.o,()=>this.pause(),()=>this.audio.unlock());
    this.hud=new Hud(this.input,this.o);
    this.trail=[];
    this.run=this.run.bind(this);
    this.touchHelp=this.input.touch;
    this.chapter=this.o.mission;
    this.angle=1.42; this.tilt=.115;
    this.unit=0;this.orbit=-.38;this.elevation=.123;this.magnification=1;
    this.events();
    this.show('home');
  }
  language(){
    localize(this.o.language);
    document.documentElement.lang=tr('en','de');
    document.title='NULLGRAD · '+tr('Northern Command','Nordkommando');
    scene.setAttribute('aria-label',tr('3D game world','3D-Spielwelt'));
    this.hud?.localize(this.inMatch?this.w:null);
  }
  events(){
    panel.addEventListener('click',e=>{
      if(e.target.id==='chart'&&this.screen==='pause'){
        const {x,y,width,height}=e.target.getBoundingClientRect();
        this.placePin(chartTap(this.w,(e.clientX-x)/width,(e.clientY-y)/height,width,e.target.chartView));
        return;
      }
      const button=e.target.closest('button[data-act]');
      if(!button||button.disabled)return;
      this.action(button.dataset.act,Number(button.dataset.value),e);
    });
    panel.addEventListener('input',e=>{
      if(this.screen==='replay'&&e.target.matches('.transport input')){
        this.scrub(Number(e.target.value)*duration);
      }else this.configure(e.target);
    });
    window.addEventListener('keydown',e=>{
      if(this.screen==='play'||e.defaultPrevented||e.repeat)return;
      if(e.target.id==='chart'&&this.screen==='pause'){
        const step={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,Space:1,Enter:1,Delete:0,Backspace:0}[e.code];
        if(step!==undefined){
          e.preventDefault();this.placePin(step?cyclePin(this.w,step):null);return;
        }
      }
      if(e.code==='Space'&&this.screen==='replay'){e.preventDefault();this.toggleClip();return;}
      if(e.code==='Space'&&this.screen==='film'){e.preventDefault();this.freezeFilm();return;}
      if(e.code==='Escape'&&this.screen!=='home'&&this.screen!=='loading') {
        e.preventDefault();this.back();
      }
      if(e.code==='Enter'&&this.screen==='home'&&!e.target.closest?.('button')){
        e.preventDefault();this.action(this.recovery?'recover':'start');
      }
    });
    // The first user gesture unlocks sound, including on iOS.
    window.addEventListener('pointerdown',event=>{
      // WebKit can deliver a synthetic mouse click after a finger tap.
      // Only a physical pointer-down should change the control hints.
      if(event.pointerType)this.input.touch=event.pointerType!=='mouse';
      const action=event.target.closest?.('[data-act]')?.dataset.act;
      if(action==='soundtrack'||action==='audio')return;
      // Do not download the full song on a direct jump to a mission.
      this.audio.unlock(stayOnScore(action));
    },{passive:true,capture:true});
    // A non-mouse pointer can gain user activation only on release. Menu
    // buttons do this via click, but a tap on the artwork has no action.
    panel.addEventListener('pointerup',event=>{
      if(this.screen==='home'&&event.pointerType!=='mouse'&&!event.target.closest?.('[data-act]')&&
          this.audio.ctx?.state==='suspended')this.audio.unlock();
    },{passive:true});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        this.pause();
        if(this.screen==='film'&&!this.filmPaused)this.freezeFilm();
        if(this.screen==='replay'&&!this.held)this.toggleClip();
      }
      this.audio.visibility(document.hidden);
    });
    window.addEventListener('blur',()=>this.pause());
    window.addEventListener('pagehide',()=>this.pause());
    window.addEventListener('resize',()=>this.resize());
    window.visualViewport?.addEventListener('resize',()=>this.resize());
    for(const name of ['fullscreenchange','webkitfullscreenchange']){
      document.addEventListener(name,()=>{
        screens.refreshTools(this.o);
        this.resize();
      });
    }
    scene.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      this.lost=true;
      this.pause();
      if(this.screen==='film')this.finishFilm();
      if(this.screen==='replay')this.closeReplay();
      this.notify(tr("Restoring graphics…","Grafik wird wiederhergestellt …"));
    });
    scene.addEventListener('webglcontextrestored',()=>{
      this.lost=false;
      try {
        this.renderer=new Renderer(scene,this.resources,this.level());
        if(this.inMatch){
          this.renderer.reduced=this.o.reduced;
          this.renderer.forest=this.o.forest;
          this.renderer.mount(this.game);
          this.renderer.zoomFraction=this.w.player.scoped;
          this.resize();
        } else if(this.screen==='armory'||this.screen==='robots')this.catalog();
        this.notify(tr("Graphics restored","Grafik wiederhergestellt"));
      } catch(e){this.fail(e);}
    });
  }
  level(){
    if(this.o.quality<3)return this.o.quality;
    const small=(navigator.deviceMemory||6)<=3||(navigator.hardwareConcurrency||6)<=3;
    return small?0:this.input.touch?1:2;
  }
  notify(message){
    clearTimeout(this.timer);
    const el=byId('notice');
    el.textContent=message;
    el.classList.add('show');
    this.timer=setTimeout(()=>el.classList.remove('show'),2800);
  }
  show(name){
    this.screen=name;
    const playing=name==='play';
    document.body.dataset.screen=name;
    document.body.classList.toggle('reduced',this.o.reduced);
    document.body.classList.toggle('in-match',!!this.inMatch);
    panel.hidden=playing;
    field.hidden=!this.inMatch&&name!=='film';
    field.inert=!playing;
    const mode=musicScene(name,this.trail,this.inMatch);
    if(name!=='replay')this.audio.show(mode);
    const p=this.profile;
    let html='';
    switch(name){
      case 'home': html=screens.home(p,this.recovery?.world); break;
      case 'archive': html=screens.archive(p,this.group,this.tape);break;
      case 'settings': html=screens.settings(p,this.inMatch);break;
      case 'missions': html=screens.missions(p,this.checkpoint(this.o.mission));break;
      case 'pack': html=screens.pack(p);break;
      case 'armory': html=screens.armory(p);break;
      case 'robots': html=screens.machines(p,this.unit,this.magnification);break;
      case 'help': html=screens.guide(p,this.touchHelp,this.inMatch);break;
      case 'pause': html=screens.pause(p,this.w,this.recorder.best,this.checkpoint(this.w.mission));break;
      case 'replay': html=screens.replay(this.o,this.recorder.best);break;
      case 'film': html=screens.epilogue(this.o);break;
      case 'result': html=screens.result(p,this.w,this.record,this.recorder.best,this.checkpoint(this.w.mission));break;
      case 'loading': html=screens.loading(this.chapter);break;
    }
    if(scene.parentElement!==field)field.prepend(scene);
    panel.innerHTML=html;
    this.title.mount(panel.querySelector('[data-act="soundtrack"]'),name==='home');
    if(name==='archive'){
      this.tape=panel.querySelector('.radio-desk').dataset.id;
      panel.querySelector('.tape.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    if(name==='settings')this.offline.refresh();
    if(name==='armory'||name==='robots')this.catalog().catch(error=>this.fail(error));
    if(name==='pause'){
      const chart=byId('chart'),redraw=()=>drawMap(chart,this.w,this.renderer.ground,this.game);
      if(this.w.mission>=K.T3)mountChart(chart,chartPoint(this.w,this.w.player.pos),redraw);
      else redraw();
    }
    if(!playing&&name!=='loading')panel.scrollTop=0;
  }
  caption(line,id,t){
    if(this.screen==='archive'){
      if(this.audio?.radio)screens.tapeProgress(this.audio.radio,t,line);
      return;
    }
    const show=showLine(line,this.o);
    const caption=byId('caption');
    screens.caption(caption,this.screen==='play'||this.screen==='film'?show:null,this.o);
    this.hud?.measureCaption(this.screen==='play'?caption:null);
    if(this.screen==='result')screens.caption(byId('result-caption'),show,this.o);
  }
  playTape(time=0){
    if(!this.tape)return;
    const radio=this.audio.radio;
    radio.archive(this.tape,time);
    screens.tapeProgress(radio);
  }
  open(name){this.trail.push(this.screen);this.show(name);}
  back(){
    if(this.confirming){this.closeDialog();return;}
    if(this.screen==='replay'){this.closeReplay();return;}
    if(this.screen==='film'){this.finishFilm(true);return;}
    if(this.screen==='pause'){this.resume();return;}
    if(this.screen==='result'||this.screen==='error'){this.home();return;}
    this.show(this.trail.pop()||'home');
  }
  home(){
    if(this.inMatch&&this.chapter)this.slot.clear();
    this.inMatch=false;
    this.trail=[];
    this.input.stop();
    this.confirming=false;
    this.show('home');
  }
  async fullscreen(){
    try{
      const root=document.documentElement;
      if(screens.isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    } catch {this.notify(tr("Full screen is unavailable in this browser window.","Vollbild ist in diesem Browserfenster gesperrt."));}
  }
  placePin(choice){
    if(this.screen!=='pause'||this.confirming)return;
    const {w,game}=this;
    if(choice){
      const {x,z}=choice.pos;
      if(!game.waypoint(x,z,choice.link)){
        this.notify(Math.hypot(x-w.player.pos.x,z-w.player.pos.z)<2.15?tr("Already at waypoint","Schon am Wegpunkt"):tr("No route to this point","Hier ist kein Weg erreichbar"));
        return;
      }
    }else game.clearWaypoint();
    this.audio.cue(choice?1:0,.51,1.27);
    this.w=game.world;
    this.slot.save(this.w,this.audio.radio);
    drawMap(byId('chart'),this.w,this.renderer.ground,this.game);
  }
  closeDialog(){
    panel.querySelector('.dialog-back')?.remove();
    const page=panel.querySelector('.page');
    if(page)page.inert=false;
    this.confirming=false;
  }
  action(id,value,event){
    if(id==='soundtrack'){
      this.audio.toggleMenu();
      this.profile.save();
      screens.refreshTools(this.o);
      if(!this.audio.ctx)this.notify(tr('Audio unavailable','Ton ist nicht verfügbar'));
      return;
    }
    if(id==='audio'){
      if(this.o.volume===0){this.o.volume=82;this.o.muted=false;}
      else this.o.muted=!this.o.muted;
      this.profile.save();
      this.audio.unlock();
      if(songs[this.audio.screen])this.audio.selectScore();
      this.audio.radio.sync();this.audio.update();
      if(this.screen==='replay')this.clipAudio();
      if(this.screen==='settings'){
        const slider=panel.querySelector('[data-option="volume"]');
        slider.value=this.o.volume;
        slider.nextElementSibling.textContent=this.o.volume+' %';
      }
      screens.refreshTools(this.o);
      this.title.status();
      return;
    }
    this.audio.unlock(stayOnScore(id));
    this.audio.cue(['start','training','again','next'].includes(id)?1:0,.51);
    if(['home','again','cancel'].includes(id))this.closeDialog();
    switch(id){
      case 'link':
        if(this.o.mission>5)break;
        this.o.linked=!this.o.linked;
        this.profile.save();
        this.show('missions');
        panel.querySelector('[data-act="link"]').focus({preventScroll:true});
        break;
      case 'route':this.placePin(this.w.path.count?null:cyclePin(this.w));break;
      case 'offline':this.offline.install();break;
      case 'fullscreen':this.fullscreen();break;
      case 'film':this.movie('archive');break;
      case 'freeze':this.freezeFilm();break;
      case 'replay':this.openReplay();break;
      case 'roll':this.toggleClip();break;
      case 'restartClip':this.scrub(0);this.toggleClip();break;
      case 'skip':this.finishFilm(true);break;
      case 'archive':
        this.tape='';
        this.audio.archiveNo=this.group=this.o.mission;
        this.open('archive');break;
      case 'group':
        this.tape='';
        this.audio.archiveNo=this.group=value;
        this.show('archive');break;
      case 'tape':{
        const id=screens.archiveTrack(this.profile,this.group,value);
        if(id&&this.tape!==id){
          this.tape=id;this.show('archive');
        }
        this.playTape();break;
      }
      case 'seek':this.playTape(dialogue[this.tape].lines[value].at);break;
      case 'rewind':this.playTape();break;
      case 'listen':{
        const radio=this.audio.radio;
        if(!radio.current)this.playTape();
        else {radio.pause(!radio.paused);this.audio.update();screens.tapeProgress(radio);}
        break;
      }
      case 'home':this.home();break;
      case 'back':this.back();break;
      case 'recover':if(this.recovery)this.start(this.recovery.world.mission,this.recovery);break;
      case 'start':this.start(this.o.mission);break;
      case 'training':this.start(0);break;
      case 'fromPad':{
        const entry=this.checkpoint(value);
        if(entry)this.start(value,entry);
        else this.notify(tr('Checkpoint unavailable','Sicherung nicht verfügbar'));
        break;
      }
      case 'again':this.start(this.chapter);break;
      case 'next':this.start(Math.min(K.LAST_MISSION,this.chapter+1));break;
      case 'resume':this.resume();break;
      case 'missions':
        if(this.screen==='result')this.home();
        this.open('missions');break;
      case 'pack':this.open('pack');break;
      case 'instrument':case 'perk':case 'round-a':case 'round-b':{
        const scroll=panel.querySelector('.pack-list').scrollTop;
        selectKit(this.profile,id,value);this.show('pack');
        panel.querySelector('.pack-list').scrollTop=scroll;
        const selected=panel.querySelector(`[data-act="${id}"][data-value="${value}"]`);
        if(!selected.disabled)selected.focus({preventScroll:true});
        break;
      }
      case 'armory':this.open('armory');break;
      case 'robots':this.open('robots');break;
      case 'unit':
        this.unit=value;
        this.magnification=1;
        this.orbit=-.38;this.elevation=robots[value].kind===K.DRONE?.32:.123;
        this.show('robots');break;
      case 'enlarge':
        this.magnification=this.magnification===1?1.69:1;
        event.target.closest('button').setAttribute('aria-pressed',String(this.magnification>1));
        this.redrawTable?.();
        break;
      case 'settings':this.open('settings');break;
      case 'help':this.touchHelp=this.input.touch;this.open('help');break;
      case 'touch':case 'mouse':this.touchHelp=id==='touch';this.show('help');break;
      case 'choose':this.o.mission=value; this.profile.save();this.show('missions');break;
      case 'kit':this.o.kit=value;this.profile.save();this.show('armory');break;
      case 'defaults':{
        const {mission,kit}=this.o;
        Object.assign(this.o,defaults,{mission,kit});
        this.language();
        this.audio.update();
        this.profile.save();
        this.show('settings');
        break;
      }
      case 'leave':case 'restart':
        this.confirming=true;
        panel.querySelector('.page').inert=true;
        panel.insertAdjacentHTML('beforeend',screens.confirmDialog(id));
        panel.querySelector('[data-act="cancel"]').focus();
        break;
    }
  }
  configure(el){
    const option=el.dataset.option;
    if(!(option in defaults))return;
    const value=el.type==='checkbox'?el.checked:Number(el.value);
    this.o[option]=value;
    if(option==='language'){
      this.language();
      this.show('settings');
      panel.querySelector('[data-option="language"]').focus({preventScroll:true});
    }
    if(el.type==='range')el.nextElementSibling.textContent=value+' %';
    if(option==='volume'&&value>0){this.o.muted=false;this.audio.unlock();}
    if(option==='music'&&value>0)this.audio.menuPaused=false;
    if(option==='music'||option==='volume'&&songs[this.audio.screen])this.audio.selectScore();
    if(option==='speech')this.audio.radio.sync();
    if(option==='difficulty')byId('difficulty-hint').textContent=screens.difficultyHint(value,this.inMatch);
    this.audio.update();
    if(option==='volume')screens.refreshTools(this.o);
    this.profile.save();
    document.body.classList.toggle('reduced',this.o.reduced);
  }
  async init(){
    if(this.renderer)return;
    try{
      this.pending??=Promise.all([loadResources(),Simulation.load(),document.fonts.ready]);
      const [resources,game]=await this.pending;
      if(this.renderer)return;
      this.resources=resources;
      this.game=game;
      this.renderer=new Renderer(scene,resources,this.level());
    } catch(error) {
      this.pending=null;
      throw error;
    }
  }
  async catalog(){
    const table=byId('turntable');
    if(!table)return;
    await this.init();
    if(!table.isConnected)return;
    table.append(scene);
    const machine=this.screen==='robots';
    const draw=()=>{
      if(!table.isConnected||!table.offsetWidth)return;
      this.renderer.resize(table.clientWidth,table.clientHeight,Math.min(devicePixelRatio,1.6));
      if(machine)this.renderer.inspect(robots[this.unit].kind,this.orbit,this.elevation,this.magnification);
      else this.renderer.catalog(this.o.kit,this.angle,this.tilt);
    };
    let scheduled=false;
    const turn=(dx,dy)=>{
      if(machine){
        this.orbit+=dx*.012;
        this.elevation=clamp(this.elevation+dy*.013,-1.03,1.32);
      }else{
        this.angle+=dx*.012;
        this.tilt=clamp(this.tilt+dy*.013,-1.23,1.23);
      }
      if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw();});}
    };
    let pointer=null;
    table.onpointerdown=e=>{
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
      table.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    table.onpointermove=e=>{
      if(e.pointerId!==pointer?.id)return;
      turn(e.clientX-pointer.x,e.clientY-pointer.y);
      pointer.x=e.clientX;pointer.y=e.clientY;
    };
    table.onpointerup=table.onpointercancel=()=>{pointer=null;};
    table.onkeydown=e=>{
      const dir={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowDown:[0,12],ArrowUp:[0,-12]}[e.code];
      if(dir){turn(...dir);e.preventDefault();}
    };
    this.redrawTable=draw;
    draw();
    // WebKit can discard the first transparent WebGL frame when a canvas
    // moves from the hidden playfield. Repaint once after it is composited.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(table.isConnected&&this.redrawTable===draw)draw();
    }));
  }
  resize(){
    if(this.screen==='armory'||this.screen==='robots'){this.redrawTable?.();return;}
    if(this.screen==='replay'&&!this.lost){
      this.renderer.resize(field.clientWidth,field.clientHeight);
      this.drawReplay();return;
    }
    if((this.screen==='film'||this.screen==='result'&&this.renderer?.w!==this.w)&&this.renderer&&!this.lost){
      this.renderer.resize(field.clientWidth,field.clientHeight);
      this.renderer.endFrame(this.filmTime);return;
    }
    if(!this.inMatch||!this.renderer||this.lost)return;
    const width=field.clientWidth,height=field.clientHeight;
    if(!width||!height)return;
    this.renderer.resize(width,height);
    this.hud.resize(width,height);
    if(this.screen==='pause'&&byId('chart'))drawMap(byId('chart'),this.w,this.renderer.ground,this.game);
    if(this.screen!=='play'&&this.renderer.stage&&this.w===this.renderer.w){
      this.hud.draw(this.w,this.renderer.draw(0),this.renderer.zoomFraction,0);
    }
  }
  async start(mission,resume=null){
    if(this.screen==='loading')return;
    this.input.stop();
    this.confirming=false;
    this.chapter=mission;
    this.trail=[];
    this.inMatch=false;
    this.show('loading');
    this.audio.prepare(mission);
    try {
      await frame();
      await this.init();
      if(this.lost)throw Error(tr("Graphics interrupted. Try again in a moment.","Grafik ist unterbrochen. Versuche es in einem Moment erneut."));
      byId('status').textContent=tr("Building terrain and shadows","Gelände und Schatten werden berechnet");
      await frame();
      if(resume){
        try{this.w=this.slot.restore(this.game,resume);}
        catch(error){this.slot.clear();this.recovery=null;throw error;}
      }else{
        const seed=mission>=K.T3?Math.floor(Math.random()*65536):0;
        this.game.begin(mission,this.o.kit,this.o.difficulty,this.o.linked,{...this.profile.pack,seed});
        this.w=this.game.step(.001);
      }
      const r=this.renderer;
      r.forest=this.o.forest;
      r.level=this.level(); r.scale=1;
      r.reduced=this.o.reduced;
      r.resize(window.innerWidth,window.innerHeight);
      r.mount(this.game);
      if(resume)r.zoomFraction=this.w.player.scoped;
      this.recorder=new Recorder(this.w.highlight.distance);
      this.hud.reset(this.w);
      byId('status').textContent=tr("Comms online","Funkverbindung steht");
      this.inMatch=true;
      this.launch();
      this.audio.begin(mission,resume);
      if(mission){
        if(!resume)this.slot.clear();
        this.recovery=null;
      }
      if(document.hidden)this.pause();
    } catch(error){this.fail(error);}
  }
  launch(){
    this.show('play');
    this.input.start(this.w.player,this.w.ops);
    this.hud.el.drawer.hidden=true;
    this.hud.el.kit.setAttribute('aria-expanded','false');
    this.resize();
    // Supply a complete first frame before the caption clock starts.
    const r=this.renderer;
    this.hud.draw(this.w,r.draw(0,null,true),r.zoomFraction,0);
    this.last=0;this.samples=0;this.elapsed=0;this.warmup=7;
    this.raf=requestAnimationFrame(this.run);
  }
  pause(){
    if(this.screen!=='play')return;
    cancelAnimationFrame(this.raf);
    this.input.stop();
    this.show('pause');
    this.slot.save(this.w,this.audio.radio);
  }
  resume(){
    if(this.screen!=='pause'||this.confirming||this.lost)return;
    const r=this.renderer;
    r.reduced=this.o.reduced;
    if(this.level()!==r.level||r.forest!==this.o.forest){
      r.forest=this.o.forest;
      r.scale=1;
      r.mount(this.game,this.level());
      r.zoomFraction=this.w.player.scoped;
    } else if(this.o.quality!==3)r.scale=1;
    this.launch();
  }
  adapt(dt){
    if(this.o.quality!==3||this.warmup-->0)return;
    this.elapsed+=dt;
    this.samples++;
    if(this.elapsed<1.38)return;
    const ms=this.elapsed*1000/this.samples,r=this.renderer;
    const scale=clamp(r.scale+(ms>37?-.14:ms>27?-.065:ms<19?.045:0),.55,1);
    if(Math.abs(r.scale-scale)>.01){
      r.scale=scale;
      r.resize(field.clientWidth,field.clientHeight);
    }
    this.elapsed=this.samples=0;
  }
  advance(dt,dx,dy,forward,right,buttons,zoom,assist){
    const w=this.w=this.game.step(dt,dx,dy,forward,right,buttons,zoom,assist);
    this.recorder.sample(w);
    for(let i=0;i<w.event_count;i++){
      const event=w.events[i];
      this.renderer.event(event);this.hud.event(event,w);this.audio.event(event,w);
      if(event.kind===K.CHECKPOINT&&!this.safeSlot(w.mission).save(w,this.audio.radio)){
        this.hud.notify(w,tr('Storage unavailable','Speicher nicht verfügbar'),'#ffb386',3,6);
      }
      if(this.input.touch&&this.o.haptics&&navigator.vibrate&&[K.SHOT,K.WOUND,K.OBJECTIVE].includes(event.kind)){
        navigator.vibrate(event.kind===K.SHOT?16:event.kind===K.WOUND?35:[10,30,15]);
      }
    }
    return w.state===K.PLAY;
  }
  present(dt){
    const w=this.w,r=this.renderer;
    this.audio.pulseAt(w);
    const cam=r.draw(dt,null,true);
    this.hud.draw(w,cam,r.zoomFraction,dt);
    if(w.state!==K.PLAY){
      this.input.stop();
      if(w.mission)this.slot.clear();
      if(w.mission>=K.T3&&w.state===K.WON)this.safeSlot(w.mission).clear();
      this.record=this.profile.record(w);
      if(w.state===K.WON&&w.mission===5)this.movie('result');
      else this.show('result');
      return;
    }
  }
  run(now){
    if(this.screen!=='play')return;
    try{
      const actual=this.last?(now-this.last)*.001:1/60;
      this.last=now;
      const dt=clamp(actual,.001,.12);
      this.adapt(actual);
      const input=this.input.sample(dt);
      const {forward,right,buttons,dx,dy,zoom,assist}=input;
      const substeps=Math.max(1,Math.ceil(dt*60-.025));
      for(let j=0;j<substeps;j++){
        const held=buttons&(K.RUN|K.STEADY|K.ASCEND|K.DESCEND);
        if(!this.advance(dt/substeps,j?0:dx,j?0:dy,forward,right,j?held:buttons,j?0:zoom,assist))break;
      }
      this.present(dt);
      if(this.w.state===K.PLAY)this.raf=requestAnimationFrame(this.run);
    } catch(error){this.fail(error);}
  }
  openReplay(){
    if(!['pause','result'].includes(this.screen)||!this.recorder.best||this.lost)return;
    const r=this.renderer;
    this.clipFrom=this.screen;
    this.fromVillage=r.w!==this.w;
    if(this.fromVillage)r.mount(this.game);
    this.audio.radio.pause(true);
    this.clip=new Flight(r.stage,this.recorder.best);
    this.clipTime=this.o.reduced?strikeAt+.68:0;
    this.held=this.o.reduced;
    this.show('replay');
    this.drawReplay();
    if(!this.held)this.roll();
  }
  clipAudio(){
    const audio=this.audio;
    audio.endFlight();
    if(this.held||this.o.muted)return;
    const clip=this.clip;
    audio.ready?.then(()=>{
      if(clip===this.clip&&!this.held&&!this.o.muted){
        audio.playFlight(this.clipTime,clip.h.kind,strikeAt);
      }
    });
  }
  roll(){
    if(this.clipTime>=duration)this.clipTime=0;
    this.held=false;
    this.last=performance.now();this.samples=0;this.elapsed=0;this.warmup=2;
    this.clipAudio();
    this.raf=requestAnimationFrame(now=>this.playReplay(now));
  }
  scrub(seconds){
    cancelAnimationFrame(this.raf);
    this.audio.endFlight();
    this.held=true;
    this.clipTime=clamp(seconds,0,duration);
    this.drawReplay();
  }
  toggleClip(){
    if(this.held)this.roll();
    else this.scrub(this.clipTime);
  }
  playReplay(now){
    if(this.screen!=='replay'||this.held)return;
    const elapsed=Math.max(0,(now-this.last)*.001);
    this.last=Math.max(now,this.last);
    this.clipTime=Math.min(duration,this.clipTime+elapsed);
    if(this.clipTime>=duration){this.scrub(duration);return;}
    this.adapt(elapsed);
    this.drawReplay();
    this.raf=requestAnimationFrame(t=>this.playReplay(t));
  }
  drawReplay(){
    this.renderer.replay(this.clip,this.clipTime);
    screens.replayProgress(this.clipTime,this.held,this.clipTime/duration);
  }
  closeReplay(){
    cancelAnimationFrame(this.raf);
    this.audio.endFlight();
    this.clip=null;
    this.show(this.clipFrom);
    if(this.clipFrom==='result')this.audio.radio.pause(false);
    if(this.fromVillage&&!this.lost)this.renderer.village();
    this.resize();
  }
  async movie(from){
    // The radio clock drives the three camera angles and the signal.
    // The match is already scored. Skipping cannot change its outcome.
    this.filmReturn=from;
    this.filmTime=0;
    this.filmPaused=false;
    const radio=this.audio.radio;
    if(from==='archive'){
      this.chapter=5;
      this.show('loading');
      byId('status').textContent=tr("Loading mountain safe house","Bergversteck wird geladen");
    }else radio.pause(true);
    try {
      await this.init();
      if(this.lost)throw Error(tr("Graphics interrupted.","Grafik ist unterbrochen."));
      const r=this.renderer;
      r.reduced=this.o.reduced;
      r.level=this.level();
      r.scale=Math.min(1,r.scale);
      r.resize(window.innerWidth,window.innerHeight);
      r.forest=this.o.forest;
      r.village();
      this.show('film');
      r.endFrame(0);
      if(from==='archive')radio.archive('homecoming');
      else radio.pause(false);
      this.last=0;this.samples=0;this.elapsed=0;this.warmup=2;
      if(document.hidden)this.freezeFilm();
      this.raf=requestAnimationFrame(now=>this.playFilm(now));
    }catch(error){
      if(from==='result'){
        radio.pause(false);this.show('result');
      }else this.fail(error);
    }
  }
  playFilm(now){
    if(this.screen!=='film')return;
    const radio=this.audio.radio;
    const elapsed=this.last?Math.max(0,(now-this.last)*.001):0;
    this.last=now;
    if(!this.filmPaused&&!document.hidden){
      if(radio.current)this.filmTime=radio.position();
      else this.filmTime=Math.max(this.filmTime,dialogue.homecoming.duration)+Math.min(.2,elapsed);
      if(this.filmTime>=15.3){this.finishFilm();return;}
      if(!this.o.reduced) {
        this.adapt(elapsed);
        this.renderer.endFrame(this.filmTime);
      }
    }
    screens.filmProgress(this.filmTime,this.filmPaused);
    this.raf=requestAnimationFrame(t=>this.playFilm(t));
  }
  freezeFilm(){
    this.filmPaused=!this.filmPaused;
    this.audio.holdFilm(this.filmPaused);
    screens.filmProgress(this.filmTime,this.filmPaused);
  }
  finishFilm(skipped=false){
    cancelAnimationFrame(this.raf);
    const radio=this.audio.radio;
    if(skipped||radio.paused)radio.clear();
    if(this.filmPaused)this.audio.holdFilm(false);
    if(this.filmReturn==='archive')this.show('archive');
    else this.show('result');
  }
  fail(error){
    console.error(error);
    this.input.stop();
    this.inMatch=false;
    this.show('error');
    panel.innerHTML=`<section class="loading"><h2>${tr("Launch interrupted","Start unterbrochen")}</h2><p></p>${screens.action('home',tr("Main menu","Hauptmenü"),'back')}</section>`;
    panel.querySelector('p').textContent=error.message||tr("Failed to load game files.","Die Spieldateien konnten nicht geladen werden.");
  }
}

new Game();
