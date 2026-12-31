// End-to-end smoke tests use the published app. No debug hooks or edits to
// game memory: the simulated touchscreen goes through normal Pointer Events.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const modes=process.argv.slice(2);
const sizes=modes.filter(s=>/^\d+x\d+$/.test(s)).map(s=>s.split('x').map(Number));
const errors=[];
try {
  for(const [width,height] of sizes.length?sizes:[[844,390]]){
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
      serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(75000);
    page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
    page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
    await page.goto(host);
    const tap=(x,y)=>page.touchscreen.tap(Math.round(x*width),Math.round(y*height));
    const press=async target=>touch?target.tap():target.click();
    const click=async (id,v='')=>press(page.locator(`[data-act="${id}"]${v?`[data-value="${v}"]`:''}`).first());
    const read=async id=>press(page.locator(`[data-press="${id}"]`));
    const check=state=>page.locator(`body[data-screen="${state}"]`).waitFor();
    const state=async()=>page.locator('body').getAttribute('data-screen');
    const tick=async(n=1)=>page.evaluate(n=>new Promise(resolve=>{
      const loop=()=>--n?requestAnimationFrame(loop):resolve();requestAnimationFrame(loop);
    }),n);
    const snap=async(name)=>{
      await tick(2);
      const path=folder+name+'-'+width+'x'+height+'.png';
      await page.screenshot({path});
      console.log(path,await state());
    };
    await check('home');
    await click('settings');
    await page.locator('[data-option="quality"]').selectOption(modes.includes('eco')?'0':'1');
    await click('back');
    await press(page.locator('nav [data-act="missions"]'));
    await press(page.locator('[data-campaign="4"]'));
    if(modes.includes('finale'))await click('choose','15');
    await snap('tide-orders');
    await click('start');await check('play');
    await tick(3);await snap('tide-play');
    await read('kit');await snap('tide-kit');
    await read('BINOCULARS');
    await page.locator('#use[data-press="ADS"]').waitFor();await snap('tide-lens');
    await read('ADS');await tick(3);
    await read('map');await check('pause');
    await snap('tide-chart');
    const chart=page.locator('#chart'),b=await chart.boundingBox();
    const x=Math.round(b.x+.5*b.width),y=Math.round(b.y+.65*b.height);
    if(touch)await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await page.locator('.route-key.placed').waitFor();
    await snap('tide-route');
    const chartTools=await page.locator('.map-tools').boundingBox();
    assert.ok(chartTools.x>=0&&chartTools.y>=0&&chartTools.y+chartTools.height<=height);
    const out=page.locator('.map-tools output');
    await press(page.locator('[data-zoom="in"]'));assert.equal(await out.textContent(),'2×');
    await press(page.locator('[data-zoom="center"]'));assert.equal(await out.textContent(),'3×');
    await snap('tide-close');
    await page.mouse.move(b.x+b.width*.42,b.y+b.height*.41);
    await page.mouse.down();await page.mouse.move(b.x+b.width*.62,b.y+b.height*.69,{steps:5});await page.mouse.up();
    assert.ok(await page.locator('.route-key.placed').count());
    await press(page.locator('[data-zoom="reset"]'));assert.equal(await out.textContent(),'1×');
    const snapshot=()=>page.evaluate(async()=>{
      const {Interruption}=await import('./host/interruption.js');
      const {world:w}=new Interruption().read();
      return [w.mission,w.player.rounds,w.shots,w.ops.primary,w.path.count,w.path.pin.x,w.path.pin.z];
    });
    const first=await snapshot();
    assert.equal(first[0],modes.includes('finale')?15:12);
    assert.equal(first[1],5);
    assert.equal(first[2],0);
    assert.ok(first[4]);
    await page.reload();await check('home');
    await page.locator('[data-act="recover"]').waitFor();
    assert.deepEqual(await snapshot(),first);
    await click('recover');await check('play');await tick(2);
    await read('map');await check('pause');
    const second=await snapshot();assert.deepEqual(second,first);
    await click('leave');await click('home');await check('home');
    console.log("Finished",width+"x"+height,first);
    await page.close();
  }
} finally {await browser.close();}
assert.deepEqual(errors,[]);
