// Freeze only requestAnimationFrame in the test tab. Exercise the normal
// game actions and audio graph on a repeatable flight, with real screenshots.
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
async function serviceSave(){
  const {Expedition}=await import('../tests/expedition.mjs');
  const {K}=await import('../web/host/layout.js');
  const {Interruption}=await import('../web/host/interruption.js');
  // Reach the panel through the public controller, then load the resulting
  // pause slot in the browser so the physical camera mount is authentic.
  const a=new Expedition(12);
  a.stance(2);a.scope(true);a.shoot(a.kind(K.JAMMER));
  a.clear(150);a.stance(0);a.wait(1.9);a.bank(a.kind(K.PAD));
  a.to(a.kind(K.SERVICE),{guard:true});a.step(K.USE);
  assert.equal(a.o.feed,1);
  let snapshot;
  const slot=new Interruption({setItem(key,data){snapshot=data;}});
  assert.ok(slot.save(a.w,{interrupted:()=>[]}));
  return snapshot;
}
const service=modes.includes('cameras')?await serviceSave():null;
try {
  for(const [width,height] of sizes.length?sizes:[[844,390],[320,568],[568,320],[390,844],[1280,720]]){
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
      serviceWorkers:'block',reducedMotion:'no-preference'});
    page.setDefaultTimeout(90000);
    page.on('pageerror',err=>{errors.push(err.stack);console.error(err);});
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text());}});
    page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});

    const entry=new URL('main.js',host).href;
    await page.route(entry,async route=>{
      const response=await route.fetch();
      const code=await response.text();
      const body=code.replace('new Game();','globalThis.lab=new Game();lab.run=()=>{};');
      assert.notEqual(body,code);
      await route.fulfill({response,body});
    });
    await page.goto(host);
    await page.locator('.home').waitFor();
    await page.evaluate(async()=>{
      globalThis.keys=(await import('./host/layout.js')).K;
      Object.assign(lab.o,{mission:6,quality:0,muted:false,hints:true,reduced:false,linked:true});
      await document.fonts.ready;
    });
    const press=async el=>touch?el.tap():el.click();
    const button=id=>page.locator('[data-press="'+id+'"]');
    const capture=async name=>{
      // Wait until the WebGL canvas and the DOM have both been composited.
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
      const path=folder+'air-'+name+'-'+width+'x'+height+'.png';
      await page.screenshot({path});
      console.log(path);
    };
    console.log('Starting',width,height);
    await press(page.locator('[data-act="start"]'));
    await page.locator('body[data-screen="play"]').waitFor();
    await page.evaluate(async()=>{
      await lab.audio.ready;
      await lab.audio.obtain('fan',true);
      lab.audio.radio.clear();
      lab.caption(null);
      globalThis.fly=(n,command=0)=>{
        for(let i=0;i<n;i++){
          const {dx,dy,forward,right,buttons,zoom,assist}=lab.input.sample(.025);
          lab.advance(.025,dx,dy,forward,right,buttons|command,zoom,assist);
        }
        lab.present(.025);
        const w=lab.w,o=w.ops,a=o.air,r=lab.renderer;
        return {lens:o.lens,height:a.height,agl:a.agl,zoom:o.zoom,roll:r.cam.roll,v:a.velocity.z,
          link:a.strength,shots:w.shots,gl:r.gl.getError(),frame:!!r.feed.frame};
      };
      if(lab.w.mission!==6||!lab.w.ops.active)throw Error('wrong sector');
    });
    const tick=async(n=1)=>{
      const result=await page.evaluate(n=>fly(n),n);
      assert.equal(result.gl,0);
      assert.equal(result.shots,0);
      return result;
    };
    await press(button('kit'));await tick();await press(button('FLY'));
    const launch=await tick();
    assert.equal(launch.lens,2);assert.ok(launch.frame);
    await capture('acquire');
    const hover=await tick(82);
    assert.ok(hover.agl>12&&hover.agl<14);
    await capture('hover');
    const captionIssue=await page.evaluate(async()=>{
      const {dialogue}=await import('./host/dialogue.js');
      lab.caption(dialogue.channel.lines[0]);
      const h=lab.hud,rows=[],draw=h.label;
      h.label=function(str,x,y,clr,align,size,panel){
        const m=this.c.getTransform();
        if(str.includes('m/s')||str.startsWith('ALT '))rows.push((m.f+m.b*x+m.d*y)/this.dpr+size);
        draw.call(this,str,x,y,clr,align,size,panel);
      };
      h.draw(lab.w,lab.renderer.view(),0,0);
      h.label=draw;
      return rows.length!==2||Math.max(...rows)>h.captionTop;
    });
    assert.ok(!captionIssue);
    await capture('data');
    await page.evaluate(()=>lab.caption(null));
    const audio=await page.evaluate(()=>{
      const a=lab.audio;
      return [a.ctx?.state,a.samples.link?.duration,!!a.layers.scout?.src];
    });
    console.log('Mixer',audio);
    assert.ok(audio[1]>3.6&&audio[2]);
    if(touch){
      await press(button('ASCEND'));
      assert.ok((await tick(3)).height>13.7);
      await press(button('DESCEND'));
      assert.ok((await tick(3)).height<13.2);
    }
    await page.keyboard.down('e');await page.keyboard.down('w');await page.keyboard.down('d');
    const bank=await tick(15);
    assert.ok(bank.height>15&&bank.roll<-.01&&bank.v< -4);
    await capture('bank');
    await page.keyboard.up('d');await page.keyboard.up('e');
    await page.keyboard.down('ArrowUp');await tick(9);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('=');
    const forward=await tick(125);
    assert.ok(forward.zoom>1.6&&forward.v< -10);
    await page.keyboard.up('w');
    await capture('flight');
    await press(button('map'));
    await page.locator('body[data-screen="pause"]').waitFor();
    await capture('map');
    await page.evaluate(()=>{
      const saved=lab.slot.read();
      if(saved.world.ops.lens!==2||saved.world.ops.air.velocity.z!==lab.w.ops.air.velocity.z)throw Error('flight save');
      lab.resume();
    });
    const glide=await tick(5);
    assert.ok(glide.v< -1&&glide.v>forward.v);
    const stop=await tick(40);assert.ok(Math.abs(stop.v)<.005);
    await press(button('ADS'));
    const home=await tick();
    assert.equal(home.lens,0);assert.ok(!home.frame);
    assert.equal(await page.evaluate(()=>lab.audio.layers.scout?.name),null);
    await page.keyboard.press('b');
    const bino=await tick();
    assert.equal(bino.lens,1);assert.ok(!bino.frame);
    await capture('optic');
    await page.keyboard.press('b');
    assert.equal((await tick()).lens,0);
    if(modes.includes('detail')){
      await page.keyboard.press('v');
      await page.keyboard.down('ArrowRight');
      await tick(9);
      await page.keyboard.up('ArrowRight');
      await page.keyboard.down('w');
      await page.keyboard.down('c');
      await tick(64);
      await page.keyboard.up('c');
      const obstructed=await tick(205);
      await page.keyboard.up('w');
      console.log('Obstruction',obstructed);
      assert.ok(obstructed.link<.75);
      await capture('shadow');
      await page.evaluate(()=>{
        lab.renderer.reduced=true;
        lab.o.reduced=true;
      });
      await page.keyboard.down('a');
      assert.equal((await tick(14)).roll,0);
      await page.keyboard.up('a');
      await capture('reduced');
    }
    if(service){
      const initial=await page.evaluate(async data=>{
        const {Interruption}=await import('./host/interruption.js');
        const entry=new Interruption({getItem(){return data;}}).read();
        await lab.start(entry.world.mission,entry);
        lab.audio.radio.clear();
        return lab.w.shots;
      },service);
      const mount=async()=>{
        const result=await page.evaluate(()=>{
          const screen=fly(12),o=lab.w.ops;
          return {...screen,id:o.camera,battery:o.drone,at:[o.optic.x,o.optic.y,o.optic.z],angle:o.bearing};
        });
        assert.equal(result.gl,0);assert.equal(result.shots,initial);
        assert.equal(result.battery,45);
        return result;
      };
      await page.keyboard.press('j');
      const first=await mount();assert.ok(first.id>0&&first.lens===3&&first.frame);
      await page.keyboard.down('w');await page.keyboard.down('ArrowLeft');
      const pan=await mount();
      await page.keyboard.up('w');await page.keyboard.up('ArrowLeft');
      assert.deepEqual(pan.at,first.at);assert.notEqual(first.angle,pan.angle);
      await capture('camera');
      await page.keyboard.press('j');
      const next=await mount();assert.ok(next.id>first.id&&next.lens===3);
      assert.notDeepEqual(next.at,first.at);
      await page.keyboard.press('f');
      const clear=await mount();assert.ok(clear.lens===0&&!clear.frame);
      console.log('Restored service panel, panned and cycled cameras without a shot');
    }
    await page.close();
    console.log(width,height,'Flight, radio, zoom, brakes and binoculars OK');
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close();}
