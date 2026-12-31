// Split spoken takes on room tone, tighten gaps and add the transceiver.
import fs from 'node:fs';
import { reels, sequences, cuts } from './reels.mjs';
import { rate, samples, studio, out, src, ramp, join, db, audio, drive, compress,
         tone, add, effects, encode, ensure, exportWav } from './post.mjs';

ensure(out+'/radio');
const clips={},calls={};
const noise=audio(src('comm'));
const signals=audio(effects);
const slice=(a,b,end)=>a.slice(samples(b),samples(end));
const intercom=slice(noise,1.56,2.88);
const click=ramp(slice(noise,.36,.509),1,.003,.02);
const crackle=ramp(slice(noise,1.095,1.267),1,.004,.046);
const release=ramp(slice(noise,3.717,3.984),1,.023,.023);
const knock=slice(signals,28.5,29.8);
const pulse=slice(signals,27,28.22);
const fine={ '00':1,'01':-1,'11':-1,'23':-1,'25':0,'33':-1,'34':-1,'40':1,'43':-1,'44':-1,
  '53':-1,'54':-1.6,'55':1,'57':-1.2,'58':-1,'90':1.2,'92':-2 };

function voice(input,player,id){
  const pitch=player?(['25','66','77'].includes(id)?39100:['68','64'].includes(id)?43200:41100):['70','72','74'].includes(id)?44900:48000;
  const filter=player?
    ['highpass=f=105','bass=g=5:f=330','equalizer=f=870:t=q:w=1:g=2',
     'equalizer=f=5900:t=q:w=1.1:g=-3','lowpass=f=7600']:
    ['highpass=f=248','highpass=f=204','equalizer=f=1760:t=q:w=1.4:g=2.2',
     'equalizer=f=2970:t=q:w=1.6:g=1.7','lowpass=f=4950','lowpass=f=5380'];
  const file=studio+'/dialogue.wav';
  // A pre-gain keeps the whispers above the PCM16 noise floor.
  const level=drive(input);
  drive(input,.88/level.peak);
  exportWav(input,file);
  let signal=audio(file,1,[`asetrate=${pitch}`,'aresample=48000',...filter].join(','));
  drive(signal,.14/drive(signal).rms);
  compress(signal,.115,player?3.5:2.7,.006,.155);
  compress(signal,.22,6,.001,.063);
  drive(signal,db((player?-20.2:-19.1)+(fine[id]||0))/drive(signal).rms);
  if(!player)for(let i=0;i<signal.length;i++)signal[i]=Math.tanh(signal[i]*1.3)*.827;
  return ramp(signal.map(tone),1,.025,.048);
}
function channel(voice,id,player){
  const a=new Float32Array(samples(.354)+voice.length);
  const position=samples(.121);
  const r=Number(id);
  const lead=player?.012:.004;
  const open=player?.68:1.04;
  const hiss=player?1.32:2.29;
  for(let i=0;i<a.length;i++){
    const j=(i+r*7343)%intercom.length;
    const gain=Math.min(1,j/490,(intercom.length-1-j)/490);
    a[i]+=intercom[j]*hiss*gain;
  }
  add(a,click,lead,1.53*open,1+r%5/29);
  add(a,crackle,.025,open,1+r%3*.145);
  add(a,voice,.121);
  // Very short reflection from the receiver's metal housing.
  if(!player)add(a,voice,.146,.069);
  add(a,release,(position+voice.length)/rate,open*.80,1+r%2*.18);
  if(id==='00')add(a,knock,.973,.184,1.11);
  return ramp(a,1,.005,.046);
}

const relay=ramp(slice(audio(src('maraa')),32.008,32.444),1.25,.016,.026);
const only=process.argv.slice(3);
const activeIds=new Set(only.flatMap(name=>sequences[name]));
for(const [reel,rows] of Object.entries(reels)){
  if(only.length&&!rows.some(([id])=>activeIds.has(id)))continue;
  const player=reel.startsWith('jonas'), track=audio(src(reel));
  for(const [id,start,end,speech] of rows){
    if(only.length&&!activeIds.has(id))continue;
    const points=[id==='57'?76.32:start-.082,...(cuts[id]||[]),end+.061];
    const parts=[];
    for(let i=0;i<points.length;i+=2){
      parts.push(ramp(slice(track,points[i],points[i+1]),1,.013,.024));
    }
    // Repair the final vowel of "Relais" with Mara's earlier use of the same word.
    if(id==='50'){
      parts.pop();
      parts.push(ramp(slice(track,52.32,53.37),1,.009,.019),relay,
        new Float32Array(samples(.033)),ramp(slice(track,53.747,54.18),1,.019,.04));
    }
    const tuned=['61','62','67'].includes(id);
    const dry=tuned?audio(studio+'/tuned-'+id+'.wav'):join(parts);
    if(id==='33'){
      // Keep the soft final consonant of "wirklich" intelligible.
      for(let j=0;j<dry.length;j++){
        const d=Math.abs(j/rate-1.6);
        dry[j]*=1+2.67*Math.max(0,1-d/.27);
      }
    }
    if(id==='40') {
      // The end of this concerned whisper trails away in the snow.
      for(let j=0;j<dry.length;j++)dry[j]*=1+1.6*Math.min(1,Math.max(0,j/rate-1.98)*1.9);
    }
    if(id==='77')ramp(dry,1,.021,.093);
    const signal=voice(dry,player,id);
    clips[id]={role:player?'Jonas':'Mara',speech,data:channel(signal,id,player)};
  }
}

for(const [name,ids] of Object.entries(sequences)) {
  if(only.length&&!only.includes(name))continue;
  const segments=[],lines=[];
  let length=0;
  const append=data=>{segments.push(data);length+=data.length;};
  const pause=t=>append(new Float32Array(samples(t)));
  function line(role,speech,data){
    lines.push({at:+(length/rate).toFixed(3),end:+((length+data.length)/rate).toFixed(3),role,speech});
    append(data);
  }
  const code=()=>{
    pause(.18);
    line('Signal','Zweimal kurz, einmal lang.',ramp(pulse.slice(),.47));
    pause(.18);
  };
  if(name==='homecoming')pause(1.38);
  if(name==='danger'||name==='lost'||name==='safe')pause(.15);
  for(const id of ids){
    if(id==='26'||id==='31')code();
    const clip=clips[id];
    line(clip.role,clip.speech,clip.data);
    pause(({ '23':.03,'43':.39,'53':.48,'56':.49,'57':.55 })[id]??.11);
  }
  if(name==='homecoming')code();
  const data=join(segments);
  const duration=+(data.length/rate).toFixed(3);
  const file=studio+'/'+name+'-radio.wav';
  exportWav(data,file,1,'alimiter=limit=0.915:attack=4:release=92:level=0:latency=1');
  encode(file,`${out}/radio/${name}.mp3`,true);
  calls[name]={duration,lines};
  console.log(name,duration,lines.length);
}
if(!only.length)fs.writeFileSync('web/host/dialogue.js','// Timings in seconds. Generated from the final radio edit by tools/mix.mjs.\n'+
  'export const dialogue = '+JSON.stringify(calls,null,2)+';\n');
