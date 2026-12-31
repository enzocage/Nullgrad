// Music edit list. Fold the lead-in into the release at the *end* of a
// complete phrase so that a looping AudioBuffer has contiguous boundary samples.
import { ff, studio, out, src, ensure, audio, samples, exportWav } from './post.mjs';

import fs from 'node:fs';

const cue = [
  // reel, gain (dB), loop period, crossfade, pre-filter
  ['nord',4.4,48*60/78,1.3],
  ['kaldvik',8.2,52*60/76,3.8,'acompressor=threshold=0.018:ratio=1.65:attack=10:release=200:makeup=1.45'],
  ['harbor',9.4,60*60/93,1.15],
  ['array',7.9,48*60/72,.79],
  ['night',12.9,48*60/68,4.14,'acompressor=threshold=0.041:ratio=2.4:attack=3:release=190:makeup=1.26'],
  ['power',8.8,88*60/106,1.65],
  ['chase',8.7,60*60/113,1.98],
  ['homecoming',10.7,0,0,'afade=t=out:st=26:d=2.8'],
  ['deadline',2.4,0,0,'atrim=end=90.2,afade=t=out:st=88.83:d=1.33'],
  ['current',.6,60.8,2.4],
  ['horizon',4,60,3.8],
  ['tide',4.1,72*60/92,2.4],
  ['port',28,14.31,1.49],
  ['fan',5,5.63,.32]
];
ensure(out+'/music');
for(const [name,level,period,cross,filter='anull'] of cue){
  if(process.argv.length>3&&!process.argv.slice(3).includes(name))continue;
  const file=studio+'/'+name+'.wav';
  const track=audio(src(name),2,filter);
  const bytes=samples(period)*2;
  const lead=samples(cross)*2;
  if(period&&bytes+lead>track.length)throw Error('Take too short: '+name);
  if(period)for(let i=0;i<lead;i+=2){
    const t=i/lead*Math.PI*.5;
    for(let side=0;side<2;side++) {
      const k=bytes+i+side;
      track[k]=track[k]*Math.cos(t)+track[i+side]*Math.sin(t);
    }
  }
  const body=period?track.subarray(lead,bytes+lead):track;
  const mix=`volume=${level}dB,alimiter=limit=0.795:attack=6:release=120:level=0:latency=1`;
  exportWav(body,file,2,mix);
  if(Math.abs(fs.statSync(file).size-body.length*2)>1024)throw Error('Truncated '+name);
  const fx=['fan','port'].includes(name);
  ff('-i',file,'-map_metadata','-1','-ar',fx?'32000':'44100','-ac',name==='fan'?'1':'2',
    '-codec:a','libmp3lame','-b:a',name==='fan'?'80k':fx?'112k':'136k',
    out+'/'+(fx?'':'music/')+name+'.mp3');
  console.log(name,period?period.toFixed(3)+'s loop':'one-shot');
}
