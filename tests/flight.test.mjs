import test from 'node:test';
import {strict as assert} from 'node:assert';
import {Pilot} from './pilot.mjs';
import {K,bytes} from '../web/host/layout.js';
import {Stage} from '../web/view/stage.js';
import {arcAt,duration,Flight,Recorder,strikeAt} from '../web/view/flight.js';
import {xyz} from '../web/view/math.js';

class Cameraman extends Pilot {
  step(...args){
    const w=super.step(...args);
    this.film??=new Recorder();
    this.film.sample(w);
    return w;
  }
}
const snapshot=w=>w.u.slice(w.offset,w.offset+bytes/4);

test('An exact arc is retained only for direct hits. The film cannot advance the game',()=>{
  for(let m=0;m<=5;m++){
    const player=new Cameraman(m),w=player.w;
    assert.equal(player.film.best,null);
    player.campaign({optional:!!m,clear:true});
    const h=player.film.best;
    assert.ok(h&&h.distance>50);
    assert.ok(h.frames.length>=2&&h.frames.length<=72);
    assert.equal(h.distance,w.highlight.distance);
    assert.ok(![K.CELL,K.RELAY,K.GUIDE_BOT,K.JAMMER,K.TERMINAL].includes(h.kind));
    const data=snapshot(w);
    const base=new Stage(player.sim,{},1);
    const f=new Flight(base,h);
    for(const t of [0,.5,1.4,2.1,2.56,2.93,3.019,strikeAt,3.35,3.9,4.6,duration,1.33,0]){
      f.seek(t);
      const p=arcAt(h,f.u);
      assert.equal(f.target.hp===0,t>=strikeAt);
      if(t===0)assert.deepEqual(p,h.launch);
      if(t===strikeAt)assert.ok(p.every((v,i)=>Math.abs(v-h.impact[i])<1e-5));
      for(const ratio of [.46,1,1.78,2.18]){
        const v=f.view(ratio);
        assert.ok(v.matrix.every(Number.isFinite));
        // Follow a descending drone and a folding practice target.
        let subject=p;
        if(t>=strikeAt){
          const a=f.target;
          subject=xyz(a.pos);
          subject[1]+=h.kind===K.DRONE?-Math.min(a.drop,4.8*f.after*f.after):
            h.kind===K.DISK?1.31+.35*Math.cos(1.24*Math.min(1,Math.max(0,(a.down-.055)/.605))):
            1.45-Math.min(.72,a.down);
        }
        const [x,y,d]=v.project(...subject);
        assert.ok(d>0&&Math.abs(x)<.94&&Math.abs(y)<1.02,[m,ratio,t,x,y,d].join(' '));
      }
    }
    f.seek(3.43);const sparks=JSON.stringify(f.sparks);
    f.seek(1);f.seek(3.43);
    assert.equal(JSON.stringify(f.sparks),sparks);
    const quiet=new Flight(base,h,true);
    const still=quiet.view(1.7);
    quiet.seek(3.49);
    assert.deepEqual(quiet.view(1.7).matrix,still.matrix);
    assert.deepEqual(xyz(w.highlight.impact),h.impact);
    assert.deepEqual(snapshot(w),data);
    assert.deepEqual(base.fields,[]);assert.deepEqual(base.sparks,[]);
  }
});

test('A missed shot does not leave an unbounded frame history',()=>{
  const player=new Cameraman(1);
  player.step(K.FIRE,0,1.25);
  player.wait(4);
  assert.equal(player.film.best,null);
  assert.equal(player.film.frames.length,0);
});
