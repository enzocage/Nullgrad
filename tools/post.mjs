// Offline production utilities. Neither the game nor the Blood build needs
// the private source reels. All runtime media are in web/assets/audio.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export const rate=48000;
export const samples=t=>Math.round(t*rate);
export const db=x=>10**(x/20);
export const out='web/assets/audio';
export const studio='target/post';
export const effects='target/foley.wav';
export const src=name=>path.join(process.argv[2]||'target/masters',name+'.wav');
export const ensure=p=>fs.mkdirSync(p,{recursive:true});
ensure(studio);ensure(out);
export function ff(...args) {
  execFileSync('ffmpeg',['-hide_banner','-nostdin','-v','error','-y',...args],{stdio:'inherit'});
}
export function audio(file,channels=1,filter='anull'){
  const dest=studio+'/transfer.pcm';
  ff('-i',file,'-af',filter,'-ar','48000','-ac',String(channels),'-f','f32le',dest);
  const a=fs.readFileSync(dest);
  return new Float32Array(a.buffer,a.byteOffset,a.length/4);
}
export function exportWav(data,file,channels=1,filter='anull') {
  const pcm=studio+'/mix.raw';
  fs.writeFileSync(pcm,new Uint8Array(data.buffer,data.byteOffset,data.byteLength));
  ff('-f','f32le','-ar','48000','-ac',String(channels),'-i',pcm,
     '-af',filter,'-c:a','pcm_s16le',file);
}
export function encode(file,dest,mono=false) {
  ff('-i',file,'-map_metadata','-1','-ar',mono?'32000':'44100','-ac',mono?'1':'2',
    '-codec:a','libmp3lame','-q:a',mono?'3':'2',dest);
}
export function ramp(data,level=1,inTime=.008,outTime=.031) {
  const start=Math.max(1,samples(inTime)),end=Math.max(1,samples(outTime));
  for(let i=0;i<data.length;i++)data[i]*=level*Math.min(1,i/start,(data.length-1-i)/end);
  return data;
}
export function join(parts) {
  const data=new Float32Array(parts.reduce((n,a)=>n+a.length,0));
  let i=0;
  for(const a of parts){data.set(a,i);i+=a.length;}
  return data;
}
export function drive(data,level=1) {
  let peak=0,sum=0;
  for(let i=0;i<data.length;i++) {
    data[i]*=level;
    peak=Math.max(peak,Math.abs(data[i]));
    sum+=data[i]**2;
  }
  return {peak,rms:Math.sqrt(sum/data.length)};
}
export function add(mix,source,when=0,level=1,speed=1) {
  const offset=samples(when);
  for(let i=0;i*speed<source.length-1&&i+offset<mix.length;i++){
    const u=i*speed, j=Math.floor(u);
    mix[i+offset]+=level*(source[j]+(source[j+1]-source[j])*(u-j));
  }
}
// Soft-knee envelope compressor. A small lookahead catches the leading
// consonants even in a very quiet whisper.
export function compress(data,threshold,ratio,attack,release) {
  const up=Math.exp(-1/samples(attack)),down=Math.exp(-1/samples(release));
  let env=0;
  for(let i=0;i<data.length;i++) {
    const sample=Math.abs(data[Math.min(data.length-1,i+samples(attack*.81))]);
    const k=sample>env?up:down;
    env=k*env+(1-k)*sample;
    const gain=env/threshold;
    if(gain>1)data[i]*=gain**(1/ratio-1);
  }
  return data;
}
export function tone(x){
  const sign=Math.sign(x),a=Math.abs(x);
  return a<.55?x:sign*(.55+.33*Math.tanh((a-.55)/.33));
}
