// Use real pointer events, also with pointer lock deliberately unavailable.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const errors=[];
try{
  for(const fallback of [false,true]){
    const page=await browser.newPage({viewport:{width:896,height:468},serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(75000);
    page.on('pageerror',err=>errors.push(err.stack));
    if(fallback)await page.addInitScript(()=>{Element.prototype.requestPointerLock=undefined;});
    const screen=id=>page.locator(`body[data-screen="${id}"]`).waitFor();
    const click=id=>page.locator(`[data-act="${id}"]`).first().click();
    const tick=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.goto(host);await screen('home');await click('start');await screen('play');
    for(let n=0;n<2;n++){
      const expected=5-n;
      await page.mouse.click(442,246);await tick();
      assert.equal(Number(await page.locator('#ammo').textContent()),expected);
      if(!fallback)await page.waitForFunction(()=>!!document.pointerLockElement);
      if(fallback)await page.mouse.down();
      await page.mouse.move(482,249,{steps:2});await tick();
      if(fallback)await page.mouse.up();
      await page.keyboard.press('m');await screen('pause');
      const saved=await page.evaluate(async()=>{
        const {Interruption}=await import('./host/interruption.js');
        const {world:w}=new Interruption().read();
        return [w.shots,w.tactics.signature,w.alarm,w.player.yaw];
      });
      assert.equal(saved[0],n);
      if(!n){assert.deepEqual(saved.slice(1,3),[0,0]);assert.ok(Math.abs(saved[3])>.001);}
      await click('resume');await screen('play');
      await page.mouse.click(450,245);await tick();
      assert.equal(Number(await page.locator('#ammo').textContent()),expected);
      if(!n){
        await page.mouse.click(450,245);
        await page.waitForFunction(()=>Number(document.querySelector('#ammo').textContent)===4);
        await page.keyboard.press('m');await screen('pause');
        await click('resume');await screen('play');
      }
    }
    await page.close();
    console.log(fallback?'Drag fallback':'Pointer lock','· safe start, look, resume, one deliberate shot');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
