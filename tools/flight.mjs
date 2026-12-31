// Render replays from inputs captured in the test campaign.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Pilot} from '../tests/pilot.mjs';
import {Recorder} from '../web/view/flight.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const w=Number(process.env.W||848),h=Number(process.env.H||390);
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
class Cameraman extends Pilot {
  step(...args){
    const w=super.step(...args);
    this.film??=new Recorder();
    this.film.sample(w);
    return w;
  }
}
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({viewport:{width:w,height:h}});
  page.on('pageerror',err=>console.error(err));
  await page.goto(new URL('assets/ANOMALY.LICENSE',host).href);
  await page.evaluate(async({host,w,h,level})=>{
    const {Renderer,loadResources}=await import(host+'view/renderer.js');
    const {Simulation}=await import(host+'host/sim.js');
    const {Flight}=await import(host+'view/flight.js');
    const [resources,sim]=await Promise.all([loadResources(),Simulation.load()]);
    const r=new Renderer(document.createElement('canvas'),resources,level);
    r.resize(w,h,1);
    globalThis.replay={r,sim,Flight};
  },{host,w,h,level:Number(process.env.LEVEL||1)});
  const shots=process.argv.slice(2);
  if(!shots.length)shots.push('1');
  for(const entry of shots){
    const [m,...times]=entry.split(':').map(Number);
    const p=new Cameraman(m);
    if(process.env.ALL)p.campaign({optional:!!m,clear:true});
    else p.shoot(p.actors.find(a=>[1,2,3,6,7,12].includes(a.kind)&&a.goal),!!process.env.SENSOR);
    const mark=p.film.best;
    assert.ok(mark);
    await page.evaluate(({mark,m})=>{
      const {r,sim,Flight}=replay;
      sim.begin(m);
      r.mount(sim);
      replay.scene=new Flight(r.stage,mark);
    },{mark,m});
    const frames=times.length?times:[.04,.93,1.37,1.94,2.38,2.81,3.02,3.14,3.48,4.2,5.58];
    for(const seconds of frames){
      const frame=await page.evaluate(t=>{
        const {r,scene}=replay;
        r.replay(scene,t);
        const err=r.gl.getError();
        if(err)throw Error('WebGL '+err);
        return r.canvas.toDataURL('image/png').split(',')[1];
      },seconds);
      const path=folder+(process.env.PREFIX||'arc')+'-'+m+'-'+seconds+'.png';
      fs.writeFileSync(path,Buffer.from(frame,'base64'));
    }
    console.log('Replay',m,'kind',mark.kind,'distance',mark.distance.toFixed(1),frames.length,'frames');
  }
}finally{await browser.close();}
