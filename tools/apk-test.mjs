// Check the exact paths, media types and script bytes embedded in the APK.
// This is a Chromium integration test; it cannot substitute for device QA.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { strict as assert } from 'node:assert';
const {chromium}=createRequire(import.meta.url)('playwright');
const apk='target/android/Nullgrad.apk';
const folder='target/qa/';
fs.mkdirSync(folder,{recursive:true});
const entries=new Set(execFileSync('unzip',['-Z1',apk],{encoding:'utf8'}).trim().split('\n'));
const java=fs.readFileSync('android/GameActivity.java','utf8');
const read=name=>execFileSync('unzip',['-p',apk,'assets/'+name],{maxBuffer:3000000});
const pattern=new RegExp('^'+JSON.parse(java.match(/Pattern\.compile\(("[^\n]+")\);/)[1])+'$');
const types=Object.fromEntries([...java.matchAll(/case "([^"]+)": return "([^"]+)";/g)].map(([,k,v])=>[k,v]));
const root='https://appassets.androidplatform.net/nullgrad/';
const errors=[],requests=new Set();
for(const name of entries){
  if(name.startsWith('assets/'))assert.ok(pattern.test(name.slice(7)),name);
}
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({viewport:{width:812,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  await page.route('**/*',async route=>{
    const url=route.request().url();
    const path=url.slice(root.length);
    if(!url.startsWith(root)||!pattern.test(path)||!entries.has('assets/'+path)){
      errors.push(url);return route.abort();
    }
    const contentType=types[path.split('.').at(-1)]||'text/plain';
    requests.add(path);
    await route.fulfill({status:200,body:read(path),contentType,headers:{'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}});
  });
  page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
  const click=key=>page.locator('[data-act="'+key+'"]').first().tap();
  const back=()=>page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',cancelable:true})));
  const screen=id=>page.locator('body[data-screen="'+id+'"]').waitFor();
  await page.goto(root+'index.html');await screen('home');
  assert.equal(await page.locator('[data-act="fullscreen"]').count(),0);
  await click('settings');await page.locator('.stored').waitFor();
  await page.locator('[data-option="quality"]').selectOption('0');
  await back();await screen('home');
  await click('archive');await click('listen');await page.locator('.current-line').waitFor();await back();
  await click('start');await screen('play');
  await page.locator('#ammo').getByText('05').waitFor();
  await page.locator('#caption span').waitFor();
  await page.screenshot({path:folder+'apk-field.png'});
  await back();await screen('pause');
  await back();await screen('play');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await screen('pause');
  await page.reload();await screen('home');await click('recover');await screen('play');
  await page.locator('#ammo').getByText('05').waitFor();
  await back();await screen('pause');
  await click('leave');await click('home');await screen('home');
  await page.close();
  assert.ok(requests.has('assets/models/arctic.ice.gz'));
  assert.ok(requests.has('assets/audio/radio/kaldvik.mp3'));
  assert.ok(requests.has('assets/audio/music/kaldvik.mp3'));
  assert.ok(requests.has('engine.wasm'));
  assert.deepEqual(errors,[]);
  console.log('APK ·',requests.size,'assets used via embedded origin, radio, start, suspend, Back and home passed');
}finally{await browser.close();}
