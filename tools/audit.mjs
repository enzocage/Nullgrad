// Capture the real DOM at phone and desktop sizes and check for overflows.
// Playwright and a Chromium executable are needed only by the test scripts.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const modes=process.argv.slice(2);
const sizes=modes.filter(s=>/^\d+x\d+$/.test(s)).map(s=>s.split('x').map(Number));
const errors=[];
try {
  for(const [width,height] of sizes.length?sizes:[[1366,768],[844,390],[390,844]]){
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
      reducedMotion:'reduce',serviceWorkers:'block'});
    page.setDefaultTimeout(45000);
    page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
    page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
    await page.goto(host);
    const click=async (id,v='')=>{
      const target=id==='missions'?page.locator('nav [data-act="missions"]'):id==='back'?page.locator('.back'):page.locator(`button:not([data-campaign])[data-act="${id}"]${v?`[data-value="${v}"]`:''}`);
      if(touch)await target.tap();
      else await target.click();
    };
    const snap=async (screen,name=screen)=>{
      await page.locator(`body[data-screen="${screen}"]`).waitFor();
      await page.evaluate(async()=>{
        await document.fonts.ready;
        await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
      });
      const issues=await page.evaluate(()=>{
        const list=[];
        for(const e of document.querySelectorAll('button,.home,.page,.pauseside,.sheet,.entry,.entry-data,.map-key')){
          const box=e.getBoundingClientRect();
          if(!box.width||!box.height||e.closest('[inert]'))continue;
          if(e.closest('.scroll')&&e.matches('button'))continue;
          if(box.x<-.5||box.y<-.5||box.right>innerWidth+.5||box.bottom>innerHeight+.5)
            list.push([e.dataset.act||e.className,'offscreen',Math.round(box.x),Math.round(box.y),Math.round(box.width),Math.round(box.height)]);
          if(e.scrollWidth>e.clientWidth+3)list.push([e.dataset.act||e.className,'overflow',e.scrollWidth-e.clientWidth]);
        }
        return list;
      });
      const path=folder+name+'-'+width+'x'+height+'.png';
      await page.screenshot({path,timeout:60000});
      console.log(path,JSON.stringify(issues));
      errors.push(...issues);
    };
    await snap('home');
    if(!modes.includes('home')){
      await click('archive');await snap('archive');
      await click('listen');await page.locator('.script .current-line').waitFor();
      await click('listen');await page.locator('.listen-key[aria-label="Resume"]').waitFor();
      const campaign=n=>page.locator('[data-campaign="'+n+'"]').click();
      await click('group','5');await snap('archive','tape');
      await campaign(3);await click('group','11');await snap('archive','last-tape');
      await campaign(4);await click('group','15');await snap('archive','channel-tape');
      await click('group','16');await snap('archive','incidents');
      await click('back');
      await click('missions');await snap('missions');
      await click('choose','4');await snap('missions','night');
      await campaign(2);await click('choose','7');await snap('missions','hush');
      await campaign(3);await click('choose','11');await snap('missions','last');
      await campaign(4);await snap('missions','mirror');await click('choose','15');await snap('missions','channel');
      await campaign(1);await click('choose','1');
      await click('back');
      await click('settings');await snap('settings');await click('back');
      await click('help');await snap('help');await click('back');
      if(!modes.includes('light')){
        await click('armory');
        await page.locator('#turntable canvas').waitFor();
        await snap('armory');
        await click('pack');await snap('pack');
        await click('round-a','4');await click('instrument','1');await click('instrument','6');
        await page.locator('[data-act="instrument"][data-value="6"][aria-pressed=true]').waitFor();
        await click('back');
        await click('kit','1');await snap('armory','lynx');await click('kit','0');
        await click('robots');await page.locator('#turntable canvas').waitFor();
        await snap('robots');
        await click('enlarge');await snap('robots','closeup');
        await click('unit','5');await snap('robots','lumo');
        if(modes.includes('allrobots')){
          for(const j of [1,2,3,4]){
            await click('unit',String(j));
            await page.locator('#turntable').press('ArrowRight');
            await snap('robots','unit-'+j);
          }
        }
        await click('back');await click('back');
      }
    }
    await page.close();
  }
} finally {await browser.close();}
assert.deepEqual(errors,[]);
