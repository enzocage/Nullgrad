// Standalone, timecoded subtitles for the radio play.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
function wrap(text){
  if(text.length<48)return text;
  const gaps=[...text.matchAll(/ /g)].map(m=>m.index);
  const mid=text.length/2;
  const at=gaps.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0];
  return at?text.slice(0,at)+'\n'+text.slice(at+1):text;
}
export function subtitles(calls){
  let last=0;
  return calls.map(({at,end,role,speech},i)=>{
    if(!Number.isFinite(at+end)||at<last||end<=at)throw Error('Timing '+speech);
    last=end;
    return `${i+1}\n${stamp(at)} --> ${stamp(end)}\n${wrap(role==='Signal'?'['+speech+']':role+' · '+speech)}\n`;
  }).join('\n');
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const name=process.argv[2]||'target/post/Nullgrad-Funkspiel';
  fs.writeFileSync(name+'.srt',subtitles(JSON.parse(fs.readFileSync(name+'.json'))));
}
