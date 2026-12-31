// Exercise the pause screen for the narrow layouts where the map and
// actions share little space. The regular touch tests cover actual input.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(host);
  await page.locator('.home').waitFor();
  await page.evaluate(async()=>{
    const {Simulation}=await import('./host/sim.js');
    const {makeGround}=await import('./view/assets.js');
    const {pause}=await import('./ui/screens.js');
    const {Profile}=await import('./host/profile.js');
    const {drawMap,destinations}=await import('./ui/map.js');
    const sim=await Simulation.load();
    const profile=new Profile();
    document.body.classList.add('reduced','in-match');
    document.body.dataset.screen='pause';
    globalThis.chartFor=async m=>{
      const w=sim.begin(m);
      const area=makeGround(sim,w,144);
      const p=destinations(w)[0];
      if(!sim.waypoint(p.pos.x,p.pos.z,p.link))throw Error('Missing waypoint for '+m);
      document.getElementById('screen').innerHTML=pause(profile,w,true);
      drawMap(document.getElementById('chart'),w,area);
      await document.fonts.ready;
    };
  });
  const sizes=['568x320','320x568','667x375','844x390','390x844','740x360','812x375','1024x768','768x1024','1280x720','1024x820','1366x768'];
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number);
    await page.setViewportSize({width,height});
    await page.evaluate(m=>globalThis.chartFor(m),5);
    const faults=await page.evaluate(()=>{
      const check=[...document.querySelectorAll('.paused button,.subhead button,.paused h2,.subhead h1,#chart,.map-key div,.pauseside p')];
      const rect=e=>e.getBoundingClientRect();
      const names=e=>e.id||e.dataset.act||e.textContent;
      const faults=[];
      for(let j=0;j<check.length;j++){
        const a=check[j],u=rect(a);
        if(!u.width||!u.height)continue;
        if(u.x<0||u.y<0||u.right>innerWidth+.5||u.bottom>innerHeight+.5||a.scrollWidth>a.clientWidth+3)faults.push(names(a)+' clipped');
        for(const b of check.slice(j+1)){
          const v=rect(b);
          if(Math.min(u.right,v.right)-Math.max(u.x,v.x)>1&&Math.min(u.bottom,v.bottom)-Math.max(u.y,v.y)>1)
            faults.push(names(a)+' crosses '+names(b));
        }
      }
      return faults;
    });
    if(faults.length)errors.push([size,...faults]);
    await page.screenshot({path:folder+'atlas-'+size+'.png'});
  }
  console.log('Checked',sizes.length,'pause layouts');
} finally {await browser.close();}
assert.deepEqual(errors,[]);
