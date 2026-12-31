// Exercise a saved campaign replay on a fresh isolated origin. The local
// profile is populated by the same public commands as the simulation tests.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Pilot } from '../tests/pilot.mjs';
import { Profile } from '../web/host/profile.js';
import { K } from '../web/host/layout.js';

const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const options=process.argv.slice(2);
const sizes=options.filter(s=>/^\d+x\d+$/.test(s)).map(s=>s.split('x').map(Number));
const sample={};
const profile=new Profile({getItem(){},setItem(k,v){sample[k]=v;}});
profile.options.quality=0;
profile.options.reduced=!options.includes('motion');
for(let m=1;m<=5;m++){
  const pilot=new Pilot(m);
  const w=pilot.campaign({clear:true,optional:true});
  assert.equal(w.state,K.WON);
  profile.record(w);
}
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const errors=[];
try {
  for(const [width,height] of sizes.length?sizes:[[844,390],[390,844]]){
    const viewport={width,height};
    const page=await browser.newPage({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});
    page.setDefaultTimeout(75000);
    page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
    await page.addInitScript(saved=>{for(const key in saved)localStorage.setItem(key,saved[key]);},sample);
    await page.goto(host);
    const tap=id=>page.locator(`[data-act="${id}"]`).first().tap();
    const screen=id=>page.locator(`body[data-screen="${id}"]`).waitFor();
    const snap=async name=>{
      const path=folder+name+'-'+width+'x'+height+'.png';
      await page.screenshot({path});
      console.log(path);
    };
    await screen('home');await tap('archive');
    // Finishing the first campaign selects Twin Keys in the next one.
    await page.locator('[data-campaign="1"]').tap();
    await page.locator('.group [data-value="5"]').tap();
    await page.locator('.tape').filter({hasText:'Going dark'}).tap();
    await page.locator('[data-act="film"]').waitFor();await snap('afterstory');
    await tap('film');await screen('film');
    await page.locator('#caption span').waitFor();
    if(profile.options.reduced){
      await tap('freeze');
      await page.locator('.film .held').waitFor();
      const p=()=>page.locator('.film-clock i').evaluate(el=>el.style.transform);
      const old=await p();
      await page.waitForTimeout(205);assert.equal(await p(),old);
      await snap('paused-film');
      await tap('freeze');
    }
    await page.locator('#caption span').waitFor();
    await snap('film');
    if(options.includes('finish')){
      await screen('archive');
      console.log('Film returned to radio archive after final signal.');
    }else{
      await tap('skip');await screen('archive');
      console.log('Skipped the film and returned to radio archive.');
    }
    await tap('back');await screen('home');
    const issues=await page.evaluate(async()=>{
      const {result}=await import('./ui/screens.js');
      const {Profile}=await import('./host/profile.js');
      const profile=new Profile();
      const {K}=await import('./host/layout.js');
      const issues=[];
      document.body.classList.add('in-match');
      document.body.dataset.screen='result';
      const root=document.getElementById('screen');
      const {localize}=await import('./ui/content.js');
      const cases=[[5,K.WON],[0,K.WON],[2,K.DEPARTED],[1,K.WON],[5,K.EXPIRED],[4,K.LINK_LOST],[8,K.SYNC_LOST],
        [11,K.WON],[12,K.DEAD],[13,K.WON],[14,K.WON],[15,K.EXPIRED],[15,K.WON],[1,K.DEAD]];
      for(const lang of [1,0])for(const [mission,state] of cases){
        localize(lang);
        const t3=mission>=K.T3,saved=t3?{world:{mission,done:2,total:4}}:null;
        if(mission===K.LAST_MISSION&&state===K.WON)for(const row of profile.best.slice(1))row.wins=1;
        root.innerHTML=result(profile,{state,mission,stars:3,score:9260,difficulty:1,done:3,total:3,shots:11,hits:9,
          best_range:170,time:147,picked:true,ops:{combined:2,bounty:1},tactics:{linked:mission>0,order:K.ORDER_MET}},
          true,t3?{distance:417}:null,saved);
        if(!!root.querySelector('[data-act="fromPad"]')!==(t3&&state!==K.WON))issues.push([mission,state,'checkpoint']);
        if(t3&&state===K.WON&&!root.textContent.includes('+750'))issues.push([mission,state,'bounty']);
        if(mission===15&&state===K.WON&&!root.querySelector('[data-act="missions"]'))issues.push([mission,'end']);
        const area=root.querySelector('article');
        if(area.scrollWidth>area.clientWidth+2) issues.push([lang,state,mission,'width',area.clientWidth,area.scrollWidth]);
        const buttons=[...area.querySelectorAll('button')];
        for(const b of buttons){
          const box=b.getBoundingClientRect();
          if(box.x<-.5||box.right>innerWidth+.5||b.scrollWidth>b.clientWidth+3)
            issues.push([lang,state,mission,b.dataset.act,Math.round(box.x),Math.round(box.right),b.scrollWidth,b.clientWidth]);
        }
      }
      return issues;
    });
    await snap('outcome');assert.deepEqual(issues,[]);
    await page.close();
  }
}finally{await browser.close();}
assert.deepEqual(errors,[]);
