import {t} from '../host/language.js';
import {balance,bits,costs} from '../host/logistics.js';
import {K} from '../host/layout.js';

const rounds=()=>[
  [t('Standard','Standard')],
  [t('Piercer','Durchschlag'),t('Passes through light cover and the first disabled unit. Loud.','Durchdringt leichte Deckung und das erste Wrack. Laut.')],
  ['EMP',t('Stuns machines for 5 s and electronics for 15 s within 12 m.','Betäubt Roboter 5 s und Elektronik 15 s im Umkreis von 12 m.')],
  [t('Overload','Überlast'),t('Area discharge. Nearby cells can set off a chain reaction.','Flächenentladung. Energiespeicher können weitere Zellen zünden.')],
  ['Ping',t('Maps a 31 m radius for 24 s with a clear link.','Markiert bei freiem Funk 24 s lang einen Umkreis von 31 m.')],
  [t('Whistler','Lockruf'),t('Diverts one ground unit within 45 m of impact.','Lenkt eine Bodenstreife im Umkreis von 45 m vom Einschlag ab.')],
  [t('Guided','Lenkimpuls'),t('Ignores wind and drop. Lead moving targets.','Unabhängig von Wind und Schwerkraft. Bewegung vorhalten.')],
];
const tools=()=>[
  [t('Scout drone','Spähdrohne'),'V','FLY',t('45 s of flight. Use E and C or the arrows for altitude. Stay in cover.','45 s Flugzeit. Höhe mit E und C oder den Pfeilen regeln. Bleib in Deckung.')],
  [t('Trauma patch','Verband'),'5','PATCH',t('Recovers up to 65 health. No passive healing in T3.','Heilt bis zu 65 Punkte. Keine automatische Heilung in T3.')],
  [t('Sync emitter','Synchronsender'),'6','EMITTER',t('Deploy, aim at a tag, link, then fire together. Use again to fire separately.','Aufstellen, Markierung anvisieren, koppeln und zusammen feuern. Erneut drücken für Einzelfeuer.')],
  [t('Trip sensor','Sensormine'),'7','TRIP',t('Place one proximity charge at your feet to cover a route.','Lege eine Näherungsladung ab, um einen Weg zu sichern.')],
  [t('Arc grenade','Impulsgranate'),'8','ARC',t('Throw an overload pulse up to 31 m. Keep your distance.','Wirf einen Impuls bis zu 31 m weit. Abstand halten.')],
  [t('Pocket lure','Köder'),'9','BAIT',t('Throw to draw one guard off a patrol.','Wirf den Köder und trenne eine Wache von ihrer Patrouille.')],
];
const perks=()=>[
  [t('Snow suit','Schneetarnung'),t('Reduces visible silhouette by 17%.','17 % weniger sichtbar.')],
  [t('Soft soles','Leise Sohlen'),t('Cuts footstep radius by 32%.','32 % geringerer Trittschallradius.')],
  [t('Tracker','Verfolger'),t('Tags last 88 s instead of 28 s.','Markierungen halten 88 statt 28 s.')],
  [t('Path analysis','Weganalyse'),t('Shows movement and T3 patrol routes for tagged units.','Zeigt Bewegungen und T3-Routen markierter Patrouillen.')],
  [t('Wide scan','Breitenscan'),t('Extends the local scan to 38 m.','Erhöht den lokalen Scanradius auf 38 m.')],
  [t('Stabilizer','Stabilisator'),t('Reduces recoil when off the bipod.','Weniger Rückstoß ohne Zweibein.')],
];
const units=()=>['CR',t('Wins','Siege'),t('Orders','Aufträge'),t('Intel','Daten')];
const budget=cost=>cost.map((n,i)=>n?`${n} ${units()[i]}`:'').filter(Boolean).join(' · ');
const option=(action,id,label,selected=false,disabled=false,name='')=>`<button aria-label="${name} ${label}" data-act="${action}" data-value="${id}" aria-pressed="${selected}" ${disabled?'disabled':''}>${label}</button>`;
export const payloadName=id=>rounds()[id][0];
export function fieldKit(p){
  const o=p.pack, n=bits(o.tools);
  const title=(s,v)=>`<div class="rail-title">${s}<span>${v}</span></div>`;
  const row=(name,detail,buttons)=>`<div class="pack-row"><div><strong>${name}</strong><p>${detail}</p></div><div>${buttons}</div></div>`;
  return `<div class="scroll pack-list" tabindex="0">
    <article>${title(t('Rifle loads','Spezialmunition'),'A / B')}
      <p>${t('Select two. Tap an active load to return to standard.','Zwei auswählen. Erneutes Antippen lädt Standardmunition.')}</p>
      ${rounds().map(([name,detail],id)=>id?row(name+' ×'+([K.GUIDED,K.BURST].includes(id)?2:3),detail,
        option('round-a',id,'A',o.type_a===id,false,name)+option('round-b',id,'B',o.type_b===id,false,name)):'').join('')}
    </article>
    <article>${title(t('Instruments','Werkzeuge'),n+' / 3')}
      <p>${t('Deselect to free a slot. Binoculars and a scan mask are standard.','Zum Tauschen abwählen. Fernglas und Scanmaske sind immer dabei.')}</p>
      ${tools().map(([name,key,_,detail],i)=>{const on=!!(o.tools&(1<<i));return row(name+' · '+key,detail,
        option('instrument',i+1,on?'✓':'+',on,!on&&n===3,name));}).join('')}
    </article>
    <article>${title(t('Upgrades','Upgrades'),bits(o.perks)+' / 6')}
      <p>${t('Earn 1 CR per 1,000 best points. Wins, field orders, intel and bounties unlock upgrades. Tap again for a full refund.','1 CR je 1.000 Bestpunkte. Siege, Zusatzaufträge, Daten und Prämien finanzieren Upgrades. Abwählen erstattet alle Kosten.')}</p>
      <div class="wallet">${balance(p).map((v,i)=>`<span>${v} ${units()[i]}</span>`).join('')}</div>
      ${perks().map(([name,detail],i)=>{const on=!!(o.perks&(1<<i));return row(name,detail+'<small>'+budget(costs[i])+'</small>',
        option('perk',i+1,on?'✓':'+',on,!on&&balance(p,o.perks|(1<<i)).some(v=>v<0),name));}).join('')}
    </article>
    <p class="pack-note">${t('Available on the range and on missions with CROWN Link. Changes apply on the next deployment.','Auf dem Übungsplatz und in Einsätzen mit CROWN Link. Änderungen gelten beim nächsten Start.')}</p>
  </div>`;
}

const button=(key,id,label,extra='',active=false,off=false)=>`<button data-press="${id}" class="${active?'active':''}" ${off?'disabled':''}><kbd>${key}</kbd><span>${label}</span><b>${extra}</b></button>`;
export function commands(w){
  const o=w.ops,b=button;
  return b('B','BINOCULARS',t('Binoculars','Fernglas'),'14×',o.lens===1)+
    b('H','SCAN',t('Scan mask','Scanmaske'),o.scan_delay?Math.ceil(o.scan_delay)+'s':o.perks&K.MAPPER?'38m':'23m',o.scan>0,o.scan_delay>0)+
    b('Y','ZERO',t('Zero','Visier'),o.zeroing+'m',!!o.zeroing,w.player.weapon===3)+
    (w.mission>=K.T3?b('J','CAMERA_VIEW',t('Cameras','Kameras'),o.feed?'':t('Locked','Gesperrt'),o.lens===3,!o.feed):'')+
    b('3','LOAD_A',payloadName(o.type_a),'×'+o.count_a,o.ammo===1,!o.count_a||w.player.weapon===3)+
    b('4','LOAD_B',payloadName(o.type_b),'×'+o.count_b,o.ammo===2,!o.count_b||w.player.weapon===3)+
    tools().map(([name,key,id],i)=>{
      if(!(o.tools&(1<<i))&&!(i===2&&o.emitter===1))return '';
      if(i===2&&o.emitter===1)name=o.lock?t('Fire link','Auslösen'):t('Link tag','Koppeln');
      return b(key,id,name,i===0?Math.ceil(o.drone)+'s':'',i===0&&o.lens===2||i===2&&!!o.lock,i===0&&!o.drone||i===1&&w.player.hp>=100);
    }).join('')+(o.travel?b('N','TRAVEL',t('Transfer','Transfer')):'');
}

export function prompt(w){
  const o=w.ops;
  if(o.lens===1)return t('Lower','Absetzen');
  if(o.lens===2)return t('Recall','Einholen');
  if(o.lens)return t('Close feed','Ansicht aus');
  if(o.drag)return t('Drop wreck','Ablegen');
  if(!o.near||o.ladder)return '';
  const a=w.actors[o.near-1];
  switch(a.kind){
    case K.LADDER:return o.perched?t('Descend','Absteigen'):t('Climb','Klettern');
    case K.MINE:return t('Disarm','Entschärfen');
    case K.SERVICE:return t('Access','Zugriff');
    case K.PAD:return t('Secure','Sichern');
    default:return a.hp>0?t('Hack','Hacken'):t('Drag','Ziehen');
  }
}
