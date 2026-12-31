// Short radio cut. All voices, score and effects come from this game.
import fs from 'node:fs';
import { dialogue } from '../web/host/dialogue.js';
import { soundtrack } from './soundtrack.mjs';
import { exportWav, studio } from './post.mjs';
import { subtitles } from './captions.mjs';

const duration=56;
const {mix,log,call,place,cue,music}=soundtrack(duration);
const lines=name=>dialogue[name].lines;
call('check',.43,.5,{to:7.55,lines:lines('check').slice(0,2)});
call('kaldvik',8.23,.7,{from:2.41,to:6.34,lines:[
  {at:2.53,end:6.24,role:'Mara',speech:'Seit dem Sonnensturm spielen die Roboter auf der Insel verrückt.'}
]});
call('lead',12.46,0);
call('harbor',20.93,.7,{from:17.45,lines:lines('harbor').slice(3)});
call('array',29.78,.5,{from:6.53,to:17.85,lines:[
  lines('array')[1],lines('array')[2],{...lines('array')[3],end:17.71,speech:'Lumo! Unser kleiner Reparaturroboter.'}
]});
call('danger',41.31,1.1);
call('kaldvik',45.69,.75,{from:17.87,lines:lines('kaldvik').slice(3)});

place('fjord',0,-2.8,{loop:true,time:55.87,fadeIn:.25,fadeOut:1.75,duck:.69});
place('boots',.11,-7.3,{time:3.58,pan:.24,fadeIn:.08,fadeOut:.61,duck:.77});
place('servo',9.48,-6.8,{time:2.69,pan:-.22,duck:.74});
cue(3,12.21,-6,.12,.89);
cue(2,13.49,-4,.11);
cue(12,13.83,-7);
cue(12,14.73,-5);
place('pulse',15.17,-4.88,{time:2.6,pitch:.65,offset:.019,fadeIn:.003,pan:-.19});
place('servo',15.49,-10,{time:2.48,pan:.28,pitch:.72});
place('arc',15.33,-12,{time:2.81,offset:.05,pitch:.71});
place('arc',18.30,-3.6,{time:2.16,pitch:.73,pan:.19,offset:.06});
place('surge',18.30,-5.24,{time:2.8,pitch:.91,pan:.12,duck:.9,fadeOut:.65});
place('servo',18.81,-7.8,{time:2,offset:.17,pitch:.61,pan:-.24});
cue(7,18.31,-7,.16);
place('port',20.32,-3,{time:5.11,fadeIn:.14,fadeOut:.78,duck:.9});
place('fan',26.14,-4,{time:4.11,fadeIn:.56,fadeOut:.6,pan:-.22,duck:.67});
place('fan',37.84,-5,{time:3.91,pitch:1.43,fadeIn:.54,fadeOut:.53,pan:.23,duck:.85});
cue(8,41.08,-5);
for(const [at,pan] of [[42.45,-.5],[42.85,.54],[43.51,-.47],[44.24,.58],[45.17,-.18]]){
  place('pulse',at,-7.9,{time:1.17,pitch:1.54,pan,fadeIn:.003,duck:.81,fadeOut:.23});
}
place('boots',41.29,-4.4,{time:4.45,pan:.16,pitch:1.27,duck:.81});
cue(9,43.89,-4.3,.24);
place('surge',45.33,-8.1,{time:3.16,pan:.28,pitch:1.19,duck:.95});
cue(10,46.56,-8);
cue(18,53.79,-3.5);
music('nord',0,9.28,-2.6,.47,.23,1.57);
music('chase',7.72,13.37,-3.38,14.71,.56,1.07);
music('array',20.19,10.06,-3.9,17.26,1.03,1.74);
music('night',30.54,10.99,-2.47,6.51,.94,1.08);
music('deadline',40.74,5.22,-3.56,81.89,.44,.89);
music('homecoming',45.72,10.27,-1.69,10.37,.37,1.92);
const target=studio+'/Nullgrad-Trailer';
fs.writeFileSync(target+'.srt',subtitles(log));
fs.writeFileSync(target+'.json',JSON.stringify(log,null,2));
exportWav(mix,target+'.wav',2,'volume=1.75dB,alimiter=limit=0.842:attack=6:release=111:level=0:latency=1');
console.log(target,duration,log.length);
