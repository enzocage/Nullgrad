import test from 'node:test';
import { strict as assert } from 'node:assert';
import { Mixer } from '../web/host/audio.js';
import { songs, musicScene } from '../web/host/menu.js';
import { Spectrum } from '../web/ui/title.js';
import { defaults } from '../web/host/profile.js';

test('Direct menu entry, nested catalogues and active missions choose distinct scores',()=>{
  assert.equal(musicScene('home',[]),'home');
  assert.equal(musicScene('settings',['home']),'home');
  assert.equal(musicScene('missions',['home']),'missions');
  assert.equal(musicScene('robots',['home','missions']),'missions');
  assert.equal(musicScene('robots',['home','missions','armory']),'armory');
  assert.equal(musicScene('pack',['home','armory']),'armory');
  assert.equal(musicScene('help',['home']),'help');
  assert.equal(musicScene('settings',['home','help']),'help');
  assert.equal(musicScene('help',['pause'],true),'pause');
  assert.equal(musicScene('settings',['pause'],true),'pause');
  assert.equal(musicScene('play',[],true),'play');
  assert.equal(musicScene('archive',['missions']),'archive');
  assert.equal(new Set(Object.values(songs).map(s=>s.file)).size,4);
});

test('The spectrum resolves tones at different sample rates and decays to silence',()=>{
  const graph=new Spectrum();
  for(const sampleRate of [32000,44100,48000]){
    let tone=110;
    const node={frequencyBinCount:1024,context:{sampleRate},
      getByteFrequencyData(a){a.fill(0);a[Math.round(tone*2048/sampleRate)]=255;}};
    graph.read(node,1);
    const low=graph.levels.findIndex(n=>n>.9);
    assert.ok(low>=5&&low<16);
    tone=2900;
    graph.read(node,1);
    assert.ok(graph.levels.findIndex(n=>n>.9)>34);
    assert.ok(graph.energy>0&&graph.levels.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    graph.read(null,.03);
    assert.ok(graph.energy>0);
    graph.read(null,2);
    assert.ok(graph.energy<.0001);
    graph.clear();
    assert.equal(graph.energy,0);
  }
});

const tick=async()=>{await Promise.resolve();await Promise.resolve();};
function setup(){
  const m=new Mixer({...defaults}),started=[];
  const pass={connect(n){return n;},disconnect(){}};
  const ctx=m.ctx={
    state:'running',currentTime:0,
    createGain:()=>({...pass,gain:{setTargetAtTime(){}}}),
    createAnalyser:()=>({...pass}),
    createBufferSource:()=>({...pass,playbackRate:{},start(t,at){started.push([this.buffer.name,at]);},stop(t){this.stopAt=t;}}),
    async resume(){this.state='running';},async suspend(){this.state='suspended';}
  };
  m.obtain=async name=>({duration:100,name});
  return {m,started,ctx};
}

test('Time resumes across both menu switches, master mute and pause, even after a loop',async()=>{
  const {m,ctx,started}=setup();
  m.show('home');await tick();
  const first=m.layers.score;
  assert.ok(first.meter&&first.src.loop);
  ctx.currentTime=102.5;
  assert.equal(m.menuTime(),2.5);
  m.show('missions');await tick();
  ctx.currentTime+=5;
  m.show('missions');await tick();
  assert.equal(m.menuTime(),5);
  m.show('armory');await tick();
  ctx.currentTime+=4;
  m.show('missions');await tick();
  assert.equal(m.menuTime(),5);
  m.show('home');await tick();
  assert.equal(m.menuTime(),2.5);
  m.toggleMenu();
  ctx.currentTime+=10;
  assert.equal(m.menuTime(),2.5);
  assert.equal(m.menuPlaying,false);
  m.toggleMenu();await tick();
  assert.equal(m.menuPlaying,true);
  assert.equal(m.menuTime(),2.5);
  m.options.muted=true;m.selectScore();
  ctx.currentTime+=10;
  assert.equal(m.menuTime(),2.5);
  m.options.muted=false;m.selectScore();await tick();
  assert.equal(m.menuPlaying,true);
  m.visibility(true);
  assert.ok(!m.menuPlaying&&ctx.state==='suspended');
  m.visibility(false);
  assert.ok(m.menuPlaying);
  assert.deepEqual(started.slice(0,5),[[songs.home.file,0],[songs.missions.file,0],
    [songs.armory.file,0],[songs.missions.file,5],[songs.home.file,2.5]]);
  m.show('loading');
  assert.equal(m.positions.size,0);
  m.mission=12;m.show('play');await tick();
  assert.equal(m.layers.score.name,'music/tide');
  assert.equal(m.layers.score.meter,undefined);
  m.alarm=true;m.selectScore();await tick();
  assert.equal(m.layers.score.name,'music/chase');
  m.urgent=true;m.selectScore();await tick();
  assert.equal(m.layers.score.name,'music/deadline');
});

test('A pending decoder cannot restart a retired track or interrupt a fast Back',async()=>{
  const {m,ctx,started}=setup();
  m.show('home');await tick();
  const first=m.layers.score;
  let deliver;
  m.obtain=name=>new Promise(resolve=>{deliver=()=>resolve({duration:100,name});});
  m.show('missions');
  ctx.currentTime+=1;
  m.show('home');
  deliver();await tick();
  assert.equal(m.layers.score,first);
  assert.equal(m.menuTime(),1);
  assert.ok(!m.carry&&!first.src.stopAt);
  m.show('armory');
  m.toggleMenu();
  deliver();await tick();
  assert.equal(m.layers.score.name,null);
  assert.ok(first.src.stopAt>1&&!m.carry&&!m.menuPlaying);
  m.toggleMenu();
  m.show('loading');deliver();await tick();
  assert.equal(started.length,1);
  assert.equal(m.layers.score.name,null);
});
