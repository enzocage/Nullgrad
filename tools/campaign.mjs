// Play one continuous campaign through the real browser controller. Only
// the test page borrows the game object and supplies a fixed input clock.
// The WASM state is never edited. Rendering selected frames keeps the
// test usable on software renderers.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Pilot} from '../tests/pilot.mjs';
import {K} from '../web/host/layout.js';
import {memories,openings} from '../web/host/story.js';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');
const host=process.env.QA_HOST||'http://127.0.0.1:3000/';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const options=process.argv.slice(2);
const [width,height]=(options.find(s=>/^\d+x\d+$/.test(s))||'844x390').split('x').map(Number);
class Route extends Pilot {
  step(buttons=0,yaw=0,pitch=0,forward=0,right=0,zoom=0){
    this.frames??=[];
    this.frames.push([1/40,yaw,pitch,forward,right,buttons,zoom,0]);
    return super.step(buttons,yaw,pitch,forward,right,zoom);
  }
}
const count=options.includes('reserve')?11:5,kit=options.includes('reserve')?1:0;
const routes=Array.from({length:count},(_,i)=>{
  const pilot=new Route(i+1,kit,0,!options.includes("classic"));
  if(pilot.w.tactics.linked&&i===4)pilot.step(K.JAM);
  const w=i<5?pilot.campaign({clear:true,optional:true}):pilot.reserve();
  assert.equal(w.state,K.WON);
  const first=pilot.events.find(e=>e.kind===K.OBJECTIVE);
  const cut=Math.ceil(first.time*40)+3;
  return {frames:pilot.frames,cut,stars:w.stars,score:w.score,hits:w.hits};
});
const errors=[];
const browser=process.env.WEBKIT?await webkit.launch({headless:true,executablePath:process.env.WEBKIT}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block',reducedMotion:options.includes('motion')?'no-preference':'reduce'});
  page.setDefaultTimeout(75000);
  page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
  await page.route(new URL('main.js',host).href,async route=>{
    const response=await route.fetch();
    const source=await response.text();
    const body=source.replace(/new Game\(\);\s*$/,'globalThis.lab=new Game();lab.run=()=>{};');
    assert.notEqual(body,source);
    await route.fulfill({response,body});
  });
  const screen=id=>page.locator(`body[data-screen="${id}"]`).waitFor();
  const tap=id=>page.locator(`[data-act="${id}"]`).first().tap();
  const snap=id=>page.screenshot({path:folder+'tour-'+id+'-'+width+'x'+height+'.png'});
  const play=frames=>page.evaluate(frames=>{
    const app=globalThis.lab;
    for(const args of frames)if(!app.advance(...args))break;
    app.present(.3);
    const w=app.w;
    return {m:w.mission,state:w.state,stars:w.stars,score:w.score,hits:w.hits,done:w.done,gl:app.renderer.gl.getError()};
  },frames);
  const inspect=async name=>{
    const snapshot=()=>page.evaluate(()=>{
      const w=lab.w;
      return [w.time,w.player.hp,w.deadline,w.departure,w.shots,w.done,w.random,lab.audio.radio.current?.id];
    });
    const data=await snapshot();
    await tap('replay');await screen('replay');
    const dial=page.locator('.transport input');
    const seek=ratio=>dial.evaluate((el,v)=>{
      el.value=v;
      el.dispatchEvent(new Event('input',{bubbles:true}));
    },ratio);
    await seek(.055);
    await snap('capsule-'+name);
    await seek(.59);
    await snap('current-'+name);
    await tap('roll');
    await page.waitForFunction(()=>lab.clipTime>3.5);
    await tap('roll');
    await page.waitForFunction(()=>lab.held);
    await tap('restartClip');
    await page.waitForFunction(()=>!lab.held&&lab.clipTime>0);
    if(name==='pause'){
      await tap('audio');
      assert.ok(await page.evaluate(()=>lab.o.muted&&!lab.audio.filmSounds));
      // Exercise unmute while the clip is playing. On a slow software
      // renderer two separate round trips may span the entire replay.
      await seek(.08);
      const voices=await page.evaluate(async()=>{
        document.querySelector('[data-act="roll"]').click();
        document.querySelector('[data-act="audio"]').click();
        await lab.audio.ready;
        return lab.audio.filmSounds?.length;
      });
      assert.ok(voices>0);
    }
    await page.keyboard.press('Escape');
    await screen(name);
    assert.deepEqual(await snapshot(),data);
    assert.equal(await page.evaluate(()=>lab.renderer.gl.getError()),0);
    console.log('Replay and scrub preserved match and radio in',name);
  };
  await page.goto(host);
  await screen('home');await tap('settings');
  await page.locator('[data-option="quality"]').selectOption('0');
  if(options.includes('classic'))await page.locator('[data-option="linked"]').uncheck();
  await tap('back');
  if(kit){await tap('armory');await page.locator('[data-act="kit"][data-value="1"]').tap();await tap('back');}
  await tap('start');
  let stars=0;
  for(let m=1;m<=count;m++){
    const {cut,frames,score,hits,stars:n}=routes[m-1];
    await screen('play');
    await page.waitForFunction(id=>lab.audio.radio.current?.id===id&&lab.audio.radio.sounding,openings[m]);
    const mid=await play(frames.slice(0,cut));
    assert.equal(mid.m,m);assert.equal(mid.gl,0);
    assert.ok(mid.done>=1);
    await snap('impact-'+m);
    if(m===1){
      await page.locator('[data-press="map"]').tap();await screen('pause');
      await snap('pause');await inspect('pause');
      await tap('resume');await screen('play');
    }
    const result=await play(frames.slice(cut));
    assert.equal(result.gl,0);assert.equal(result.state,K.WON);
    assert.equal(result.stars,n);assert.equal(result.score,score);assert.equal(result.hits,hits);
    stars+=n;
    if(m===5){
      await screen('film');
      await page.waitForFunction(()=>lab.audio.radio.current?.id==='homecoming'&&lab.audio.radio.sounding);
      await page.locator('#caption span').waitFor();
      await tap('freeze');
      await page.waitForFunction(()=>lab.filmPaused&&lab.audio.radio.paused&&!lab.audio.layers.score?.name);
      await snap('film');
      await tap('freeze');
      await page.waitForFunction(()=>lab.audio.layers.score?.name==='music/homecoming'&&lab.audio.radio.sounding);
      if(!options.includes('finish'))await tap('skip');
    }
    await screen('result');
    assert.equal(await page.locator('#optics').isVisible(),false);
    assert.equal(await page.locator('.result h1').textContent(),'Mission complete');
    assert.equal(await page.evaluate(()=>lab.profile.stars),stars);
    if(m!==7)assert.ok(await page.evaluate(id=>lab.profile.heard.has(id),memories[m]));
    await snap('result-'+m);
    if(m===5)await inspect('result');
    console.log('Completed',m,score,'points',n,'stars · total',stars);
    if(m<count)await tap('next');
  }
  await page.setViewportSize({width:height,height:width});
  await snap('rotated');await tap('home');await screen('home');
  await page.reload();await screen('home');
  const data=await page.evaluate(n=>({wins:lab.profile.best.slice(1,n+1).map(r=>r.wins),
    stars:lab.profile.stars,heard:[...lab.profile.heard]}),count);
  assert.deepEqual(data.wins,Array(count).fill(1));assert.equal(data.stars,stars);
  for(const name of [...memories.slice(1,count+1).filter(id=>id!==memories[7]),'homecoming'])assert.ok(data.heard.includes(name));
  await tap('archive');await screen('archive');
  await page.locator('[data-campaign="1"]').tap();
  await page.locator('.group [data-value="5"]').tap();
  await page.locator('.tape').filter({hasText:'Going dark'}).tap();
  await page.locator('[data-act="film"]').waitFor();await snap('archived');
  await page.close();
  console.log('Save and archive survived reload,',data.heard.length,'scenes.');
}finally{await browser.close();}
assert.deepEqual(errors,[]);
