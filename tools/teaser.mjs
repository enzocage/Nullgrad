// Render a camera cut from the same world, robot rigs, recorded controls
// and scope optics as the game. No live browser or save data required.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Pilot} from '../tests/pilot.mjs';
import {K} from '../web/host/layout.js';
import {Recorder} from '../web/view/flight.js';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const small=process.argv.includes('--proof');
const width=Number(process.env.W||(small?704:1280));
const height=Number(process.env.H||(small?396:720));
const level=Number(process.env.LEVEL||(small?1:2));
const fps=24;
const folder=small?'target/qa/':'target/cut/';
fs.mkdirSync(folder,{recursive:true});
const reel=[
  ['summit',0,1],['mast',3.65,1],['coffee',5.31,6],['robot',8.12,1],
  ['first',10.48,1],['focus',12.23,1],['replay',15.2,1],['ship',20.58,2],
  ['aerial',24.24,3],['drone',26.72,3],['code',29.61,3],['gondola',31.41,4],
  ['tower',34.68,4],['friend',37.63,4],['sprint',41.11,5],['grid',45.7,5],
  ['beacon',49.34,1],['wordmark',52.83,4],['end',56,0]
];
class Take extends Pilot {
  step(buttons=0,yaw=0,pitch=0,forward=0,right=0,zoom=0){
    this.steps??=[];
    this.steps.push([.025,yaw,pitch,forward,right,buttons,zoom,0]);
    const w=super.step(buttons,yaw,pitch,forward,right,zoom);
    this.film??=new Recorder();this.film.sample(w);
    return w;
  }
}
function controls(){
  const shot=new Take(1);
  shot.wait(10);shot.shoot(shot.actors[0],true);
  assert.ok(shot.film.best?.sensor);
  const dock=new Take(2);
  dock.wait(3.1);dock.shoot(dock.actors[1]);
  assert.ok(dock.w.departure);
  const gate=new Take(5);
  gate.campaign({clear:true});
  const ready=gate.events.find(e=>e.kind===K.SYSTEM_ON);
  assert.ok(ready);
  return {hit:shot.film.best,ship:dock.steps,grid:gate.steps.slice(0,Math.ceil(ready.time*40)+1)};
}
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):
  await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
    args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('assets/ANOMALY.LICENSE',host).href);
  await page.evaluate(async({host,width,height,reel,level,controls})=>{
    const {Renderer,loadResources}=await import(host+'view/renderer.js');
    const {Simulation}=await import(host+'host/sim.js');
    const {K}=await import(host+'host/layout.js');
    const {camera,mix,clamp,xyz}=await import(host+'view/math.js');
    const {Flight}=await import(host+'view/flight.js');
    const {Hud}=await import(host+'ui/hud.js');
    const {drawLens}=await import(host+'ui/optics.js');
    const [res,s]=await Promise.all([loadResources(),Simulation.load()]);
    const r=new Renderer(document.createElement('canvas'),res,level);
    const scale=height/720;
    r.resize(width,height,1);
    const frame=document.createElement('canvas');
    frame.width=width;frame.height=height;
    const c=frame.getContext('2d',{alpha:false});
    const ui={c,cache:{},scale,cx:width/2,cy:height/2,font:15*scale,
      options:{ballistics:true},label:Hud.prototype.label};
    const logo=new Image();
    const svg=await (await fetch(host+'assets/wordmark.svg')).text();
    logo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="1638" height="312" '));
    await logo.decode();
    for(const [name,src] of [['Coord','ibm-plex-mono-500'],['Line','barlow-condensed-700']]){
      const f=await new FontFace(name,'url('+host+'assets/fonts/'+src+'.woff2)').load();
      document.fonts.add(f);
    }
    const aim=(eye,point,tan)=>{
      const [x,y,z]=point.map((a,j)=>a-eye[j]);
      return camera(eye,Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z)),tan,width/height);
    };
    const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
    const fade=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
    let prior,clip,tick=-1,flight;
    function enter(name,mission){
      if(mission===6)r.village();
      else {
        const w=s.begin(mission);
        if(controls[name])for(const args of controls[name])s.step(...args);
        if(name==='grid'&&!w.restored)throw Error('Missing grid event');
        if(!r.stage||r.atmo.sector!==mission)r.mount(s);
        else {
          r.stage.fields.length=0;r.stage.sparks.length=0;r.zoomFraction=0;
        }
        if(name==='replay')flight=new Flight(r.stage,controls.hit);
      }
      tick=-1;clip=name;
    }
    globalThis.render=t=>{
      let j=0;
      while(t>=reel[j+1][1])j++;
      const [name,start,m]=reel[j],end=reel[j+1][1];
      if(clip!==name||t<prior)enter(name,m);
      const q=t-start,u=q/(end-start),w=r.w,aspect=r.aspect;
      const dt=t>prior&&t-prior<=.05?t-prior:1/24;
      const dolly=(a,b,c,d,lo,hi=lo)=>aim(between(a,b,u),between(c,d,u),mix(lo,hi,u));
      const follow=(a,from,to,offset,len)=>{
        const p=xyz(a.pos),v=between(from,to,u);
        return aim(p.map((x,i)=>x+v[i]),p.map((x,i)=>x+offset[i]),len);
      };
      // Five evenly spaced simulation steps per frame keep turns and
      // walking smooth while preserving the original control timeline.
      const hz=120;
      const simulate=(secs,held=0,forward=0)=>{
        while(tick<Math.round(secs*hz)){
          tick++;
          const p=w.player;
          let dx=0,dy=0,flags=held,zoom=0;
          if(name==='focus'){
            const a=w.actors[0].pos,turn=tick/hz;
            const x=a.x-p.pos.x,z=a.z-p.pos.z;
            const sway=1-fade(0,1.8,turn-7);
            const yaw=Math.atan2(x+.382,-z)+sway*.029;
            const pitch=Math.atan2(a.y+2.18+.58-p.pos.y,Math.hypot(x,z))+sway*.008;
            dx=yaw-p.yaw;dy=pitch-p.pitch;
            if(tick===0)flags|=K.ADS;
            flags|=K.STEADY;
            zoom=5.1+4.4*fade(7.16,8.74,turn)-p.zoom;
          }
          if(name==='sprint'&&tick===0)dy=.04;
          if(name==='first'){
            const ramp=fade(5.31,7.06,tick/hz);
            dx=-.124+.151*ramp-p.yaw;
            dy=-.176-.0556*ramp-p.pitch;
          }
          if(name==='summit'){
            dx=tick===0?-.159:.0456/hz;
            if(tick===0)dy=.05;
          }
          s.step(1/hz,dx,dy,forward,0,flags,zoom);
          if(name==='sprint'&&tick>=6.11*hz&&Math.abs(tick-secs*hz)<=5)
            for(let i=0;i<w.event_count;i++)r.event(w.events[i]);
        }
      };
      let lens=null,scope=false;
      switch(name){
        case 'summit':simulate(q,0,.69);break;
        case 'mast':
          simulate(2+q);
          lens=dolly([-19,17,-29],[-14,20,-28],[-1,22,-59],[4,21,-64],.30);
          break;
        case 'coffee':r.endFrame(5.32+u*2.88);break;
        case 'robot':
          simulate(.5+q);
          lens=follow(w.actors[0],[-4.2,1.31,1.95],[-3.14,1.18,1.87],[0,1.54,0],.299);
          break;
        case 'first':simulate(5.31+q);break;
        case 'focus':
          simulate(7.06+q);
          scope=true;r.zoomFraction=1;
          break;
        case 'replay':r.replay(flight,q);break;
        case 'ship':
          simulate(17.27+q*3.47);
          lens=dolly([19,22,-43],[3,19,-49],[3,11,-94],[-6,11,-97],.337);
          break;
        case 'aerial':
          simulate(1+q);
          lens=dolly([31,23,1],[9,17,-10],[3,12,-56],[-6,13,-55],.32);
          break;
        case 'drone':
          simulate(3.4+q*.72);
          lens=follow(w.actors[1],[5,1.36,3.8],[3.1,.65,3.18],[0,.12,0],.206);
          break;
        case 'code':
          simulate(5+q);
          lens=dolly([10.11,8.78,-16.31],[11.3,8.88,-16.83],[12,8.38,-19],[12,8.53,-19],.244);
          break;
        case 'gondola':
          simulate(1+q);
          lens=dolly([-42,23,23],[-22,19,16],[1,21,-94],[-3,18,-79],.33);
          break;
        case 'tower':
          simulate(3.2+q*.77);
          lens=follow(w.actors[0],[-3.8,2.01,4.14],[-1.42,1.84,4.42],[0,1.63,0],.224);
          break;
        case 'friend':
          simulate(5+q);
          lens=follow(w.actors[2],[1.75,1.39,4.08],[-.65,1.2,3.17],[0,1.10,0],.264);
          break;
        case 'sprint':simulate(6.11+q,K.RUN,1);break;
        case 'grid':
          simulate(1.09+q*1.42);
          lens=dolly([-17,23,15],[-32,27,19],[2,14,-58],[1,17,-67],.35);
          break;
        case 'beacon':
          simulate(.1+q);
          lens=dolly([-81,34,-102],[-74,32,-91],[-54,31,-142],[-47,25,-144],.31);
          break;
        case 'wordmark':
          simulate(2.5+q);
          lens=camera([5,12,24],-.09+.006*q,.15+.019*u,.459,aspect);
          break;
      }
      if(name!=='replay'&&m!==6)r.draw(dt,lens,scope);
      const err=r.gl.getError();
      if(err)throw Error('WebGL '+err);
      c.drawImage(r.canvas,0,0,width,height);
      if(scope)drawLens(ui,w,r.cam,height*.469,1);
      const f=name==='wordmark'?.46+fade(.21,1,q)*.14:0;
      const shade=Math.max(f,1-fade(0,.64,t),fade(55.39,56,t));
      if(shade){c.fillStyle='rgba(4,12,18,'+shade+')';c.fillRect(0,0,width,height);}
      if(name==='wordmark'){
        c.save();c.globalAlpha=fade(0,.46,q)*(1-fade(55.37,55.94,t));
        const size=width*.488;
        c.drawImage(logo,(width-size)/2,height*.412,size,size*104/546);
        c.textBaseline='middle';c.textAlign='center';c.fillStyle='#ff713b';
        c.font=25*scale+'px Line';c.fillText('O P E R A T I O N',width*.5,height*.351);
        c.restore();
      }
      prior=t;
      return frame.toDataURL('image/jpeg',.965).split(',')[1];
    };
  },{host,width,height,reel,level,controls:controls()});
  const args=process.argv.slice(2).filter(s=>!s.startsWith('--')).map(Number);
  const times=small?(args.length?args:reel.slice(0,-1).flatMap(([,a],i)=>[a+.19,reel[i+1][1]-.23])):
    Array.from({length:fps*56},(_,i)=>i/fps).slice(args[0]??0,args[1]??fps*56);
  let frame=0,started=Date.now();
  for(const time of times){
    const number=Math.round(time*fps);
    const file=folder+(small?'proof-'+String(frame).padStart(2,'0'):String(number).padStart(5,'0'))+'.jpg';
    if(small||process.argv.includes('--replace')||!fs.existsSync(file)){
      const data=await page.evaluate(t=>globalThis.render(t),time);
      fs.writeFileSync(file,Buffer.from(data,'base64'));
    }
    frame++;
    if(small||frame%24===0||frame===times.length)console.log(frame,'/',times.length,'at',time.toFixed(2),
      'seconds · elapsed',Math.round((Date.now()-started)/1000));
  }
}finally{await browser.close();}
assert.deepEqual(errors,[]);
