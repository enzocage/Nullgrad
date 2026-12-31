// Local, repeatable before/after comparison. A 1-pixel read waits for GPU
// work. These are isolated browser timings, not predictions for a phone.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const level=Number(process.argv[2]||0);
const samples=Number(process.argv[3]||8);
const width=Number(process.env.W||568),height=Number(process.env.H||320);
try{
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto(new URL('assets/ANOMALY.LICENSE',host).href);
  await page.evaluate(async({host,width,height,level})=>{
    const {Renderer,loadResources}=await import(host+'view/renderer.js');
    const {Simulation}=await import(host+'host/sim.js');
    const {K}=await import(host+'host/layout.js');
    const [resources,sim]=await Promise.all([loadResources(),Simulation.load()]);
    const r=new Renderer(document.createElement('canvas'),resources,level),gl=r.gl;
    r.resize(width,height,1);
    globalThis.preview={r,sim,K,gl};
  },{host,width,height,level});
  const gpu=await page.evaluate(()=>{
    const gl=globalThis.preview.gl,ext=gl.getExtension('WEBGL_debug_renderer_info');
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
  });
  console.log({level,samples,width,height,gpu});
  for(const name of ['ridge','scope','night','village','switchyard','channel','ship']){
    const result=await page.evaluate(({name,samples,width,height})=>{
      const {r,gl,sim,K}=globalThis.preview;
      const village=name==='village',ads=name==='scope'||name==='ship';
      if(village)r.village();
      else {
        sim.begin(({night:4,switchyard:12,channel:15,ship:15})[name]||1);
        r.mount(sim);
        if(ads){sim.step(.016,0,0,0,0,K.ADS);r.zoomFraction=1;}
      }
      const dt=[],v=new Uint8Array(4),costs=new Map();
      for(const [key,m] of Object.entries(r.mesh)){
        if(!m||m.profile)continue;
        m.profile=m.draw;
        m.draw=function(...args){
          const cost=this.profile(...args);
          r.costs?.set(key,cost+(r.costs.get(key)||0));
          return cost;
        };
      }
      r.costs=costs;
      for(let j=0;j<samples+2;j++){
        costs.clear();
        const start=performance.now();
        if(village)r.endFrame(2+j*.061);
        else {sim.step(.025,ads?.0003:.004);r.draw(.025,null,true);}
        gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);
        if(j>=2)dt.push(Math.round(performance.now()-start));
      }
      const err=gl.getError(),median=dt.slice().sort((a,b)=>a-b)[samples>>1];
      return {median,dt,err,...r.stats,costs:[...costs.entries()].sort((a,b)=>b[1]-a[1])};
    },{name,samples,width,height});
    const {costs,...stats}=result;
    console.log(name,JSON.stringify(stats));assert.equal(result.err,0);
    if(process.argv.includes('--costs'))console.log(name,costs.map(([k,n])=>k+'='+n).join(' '));
  }
}finally{await browser.close();}
