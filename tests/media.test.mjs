import test from 'node:test';
import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readLibrary, partition, makeGround } from '../web/view/assets.js';
import { camera, transform } from '../web/view/math.js';
import { songs } from '../web/host/menu.js';
import { dialogue } from '../web/host/dialogue.js';
import { titleFor, recordings, incidents, music } from '../web/host/story.js';
import { Profile } from '../web/host/profile.js';
import { subtitles } from '../tools/captions.mjs';
import { inventory, generate } from '../tools/cache.mjs';
import { fresh } from './pilot.mjs';
const web=new URL('../web/',import.meta.url);
const data=path=>fs.readFileSync(new URL(path,web));
const unpack=name=>gunzipSync(data('assets/models/'+name+'.gz'));

test('Every Bloodshot model has usable bounds, vertices and indexed triangles',()=>{
  const archive=unpack('arctic.ice');
  const models=readLibrary(archive.buffer.slice(archive.byteOffset,archive.byteOffset+archive.length));
  assert.ok(models.size>=80);
  for(const name of ['fir','silver_fir','alpine_fir','korean_fir']){
    const near=models.get(name),far=models.get(name+'_far');
    assert.ok(near&&far&&near.indices.length/3<=350&&far.indices.length/3<=200,name);
    const ridge=models.get(name+'_ridge');
    assert.ok(ridge&&ridge.indices.length/3<=92&&ridge.indices.length<far.indices.length);
    assert.ok(Math.abs((ridge.size[1]+ridge.origin[1])-(near.size[1]+near.origin[1]))<.001);
    assert.ok(near.indices.length>far.indices.length);
    assert.ok(Math.abs(near.size[1]-far.size[1])<.001);
  }
  assert.ok(models.get('drone_far').indices.length<models.get('drone').indices.length/5);
  let triangles=0;
  for(const name of ['lumo','patrol','sentry','director','warden','sensor','drone','drone_far','drone_head','stock0','stock1','stock2','rings','capsule','bolt','hand','ship','sled','vane','cottage','yard','lantern','front_door',
    'juniper','juniper_far','reedbed','reedbed_far','skerry','lighthouse','boathouse','harbor_span','moraine','cable_horse','cable_tracks','cable_car','spillway']){
    assert.ok(models.has(name),name);
  }
  for(const [name,m] of models){
    const count=m.data.length/16;
    assert.ok(Number.isInteger(count)&&count>0&&count<=65536);
    assert.ok(m.origin.every(Number.isFinite)&&m.size.every(n=>n>0&&Number.isFinite(n)),name);
    assert.ok(m.indices.every(index=>index<count),name);
    triangles+=m.indices.length/3;
  }
  for(const name of ['cladding','ceiling','bunker','laboratory','maintenance','silo','watch','mast','dish','crane','ladder','container','pallet','shelves','barrier','basalt','shale','floe','reedbed','juniper']){
    const full=models.get(name),ridge=models.get(name+'_ridge');
    assert.ok(full&&ridge&&ridge.indices.length<=full.indices.length/3,name);
  }
  for(let n=1;n<=8;n++)assert.ok(models.has('number_'+n));
  assert.ok(triangles>=120000);
  const relief=models.get('mountains');
  partition(relief,480,64);
  assert.equal(relief.tiles.length,96);
  assert.equal(unpack('fields.rgba').length,512*512*4);
  assert.throws(()=>readLibrary(new ArrayBuffer(4)),/model format/);
});

test('Ground tiles conserve every triangle and match the collision heights',()=>{
  const game=fresh();
  for(let m=0;m<6;m++){
    const w=game.begin(m);
    const n=m%2?144:224;
    const mesh=makeGround(game,w,n);
    assert.equal(mesh.indices.length,6*n*n);
    assert.equal(mesh.tiles.length,64);
    assert.equal(mesh.heights[n/2*(n+2)],game.elevation(0,0));
    assert.ok(mesh.heights.every(v=>Number.isFinite(v)&&v>-12&&v<66));
  }
});

test('Projected markers and the WebGL perspective agree at both aspect ratios',()=>{
  for(const aspect of [844/390,390/844,1,1.77]){
    const cam=camera([-2,4,57],.31,-.139,.47,aspect);
    const front=[1,4,3];
    assert.ok(cam.visible(...front,3));
    assert.ok(!cam.visible(0,4,79,1));
    const [x,y,z]=cam.project(...front);
    const p=transform(cam.matrix,...front);
    assert.ok(Math.abs(x-p[0]/z)<.00001);
    assert.ok(Math.abs(y-p[1]/z)<.00001);
  }
});

test('Radio catalogue covers the English web script, German captions and score',()=>{
  const found=new Set(incidents);
  const p=new Profile({getItem:()=>null});
  for(let m=0;m<music.length;m++){
    for(const cue of recordings(m,p))found.add(cue.id);
    assert.ok(data('assets/audio/'+music[m]+'.mp3').length>100000);
    assert.ok(data('assets/scenes/'+m+'.webp').length>1000);
  }
  assert.deepEqual(found,new Set(Object.keys(dialogue)));
  const counts={voice:0,data:0,signal:0};
  const voices=new Set();
  for(const [id,cue] of Object.entries(dialogue)){
    assert.ok(titleFor(id)&&cue.lines.length);
    assert.ok(data('assets/audio/radio/'+id+'.mp3').length>4000);
    let last=0;
    for(const line of cue.lines){
      assert.ok(line.at>=last&&line.end>line.at&&line.end<=cue.duration+.001,id);
      assert.ok(['Laura','Enzo Cage','Signal'].includes(line.role));
      assert.ok(Object.hasOwn(counts,line.mode));
      counts[line.mode]++;
      if(line.mode==='voice')voices.add(line.role);
      if(line.mode==='data')assert.equal(line.role,'Laura');
      if(line.mode==='signal')assert.equal(line.role,'Signal');
      assert.ok(line.de.length>3&&line.speech.length>3&&line.de!==line.speech);
      assert.doesNotMatch(line.speech,/[ÄäÖöÜüß]/);
      last=line.end;
    }
    assert.ok(subtitles(cue.lines).includes('-->'));
  }
  assert.deepEqual(counts,{voice:44,data:70,signal:3});
  assert.deepEqual(voices,new Set(['Laura','Enzo Cage']));
  assert.deepEqual(fs.readdirSync(new URL('assets/audio/radio/',web)).sort(),Object.keys(dialogue).map(n=>n+'.mp3').sort());
});

test('Offline manifest exactly matches the current static build',()=>{
  const bundle=inventory();
  // Keep the existing game budget separate from the four full stereo tracks.
  const songsInBuild=Object.values(songs).map(s=>data('assets/audio/'+s.file+'.mp3'));
  assert.deepEqual(songsInBuild.map(s=>s.length),[1875456,2472192,2418048,2394240]);
  assert.ok(bundle.size-songsInBuild.reduce((n,s)=>n+s.length,0)<22000000,'Review the mobile download size');
  assert.ok(bundle.size<31400000);
  assert.ok(bundle.files.every(f=>!f.includes('..')&&!f.startsWith('/')));
  assert.ok(data('sw.js').toString()===generate(bundle),'Run npm run cache to refresh sw.js');
});
test('The STRATO directory contains the exact web runtime, worker and MIME configuration',async()=>{
  const {distribution}=await import('../tools/dist.mjs');
  const current=inventory(),dist=distribution(true);
  assert.equal(dist.version,current.version);
  assert.equal(dist.count,current.files.length+2);
  assert.ok(!current.files.some(name=>name.startsWith('.')||name.endsWith('.map')));
  const start=data('index.html').toString('utf8');
  assert.match(start,/location.protocol==='file:'/);
  assert.match(start,/import\('\.\/main\.js'\)/);
});

test('The safe house lamps follow two short tones, one long and the door',async()=>{
  const {Homecoming,lightCode}=await import('../web/view/village.js');
  const start=dialogue.homecoming.lines.at(-1).at;
  const stage=new Homecoming({},1,false);
  assert.equal(lightCode(start-.01),0);
  for(const [offset,len] of [[0,.11],[.248,.11],[.496,.37]]){
    assert.equal(lightCode(start+offset+.055),1);
    assert.equal(lightCode(start+offset+len-.01),1);
    assert.equal(lightCode(start+offset+len+.131),0);
  }
  for(const t of [0,4,5.6,7.8,9,12.58,15.2]){
    stage.seek(t);
    for(const aspect of [844/390,390/844,1,1.77]){
      const cam=stage.view(aspect);
      assert.ok(cam.matrix.every(Number.isFinite));
    }
    assert.equal(stage.door,t>14.1?1:0);
  }
  const quiet=new Homecoming({},0,true);
  const still=quiet.view(1).matrix;
  quiet.seek(12.568);
  assert.deepEqual(quiet.view(1).matrix,still);
  assert.equal(quiet.flash,0);
});
test('Portable export includes every runtime model, shader, voice and score',async()=>{
  const {portable}=await import('../tools/portable.mjs');
  const html=portable();
  const part=(tag)=>{
    const start=html.indexOf(tag);
    assert.ok(start>0);
    return JSON.parse(html.slice(start+tag.length,html.indexOf('</script>',start)));
  };
  const assets=part('id="ng-media" type="application/json">');
  const notices=part('id="ng-licenses" type="application/json">');
  const {imports}=part('<script type="importmap">');
  const bundle=inventory();
  assert.ok(assets['assets/laura.webp']);
  for(const name of bundle.files){
    if(/^(?:assets\/(?:audio|models|scenes)\/|view\/glsl\/|engine\.wasm)/.test(name)){
      assert.ok(assets[name],name);
      assert.ok(Buffer.from(assets[name][1],'base64').equals(data(name)),name);
    }
    if(name.endsWith('.LICENSE'))assert.equal(notices[name],data(name).toString('utf8'));
    if(name.endsWith('.js')&&name!=='host/worker.js'){
      const uri=imports['nullgrad/'+name];
      assert.ok(uri?.startsWith('data:text/javascript;base64,'),name);
      const source=Buffer.from(uri.split(',')[1],'base64').toString('utf8');
      for(const [,dependency] of source.matchAll(/^import .+ from '(.+)'/gm)){
        assert.ok(Object.hasOwn(imports,dependency),name+' → '+dependency);
      }
    }
  }
  assert.ok(!html.includes('<link rel="manifest"'));
  assert.ok(!html.includes('id="web-start"'));
  assert.ok(!html.includes('url(../assets/'));
});
test('At 90 degrees, yaw preserves the point above the player for both the scope and the camera',()=>{
  const eye=[11.5,4.62,-46];
  for(const aspect of [844/390,390/844,1,1.77])for(let i=0;i<24;i++){
    const cam=camera(eye,i*Math.PI/12,Math.fround(Math.PI/2),.522/12,aspect);
    const overhead=[eye[0],eye[1]+13,eye[2]];
    const [x,y,z]=cam.project(...overhead);
    assert.ok(cam.visible(...overhead,.84)&&Number.isFinite(z)&&Math.hypot(x,y)<.00001);
    assert.ok([...cam.matrix].every(Number.isFinite));
  }
});
test('Simplified T3 snowfields cover every square with matching edges, winding and collision samples',()=>{
  const game=fresh(),n=240,row=n+1;
  for(let m=12;m<=15;m++){
    const w=game.begin(m),full=makeGround(game,w,n,2);
    for(const level of [0,1]){
      const reduced=makeGround(game,w,n,level),idx=reduced.indices;
      assert.deepEqual(reduced.heights,full.heights);
      assert.ok(idx.length<full.indices.length*(level?.68:.54));
      assert.ok(reduced.tiles.every((t,i,v)=>!i||t.first>v[i-1].first));
      // Opposite winding cancels shared edges. A hanging vertex would
      // leave an unpaired edge away from the border.
      const edges=new Set(),h=full.heights;
      let area=0,maxError=0;
      const edge=(a,b)=>{
        const rev=b*65536+a;
        if(!edges.delete(rev))edges.add(a*65536+b);
        if(Math.abs(a%row-b%row)===2||Math.abs((a/row|0)-(b/row|0))===2){
          const k=(a+b)*.5;
          assert.ok(Number.isInteger(k));
          maxError=Math.max(maxError,Math.abs(h[k]-(h[a]+h[b])*.5));
        }
      };
      for(let j=0;j<idx.length;j+=3){
        const a=idx[j],b=idx[j+1],c=idx[j+2];
        const weight=(c%row-a%row)*((b/row|0)-(a/row|0))-(b%row-a%row)*((c/row|0)-(a/row|0));
        assert.ok(weight>0);
        area+=weight;edge(a,b);edge(b,c);edge(c,a);
      }
      assert.equal(area,2*n*n);
      assert.ok(maxError<=(level?.0431:.0921));
      for(const key of edges){
        const a=Math.floor(key/65536),b=key%65536;
        assert.ok([0,n].some(v=>a%row===v&&b%row===v||(a/row|0)===v&&(b/row|0)===v));
      }
    }
  }
});
