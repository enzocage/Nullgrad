// Check the actual HUD with the same vocabulary and viewport as each
// player. Freeze the presentation loop so radio cues stay reproducible.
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
  for(const [width,height] of sizes.length?sizes:[[844,390],[320,568],[568,320],[390,844],[1280,720]]){
    const touch=width<1000;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,
      serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(35000);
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
      const {K}=await import('./host/layout.js');
      const {dialogue}=await import('./host/dialogue.js');
      globalThis.keys=K;
      globalThis.script=dialogue;
      Object.assign(lab.o,{mission:15,quality:0,muted:true,hints:true});
      await document.fonts.ready;
    });
    const start=page.locator('[data-act="start"]');
    if(touch)await start.tap();else await start.click();
    await page.locator('[data-screen="play"]').waitFor();
    await page.evaluate(()=>{
      lab.audio.radio.clear();
      const step=b=>lab.advance(1/40,0,0,0,0,b,0,0);
      step(keys.PRONE|keys.ADS);
      for(let j=0;j<4;j++)step(keys.ZERO);
      for(let j=0;j<34;j++)step(0);
      if(!lab.w.ops.bipod||lab.w.ops.zeroing!==300)throw Error('Missing bipod or zero');
      lab.renderer.zoomFraction=1;
      lab.present(.025);
      const h=lab.hud;
      globalThis.labels=[];
      const label=h.label.bind(h);
      h.label=function(str,x,y,clr,align,size,panel){
        const m=this.c.getTransform();
        labels.push({text:str,x:(m.e+m.a*x+m.c*y)/this.dpr,y:(m.f+m.b*x+m.d*y)/this.dpr,size:size||this.font});
        label(str,x,y,clr,align,size,panel);
      };
    });
    for(const [lang,id] of [[0,'channel'],[1,'channel'],[1,null]]){
      const report=await page.evaluate(([lang,id])=>{
        lab.o.language=lang;lab.language();
        const line=id?script[id].lines[0]:null;
        lab.caption(line);
        const h=lab.hud;
        labels.length=0;
        h.draw(lab.w,lab.renderer.view(),1,0);
        const cap=document.querySelector('#caption');
        const edge=line?cap.getBoundingClientRect().top:innerHeight;
        const row=labels.find(l=>l.text.includes('m/s'));
        const hint=labels.find(l=>/Fire|Schuss|Zielen/.test(l.text));
        const top=labels.find(l=>l.text.includes('300 m'));
        const bad=[];
        if(!row||!top||row.y+row.size>edge||top.y>=innerHeight/2)bad.push({row,top,edge});
        if(hint&&hint.y+hint.size+row.size>row.y)bad.push({hint,row});
        if(line&&h.captionTop!==edge)bad.push({measured:h.captionTop,edge});
        return bad;
      },[lang,id]);
      const name='sight-'+(id?(lang?'de':'en'):'clear')+'-'+width+'x'+height+'.png';
      await page.screenshot({path:folder+name});
      assert.deepEqual(report,[],name+' '+JSON.stringify(report));
    }
    await page.close();
    console.log(width,height,'Bipod, zero, wind, range and controls with both languages OK');
  }
  assert.deepEqual(errors,[]);
}finally {await browser.close();}
