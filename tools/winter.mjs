// Deterministic offscreen checks. Does not interact with the user's browser.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const briefs=process.argv.includes('--chapters');
const village=process.argv.includes('--home');
const {chromium,webkit} = createRequire(import.meta.url)('playwright');
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const width=1840,height=920;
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
  const still=await page.evaluate(async (host)=>{
    const {r,sim,camera}=globalThis.preview;
    const {pose}=await import(host+'view/math.js');
    const {conifers}=await import(host+'view/stage.js');
    const [barlow,mono]=await Promise.all(['barlow-condensed-700','ibm-plex-mono-500'].map((name,i)=>new FontFace(i?'Mono':'Line','url('+host+'assets/fonts/'+name+'.woff2)').load()));
    document.fonts.add(barlow);document.fonts.add(mono);
    const w=sim.begin(3);r.mount(sim);
    const trees=conifers.map((name,i)=>({name,x:(i-1.5)*7.25}));
    const cam=camera([0,13.4,8],0,-.045,.281,r.aspect);
    const m=r.mesh;
    r.stage.scene=(_cam,shadow)=>{
      m.terrain.add(pose(0,0,0));
      if(!shadow)m.mountains.add(pose(0,-12,0,1.3,1,.47,1));
      for(const {name,x} of trees)m[name].add(pose(x,7,-17,.5));
      for(let j=0;j<66;j++){
        const x=Math.sin(j*1.254)*73,z=-51-j%4*11;
        m[conifers[j%4]+'_far'].add(pose(x,sim.elevation(x,z),z,j,.35+.42*Math.cos(j*.17)**2));
      }
    };
    r.stage.particles=()=>{};
    r.shadows(3072);r.draw(0,cam);
    if(r.gl.getError())throw Error('tree render');
    // Compose type directly with the freshly rendered framebuffer.
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    canvas.width=r.width;canvas.height=r.height+140;
    c.fillStyle='#0b1a24';c.fillRect(0,0,canvas.width,canvas.height);
    c.drawImage(r.canvas,0,0);
    c.font='23px Mono';c.fillStyle='#172c3c';c.fillText('NULLGRAD   /   WINTERWALD',52,48);
    const labels=['Nordmanntanne','Weißtanne','Felsentanne','Koreatanne'];
    for(let i=0;i<4;i++){
      const x=canvas.width*(i+.5)/4,y=canvas.height-99;
      c.textAlign='center';c.font='20px Mono';c.fillStyle='#ff884c';c.fillText('0'+(i+1),x,y);
      c.fillStyle='#edf6ff';c.font='42px Line';c.fillText(labels[i],x,y+53);
      if(i){c.fillStyle='#415463';c.fillRect(canvas.width*i/4,y-15,1,87);}
    }
    return canvas.toDataURL('image/webp',.94).split(',')[1];
  },host);
  fs.writeFileSync('docs/images/winter.webp',Buffer.from(still,'base64'));
}finally{await browser.close();}
