// Offline web radio edit. Run against the original dry takes and comm.wav.
// Keep all audio and caption times on the same integer sample clock.
import fs from 'node:fs';
import { sequences } from './reels.mjs';
import { rate, samples, studio, out, src, ramp, join, db, audio, drive,
         compress, tone, add, effects, ff, ensure, exportWav } from './post.mjs';

ensure(out+'/radio');
const calls={},tracks=new Map();
const slice=(a,b,end)=>a.slice(samples(b),samples(end));
const noise=audio(src('comm'));
const signals=audio(fs.existsSync(effects)?effects:out+'/foley.mp3');
const intercom=slice(noise,1.56,2.88);
const click=ramp(slice(noise,.36,.509),1,.003,.02);
const crackle=ramp(slice(noise,1.095,1.267),1,.004,.046);
const release=ramp(slice(noise,3.717,3.984),1,.023,.023);
const pulse=slice(signals,27,28.22);
const packet=slice(signals,3,3.24);
const tick=slice(signals,0,.087);
const ping=slice(signals,16.5,16.714);
const pilotCuts={
  'cage7/0.5':[1.95,2.76],
  'cage7/5.6':[7.18,7.81],
  'cage7/10.3':[12.12,12.7],
  'cage7/15.4':[16.84,17.41],
  'cage7/20.55':[21.98,22.86],
  'cage7/25.45':[28.21,28.52],
  // Tighten long pauses inside a readback, retaining final consonants.
  'cage2/0.65':[1.98,2.31],
  'cage2/4.2':[5.77,6.23],
  'cage2/8.35':[9.32,9.58],
  'cage2/11.9':[12.56,13.07],
  'cage2/15.55':[17.01,17.22],
  'laura2/13.85':[17.44,17.76],
  'laura2/33.75':[34.55,34.87],
  'cage6/0.56':[1.47,1.76,2.77,3.04],
  'cage6/5.23':[6.85,7.19],
  'cage5/5.49':[8.21,8.57],
  'cage5/15.37':[16.65,17.29],
  'cage5/24.35':[25.3,25.56,26.7,27.14],
  'cage5/29.39':[30.6,31.43],
};
function take(name,start,end){
  const field=name.startsWith('cage');
  if(!tracks.has(name)){
    // The operator is on the distant radio. Keep a little more of
    // the field mic's low end and give it a consistent chest register.
    const filter=field?
      'asetrate=45000,aresample=48000,highpass=f=102,bass=g=2.3:f=225,equalizer=f=1810:t=q:w=1.1:g=1,lowpass=f=7100':
      'highpass=f=205,highpass=f=178,equalizer=f=1750:t=q:w=1.2:g=2.4,lowpass=f=5360,lowpass=f=5860';
    tracks.set(name,audio(src(name),1,filter));
  }
  const master=tracks.get(name),speed=field?48000/45000:1;
  const points=[start-.068,...(pilotCuts[name+'/'+start]||[]),end+.075];
  const parts=[];
  for(let i=0;i<points.length;i+=2)
    parts.push(ramp(slice(master,points[i]*speed,points[i+1]*speed),1,.009,.018));
  const voice=join(parts);
  const level=drive(voice).rms;
  if(level<.0004)throw Error('Missing line in '+name+' at '+start);
  drive(voice,.13/level);
  compress(voice,.109,2.7,.006,.136);
  compress(voice,.21,5,.001,.064);
  drive(voice,db(field?-19.9:-19.6)/drive(voice).rms);
  return ramp(voice.map(tone),1,.012,.025);
}
function carrier(length,index,gain){
  const a=new Float32Array(length);
  for(let i=0;i<a.length;i++){
    const j=(i+index*7343)%intercom.length;
    a[i]=intercom[j]*gain*Math.min(1,j/490,(intercom.length-1-j)/490);
  }
  return a;
}
function channel(voice,index,field){
  const open=field?.7:1.04;
  const a=carrier(samples(.292)+voice.length,index,field?1.32:2.27);
  add(a,click,.006,1.45*open,1+index%5/29);
  add(a,crackle,.018,open,1+index%3*.145);
  add(a,voice,.087);
  if(!field)add(a,voice,.109,.064);
  add(a,release,.087+voice.length/rate,open*.79,1+index%2*.18);
  return ramp(a,1,.005,.046);
}
function datalink(seconds,index){
  const a=carrier(samples(seconds),index,1.15);
  add(a,click,.008,1.25);
  add(a,packet,.046,.64,.89);
  add(a,ping,.162,.52,1.18);
  for(let j=0;j<4;j++)add(a,tick,.246+j*.059,.17,1.58-j*.12);
  add(a,crackle,.17,.81,1.11);
  add(a,release,seconds-.25,.76,1.23);
  return ramp(a,1,.003,.041);
}
let n=0;
for(const [id,rows] of Object.entries(sequences)){
  const parts=[],lines=[];
  let length=0;
  const append=a=>{parts.push(a);length+=a.length;};
  const time=()=>+(length/rate).toFixed(3);
  for(const row of rows){
    const [name,start,end]=row,link=name==='data',signal=name==='signal';
    const role=signal?'Signal':name.startsWith('cage')?'Enzo Cage':'Laura';
    if(lines.length)append(new Float32Array(samples(signal?.18:.096)));
    if(id==='homecoming'&&signal){
      // Synchronise the last handshake with the safe house lamps.
      append(new Float32Array(samples(12.47)-length));
    }
    const at=time();
    n++;
    append(signal?ramp(pulse.slice(),.47):link?datalink(start,n):
      channel(take(name,start,end),n,role==='Enzo Cage'));
    lines.push({at,end:time(),role,mode:signal?'signal':link?'data':'voice',speech:row.at(-2),de:row.at(-1)});
  }
  append(new Float32Array(samples(.16)));
  const file=studio+'/'+id+'-radio.wav';
  exportWav(join(parts),file,1,'alimiter=limit=0.915:attack=4:release=92:level=0:latency=1');
  ff('-i',file,'-map_metadata','-1','-ar','32000','-ac','1','-codec:a','libmp3lame','-q:a','2',out+'/radio/'+id+'.mp3');
  calls[id]={duration:time(),lines};
  console.log(id,time(),lines.length);
}
fs.writeFileSync('web/host/dialogue.js','// Timings in seconds. Generated from the web radio edit by tools/mix.mjs.\n'+
  'export const dialogue = '+JSON.stringify(calls,null,2)+';\n');
