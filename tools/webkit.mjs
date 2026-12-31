// Run with a Playwright WebKit installation. This covers the WPE port
// and mobile web platform APIs, not real Safari or iOS device behaviour.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import { dialogue } from '../web/host/dialogue.js';
import assert from 'node:assert/strict';
const {webkit,devices}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const b=await webkit.launch({headless:true,executablePath:process.env.WEBKIT});
const errors=[];
const audioErrors=[];
try {
  const page=await b.newPage({...devices['iPhone 14 landscape'],deviceScaleFactor:1});
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
  page.on('console',e=>{if(/Failed to load audio|Ton konnte nicht geladen werden/.test(e.text()))audioErrors.push(e.text());if(['error','warning'].includes(e.type()))console.log(e.type(),e.text().slice(0,200));});
  const screen=id=>page.locator('body[data-screen="'+id+'"]').waitFor();
  const tap=id=>page.locator('[data-act="'+id+'"]').first().tap();
  const snap=id=>page.screenshot({path:folder+'webkit-'+id+'.png'});
  await page.goto(host);
  await screen('home');
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('.home').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
  await snap('home');
  const capabilities=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    return [!!gl,!!globalThis.AudioContext,!!globalThis.DecompressionStream,!!globalThis.WebAssembly];
  });
  console.log('WebGL2, AudioContext, gzip, WebAssembly',capabilities);
  await tap('archive');await tap('listen');
  await page.locator('.script .current-line').waitFor();
  await page.waitForFunction(()=>document.querySelector('.player-bar time').textContent!=='00:00');
  const duration=await page.evaluate(async()=>{
    const ctx=new AudioContext();
    const response=await fetch('./assets/audio/radio/kaldvik.mp3');
    const buf=await ctx.decodeAudioData(await response.arrayBuffer());
    await ctx.close();
    return buf.duration;
  });
  assert.ok(Math.abs(duration-dialogue.kaldvik.duration)<.1);
  console.log('Decoded English intro',duration,'s');
  await snap('tape');
  await tap('listen');
  await tap('back');
  await tap('settings');await page.locator('[data-option="quality"]').selectOption('0');
  await tap('back');
  assert.ok(capabilities.every(Boolean));
  await tap('start');
  await page.waitForFunction(()=>['play','error'].includes(document.body.dataset.screen));
  const fail=await page.locator('body[data-screen="error"] #screen p').allTextContents();
  assert.deepEqual(fail,[]);
  await page.locator('#caption span').waitFor();
  await page.waitForFunction(()=>document.querySelector('#scene').width>400);
  await snap('play');
  await page.touchscreen.tap(491,173);
  await page.locator('#readouts[data-scope="1"]').waitFor();await snap('scope');
  await page.touchscreen.tap(459,171);
  await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='04');
  await page.touchscreen.tap(142,180);
  await page.locator('#readouts[data-scope="0"]').waitFor();
  await page.locator('[data-press="map"]').tap();await screen('pause');
  await snap('pause');await tap('resume');await screen('play');
  await page.close();
  console.log('WPE · radio playback, touch zoom, fire and pause passed');
}finally{await b.close();}
assert.deepEqual(errors,[]);
assert.deepEqual(audioErrors,[]);
