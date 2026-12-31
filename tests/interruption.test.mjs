import test from 'node:test';
import {strict as assert} from 'node:assert';
import {K,bytes} from '../web/host/layout.js';
import {Interruption} from '../web/host/interruption.js';
import {Radio} from '../web/host/story.js';
import {fresh,Pilot} from './pilot.mjs';

const words=w=>w.u.slice(w.offset,w.offset+bytes/4);
const store=()=>({
  getItem(){return this.value;},setItem(k,data){this.value=data;},removeItem(){delete this.value;}
});
const calls={interrupted:()=>[{id:'harbor',start:1.75}]};

test('The next step after an interruption is byte-identical across all five missions',()=>{
  const storage=store(),slot=new Interruption(storage);
  for(let m=1;m<=5;m++){
    const a=new Pilot(m),b=fresh();
    a.wait(1.7);a.shoot(a.actors[0],true);
    if(m===2)assert.ok(a.w.departure>0);
    const pin=a.actors.find(v=>v.kind===K.INTEL);
    assert.ok(a.sim.waypoint(pin.pos.x,pin.pos.z));
    assert.equal(slot.save(a.w,calls),true);
    assert.ok(storage.value.length<15000);
    const entry=new Interruption(storage).read();
    assert.deepEqual(entry.calls,calls.interrupted());
    const loaded=slot.restore(b,entry);
    assert.equal(loaded.event_count,0);
    assert.equal(loaded.path.count,a.w.path.count);
    assert.equal(loaded.player.rounds,a.w.player.rounds);
    assert.equal(loaded.departure,a.w.departure);
    // Previous events have been consumed. Compare the next 40 frames,
    // with an equipment change, without the unused slots in the event list.
    for(let i=0;i<40;i++){
      const args=[.025,.001,0,.2,0,i===2?K.SWAP:0];
      a.sim.step(...args);b.step(...args);
    }
    const l=words(loaded),r=words(a.w);
    const start=loaded.events[loaded.event_count]?.offset-loaded.offset;
    const end=loaded.events.at(-1).offset-loaded.offset+6;
    if(start>0){l.fill(0,start,end);r.fill(0,start,end);}
    assert.deepEqual(l,r,'mission '+m);
    slot.clear();
    assert.equal(slot.read(),null);
  }
});

test('A corrupt pause file is ignored and storage failure does not stop a match',()=>{
  const storage=store(),slot=new Interruption(storage);
  const a=new Pilot(1);
  slot.save(a.w,calls);
  const good=JSON.parse(storage.value);
  for(const sample of ['{','null','" "'.repeat(12000),'[]',JSON.stringify({...good,version:0}),
    JSON.stringify({...good,blocks:['','00','x']})]){
    storage.value=sample;
    assert.equal(slot.read(),null);
  }
  const bytes=Uint8Array.from(atob(good.blocks[0]),c=>c.charCodeAt(0));
  new DataView(bytes.buffer).setUint32(0,4000,true);
  good.blocks[0]=btoa(String.fromCharCode(...bytes));storage.value=JSON.stringify(good);
  assert.equal(slot.read(),null);
  const blocked=new Interruption({getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}});
  assert.equal(blocked.read(),null);
  assert.equal(blocked.save(a.w,calls),false);
  blocked.clear();
  assert.equal(slot.save(new Pilot(0).w,calls),false);
});

test('Resume a paused sentence and pending calls without replaying the briefing',()=>{
  const mixer={options:{muted:true},update(){}};
  const r=new Radio(mixer);
  r.begin(1);r.enqueue('lanterns');
  r.anchor-=1.5;r.pause(true);
  const calls=r.interrupted();
  const next=new Radio(mixer);
  next.restore(1,JSON.parse(JSON.stringify(calls)));
  try{
    assert.equal(next.current.id,'kaldvik');
    assert.ok(Math.abs(next.position()-1.5)<.2);
    assert.equal(next.queue[0].id,'lanterns');
    next.restore(1,[]);
    assert.equal(next.active,false);
    next.restore(1,[null,{id:'constructor',start:0},{id:'danger',start:-1}]);
    assert.equal(next.active,false);
  }finally{r.clear();next.clear();}
});
