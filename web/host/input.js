import { K } from './layout.js';
import { clamp } from '../view/math.js';

const actionKeys={Space:K.ADS,KeyR:K.RELOAD,KeyC:K.CROUCH,KeyT:K.HEAT,
  KeyQ:K.SWAP,KeyG:K.DECOY,KeyX:K.JAM,KeyZ:K.PRONE,KeyF:K.FIRE,Tab:K.SWAP,
  KeyB:K.BINOCULARS,KeyV:K.FLY,KeyH:K.SCAN,KeyE:K.USE,KeyJ:K.CAMERA_VIEW,KeyY:K.ZERO,KeyN:K.TRAVEL,
  Digit3:K.LOAD_A,Digit4:K.LOAD_B,Digit5:K.PATCH,Digit6:K.EMITTER,Digit7:K.TRIP,Digit8:K.ARC,Digit9:K.BAIT};
const reserved=new Set([...Object.keys(actionKeys),'KeyW','KeyS','KeyA','KeyD','KeyM','KeyP',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ControlLeft','ControlRight','ShiftLeft',
  'ShiftRight','Escape','Digit1','Digit2','Equal','Minus','NumpadAdd','NumpadSubtract']);
const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// Pointer capture keeps each thumb in its original role across the centre
// line. Taps are committed on release so a drag cannot also fire a shot.
export class Controls {
  constructor(field,options,onPause,unlock){
    this.field=field;
    this.options=options;
    this.pause=onPause;
    this.unlock=unlock;
    this.active=false;
    this.touch=!!(globalThis.matchMedia?.('(pointer:coarse)').matches || navigator.maxTouchPoints);
    this.clear();
    field.addEventListener('pointerdown',e=>this.down(e));
    field.addEventListener('pointermove',e=>this.move(e));
    field.addEventListener('pointerup',e=>this.up(e,false));
    field.addEventListener('pointercancel',e=>this.up(e,true));
    field.addEventListener('lostpointercapture',e=>{if(e.pointerType!=='mouse'||this.lift.has(e.pointerId))this.up(e,true);});
    field.addEventListener('contextmenu',e=>e.preventDefault());
    field.addEventListener('wheel',e=>{
      if(!this.active)return;
      e.preventDefault();
      const direction=Math.sign(e.deltaY);
      this.zoom-=direction*Math.min(1,Math.abs(e.deltaY)*(e.deltaMode?.31:.01));
    },{passive:false});
    window.addEventListener('keydown',e=>this.key(e,true));
    window.addEventListener('keyup',e=>this.key(e,false));
    document.addEventListener('pointerlockchange',()=>{
      if(this.locked) {
        this.wasLocked=true;
        this.mouse=null;
        if(!this.active)document.exitPointerLock();
      } else if(this.wasLocked){
        this.wasLocked=false;
        if(this.active)this.pause();
      }
    });
    document.addEventListener('pointerlockerror',()=>{this.lockFailed=true;});
  }
  clear(){
    this.keys=new Set();
    this.pointers=new Map();
    this.lift=new Map();
    this.pinch=null;
    this.mouse=null;
    this.mouseReady=false;
    this.edges=0;
    this.dx=this.dy=this.zoom=0;
    this.seenMove=this.seenScope=this.seenShot=this.seenLook=false;
  }
  start(player,ops) {
    this.ops=ops;
    this.clear();
    this.player=player;
    this.active=true;
  }
  stop(){
    this.active=false;
    this.clear();
    if(this.locked)document.exitPointerLock();
  }
  get locked(){ return document.pointerLockElement===this.field; }
  lock(){
    if(!this.touch&&!this.locked&&this.field.requestPointerLock&&!this.lockFailed){
      try {this.field.requestPointerLock()?.catch(()=>{this.lockFailed=true;});}
      catch {this.lockFailed=true;}
    }
  }
  key(e,down){
    if(!this.active||!reserved.has(e.code)||e.metaKey||e.altKey)return;
    e.preventDefault();
    if(!down){this.keys.delete(e.code);return;}
    if(e.repeat||this.keys.has(e.code))return;
    if(['Escape','KeyM','KeyP'].includes(e.code)){this.pause();return;}
    this.keys.add(e.code);
    const axis=this.ops?.lens===2&&(e.code==='KeyE'?K.ASCEND:e.code==='KeyC'?K.DESCEND:0);
    this.edges|=axis||actionKeys[e.code]||0;
    if(e.code==='Digit1'&&this.player.weapon===3||e.code==='Digit2'&&this.player.weapon!==3) this.edges|=K.SWAP;
    if(e.code==='Equal'||e.code==='NumpadAdd') this.zoom+=.65;
    if(e.code==='Minus'||e.code==='NumpadSubtract')this.zoom-=.65;
  }
  hud(action){
    if(!this.active)return;
    if(action==='map')this.pause();
    else this.edges|=K[action]||0;
  }
  down(e){
    if(!this.active)return;
    const target=e.target.closest?.('[data-press]');
    if(target){
      const action=target.dataset.press;
      if(this.ops?.lens===2&&(action==='ASCEND'||action==='DESCEND')){
        e.preventDefault();
        target.setPointerCapture(e.pointerId);
        this.lift.set(e.pointerId,K[action]);
        this.edges|=K[action];
      }
      return;
    }
    this.unlock();
    e.preventDefault();
    const x=e.clientX,y=e.clientY;
    this.touch=e.pointerType!=='mouse';
    if(!this.touch){
      if(e.button===2){this.edges|=K.ADS;return;}
      if(e.button!==0)return;
      if(this.locked&&this.mouseReady){this.edges|=K.FIRE;return;}
      this.mouse={x,y,total:0};
      this.field.setPointerCapture(e.pointerId);
      return;
    }
    this.field.setPointerCapture(e.pointerId);
    const role=(x<this.field.clientWidth*.46)!==this.options.lefty?'move':'look';
    const now=performance.now();
    const pointer={role,x,y,x0:x,y0:y,when:now,travel:0,stationary:now,aimX:x,aimY:y,cancel:false};
    this.pointers.set(e.pointerId,pointer);
    if(this.pointers.size===2 && (this.player.scoped||this.ops?.lens)){
      const [a,b]=this.pointers.values();
      if(a.travel<13 || a.role===b.role) {
        this.pinch={a,b,span:span(a,b)};
        a.cancel=b.cancel=true;
      }
    }
    if(this.pointers.size>=3)pointer.cancel=true;
  }
  look(dx,dy,touch){
    const o=this.options;
    const minSide=Math.min(this.field.clientWidth,this.field.clientHeight);
    const speed=(touch?2.16/Math.max(300,minSide):.00225)*o.sensitivity/100;
    const scope=this.player.scoped?o.scopeSpeed/(100*this.player.zoom):1;
    this.dx+=dx*speed*scope;
    this.dy+=dy*speed*scope*(o.invert?1:-1);
    if(Math.abs(dx)+Math.abs(dy)>.6)this.seenLook=true;
  }
  move(e){
    if(!this.active)return;
    if(e.pointerType==='mouse') {
      if(this.locked) {
        if(Math.abs(e.movementX)<this.field.clientWidth&&Math.abs(e.movementY)<this.field.clientHeight)
          this.look(e.movementX,e.movementY,false);
      } else if(this.mouse){
        const m=this.mouse, dx=e.clientX-m.x,dy=e.clientY-m.y;
        m.total+=Math.abs(dx)+Math.abs(dy);
        this.look(dx,dy,false);m.x=e.clientX;m.y=e.clientY;
      }
      return;
    }
    const p=this.pointers.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    p.travel=Math.max(p.travel,Math.hypot(p.x-p.x0,p.y-p.y0));
    if(this.pinch){
      const c=this.pinch;
      const d=span(c.a,c.b);
      this.zoom+=(d-c.span)*.035;
      c.span=d;
      return;
    }
    if(p.cancel)return;
    if(p.role==='look') {
      if(p.travel>2)this.look(dx,dy,true);
      if(Math.hypot(p.x-p.aimX,p.y-p.aimY)>7) {
        p.stationary=performance.now(); p.aimX=p.x;p.aimY=p.y;
      }
    }
  }
  up(e,cancel){
    if(!this.active||this.lift.delete(e.pointerId))return;
    if(e.pointerType==='mouse'){
      if(e.button===0&&this.mouse){
        if(!cancel&&this.mouse.total<=5) {
          // Consume the activation click, even in an iframe that denies
          // pointer lock. A later click still fires in drag-to-aim mode.
          if(this.mouseReady)this.edges|=K.FIRE;
          else {this.mouseReady=true;this.lock();}
        }
        this.mouse=null;
      }
      return;
    }
    const p=this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if(!p)return;
    if(this.pinch&&(p===this.pinch.a||p===this.pinch.b))this.pinch=null;
    if(cancel||p.cancel||p.travel>9||Math.hypot(e.clientX-p.x0,e.clientY-p.y0)>9)return;
    const held=performance.now()-p.when;
    if(p.role==='move') {
      if(p.changed||this.ops?.lens)return;
      if(held>=480)this.edges|=K.PRONE;
      else if(held<340)this.edges|=this.player.scoped?K.ADS:K.CROUCH;
    } else if(this.player.scoped) {
      this.edges|=held>=225?K.STEADY|K.FIRE:K.FIRE;
    } else if(held<500) this.edges|=K.ADS;
  }
  sample(dt){
    const is=k=>Number(this.keys.has(k));
    let forward=is('KeyW')-is('KeyS'),right=is('KeyD')-is('KeyA');
    let buttons=this.edges;
    if(this.ops?.lens===2){
      if(is('KeyE'))buttons|=K.ASCEND;
      if(is('KeyC'))buttons|=K.DESCEND;
      for(const lift of this.lift.values())buttons|=lift;
    }else this.lift.clear();
    const speed=dt*(this.player.scoped?1/this.player.zoom:1)*this.options.sensitivity/100;
    this.dx+=(is('ArrowRight')-is('ArrowLeft'))*speed*1.72;
    this.dy+=(is('ArrowUp')-is('ArrowDown'))*speed*1.13;
    if(is('ShiftLeft')||is('ShiftRight'))buttons|=K.STEADY|K.RUN;
    if(is('ControlLeft')||is('ControlRight'))buttons|=K.STEADY;
    const radius=clamp(Math.min(this.field.clientWidth,this.field.clientHeight)*.103,32,63);
    for(const p of this.pointers.values()){
      if(p.cancel)continue;
      if(p.role==='move'){
        if(!this.ops?.lens&&!p.changed&&p.travel<=9&&performance.now()-p.when>=480){
          buttons|=K.PRONE;p.changed=true;
        }
        const x=p.x-p.x0,y=p.y-p.y0;
        const d=Math.hypot(x,y);
        const scale=clamp((d-6)/radius)/Math.max(d,1);
        forward-=y*scale;
        right+=x*scale;
        if(d>radius*1.64)buttons|=K.RUN;
      } else if(performance.now()-p.stationary>225)buttons|=K.STEADY;
    }
    if(forward||right)this.seenMove=true;
    if(this.player.scoped||buttons&K.ADS)this.seenScope=true;
    if(buttons&K.FIRE)this.seenShot=true;
    const sample={dx:this.dx,dy:this.dy,forward,right,buttons,zoom:this.zoom,assist:this.options.assist&&this.touch?1:0};
    this.edges=this.dx=this.dy=this.zoom=0;
    return sample;
  }
}
