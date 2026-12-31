// Browser checks of decoded audio and animation. Only expose the local
// game instance inside this test's intercepted module, never in the app.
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
      serviceWorkers:'block',reducedMotion:'no-preference'});
    page.setDefaultTimeout(35000);
    page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
    page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
    const fetches=[];
    page.on('request',r=>{
      if(/\/(?:contracts|frigid-scope(?:-[12])?)\.mp3$/.test(r.url()))fetches.push(r.url().split('/').pop());
    });
    await page.route('**/main.js',async route=>{
      const response=await route.fetch();
      const code=await response.text();
      await route.fulfill({response,body:code.replace('new Game();','globalThis.lab=new Game();')});
    });
    await page.goto(host);
    const press=async el=>touch?el.tap():el.click();
    const click=async (name,selector='')=>press(page.locator(`button[data-act="${name}"]${selector}`).first());
    const check=state=>page.locator(`body[data-screen="${state}"]`).waitFor();
    const file=async name=>{
      await page.waitForFunction(wanted=>lab.audio.menuPlaying&&lab.audio.layers.score.name==='music/'+wanted&&
        lab.audio.layers.score.src?.loop&&lab.audio.layers.score.meter?.fftSize===2048,name);
      return page.evaluate(()=>lab.audio.layers.score.src.buffer.duration);
    };
    const position=()=>page.evaluate(()=>lab.audio.menuTime());
    const snap=async name=>{
      await page.evaluate(async()=>document.fonts.ready);
      await page.screenshot({path:folder+name+'-'+width+'x'+height+'.png'});
    };
    const visible=async ()=>{
      const issues=await page.evaluate(()=>{
        const buttons=[...document.querySelectorAll('.home button,.subhead button')];
        return buttons.filter(b=>{
          const {x,y,width,height}=b.getBoundingClientRect();
          if(!width||!height)return false;
          return x<-.5||x+width>innerWidth+.5||y<-.5||y+height>innerHeight+.5||
            document.elementFromPoint(x+width/2,y+height/2)?.closest('button')!==b;
        }).map(b=>b.dataset.act);
      });
      assert.deepEqual(issues,[]);
    };
    const track=page.locator('[data-act="soundtrack"]');
    await track.waitFor();
    if(modes.includes('layouts')){
      // Stress the footer with long localized names and a running save.
      // Rendering the markup alone avoids starting thirty new games.
      const bad=await page.evaluate(async()=>{
        const {localize}=await import('./ui/content.js');
        const {home}=await import('./ui/screens.js');
        const root=document.getElementById('screen'),issues=[];
        lab.title.stop();
        document.body.classList.add('reduced');
        await document.fonts.ready;
        for(const lang of [0,1]){
          localize(lang);
          for(let mission=1;mission<lab.profile.best.length;mission++){
            root.innerHTML=home(lab.profile,{mission,time:1293});
            const boxes=[];
            for(const a of root.querySelectorAll('.home button,.station,.wordmark,.brand,.eyebrow')){
              const b=a.getBoundingClientRect();
              if(!b.width||!b.height)continue;
              const name=a.dataset.act||a.className;
              if(b.x<-.5||b.right>innerWidth+.5||b.y<-.5||b.bottom>innerHeight+.5||
                a.scrollWidth>a.clientWidth+4)issues.push([lang,mission,name,'overflow']);
              for(const [prev,r] of boxes)if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>.9&&
                Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.9)issues.push([lang,mission,name,prev]);
              boxes.push([name,b]);
            }
          }
        }
        return issues;
      });
      assert.deepEqual(bad,[],width+'x'+height+' '+JSON.stringify(bad.slice(0,4)));
      await visible();await snap('resume-title');await page.close();
      console.log(width,height,'15 localized mission labels, both languages OK');
      continue;
    }
    if(modes.includes('cancel')){
      // A touch on a menu button can turn into a scroll or be cancelled by
      // the OS. A subsequent real tap on the cover should still start audio.
      const button=page.locator('.actions [data-act="armory"]');
      const pointer={pointerType:'touch',pointerId:42,isPrimary:true,bubbles:true};
      await button.dispatchEvent('pointerdown',pointer);
      await button.dispatchEvent('pointercancel',pointer);
      await check('home');
      assert.deepEqual(fetches,[]);
      await press(page.locator('.wordmark'));
      await page.waitForFunction(()=>lab.audio.layers.score?.src?.loop&&lab.audio.menuTime()>.2,null,{timeout:6500});
      assert.deepEqual(fetches,['contracts.mp3']);
      assert.equal(await track.getAttribute('aria-label'),'Pause Contracts');
      await click('soundtrack');
      await press(page.locator('.wordmark'));
      assert.ok(await page.evaluate(()=>lab.audio.menuPaused&&!lab.audio.layers.score?.name));
      await click('help');await check('help');
      assert.deepEqual(fetches,['contracts.mp3']);
      await click('soundtrack');await file('frigid-scope-2');
      assert.deepEqual(fetches,['contracts.mp3','frigid-scope-2.mp3']);
      await page.close();
      console.log(width,height,'Cancelled first gesture, play, explicit pause and restart in Controls OK');
      continue;
    }
    if(modes.includes('controls')){
      await click('help');
      assert.ok(Math.abs(await file('frigid-scope-2')-149.6)<.25);
      assert.deepEqual(fetches,['frigid-scope-2.mp3']);
      await page.evaluate(()=>globalThis.sounding=lab.audio.layers.score.src);
      await page.waitForFunction(()=>lab.audio.menuTime()>1.4);
      await snap('controls-music');await visible();
      for(const id of ['mouse','touch','settings','back']){
        await click(id);
        assert.ok(await page.evaluate(()=>lab.audio.layers.score.src===sounding));
      }
      const played=await position();
      await click('back');await check('home');await file('contracts');
      await click('help');await check('help');await file('frigid-scope-2');
      assert.ok(await position()>=played);
      await click('soundtrack');
      await page.waitForFunction(()=>lab.audio.menuPaused&&!lab.audio.layers.score?.name);
      await click('back');await check('home');
      assert.equal(await track.getAttribute('aria-pressed'),'false');
      await page.close();
      console.log(width,height,'Controls, both input tabs, settings, resume and pause OK');
      continue;
    }
    if(modes.includes('direct')){
      await click('missions');await file('frigid-scope-1');
      assert.deepEqual(fetches,['frigid-scope-1.mp3']);
      await click('armory');await file('frigid-scope');
      assert.deepEqual(fetches,['frigid-scope-1.mp3','frigid-scope.mp3']);
      await page.close();
      continue;
    }
    await page.waitForFunction(()=>lab.title.elapsed>.25);
    assert.deepEqual(fetches,[]);
    assert.equal(await track.getAttribute('aria-pressed'),'false');
    assert.equal(await track.locator('time').textContent(),'01:57');
    assert.equal(await page.evaluate(()=>lab.title.spectrum.energy),0);
    const flake=()=>page.evaluate(()=>lab.title.flakes[0].x);
    const x=await flake();
    if(touch)await press(track);
    else if(modes.includes('mouse'))await press(track);
    else await track.press('Space');
    const duration=await file('contracts');
    assert.ok(Math.abs(duration-117)<.3, duration);
    await page.waitForFunction(()=>lab.title.spectrum.energy>.009&&lab.audio.menuTime()>1.4);
    assert.notEqual(await flake(),x);
    const energy=()=>page.evaluate(()=>lab.title.spectrum.energy);
    const start=await energy();
    await snap('title');await visible();
    assert.equal(await track.getAttribute('aria-pressed'),'true');
    await page.waitForFunction(v=>lab.title.spectrum.energy!==v,start);
    if(!modes.includes('quick')){
      await click('soundtrack');
      await page.waitForFunction(()=>lab.audio.menuPaused&&!lab.audio.layers.score?.name);
      const paused=await position();
      await page.waitForFunction(()=>lab.title.spectrum.energy<.001);
      assert.equal(await position(),paused);
      await click('soundtrack');await file('contracts');
      await page.waitForFunction(t=>lab.audio.menuTime()>t+.1,paused);
      await click('audio');
      assert.equal(await track.getAttribute('aria-pressed'),'false');
      await click('audio');await file('contracts');
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>lab.title.still&&!lab.title.raf);
      const still=await flake();
      const label=await track.locator('time').textContent();
      await page.waitForFunction(v=>document.querySelector('.track-clock').textContent!==v,label);
      assert.equal(await flake(),still);
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>!lab.title.still&&lab.title.raf&&lab.title.spectrum.energy>0);
    }
    await click('soundtrack');
    // Jump to a fuller passage so that a screenshot includes both quiet and loud detail.
    await page.evaluate(()=>lab.audio.positions.set('music/contracts',63));
    await click('soundtrack');await file('contracts');
    await page.waitForFunction(()=>lab.audio.menuTime()>64.2&&lab.title.spectrum.energy>.03);
    const loud=await energy();
    await snap('signal');
    console.log(width,height,'title energy',start.toFixed(3),'mid',loud.toFixed(3));
    if(modes.includes('cover')){await page.close();continue;}
    const before=await position();
    await click('missions');
    assert.ok(Math.abs(await file('frigid-scope-1')-151)<.3);
    await check('missions');
    await page.waitForFunction(()=>lab.audio.menuTime()>.5);
    assert.equal(await page.locator('#title-air').count(),0);
    await snap('mission-music');await visible();
    await page.evaluate(()=>globalThis.sounding=lab.audio.layers.score.src);
    await click('choose','[data-value="2"]');
    assert.ok(await page.evaluate(()=>lab.audio.layers.score.src===sounding));
    await click('armory');
    assert.ok(Math.abs(await file('frigid-scope')-154.5)<.3);
    await check('armory');
    await page.locator('#turntable canvas').waitFor();
    await page.waitForFunction(()=>lab.audio.menuTime()>1.4);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await snap('loadout-music');await visible();
    await page.evaluate(()=>globalThis.sounding=lab.audio.layers.score.src);
    await click('kit','[data-value="1"]');await click('pack');await check('pack');
    assert.ok(await page.evaluate(()=>lab.audio.layers.score.src===sounding));
    await visible();
    await click('back');await check('armory');
    await click('back');await check('missions');await file('frigid-scope-1');
    assert.ok(await position()>.49);
    await click('back');await check('home');await file('contracts');
    assert.ok(await position()>=before);
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close();}
