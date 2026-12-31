// Real browser checks for the optional installation and Web Audio. Run on
// loopback or HTTPS. This does not depend on debug hooks or an audio device.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { inventory } from './cache.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const errors=[];
const files=inventory().files;
const sizes={width:844,height:390};
try{
  const page=await browser.newPage({viewport:sizes,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
  const output=async name=>page.screenshot({path:'target/qa/'+name+'.png'});
  const click=(key)=>page.locator('[data-act="'+key+'"]').first().tap();
  const screen=async id=>page.locator('body[data-screen="'+id+'"]').waitFor();
  await page.goto(host);
  await screen('home');
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);
  await click('settings');
  await click('offline');
  await page.locator('.stored').waitFor();
  await output('saved');
  const stored=await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    const keys=await caches.keys();
    const cache=await caches.open(keys.find(k=>k.startsWith('nullgrad:')));
    return (await cache.keys()).map(req=>req.url);
  });
  assert.deepEqual(stored.sort(),files.map(f=>new URL(f,host).href).sort());
  console.log('Stored every runtime asset',files.length);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await page.context().setOffline(true);
  const response=await page.goto(host+'?start=offline');
  assert.ok(response.fromServiceWorker());
  await screen('home');
  await click('audio');
  await click('archive');
  await click('listen');
  await page.locator('.script .current-line').waitFor();
  await click('audio');
  await page.waitForFunction(()=>document.querySelector('.player-bar time').textContent!=='00:00');
  await click('listen');
  const time=await page.locator('.player-bar time').textContent();
  await page.waitForTimeout(1040);
  assert.equal(await page.locator('.player-bar time').textContent(),time);
  await click('listen');
  await page.waitForFunction(t=>document.querySelector('.player-bar time').textContent!==t,time);
  await page.locator('[data-act="seek"]').last().tap();
  await page.locator('.script button:last-child.current-line').waitFor();
  await click('rewind');
  await page.locator('.script button:first-child.current-line').waitFor();
  await click('back');
  console.log('Offline navigation and radio transport OK');
  const result=await page.evaluate(async(files)=>{
    const {Mixer}=await import('./host/audio.js');
    const {dialogue}=await import('./host/dialogue.js');
    const {defaults}=await import('./host/profile.js');
    const o={...defaults,volume:0,muted:true};
    const a=new Mixer(o);
    a.radio.archive('kaldvik',3);
    const pre=a.radio.position();
    if(a.radio.sounding)throw Error('Muted voice connected');
    o.muted=false;a.unlock();
    await a.ready;
    await a.ctx.resume();
    await a.obtain('radio/kaldvik');
    await new Promise(resolve=>setTimeout(resolve,160));
    if(!a.radio.sounding||a.radio.position()<pre-.02)throw Error('Lost speech on unmute');
    a.visibility(true);
    a.visibility(false);
    a.radio.pause(true);
    const frozen=a.radio.position();
    await new Promise(resolve=>setTimeout(resolve,175));
    if(Math.abs(a.radio.position()-frozen)>.01)throw Error('Paused speech advanced');
    a.radio.pause(false);
    a.show('home');
    const stats={tracks:0,seconds:0,voices:0,largestDelta:0};
    for(const file of files){
      const response=await fetch(file);
      if(!response.ok)throw Error('Missing '+file);
      const buffer=await a.ctx.decodeAudioData(await response.arrayBuffer());
      if(!buffer||buffer.duration<.25)throw Error('Invalid '+file);
      const cue=dialogue[file.split('/').pop().split('.')[0]];
      if(cue&&file.includes('/radio/')){
        stats.voices++;
        const delta=Math.abs(cue.duration-buffer.duration);
        stats.largestDelta=Math.max(stats.largestDelta,delta);
        if(delta>.12)throw Error('Transcript length mismatch '+file+' '+delta);
      }
      stats.tracks++;stats.seconds+=buffer.duration;
    }
    await a.ctx.close();
    return stats;
  },files.filter(f=>f.endsWith('.mp3')));
  console.log('Audio decoded',result);
  assert.equal(result.voices,files.filter(f=>f.includes('/radio/')&&f.endsWith('.mp3')).length);
  if(!process.argv.includes('quick')){
    await click('settings');
    await page.locator('.stored').waitFor();
    await page.locator('[data-option="quality"]').selectOption('0');
    await click('back');await click('start');await screen('play');
    await page.locator('#caption span').waitFor();
    await output('offline-game');
    await page.locator('[data-press="map"]').tap();await screen('pause');
    console.log('Played the offline campaign in WebGL with captions');
  }
  await page.close();
}finally{await browser.close();}
assert.deepEqual(errors,[]);
