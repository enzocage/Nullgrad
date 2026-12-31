import { t } from '../host/language.js';
import { songs } from '../host/menu.js';
import { clock } from './content.js';
import { clamp } from '../view/math.js';

// The level history is read from the same Web Audio graph as the player.
// Logarithmic bins leave room for the bass and for quiet piano overtones.
export class Spectrum {
  constructor(count=54){
    this.levels=new Float32Array(count);
    this.edges=new Uint16Array(count+1);
    this.energy=0;
  }
  read(node,dt){
    if(node&&node!==this.node){
      const size=node.frequencyBinCount;
      this.samples=new Uint8Array(size);
      const resolution=node.context.sampleRate/(2*size);
      for(let j=0;j<this.edges.length;j++){
        this.edges[j]=clamp(Math.round(42*239**(j/this.levels.length)/resolution),1,size-1);
      }
    }
    this.node=node;
    if(node)node.getByteFrequencyData(this.samples);
    let sum=0;
    for(let i=0;i<this.levels.length;i++){
      let peak=0;
      if(node){
        const start=this.edges[i],end=Math.max(this.edges[i+1],start+1);
        for(let j=start;j<end;j++)peak=Math.max(peak,this.samples[j]);
      }
      const a=this.levels[i],v=clamp((peak-25)/218)**1.56;
      this.levels[i]=a+(v-a)*(1-Math.exp(-dt*(v>a?23:6.4)));
      sum+=this.levels[i];
    }
    this.energy=sum/this.levels.length;
  }
  level(u){
    const i=clamp(u)*(this.levels.length-1);
    const k=i|0;
    return this.levels[k]+(this.levels[Math.min(this.levels.length-1,k+1)]-this.levels[k])*(i-k);
  }
  clear(){
    this.node=null;
    this.energy=0;
    this.levels.fill(0);
  }
}

function randomStream(){
  let state=915;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
function scatter(area){
  const rand=randomStream();
  // Far ice dust, individual crystals, and soft flakes out of focus.
  const count=Math.floor(clamp(area/1230,276,1270));
  const result=[];
  for(let i=0;i<count;i++){
    const layer=i/count<.67?0:i/count<.964?1:2;
    const z=layer===0?.34+rand()*.41:layer===1?.79+rand()*.94:1.75+rand()*1.4;
    result.push({x:rand(),y:rand(),z,layer,life:rand()*8.3,turn:rand()*6.28,variant:rand(),
      radius:(.37+rand()*.65)*z,alpha:(.24+rand()*.65)*(layer===0?.57:layer===1?.82:.63)});
  }
  return result;
}
function softFlake(){
  const stamp=document.createElement('canvas');
  stamp.width=stamp.height=32;
  const c=stamp.getContext('2d');
  if(c){
    const g=c.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'rgba(249,254,255,.92)');
    g.addColorStop(.24,'rgba(236,248,255,.71)');
    g.addColorStop(.54,'rgba(214,243,255,.31)');
    g.addColorStop(1,'rgba(198,235,255,0)');
    c.fillStyle=g;c.fillRect(0,0,32,32);
  }
  return stamp;
}

export class Title {
  constructor(cover,audio){
    this.cover=cover;
    this.audio=audio;
    this.spectrum=new Spectrum();
    this.motion=matchMedia('(prefers-reduced-motion: reduce)');
    this.draw=this.draw.bind(this);
    this.reset=this.reset.bind(this);
    this.resize=this.resize.bind(this);
    this.audio.menuChanged=error=>this.status(error);
    this.motion.addEventListener?.('change',this.reset);
    document.addEventListener('visibilitychange',this.reset);
    window.addEventListener('resize',this.resize);
    this.elapsed=0;
  }
  mount(button,home){
    this.stop();
    this.spectrum.clear();
    this.button=button;
    if(!home){
      this.canvas?.remove();
      this.canvas=this.ctx=this.flakes=null;
    }
    this.counter=button?.querySelector('time');
    this.mini=button?.querySelector('canvas').getContext('2d');
    if(!button)return;
    if(home&&!this.canvas){
      const canvas=this.canvas=document.createElement('canvas');
      canvas.id='title-air';
      this.cover.append(canvas);
      this.ctx=canvas.getContext('2d');
      this.flake??=softFlake();
    }
    this.reset();
  }
  stop(){
    cancelAnimationFrame(this.raf);this.raf=0;
    clearTimeout(this.timer);
  }
  reset(){
    this.stop();
    if(!this.button||document.hidden)return;
    this.still=this.motion.matches||this.audio.options.reduced;
    this.last=0;this.spectrum.clear();
    this.resize();
  }
  animate(){
    // A small meter only needs frames while music is actually playing.
    if(!this.still&&!this.raf&&!document.hidden&&this.button&&this.moving)
      this.raf=requestAnimationFrame(this.draw);
  }
  get moving(){
    return this.ctx||this.mini&&this.miniVisible&&this.audio.menuPlaying;
  }
  get tickClock(){
    return this.still||!this.moving;
  }
  status(error){
    if(!this.button)return;
    const a=this.audio,button=this.button,score=a.layers.score;
    const live=a.menuPlaying;
    const {name}=songs[a.screen]||songs.home;
    const label=error?t('Retry '+name,name+' erneut starten'):live?
      t('Pause '+name,name+' pausieren'):t('Play '+name,name+' abspielen');
    button.setAttribute('aria-pressed',String(live));
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-busy',String(!!score?.song&&!score.src));
    button.title=label;
    clearTimeout(this.timer);
    if(!document.hidden){
      if(!live&&!this.ctx)this.spectrum.clear();
      if(!this.moving){cancelAnimationFrame(this.raf);this.raf=0;this.last=0;}
      this.time();
      this.meter();
      this.animate();
    }
  }
  time(){
    const a=this.audio;
    const pos=a.menuTime();
    const label=clock(pos>0||a.menuPlaying?pos:(songs[a.screen]||songs.home).seconds);
    if(this.counter.textContent!==label)this.counter.textContent=label;
    if(a.menuPlaying&&this.tickClock)this.timer=setTimeout(()=>this.time(),1000);
  }
  resize(){
    if(!this.button||document.hidden)return;
    this.miniVisible=!!this.mini?.canvas.clientWidth;
    if(!this.ctx){this.status();return;}
    this.status();
    const w=this.w=this.cover.clientWidth,h=this.h=this.cover.clientHeight;
    if(!(w&&h))return;
    const eco=this.audio.options.quality===0;
    this.interval=eco?45:30;
    const dpr=Math.min(devicePixelRatio||1,eco?1:1.75,Math.sqrt((eco?900000:1760000)/(w*h)));
    this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.size=clamp(Math.sqrt(w*h/910000),.75,1.65);
    this.flakes=scatter(w*h);
    this.portrait=w/h<=1.1;
    const fit=Math.max(w/1672,h/941);
    const shift=matchMedia('(max-width:620px) and (orientation:portrait)').matches?[.76,.10]:
      this.portrait?[.72,.14]:w/h>=21/9?[.63,.34]:[.62,.48];
    this.lightX=(w-fit*1672)*shift[0]+fit*866.4;
    this.lightY=(h-fit*941)*shift[1]+fit*393;
    // Keep the portrait wave in the open part of the sky on the left,
    // respecting the original visor position as the cover crops.
    const visor=(w-fit*1672)*shift[0]+fit*1142;
    this.skyRadius=clamp(visor*.57,w*.206,w*.44);
    this.sky();
  }
  draw(now){
    this.raf=0;
    if(!this.button||document.hidden||this.still||!this.moving)return;
    this.raf=requestAnimationFrame(this.draw);
    if(this.last&&now-this.last<(this.ctx?this.interval:45))return;
    const dt=this.last?Math.min(.079,(now-this.last)/1000):1/30;
    this.last=now;this.elapsed+=dt;
    const a=this.audio;
    this.spectrum.read(a.menuPlaying?a.layers.score?.meter:null,dt);
    if(this.ctx)this.sky(dt);
    this.meter();this.time();
  }
  sky(dt=0){
    const {w,h,ctx:c,elapsed:time,size:s,still}=this;
    if(!(w&&h))return;
    c.clearRect(0,0,w,h);
    if(!still){
      this.beacon(time);
      if(this.spectrum.energy>.0004)this.wave();
    }
    const gust=still?.26:.46+.27*Math.sin(time*.93)+.19*Math.sin(1.71*time+.65)+.08*Math.sin(3.43*time);
    c.fillStyle='#e2f5ff';c.strokeStyle='#e4f6ff';c.lineCap='round';
    for(const f of this.flakes){
      const sway=still?0:Math.sin(time*(.74+f.variant)+f.turn+f.y*5.36);
      const speed=(.59+f.variant*.64)*f.z*s;
      const wind=-(39+gust*128+36*sway)*speed;
      const fall=(43+f.variant*28+sway*17)*speed;
      f.x+=dt*wind/(w+44);f.y+=dt*fall/(h+44);
      f.x-=Math.floor(f.x);f.y-=Math.floor(f.y);
      const x=f.x*(w+44)-22,y=f.y*(h+44)-22;
      const r=f.radius*s;
      // Let the menu retain its contrast, especially on a narrow phone.
      const shade=this.portrait&&f.y>.46||!this.portrait&&f.x<.34?.57:1;
      const shimmer=still?.83:.79+.21*Math.sin(f.life+time*2.7+f.y*5.3);
      c.globalAlpha=f.alpha*shade*shimmer;
      if(!f.layer){
        const d=Math.max(.73,r*1.9);c.fillRect(x,y,d,d);
      }else if(f.layer===1){
        c.lineWidth=Math.max(.78,r*1.34);c.beginPath();
        c.moveTo(x,y);c.lineTo(x-wind*.018,y-fall*.018);c.stroke();
      }else{
        const extent=3.14*r;
        c.drawImage(this.flake,x-extent,y-extent,2*extent,2*extent);
      }
    }
    c.globalAlpha=1;
  }
  beacon(t){
    // Align a slow amber beacon with the real antenna on the cover.
    const {w,ctx:c,lightX:x,lightY:y}=this;
    const a=(.5+.5*Math.cos(t*2.61))**8;
    if(x<0||x>w||a<.01)return;
    const r=(16+13*a)*this.size;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(255,215,146,.92)');
    g.addColorStop(.12,'rgba(255,94,34,.5)');
    g.addColorStop(1,'rgba(255,83,24,0)');
    c.fillStyle=g;c.globalAlpha=a;c.fillRect(x-r,y-r,2*r,2*r);
    c.fillStyle='#ffc386';c.globalAlpha=a*.44;
    c.fillRect(x-r*1.53,y-.53,r*3.06,1.06);
    c.globalAlpha=1;
  }
  wave(){
    const {w,h,ctx:c,spectrum:v,portrait:vertical}=this;
    // Keep the signal below the weapon on wide screens and above the
    // wordmark when the narrow portrait layout moves it to the bottom.
    const mid=h*(vertical?Math.max(.191,116/h):.832);
    const peak=Math.min(h*(vertical?.044:.095),vertical?48:94);
    const cx=vertical?this.skyRadius*.88:w*.576;
    const step=vertical?clamp(w/174,1.9,5):clamp(w/292,3,7);
    const radius=vertical?this.skyRadius:w*.452;
    const left=Math.round(radius/step);
    const g=c.createLinearGradient(cx-radius,0,cx+radius,0);
    g.addColorStop(0,'rgba(135,184,212,0)');
    g.addColorStop(.32,'rgba(158,211,240,.42)');
    g.addColorStop(.49,'rgba(211,240,251,.64)');
    g.addColorStop(.5,'rgba(255,137,78,.92)');
    g.addColorStop(.51,'rgba(211,240,251,.64)');
    g.addColorStop(.76,'rgba(157,211,238,.41)');
    g.addColorStop(1,'rgba(135,184,212,0)');
    c.strokeStyle=g;c.lineWidth=step*.31;c.lineCap='round';
    c.globalAlpha=clamp(v.energy*2.32,.025,vertical?.54:.64);
    c.beginPath();
    for(let i=-left;i<=left;i++){
      const u=Math.abs(i/left),x=cx+step*i;
      const a=v.level(u);
      const y=peak*(.012+a*(.85+.15*Math.sin(i*2.39)))*(1-.29*u);
      c.moveTo(x,mid-y);c.lineTo(x,mid+y*.62);
    }
    c.stroke();
    c.globalAlpha=clamp(v.energy*2.05,0,vertical?.56:.7);
    c.lineWidth=.85;
    for(let j=0;j<2;j++){
      c.beginPath();
      for(let i=-left;i<=left;i++){
        const u=Math.abs(i/left);
        const a=v.level(u)*.55+v.level(clamp(u-.043))*.24+v.level(clamp(u+.043))*.21;
        const y=mid+(j?1:-1)*peak*a*(j?.69:1.13);
        c.lineTo(cx+step*i,y);
      }
      c.stroke();
    }
    c.globalAlpha=1;
  }
  meter(){
    const c=this.mini;
    if(!c||!this.miniVisible)return;
    c.clearRect(0,0,220,56);
    const lit=this.audio.menuPlaying,power=this.spectrum;
    for(let i=0;i<36;i++){
      const u=i/35;
      const v=lit&&!this.still?power.level(u):.12+.32*(.5+.5*Math.sin(i*2.06))*(1-u*.68);
      const h=3+Math.round(45*v);
      c.fillStyle=lit?(i<7?'#ff8752':'#c3e3ed'):'#bbd0dcaa';
      c.fillRect(3+i*6,28-h*.5,3,h);
    }
  }
}
