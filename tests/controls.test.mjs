import test from 'node:test';
import { strict as assert } from 'node:assert';
import { K } from '../web/host/layout.js';
import { Controls } from '../web/host/input.js';
import { defaults } from '../web/host/profile.js';

function setup(o={}){
  const c=Object.create(Controls.prototype);
  c.options={...defaults,...o};
  c.field={clientWidth:800,clientHeight:400,setPointerCapture(){}};
  c.unlock=()=>{};
  c.start({scoped:0,zoom:5});
  const pointer=(x,y=150,pointerId=1)=>({clientX:x,clientY:y,pointerId,pointerType:'touch',
    preventDefault(){},target:{closest(){return false;}}});
  return {c,pointer,read:()=>c.sample(1/60)};
}
test('An invisible tap fires exactly once, a drag never fires',()=>{
  const {c,pointer:f,read}=setup();
  c.down(f(625));c.up(f(625));
  assert.equal(read().buttons,K.ADS);
  c.player.scoped=1;
  c.down(f(625));c.up(f(625));
  assert.equal(read().buttons,K.FIRE);
  assert.equal(read().buttons,0);
  c.down(f(625));c.move(f(480));c.move(f(625));c.up(f(625));
  assert.equal(read().buttons,0);
  c.down(f(640));c.up(f(640),true);
  assert.equal(read().buttons,0);
  c.down(f(603));
  c.pointers.get(1).when-=500;
  c.pointers.get(1).stationary-=500;
  assert.equal(read().buttons,K.STEADY);
  c.up(f(603));
  assert.equal(read().buttons,K.FIRE|K.STEADY);
});
test('Two moving thumbs retain their roles across the midpoint',()=>{
  const {c,pointer:f,read}=setup();
  c.down(f(110,220));c.move(f(410,110));
  c.down(f(615,245,2));c.move(f(315,120,2));
  const result=read();
  assert.ok(result.forward>0&&result.right>0&&result.dx<0&&result.dy>0);
  assert.equal(result.buttons,K.RUN);
  c.up(f(315,120,2));c.up(f(410,110));
  assert.equal(read().buttons,0);
});
test('Pinch cancels both taps and does not change aim',()=>{
  const {c,pointer:f,read}=setup();
  c.player.scoped=1;
  c.down(f(275));c.down(f(545,150,2));c.move(f(250));c.move(f(560,150,2));
  const result=read();
  assert.ok(result.zoom>1);
  assert.equal(result.dx,0);assert.equal(result.forward,0);assert.equal(result.buttons,0);
  c.up(f(560,150,2));c.up(f(250));
  assert.equal(read().buttons,0);
});
test('Southpaw mode swaps both taps, aim assist can be disabled',()=>{
  const {c,pointer:f,read}=setup({lefty:true,assist:false});
  c.down(f(100));c.up(f(100));
  const result=read();assert.equal(result.buttons,K.ADS);assert.equal(result.assist,0);
  c.down(f(600));c.up(f(600));assert.equal(read().buttons,K.CROUCH);
  c.player.scoped=1;c.down(f(600));c.up(f(600));assert.equal(read().buttons,K.ADS);
});
test('Holding the movement side drops prone before release and supports crawling on the same drag',()=>{
  for(const lefty of [true,false]){
    const {c,pointer:f,read}=setup({lefty});
    const x=lefty?640:110;
    c.down(f(x));c.pointers.get(1).when-=525;
    assert.equal(read().buttons,K.PRONE);
    assert.equal(read().buttons,0);
    c.move(f(x,113));assert.ok(read().forward>.1);
    c.up(f(x,113));assert.equal(read().buttons,0);
    c.down(f(x));c.pointers.get(1).when-=540;c.up(f(x));
    assert.equal(read().buttons,K.PRONE);
    c.down(f(x));c.move(f(x+80));c.pointers.get(1).when-=560;
    assert.equal(read().buttons&K.PRONE,0);
  }
});
