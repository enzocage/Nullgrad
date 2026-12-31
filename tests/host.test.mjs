import test from 'node:test';
import { strict as assert } from 'node:assert';
import { Profile, defaults } from '../web/host/profile.js';
import { K } from '../web/host/layout.js';
import { Radio, openings, recordings } from '../web/host/story.js';
import { dialogue } from '../web/host/dialogue.js';
const {equal,deepEqual,ok}=assert;
function memory(data=''){
  return {getItem:()=>data,setItem:(key,updated)=>{data=updated;}};
}

test('Invalid or unavailable storage leaves controls and scoring usable',()=>{
  for(const store of [memory('['),memory('null'),memory('{"heard":[7,"bad"],"best":[{"stars":5}],"options":{"music":-5,"mission":12,"kit":3}}'),{
    getItem(){throw Error('denied');},setItem(){throw Error('denied');}}]){
    const p=new Profile(store);
    deepEqual(p.options,defaults);equal(p.heard.size,0);equal(p.stars,0);
    equal(p.record({state:K.DEAD,mission:2}),false);
    equal(p.record({state:K.WON,mission:1,time:40,stars:3,score:400}),true);
    equal(p.stars,3);
  }
});

test('Save data tracks best score, fastest time and heard scenes independently',()=>{
  const store=memory('{}');
  const p=new Profile(store);
  equal(p.record({state:K.WON,mission:1,score:1000,stars:2,time:210}),true);
  equal(p.record({state:K.WON,mission:1,score:900,stars:3,time:133}),false);
  p.remember('blueprint');p.remember('invalid');
  const r=new Profile(store);
  equal(r.options.mission,2);equal(r.stars,3);
  deepEqual(r.best[1],{stars:3,score:1000,time:133,wins:2});
  deepEqual([...r.heard],['blueprint']);
  ok(recordings(3,r).find(c=>c.id==='blueprint').available);
  ok(!recordings(3,r).find(c=>c.id==='coordinates').available);
  openings.forEach((id,m)=>equal(recordings(m,r)[0].id,id));
});

function virtual(){
  const heard=new Set(),captions=[];
  const radio=new Radio({options:{muted:true},update(){}},(l,id)=>captions.push([l,id]),id=>heard.add(id));
  return {radio,captions,heard};
}
test('An urgent warning pauses a discovered message, keeping a single voice',t=>{
  const {radio:r,heard}=virtual();
  t.after(()=>r.clear());
  const w={mission:4,done:0,total:3};
  r.archive('film',.5);
  r.event({kind:K.RADIO,arg:K.CALL_DANGER},w);
  equal(r.current.id,'danger');equal(r.queue[0].id,'film');
  r.event({kind:K.RADIO,arg:K.CALL_HURT},w);
  equal(r.current.id,'hurt');
  r.event({kind:K.RADIO,arg:K.CALL_DANGER},w);
  equal(r.current.id,'hurt');
  r.advance();equal(r.current.id,'film');equal(r.queue.length,0);
  r.event({kind:K.END,arg:K.LINK_LOST},w);
  equal(r.current.id,'broken');
  deepEqual([...heard],['film','danger','hurt','broken']);
});

test('Rewind, pause and seeking work even without Web Audio',t=>{
  const {radio:r,captions}=virtual();
  t.after(()=>r.clear());
  const line=dialogue.power.lines[1];
  r.archive('power',line.at+.1);
  equal(captions.at(-1)[0],line);
  r.pause(true);
  ok(!r.active);
  equal(r.position(),r.current.start);
  const paused=r.position();
  r.pause(false);
  ok(Math.abs(paused-r.position())<.05);
  r.archive('power');
  ok(r.position()<.05);
  r.event({kind:K.END,arg:K.WON},{mission:5});
  equal(r.current.id,'homecoming');
});

test('A slow network response cannot replace a newer scene',async t=>{
  let resolve;
  const mixer={options:{muted:false,speech:100},ctx:{state:'running'},update(){},
    obtain:()=>new Promise(done=>{resolve=done;})};
  const r=new Radio(mixer);
  t.after(()=>r.clear());
  r.begin(5);
  mixer.options.muted=true;
  r.archive('kaldvik',1);
  resolve({duration:5});await Promise.resolve();
  equal(r.current.id,'kaldvik');equal(r.sounding,false);
  ok(r.position()>=1);
});
test('Finishing during the briefing preserves the promise, the code and the first winter',t=>{
  const {radio:r,captions}=virtual();
  t.after(()=>r.clear());
  const call=(mission,arg,done,total)=>r.event({kind:K.RADIO,arg},{mission,done,total});
  r.begin(1);
  call(1,K.CALL_EXIT,2,2);
  equal(r.current.until,12.19);
  r.current.start=11;
  r.stop();r.play();equal(captions.at(-1)[0].speech,'Die Heizung ist aus.');
  r.advance();equal(r.current.id,'kaldvik');equal(r.current.start,dialogue.kaldvik.lines[3].at);
  r.advance();equal(r.current.id,'ridge');
  r.begin(2);call(2,K.CALL_EXIT,3,3);
  r.advance();equal(r.current.id,'harbor');equal(r.current.start,dialogue.harbor.lines[3].at);
  r.advance();equal(r.current.id,'harborcode');
  r.begin(4);call(4,K.CALL_OPEN,2,3);
  r.advance();equal(r.current.id,'rescue');
  r.advance();equal(r.current.id,'night');equal(r.current.start,dialogue.night.lines[2].at);
  r.advance();equal(r.current,null);
});

test('The observatory reveal survives a warning and the power restart takes priority',t=>{
  const {radio:r}=virtual();
  t.after(()=>r.clear());
  r.begin(3);
  const call=(arg,mission=3,done=2,total=3)=>r.event({kind:K.RADIO,arg},{mission,done,total});
  call(K.CALL_OPEN);
  equal(r.current.id,'array');equal(r.current.until,undefined);
  call(K.CALL_DANGER);
  equal(r.current.id,'danger');r.advance();
  equal(r.current.id,'array');r.advance();equal(r.current.id,'light');
  r.begin(5);
  call(K.CALL_OPEN,5,3,4);
  call(K.CALL_EXIT,5,4,4);
  equal(r.current.id,'gates');equal(r.queue.length,0);
  r.archive('shift',6);
  call(K.CALL_EXIT,5,4,4);
  equal(r.current.id,'gates');r.advance();
  equal(r.current.id,'shift');equal(r.current.start,dialogue.shift.lines[1].at);
});
