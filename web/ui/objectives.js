import {K} from '../host/layout.js';
import {t} from '../host/language.js';
import {targetName,isNode} from './content.js';

export function missionCue(w){
  const o=w.ops,m=w.mission,s=o.stage;
  if(s===5)return t('Reach extraction','Abholung erreichen');
  if(s===4){
    const deck=o.perched?w.props[o.perched-1]:null;
    const here=deck&&Math.hypot(deck.pos.x-w.site.north.x,deck.pos.z-w.site.north.z)<16;
    return here?t('Access roof terminal','Dachterminal nutzen'):t('Climb the north hall','Aufs Norddach');
  }
  if(m===12){
    if(s===1)return t('Jammer or service panel','Störsender oder Konsole');
    if(w.done===1)return w.actors[o.primary-1].hp>0?t('Find the double flash','Doppelblitz finden'):t('Enter the east lab','Ins Ostlabor');
    return t('West twins + east code','Zwillinge + Ostcode');
  }
  if(m===13){
    if(!o.revealed)return w.done?t('Release controller','Steuerung freigeben'):t('Panel or east valve','Konsole oder Ostventil');
    if(w.done===1)return w.actors[o.primary-1].hp>0?t('Intercept controller','Steuerung abfangen'):t('Close east valve','Ostventil schließen');
    return t('Valve + controller','Ventil + Steuerung');
  }
  if(m===14){
    if(w.done===0)return t('West chart + east relay','Karte + Ostrelais');
    return w.actors.some(a=>a.kind===K.CHART&&a.hp>0)?t('Get the west chart','Westkarte holen'):t('Disable east relay','Ostrelais abschalten');
  }
  if(w.done===2)return w.actors.some(a=>a.kind===K.BATTERY&&a.hp>0)?t('Offshore battery','Schiffsbatterie'):t('Last tower','Letzte Turmwache');
  return t('Towers + battery','Türme + Batterie');
}

// Static orders give a district, not a live position. Only an acquired
// tag, a local mask scan or an active transmission can supply a map pin.
export function located(w,i){
  const k=w.actors[i].kind;
  const roaming=(w.mission===12||w.mission===13)&&k===K.DIRECTOR;
  if(!roaming&&!(w.mission>=K.T3&&w.ops.rogue===i+1))return true;
  return !!(w.actors[i].marked||w.ops.systems[i].tagged||w.tactics.transmitter===i+1||w.ops.rearguard===i+1);
}

export const searchTitle=w=>w.mission===12?t('Search west yard','Westhof absuchen'):t('Search pump bay','Pumpwerk absuchen');
export function searchArea(w){
  if(w.mission!==12&&w.mission!==13)return null;
  if(w.mission===13&&!w.ops.revealed)return null;
  for(let i=0;i<w.actor_count;i++){
    const a=w.actors[i];
    if(a.kind===K.DIRECTOR&&a.hp>0&&priority(w,i)&&!located(w,i))return w.site.west;
  }
  return null;
}

export function markerName(w,i){
  const a=w.actors[i],m=w.mission,o=w.ops;
  if(m===12&&a.kind===K.DIRECTOR&&o.systems[i].identified)return i+1===o.primary?t('Carrier · two','Träger · zwei'):t('Decoy · one','Attrappe · eins');
  if(m>=K.T3){
    if(o.backup===i+1)return t('Backup relay','Ersatzfunk');
    if(o.rogue===i+1&&w.picked)return t('Bounty','Prämie');
    if(a.kind===K.TERMINAL)return t('Roof terminal','Dachterminal');
    if(a.kind===K.PAD&&o.systems[i].identified)return t('Secured pad','Gesichert');
  }
  return targetName(m,a.kind);
}

// Unidentified directors share the same priority, icon and label. A
// mission goal bit must never be enough to distinguish them from the map.
export function linkTarget(w,i){
  const k=w.actors[i].kind;
  if(w.mission>=K.T3)return k===K.FUSE||k===K.JAMMER&&!w.ops.grid_cut||i+1===w.ops.backup;
  return !!w.tactics?.nodes&&isNode(w.mission,k);
}

export function priority(w,i){
  const a=w.actors[i],o=w.ops;
  if(w.mission===12&&a.kind===K.DIRECTOR){
    if(w.actors[o.primary-1].hp<=0)return false;
    if(o.systems[o.primary-1].identified)return i+1===o.primary;
    return !o.systems[i].identified||o.primary===i+1;
  }
  if(w.mission===12&&o.stage===1&&a.kind===K.JAMMER)return true;
  if((w.mission===13&&!o.revealed||w.mission===12&&o.stage===1)&&a.kind===K.SERVICE){
    // Highlight the nearest panel only. All three are usable.
    const distance=b=>Math.hypot(b.pos.x-w.player.pos.x,b.pos.z-w.player.pos.z);
    const d=distance(a);
    for(let j=0;j<w.actor_count;j++){
      const b=w.actors[j];
      if(b.kind===K.SERVICE&&b.hp>0&&distance(b)<d)return false;
    }
    return true;
  }
  return !!a.goal;
}

export function stageLabel(w){
  return w.ops.stage+' / 5 · '+missionCue(w);
}
