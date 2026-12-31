// End-to-end smoke tests use the published app. No debug hooks or edits to
// game memory: the simulated touchscreen goes through normal Pointer Events.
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
    if(modes.includes('night')){
      await press(page.locator('nav [data-act="missions"]'));await click('choose','4');
    }
    await click(modes.includes('range')?'training':'start');
    await check('play');
    await snap('play');
    assert.equal(await page.locator('#ammo').textContent(),'05');
    const ads=async value=>{
      if(touch)await tap(value?.71:.21,.61);else await page.keyboard.press('Space');
      await page.locator(`#readouts[data-scope="${value}"]`).waitFor();await tick(4);
    };
    await ads(1);await snap('scope');
    if(touch)await read('HEAT');else await page.keyboard.press('t');
    await page.locator('[data-press="HEAT"][aria-pressed=true]').waitFor();
    await snap('thermal');
    if(touch) { await read('HEAT');await tap(.64,.57); }
    else { await page.keyboard.press('t');await page.keyboard.press('f'); }
    await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='04');
    await ads(0);
    if(touch)await read('map');else await page.keyboard.press('m');
    await check('pause');await snap('pause');
    const chart=page.locator('#chart'),key=page.locator('.route-key');
    const place=async()=>{
      const b=await chart.boundingBox();
      const p=modes.includes('range')?[.648,.525]:[.5-36*3.08/700,.5-40*3.08/700];
      const x=Math.round(b.x+p[0]*b.width),y=Math.round(b.y+p[1]*b.height);
      if(touch)await page.touchscreen.tap(x,y);
      else await page.mouse.click(x,y);
    };
    await place();
    await page.locator('.route-key.placed').waitFor();
    if(!modes.some(x=>['night','range'].includes(x)))assert.match(await key.textContent(),/Black box/);
    await snap('route');
    if(modes.includes('restore')&&!modes.includes('range')){
      const snapshot=()=>page.evaluate(async()=>{
        const {Interruption}=await import('./host/interruption.js');
        const {world:w,calls}=new Interruption().read();
        return [w.mission,w.player.rounds,w.time,w.path.count,w.path.pin.x,w.path.pin.z,calls];
      });
      const stored=await snapshot();
      assert.equal(stored[1],4);assert.ok(stored[3]);
      await page.reload();await check('home');
      await page.locator('[data-act="recover"]').waitFor();await snap('recover');
      assert.deepEqual(await snapshot(),stored);
      await click('recover');await check('play');
      await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='04');
      if(touch)await read('map');else await page.keyboard.press('m');
      await check('pause');
      const resumed=await snapshot();
      assert.deepEqual(resumed.slice(0,2),stored.slice(0,2));
      assert.deepEqual(resumed.slice(3,6),stored.slice(3,6));
      assert.ok(resumed[2]>=stored[2]);
      if(stored[6].length&&resumed[6][0]?.id===stored[6][0].id)assert.ok(resumed[6][0].start>=stored[6][0].start-.002);
      console.log('Resume survived reload',width,height,stored[2],resumed[2],stored[6][0]?.id);
    }
    await place();
    assert.doesNotMatch(await key.getAttribute('class'),/placed/);
    if(!touch){
      await chart.focus();
      await page.keyboard.press('ArrowRight');
      assert.match(await key.getAttribute('class'),/placed/);
      await page.keyboard.press('Delete');
      assert.doesNotMatch(await key.getAttribute('class'),/placed/);
    }
    await click('route');
    assert.match(await key.getAttribute('class'),/placed/);
    await click('route');
    assert.doesNotMatch(await key.getAttribute('class'),/placed/);
    await place();
    if(!modes.includes('short')){
      await click('resume');await check('play');await snap('guidance');
      if(touch){
        const cdp=await page.context().newCDPSession(page);
        const point=(id,x,y)=>({id,x:Math.round(width*x),y:Math.round(height*y),radiusX:5,radiusY:5,force:.65});
        const emit=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        await emit('touchStart',point(1,.17,.62));
        await emit('touchMove',point(1,.17,.36));
        await emit('touchStart',point(1,.17,.36),point(2,.68,.59));
        await emit('touchMove',point(1,.17,.36),point(2,.74,.58));
        await tick(7);
        await emit('touchEnd');
        await tick(3);
        assert.equal(await page.locator('#ammo').textContent(),'04');
        assert.equal(await page.locator('#readouts').getAttribute('data-scope'),'0');
        await read('SWAP');
      }else await page.keyboard.press('q');
      await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='12');
      await tick(5);await snap('sidearm');
      if(touch)await read('map');else await page.keyboard.press('Escape');
      await check('pause');
      assert.match(await key.getAttribute('class'),/placed/);
      await click('restart');await click('again');
      await check('play');
      await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='05');
      if(touch)await read('map');else await page.keyboard.press('m');
      await check('pause');
    }
    if(!modes.includes('short'))assert.doesNotMatch(await key.getAttribute('class'),/placed/);
    await click('leave');await click('home');await check('home');
    if(modes.includes('restore')){
      await page.reload();await check('home');await page.locator('[data-act="start"]').waitFor();
      assert.equal(await page.locator('[data-act="recover"]').count(),0);
    }
    console.log('Finished',width+'x'+height);
    await page.close();
  }
} finally {await browser.close();}
assert.deepEqual(errors,[]);
