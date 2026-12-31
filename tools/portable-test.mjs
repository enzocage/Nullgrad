// Launch the distributed HTML using file:// with no local web server.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import { dialogue } from '../web/host/dialogue.js';
import assert from 'node:assert/strict';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const source=new URL(pathToFileURL(process.argv.slice(2).find(a=>a!=='--memory')||'target/Nullgrad.html'));
const target=source.href;
const memory=process.argv.includes('--memory');
const wk=process.env.WEBKIT;
const browser=wk?await webkit.launch({headless:true,executablePath:wk}):
  await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
    args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
const errors=[],unexpected=[];
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,deviceScaleFactor:1});
  // Some managed browsers disable file navigation altogether. With
  // --memory parse the unmodified HTML as the only page, offline.
  await page.route(/^https?:/,route=>route.abort());
  if(memory)await page.context().setOffline(true);
  page.setDefaultTimeout(75000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message.slice(0,200));});
  page.on('console',e=>{if(e.type()==='error'||/Failed to load audio|Ton konnte nicht geladen werden/.test(e.text())){
    const text=e.text().slice(0,200);errors.push(text);console.error(text);
  }});
  page.on('request',r=>{if(!/^(blob|data):/.test(r.url())&&r.url()!==target)unexpected.push(r.url().slice(0,100));});
  const screen=id=>page.locator('body[data-screen="'+id+'"]').waitFor();
  const tap=key=>page.locator('[data-act="'+key+'"]').first().tap();
  const picture=async()=>{
    await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth));
  };
  const load=()=>memory?page.setContent(fs.readFileSync(source,'utf8')):page.goto(target);
  await load();
  if(!memory)await page.context().setOffline(true);
  await page.locator('[data-act="start"]').waitFor();await picture();
  assert.ok(await page.evaluate(async()=>{
    await document.fonts.ready;
    return document.fonts.check('700 18px "Line"')&&document.querySelector('#ng-licenses').textContent.includes('Anomaly');
  }));
  await tap('settings');await page.locator('.stored').waitFor();
  await page.locator('[data-option="quality"]').selectOption('0');
  await tap('back');await tap('archive');await picture();await tap('listen');
  await page.locator('.script .current-line').waitFor();
  await page.waitForFunction(()=>document.querySelector('.player-bar time').textContent!=='00:00');
  const radio=await page.evaluate(async()=>{
    const {media}=await import('nullgrad/host/media.js');
    const ctx=new AudioContext(),audio=await media('assets/audio/radio/kaldvik.mp3');
    const buffer=await ctx.decodeAudioData(await audio.arrayBuffer());
    await ctx.close();return buffer.duration;
  });
  assert.ok(Math.abs(radio-dialogue.kaldvik.duration)<.1);
  await tap('listen');await tap('back');
  await tap('missions');await picture();await tap('back');await tap('start');
  await screen('play');await page.locator('#caption span').waitFor();
  await page.touchscreen.tap(540,168);await page.locator('#readouts[data-scope="1"]').waitFor();
  await page.touchscreen.tap(539,169);await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='04');
  fs.mkdirSync('target/qa',{recursive:true});
  await page.screenshot({path:'target/qa/portable-'+(wk?'wk':'chrome')+'.png'});
  await page.locator('[data-press="map"]').tap();await screen('pause');
  await tap('leave');await tap('home');await screen('home');
  if(memory)await page.goto('about:blank');
  else await page.context().setOffline(false);
  await load();await page.locator('[data-act="start"]').waitFor();
  await page.close();
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  console.log(wk?'WebKit':'Chromium',memory?'HTML in memory':'file://','· no network requests, embedded fonts, images, radio, 3D, fire and reload passed');
}finally{await browser.close();}
