// Offline, stereo, 48 kHz edit. Prefer lossless masters if present,
// otherwise use the exact media included in the playable build.
import fs from 'node:fs';
import { dialogue } from '../web/host/dialogue.js';
import { audio, db, rate, samples, studio, out, effects } from './post.mjs';

export function soundtrack(duration){
  const mix=new Float32Array(samples(duration)*2);
  const spoken=new Float32Array(samples(duration)).fill(1);
  const cache=new Map();
  const log=[];
  function read(name) {
    if(!cache.has(name)){
      const relative=name.endsWith('-radio')?'radio/'+name.slice(0,-6):
        ['nord','kaldvik','harbor','array','night','power','chase','homecoming','deadline'].includes(name)?'music/'+name:name;
      const wave=name==='foley'?effects:studio+'/'+name+'.wav';
      const path=fs.existsSync(wave)?wave:out+'/'+relative+'.mp3';
      cache.set(name,audio(path,2));
    }
    return cache.get(name);
  }
  function place(name,at,gain,{offset=0,time,fadeIn=.02,fadeOut=.21,pan=0,pitch=1,loop=false,duck=0}={}){
    const source=read(name),frames=source.length/2,origin=samples(offset);
    const count=samples(time??(frames-origin)/rate/pitch),start=samples(at);
    if(start<0||start+count>mix.length/2+5||origin>=frames)throw Error('check '+name+' '+at);
    const amp=db(gain),left=Math.sqrt(1-pan),right=Math.sqrt(1+pan);
    const rise=Math.max(1,samples(fadeIn)),fall=Math.max(1,samples(fadeOut));
    for(let i=0;i<count;i++){
      const u=i*pitch+origin,a=Math.floor(u);
      if(!loop&&a>=frames-1)break;
      const j=2*(a%frames),k=2*((a+1)%frames);
      const v=u-a,ix=2*(i+start);
      const env=Math.sin(Math.PI/2*Math.min(1,i/rise,(count-i)/fall));
      const level=amp*env*(1-duck*(1-spoken[i+start]));
      mix[ix]+=(source[j]*(1-v)+source[k]*v)*left*level;
      mix[ix+1]+=(source[j+1]*(1-v)+source[k+1]*v)*right*level;
    }
  }
  function call(name,at,level=0,{from=0,to,lines}={}) {
    const cue=dialogue[name];
    for(const sentence of (lines||cue.lines)){
      const start=samples(at+sentence.at-from),end=samples(at+sentence.end-from);
      log.push({...sentence,at:start/rate,end:end/rate});
      for(let i=Math.max(0,start-samples(.31));i<end+samples(.62)&&i<spoken.length;i++){
        spoken[i]=Math.min(spoken[i],.42+.58*Math.max(0,(start-i)/samples(.31),(i-end)/samples(.62)));
      }
    }
    place(name+'-radio',at,level,{offset:from,time:to?to-from:undefined,fadeIn:.008,fadeOut:.044});
    cache.delete(name+'-radio');
    return at+(to||cue.duration)-from;
  }
  function music(name,at,time,gain=-5,offset=0,fadeIn=1.6,fadeOut=2.7){
    place(name,at,gain,{time,offset,fadeIn,fadeOut,duck:1,loop:true});
    cache.delete(name);
  }
  function step(t,n=3,pan=-.12) {
    place('boots',t,-6,{time:.81*n,offset:.46,pan,pitch:1.04,fadeIn:.1,duck:.73});
  }
  function discharge(t,pan) {
    place('pulse',t,-9.6,{time:1.6,pitch:.89,pan:-pan*.31,duck:.82,fadeIn:.002});
    place('arc',t+.32,-8.4,{time:1.48,pitch:1.11,pan,duck:.84});
    place('surge',t+.33,-15.6,{time:2.41,pan,duck:.88,fadeOut:1.23});
    place('bolt',t+.56,-8.6,{time:.52,pan:.34,duck:.84});
  }
  const cue=(slot,t,gain=-8,pan=0,pitch=1)=>place('foley',t,gain,{offset:1.5*slot,time:1.46/pitch,
    fadeIn:.002,fadeOut:.11,pan,pitch,duck:.79});
  return {mix,log,read,cache,call,place,music,step,discharge,cue};
}
