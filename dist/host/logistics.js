// Best results fund equipment. Reassigning an upgrade refunds all costs.
// Currency is local to the profile. Replaying a win never duplicates it.
import {K} from './layout.js';
export const costs=[
  [3,0,1,0],[2,1,0,0],[3,0,0,1],[5,1,1,0],[3,0,1,1],[4,2,0,0]
];
export const bits=n=>[1,2,4,8,16,32].filter(id=>id&n).length;
export function balance(p,perks=p.pack.perks){
  const money=[0,0,0,0];
  for(let m=1;m<p.best.length;m++){
    const r=p.best[m];
    money[0]+=Math.floor(r.score/1000);
    if(r.wins)money[1]++;
    if(p.orders[m])money[2]++;
    if(p.intel[m]||r.stars===3)money[3]++;
    if(p.bounties[m])money[3]++;
  }
  for(const [i,cost] of costs.entries())if(perks&(1<<i))cost.forEach((v,j)=>money[j]-=v);
  return money;
}
const slot=n=>Number.isSafeInteger(n)&&n>=1&&n<=6;
const mask=n=>Number.isSafeInteger(n)&&n>=0&&n<=63;
export function restorePack(p,saved={}){
  const a=saved?.type_a,b=saved?.type_b;
  const valid=slot(a)&&slot(b)&&a!==b;
  const perks=mask(saved?.perks)&&balance(p,saved.perks).every(n=>n>=0)?saved.perks:0;
  const tools=mask(saved?.tools)&&bits(saved.tools)<=3?saved.tools:K.KIT_DRONE|K.KIT_PATCH|K.KIT_EMITTER;
  return {type_a:valid?a:K.PIERCER,type_b:valid?b:K.EMP,tools,perks};
}
export function selectKit(p,action,id){
  const o=p.pack;
  if(!slot(id))return;
  const bit=1<<(id-1);
  switch(action){
    case 'round-a':case 'round-b':{
      const k=action==='round-a'?'type_a':'type_b', other=k==='type_a'?'type_b':'type_a';
      if(o[other]===id)o[other]=o[k];
      o[k]=id;break;
    }
    case 'perk':
      if(balance(p,o.perks^bit).every(n=>n>=0))o.perks^=bit;
      break;
    case 'instrument':if(bits(o.tools^bit)<=3)o.tools^=bit;break;
  }
  p.save();
}
