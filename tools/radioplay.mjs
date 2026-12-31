// Standalone listening cut with a successful extraction. Mix only the
// approved in-game calls, mastered music and original game Foley.
import fs from 'node:fs';
import { subtitles } from './captions.mjs';
import { exportWav, rate, samples, studio, encode } from './post.mjs';
import { soundtrack } from './soundtrack.mjs';

const duration=368.4;
const {mix,log,read,cache,call,place,music,step,discharge,cue}=soundtrack(duration);

// Prologue, at the range.
call('check',2.24);
call('lead',20);
call('coffee',23.91);
// Kaldvik. The power is out. Find a picture from before the storm.
call('kaldvik',31.2);
call('lanterns',58.3);
call('ridge',69.7);
// Varg docks. The freighter answers with a familiar rhythm.
call('harbor',78.48);
call('sketch',106.98);
call('harborcode',118.53);
// The broken transmission. Follow the old repair bot's trail.
call('array',133.54);
call('light',164.75);
call('blueprint',171.13);
call('coordinates',182.32);
// Rescue at the pass. Interrupted by a patrol.
call('night',191.6);
call('danger',218.08);
// The danger warning already says "Geh in Deckung". Leave the first
// order intact and use only the health reading and reassurance here.
{
  const a=read('hurt-radio'),cut=samples(2.612)*2,resume=samples(3.895)*2;
  const edited=new Float32Array(a.length-resume+cut);
  edited.set(a.subarray(0,cut));edited.set(a.subarray(resume),cut);
  const boundary=samples(.02)*2;
  for(let i=0;i<boundary;i++){
    const v=i/boundary;edited[cut-i]*=v;edited[cut+i]*=v;
  }
  cache.set('hurt-radio',edited);
  call('hurt',224.5);
  log.at(-1).speech='Jonas, deine Anzeige ist rot. Ich bleib bei dir.';
  log.at(-1).end=224.5+edited.length/(2*rate)-.1;
}
call('safe',230.22);
call('rescue',235.12);
call('film',240.87);
call('key',251.22);
// Eira. Open the gates. The 90 second run is condensed for this edit.
call('power',260.5);
call('shift',292.3);
call('restart',304.17);
call('gates',311.44);
call('countdown',322.37);
call('contact',332.53);
call('homecoming',339.47);

// Wind, boots, metal, signal cues.
place('fjord',0,-15.3,{time:352,fadeIn:1.5,fadeOut:13,loop:true,duck:.81});
cue(3,14.4,-12);
for(let n=0;n<5;n++){
  const t=16.09+n*1.35;
  place('pulse',t,-14.5,{time:.93,pitch:1+n*.023,pan:.15,duck:1,fadeIn:.003});
  cue(5,t+.29,-8,-.4+n*.2);
}
step(28.89,4,.17);
discharge(56.48,-.41);cue(2,57.89,-4);
discharge(67.59,.37);
place('port',74.1,-7,{time:58.14,duck:.85,loop:true,fadeIn:2.34,fadeOut:2.6});
place('servo',88.06,-14,{time:4.89,pan:-.36,duck:.89});
discharge(104.47,-.36);discharge(116.93,.36);cue(7,117.47,-12,.37,1.14);
place('fan',151.8,-11,{time:12.22,pan:.38,loop:true,duck:.92,fadeIn:7.33,fadeOut:.27});
discharge(162.6,.24);step(169.14,4);
cue(18,180.84,-5,.43);cue(1,182.02,-7);
place('servo',208.22,-9.5,{time:5,pan:-.42,duck:.82});
cue(8,216.91,-8);
discharge(217.35,-.3);
cue(16,220.66,-3,.63,1.15);cue(9,222.36,-4);
for(let n=0;n<6;n++)cue(12,222.63+n*.94,-6,.12,1.09);
discharge(228.92,.56);cue(2,233.19,-3);step(238.6,3,.12);cue(18,249.74,-3);
step(258.18,4);
discharge(290.34,-.52);discharge(302.47,.38);
cue(18,308.65,-4);cue(1,310.6,-5);cue(10,311.19,-6);
for(let n=0;n<4;n++)place('boots',315.22+n*3.82,-4,{offset:.56,pitch:1.25,pan:-.13+n*.07,time:3.72,duck:.84});
cue(13,330.49,-4);
cue(19,354.26,-9,.19,1.11);

// The music faders follow speech on both sides of each radio exchange.
music('nord',0,30.5,-4,0,.81,3.8);
music('kaldvik',27.44,49.34,-1.7,1.87,2.77);
music('harbor',75,57.34,-4.7,0,1.62,3.15);
music('array',130,59.88,-4.7);
music('night',187.64,31.12,-4.2,0,2.4,1.42);
music('chase',216.61,18.43,-7.2,10.64,.52,1.7);
music('night',233.23,26.7,-4.9,17.1);
music('power',257.64,54.95,-3.3,1.13,1.99,1.14);
music('deadline',309.79,22.94,-4.37,63.15,.85,2.39);
music('homecoming',339.27,29,-1.93,0,.39,3.33);

const target=studio+'/Nullgrad-Funkspiel';
fs.writeFileSync(target+'.json',JSON.stringify(log,null,2));
fs.writeFileSync(target+'.srt',subtitles(log));
exportWav(mix,target+'.wav',2,'volume=1.2dB,alimiter=limit=0.842:attack=6:release=111:level=0:latency=1');
if(process.argv.includes('--export'))encode(target+'.wav',target+'.mp3');
console.log(target,duration,log.length);
