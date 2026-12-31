// Deterministic offscreen checks. Does not interact with the user's browser.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const briefs=process.argv.includes('--chapters');
const village=process.argv.includes('--home');
const {chromium,webkit} = createRequire(import.meta.url)('playwright');
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const width=Number(process.env.W||(briefs?1520:1280)),height=Number(process.env.H||(briefs?680:720));
const page=await browser.newPage({viewport:{width,height}});
page.on('pageerror',err=>console.error('pageerror',err));
page.on('console',e=>{if(e.type()==='error'||e.type()==='warning') console.log(e.type(),e.text().slice(0,2000));});
fs.mkdirSync('target/qa',{recursive:true});
try {
  const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
  await page.goto(new URL('assets/ANOMALY.LICENSE',host).href);
  await page.evaluate(async({host,width,height})=>{
    const {Renderer,loadResources}=await import(host+'view/renderer.js');
    const {Simulation}=await import(host+'host/sim.js');
    const el=document.createElement('canvas');
    document.body.replaceChildren(el);
    const [resources,sim]=await Promise.all([loadResources(),Simulation.load()]);
    const r=new Renderer(el,resources,2);
    r.resize(width,height,1);
    const {camera}=await import(host+'view/math.js');
    globalThis.preview={sim,r,camera};
  },{host,width,height});
  const newMaps=process.argv.slice(3).filter(v=>/^([0-9]|1[0-5])$/.test(v));
  const scenes=briefs?(newMaps.length?newMaps:['1','2','3','4','5','0','6','7','8','9','10','11','12','13','14','15']):village?process.argv.slice(3):process.argv.slice(2);
  if(!scenes.length)scenes.push('1','1:0','2','3','4','5','0');
  for(const s of scenes) {
    const start=Date.now();
    const [mission,target=-1,weapon=0,zoom=8,seconds=1,yaw=0,distance=0,discharge=-1]=s.split(':').map(Number);
    if(village){
      const shot=await page.evaluate(t=>{
        const {r}=globalThis.preview;
        if(!r.stage)r.village();
        r.endFrame(t);
        const err=r.gl.getError();
        if(err)throw Error('WebGL '+err);
        return r.canvas.toDataURL('image/png').split(',')[1];
      },Number(s));
      fs.writeFileSync('target/qa/window-'+s+'.png',Buffer.from(shot,'base64'));
      console.log('Homecoming',s,Date.now()-start+'ms');
      continue;
    }
    const frame=await page.evaluate(({mission,target,weapon,zoom,seconds,yaw,briefs,distance,discharge})=>{
      const {r,sim}=globalThis.preview;
      const w=sim.begin(mission,weapon);
      if(weapon===3)sim.step(.02,0,0,0,0,128);
      for(let j=0;j<seconds*60;j++)sim.step(1/60);
      delete r.view;
      r.mount(sim);
      if(target>=0){
        const p=w.player,a=w.actors[target].pos;
        const x=a.x-p.pos.x,z=a.z-p.pos.z;
        sim.step(1/60,Math.atan2(x,-z)-p.yaw,Math.atan2(a.y+1.55-p.pos.y,Math.hypot(x,z))-p.pitch,0,0,2,zoom-p.zoom);
        r.zoomFraction=1;
        if(distance>0){
          const angle=w.actors[target].angle+Math.PI+yaw;
          const eye=[a.x-Math.sin(angle)*distance,a.y+1.36,a.z+Math.cos(angle)*distance];
          r.view=()=>globalThis.preview.camera(eye,angle,-.018,.253,r.aspect);
        }
        if(discharge>=0){
          const actor=w.actors[target];
          r.event({kind:4,arg:actor.kind,pos:a});
          r.event({kind:3,arg:actor.kind,pos:{x:a.x,y:a.y+1.61,z:a.z}});
          r.stage.fields.forEach(q=>q.age=discharge);
          for(const spark of r.stage.sparks){
            spark.pos.x+=spark.vx*discharge;spark.pos.y+=spark.vy*discharge-5.75*discharge**2;
            spark.pos.z+=spark.vz*discharge;spark.age=discharge;
          }
        }
      } else if(yaw)sim.step(1/60,yaw);
      if(briefs){
        r.hideWeapon=true;
        const [eye,yaw,pitch,tan]=[
          [[-34,16,19],.51,-.14,.28], [[-22,17,14],.40,-.095,.257], [[21,17,8],-.38,-.108,.248],
          [[31,23,1],-.49,-.13,.328], [[-37,17,11],.66,-.08,.295], [[-35,25,-2],.59,-.163,.321],
          [[-34,16,13],.63,-.16,.283], [[33,14,3],-.55,-.14,.32], [[-32,19,17],.5,-.14,.27],
          [[-61,23,-2],.93,-.169,.31], [[27,20,7],-.48,-.193,.292], [[-33,24,10],.61,-.156,.309],
          [[-183,22,57],.67,-.209,.302], [[197,16,67],-.71,-.141,.288],
          [[-45,24,-179],.63,-.223,.299], [[4,28,-174],.67,-.229,.327],
        ][mission];
        r.view=()=>globalThis.preview.camera(eye,yaw,pitch,tan,r.aspect);
      }
      r.draw(.015);
      const data=r.canvas.toDataURL('image/png').split(',')[1];
      return {data,stats:r.stats,error:r.gl.getError()};
    },{mission,target,weapon,zoom,seconds,yaw,briefs,distance,discharge});
    const path='target/qa/'+(briefs?'brief-':'scene-')+s.replaceAll(':','-')+'.png';
    fs.writeFileSync(path,Buffer.from(frame.data,'base64'));
    console.log(path,frame.stats,'glError',frame.error,Date.now()-start+'ms');
    if(frame.error!==0) throw Error('WebGL error '+frame.error);
    if(briefs)execFileSync('ffmpeg',['-v','error','-y','-i',path,...(s>=12?['-vf','scale=1320:-2']:[]),'-frames:v','1','-c:v','libwebp',
      '-quality',s>=12?'79':'85','web/assets/scenes/'+s+'.webp'],{stdio:'inherit'});
  }
} finally { await browser.close(); }
