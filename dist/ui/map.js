import {priority,markerName,linkTarget,located,searchArea,searchTitle} from './objectives.js';
import { t as tr } from '../host/language.js';
import { K } from '../host/layout.js';
import { isUse, isWalker } from './content.js';
import { clamp } from '../view/math.js';

const mid=350;
const mapScale=w=>w.mission>=K.T3?1.013:3.08;
let scale=3.08,originX=mid,originY=mid;
export const chartPoint=(w,p)=>[.5+p.x*mapScale(w)/700,.5+(p.z+5)*mapScale(w)/700];
export const routeColor='#c5adff';
const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const atExit=w=>w.mission&&gap(w.path.pin,w.extract)<.1;
export function pinLabel(w){
  if(!w.path.count)return tr("Waypoint","Wegpunkt");
  if(atExit(w))return tr("Extraction","Abholung");
  const search=searchArea(w);
  if(!w.path.link&&search&&gap(w.path.pin,search)<.1)return searchTitle(w);
  const a=w.actors[w.path.link-1];
  return a?markerName(w,w.path.link-1):tr("Waypoint","Wegpunkt");
}

// Use the same positions and coordinate transform for touches and symbols.
// The remembered pin is fixed, even if a patrol later passes behind cover.
export function destinations(w){
  const list=[];
  const search=searchArea(w);
  if(search)list.push({pos:search,link:0,rank:w.ops.stage===1?1:0});
  for(let i=0;i<w.actor_count;i++){
    const a=w.actors[i];
    if(a.hp<=0||w.ops?.systems[i].dormant||!located(w,i))continue;
    const main=priority(w,i);
    if(main||isUse(a.kind)||linkTarget(w,i)||w.picked&&w.ops?.rogue===i+1){
      let rank=main?0:1;
      if(w.mission>=K.T3){
        if(a.kind===K.TERMINAL&&w.done+1<w.total)rank=2;
        if(a.kind===K.LADDER)rank=3;
      }
      list.push({pos:a.kind===K.BATTERY?{x:a.pos.x,z:-298}:a.pos,link:i+1,rank});
    }
  }
  if(w.mission)list.push({pos:w.extract,link:0,rank:w.total===w.done?-1:2});
  return list.sort((a,b)=>a.rank-b.rank||gap(a.pos,w.player.pos)-gap(b.pos,w.player.pos));
}
export function chartTap(w,u,v,width,view){
  if(view){
    [u,v]=view.world(u,v);
    width*=view.zoom;
  }
  const scale=mapScale(w);
  const pin={x:(u*700-mid)/scale,z:(v*700-mid)/scale-5};
  const radius=clamp(14*700/width/scale,view?2.3:4.2,w.mission>=K.T3?18:12.5);
  if(w.path.count&&gap(pin,w.path.pin)<radius&&(!w.path.link||gap(pin,w.path.pin)<radius*.38))return null;
  let choice={pos:pin,link:0},best=radius;
  for(const entry of destinations(w)){
    const d=gap(pin,entry.pos);
    if(d<best){best=d;choice=entry;}
  }
  if(w.path.count&&(choice.link?choice.link===w.path.link:gap(pin,w.path.pin)<radius))return null;
  return choice;
}
export function cyclePin(w,step=1){
  const list=destinations(w);
  if(!list.length)return null;
  const j=w.path.count?list.findIndex(a=>a.link===w.path.link&&(w.path.link||gap(w.path.pin,a.pos)<.1)):-1;
  return list[j<0?(step<0?list.length-1:0):(j+step+list.length)%list.length];
}
const x=v=>originX+v*scale;
const y=v=>originY+(v+5)*scale;
const ink='#09161f',amber='#ff713b',mint='#6bffcf',cyan='#79dbfa',gold='#ffc46b';
let cached,base;

function terrain(world,ground) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=700;
  const c=tile.getContext('2d',{alpha:false});
  const data=c.createImageData(700,700);
  const a=data.data,n=ground.cells,h=ground.heights,size=ground.size[0];
  function elevation(i,j){
    const u=((i-mid)/scale+size*.5)*n/size, v=((j-mid)/scale-5+size*.5)*n/size;
    const row=n+1, k=(u|0)+row*(v|0), p=u%1,q=v%1;
    return (h[k]*(1-p)+h[k+1]*p)*(1-q)+(h[k+row]*(1-p)+h[k+row+1]*p)*q;
  }
  for(let j=0;j<700;j++) for(let i=0;i<700;i++) {
    const k=(i+j*700)*4;
    const v=elevation(i,j);
    let light=clamp(28+v*1.14+32*(v-elevation(i-3,j-3)),11,100);
    if(v>1&&v%4<.16&&Math.abs(v-Math.round(v))>.01)light+=16;
    if(v<-.45)light=3+Math.max(0,7+v);
    a[k]=light*.8;a[k+1]=12+light*1.06;a[k+2]=20+light*1.19;a[k+3]=255;
  }
  c.putImageData(data,0,0);
  c.beginPath();
  const worldSize=world.mission>=K.T3?300:100;
  for(let k=-worldSize;k<=worldSize;k+=worldSize/4){
    c.moveTo(x(k),0);c.lineTo(x(k),700);
    c.moveTo(0,y(k));c.lineTo(700,y(k));
  }
  c.strokeStyle='#c1e3ff24';c.lineWidth=1.5;c.stroke();
  return tile;
}

function roads(c,world){
  if(world.mission<K.T3)return;
  c.save();
  c.strokeStyle='#c8dfe931';c.lineCap='round';
  c.lineWidth=scale*5.4;
  c.beginPath();
  const path=(steps,point)=>{
    for(let i=0;i<=steps;i++){
      const [u,v]=point(i/steps);
      if(!i)c.moveTo(x(u),y(v));
      else c.lineTo(x(u),y(v));
    }
  };
  path(128,t=>{
    const z=508*t-268;
    return [-11*Math.sin(z*.041+world.mission*.72),z];
  });
  path(100,t=>{const u=t*432-216;return [u,180+Math.sin(.042*u)*4];});
  for(const a of [world.site.west,world.site.east,world.site.north]){
    path(40,t=>[a.x*t,a.z+64-32*t+5.65*Math.sin(2*Math.PI*t)]);
  }
  c.stroke();c.restore();
}

function structures(c,world) {
  for(let i=0;i<world.prop_count;i++){
    const p=world.props[i],k=p.kind,xx=x(p.pos.x),yy=y(p.pos.z);
    if(xx< -150||xx>850||yy< -150||yy>850)continue;
    if(k===K.BRUSH||k===K.REEDS){
      c.beginPath();c.arc(xx,yy,scale*1.52*p.scale.x,0,Math.PI*2);
      c.fillStyle='#153a36';c.strokeStyle='#79dab0c7';c.lineWidth=2;c.fill();c.stroke();
      continue;
    }
    if(p.solid!==1||k===K.LIGHT||k===K.LINTEL||k===K.DECK)continue;
    if(k===K.FIR||k===K.STONE||k===K.STUMP){
      c.beginPath();c.arc(xx,yy,(k===K.FIR?3.5:5.8)*p.scale.x,0,2*Math.PI);
      c.fillStyle=k===K.FIR?'#122c33ae':'#162936b3';c.fill();
    } else {
      const w=Math.max(p.half.x*scale,1.05),h=Math.max(p.half.z*scale,1.05);
      c.fillStyle='#182a36';c.strokeStyle='#a5bdccbd';c.lineWidth=1.7;
      c.fillRect(xx-w,yy-h,w*2,h*2);c.strokeRect(xx-w,yy-h,w*2,h*2);
    }
  }
}

// District names appear once there is room between the yards. Deck order
// is the district order from expedition(), including on a restored map.
function districts(c,w,zoom){
  if(w.mission<K.T3||zoom<1.6)return;
  const labels=[tr('GATEHOUSE','TORHAUS'),
    tr(['WEST YARD','PUMP BAY','WEST DEPOT','WEST TOWER'],['WESTHOF','PUMPWERK','WESTLAGER','WESTTURM'])[w.mission-12],
    tr(['EAST LAB','COOLANT','SLIPWAY','EAST TOWER'],['OSTLABOR','KÜHLUNG','SLIPANLAGE','OSTTURM'])[w.mission-12],
    tr('NORTH ROOF','NORDDACH'),tr('QUAY','KAI'),tr('WEST SERVICE','WESTDIENST'),tr('EAST SERVICE','OSTDIENST'),tr('ARCHIVE','ARCHIV')];
  let d=0;
  c.save();
  c.font='600 25px Line, sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<w.site.blocks;i++){
    const b=w.props[i];
    if(b.kind!==K.DECK)continue;
    const name=String(d+1)+' · '+(labels[d++]||tr('SECTOR ','SEKTOR ')+d);
    const u=x(b.pos.x),v=y(b.pos.z-b.half.z)-29;
    const width=c.measureText(name).width+14;
    if(v<16||v>683||u<width*.5||u>700-width*.5)continue;
    c.fillStyle='#061521d8';c.fillRect(u-width*.5,v-16,width,32);
    c.fillStyle='#d5efff';c.fillText(name,u,v);
  }
  c.restore();
}

// A tag plus path analysis reveals the scheduled circuit. Suppress stale
// predictions once an incident, a lure or an alert changes that order.
export function patrolPaths(w){
  if(w.mission<K.T3||!(w.ops.perks&K.PREDICT))return [];
  const paths=new Map();
  for(let i=0;i<w.actor_count;i++){
    const a=w.actors[i],s=w.ops.systems[i];
    if(!s.lane||a.hp<=0||s.dormant||s.disrupted||a.investigate>0||s.hunker>0||!a.marked||paths.has(s.lane))continue;
    const lane=w.site.lanes[s.lane-1];
    paths.set(s.lane,lane.stops.slice(0,lane.count));
  }
  return [...paths.values()];
}
function routes(c,w){
  const paths=patrolPaths(w);
  if(!paths.length)return;
  c.save();
  c.lineWidth=3.1;c.lineJoin='round';c.strokeStyle='#ffae7e';c.fillStyle='#ffe2b4';
  for(const path of paths){
    c.setLineDash([6,8]);c.beginPath();
    for(const p of path)c.lineTo(x(p.x),y(p.z));
    c.closePath();c.stroke();
    c.setLineDash([]);
    for(let i=0;i<path.length;i++){
      const p=path[i],q=path[(i+1)%path.length];
      if(gap(p,q)*scale<24)continue;
      c.save();c.translate(x((p.x+q.x)/2),y((p.z+q.z)/2));
      c.rotate(Math.atan2(q.z-p.z,q.x-p.x));
      c.beginPath();c.moveTo(6,0);c.lineTo(-5,5);c.lineTo(-5,-5);c.fill();
      c.restore();
    }
  }
  c.restore();
}
function guide(c,world,zoom) {
  c.save();
  c.shadowColor=ink;c.shadowBlur=6;
  c.fillStyle='#e2ebf0';c.font='500 23px Coord, monospace';c.textAlign='center';
  c.fillText('N',39,72);
  c.beginPath();c.moveTo(39,14);c.lineTo(30,46);c.lineTo(39,39);c.lineTo(48,46);c.fill();
  const bar=world.mission<K.T3?25:zoom<1.6?100:zoom<3?50:zoom<5.4?25:20;
  c.fillRect(23,655,scale*bar,3); c.fillRect(23,648,3,7); c.fillRect(23+scale*bar-3,648,3,7);
  c.font='500 18px Coord, monospace';c.fillText(bar+' m',23+scale*bar*.5,683);
  c.restore();
}

export function markerColor(k){
  if(k===K.INTEL)return gold;
  if(k===K.PAD)return '#9feaab';
  if(k===K.LADDER)return '#ffc472';
  if(k===K.SERVICE)return '#d8baff';
  if(k===K.SUPPLY)return '#f1f6f7';
  if(isUse(k))return cyan;
  if(k===K.EXIT)return mint;
  return amber;
}

// Sample the same sight test as patrols. The overlay is advisory: the
// operator can move, crouch or lose a tag after leaving the map.
let sightCache;
export function exposure(game,w){
  const indices=[];
  for(let i=0;i<w.actor_count;i++){
    const a=w.actors[i];
    if(a.hp>0&&a.marked>0&&!w.ops?.systems[i].dormant&&(isWalker(a.kind)||a.kind===K.DRONE||a.kind===K.CAMERA||a.kind===K.TURRET))indices.push(i);
  }
  if(!indices.length||!game)return null;
  if(sightCache?.w===w&&sightCache.time===w.time)return sightCache;
  const edge=w.mission>=K.T3?300:96,n=w.mission>=K.T3?144:80, step=edge*2/n;
  const grid=new Uint8Array(n*n);
  for(const i of indices){
    for(let j=0;j<n;j++){
      const z=(j+.5)*step-edge;
      for(let k=0;k<n;k++){
        if(game.watched(i,(k+.5)*step-edge,z))grid[k+n*j]++;
      }
    }
  }
  const inView=(xx,zz)=>{
    const a=Math.floor((xx+edge)/step),b=Math.floor((zz+edge)/step);
    return a>=0&&b>=0&&a<n&&b<n&&grid[a+n*b]>0;
  };
  return sightCache={w,time:w.time,n,step,edge,grid,indices,inView};
}

function drawSight(c,data){
  if(!data)return;
  const {n,step,edge,grid}=data;
  for(let j=0;j<n;j++){
    const top=Math.round(y(j*step-edge)),bottom=Math.round(y((j+1)*step-edge));
    for(let k=0;k<n;k++){
      const count=grid[k+n*j];
      if(!count)continue;
      c.fillStyle=count>1?'#ff634691':'#ff774842';
      const left=Math.round(x(k*step-edge)),right=Math.round(x((k+1)*step-edge));
      c.fillRect(left,top,right-left,bottom-top);
    }
  }
  for(const i of data.indices){
    const a=data.w.actors[i];
    if(a.kind===K.DRONE)continue;
    c.save();c.translate(x(a.pos.x),y(a.pos.z));c.rotate(a.angle);
    c.beginPath();c.moveTo(0,-29);c.lineTo(7,-14);c.lineTo(-7,-14);c.closePath();
    c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.fillStyle='#ff9671';c.fill();c.restore();
  }
}

function ring(c,p,r,tone,dashed=false){
  c.save();
  c.strokeStyle=tone;c.lineWidth=4;
  if(dashed)c.setLineDash([7,6]);
  c.beginPath();c.arc(x(p.x),y(p.z),r,0,Math.PI*2);c.stroke();
  c.restore();
}

function network(c,w){
  const t=w.tactics;
  if(!t?.linked)return;
  if(w.field.audible>2)ring(c,w.player.pos,scale*w.field.audible,w.field.heard?'#ff8e69':'#ffffffae',true);
  if(t.signature)ring(c,t.origin,scale*K.TRACE_RADIUS,gold,true);
  if(t.sweep>0){
    ring(c,t.search,36,'#ff8368',true);
    ring(c,t.search,7,'#ff8368');
  }
  if(t.transmitter){
    const p=w.actors[t.transmitter-1].pos;
    c.save();
    c.lineWidth=3;c.strokeStyle='#ff9774';c.setLineDash([5,7]);
    c.beginPath();c.moveTo(x(t.incident.x),y(t.incident.z));c.lineTo(x(p.x),y(p.z));c.stroke();
    c.restore();
    ring(c,p,24,'#ff7755');
    ring(c,p,33,'#ff7755',true);
  }
}

export function drawMap(canvas,w,ground,game) {
  scale=mapScale(w);originX=originY=mid;
  if(cached!==ground){base=terrain(w,ground);cached=ground;}
  if(canvas.width!==700||canvas.height!==700)canvas.width=canvas.height=700;
  const c=canvas.getContext('2d',{alpha:false});
  const view=canvas.chartView,zoom=view?.zoom||1;
  const left=mid-(view?.x??.5)*700*zoom,top=mid-(view?.y??.5)*700*zoom;
  c.drawImage(base,left,top,700*zoom,700*zoom);
  scale*=zoom;originX=left+mid*zoom;originY=top+mid*zoom;
  roads(c,w);structures(c,w);
  const fields=exposure(game,w);
  drawSight(c,fields);network(c,w);
  routes(c,w);districts(c,w,zoom);
  const route=canvas.closest('.map-area').querySelector('.route-key');
  const path=w.path;
  route.classList.toggle('placed',!!path.count);
  const pos=path.count?pinLabel(w)+' · '+Math.round(path.distance)+'\u00a0m':tr("Waypoint","Wegpunkt");
  route.setAttribute('aria-label',path.count?tr('Clear '+pos,pos+' entfernen'):tr("Plot a route to the next objective","Route zum nächsten Ziel setzen"));
  route.title=route.getAttribute('aria-label');
  route.querySelector('span').textContent=pos;
  canvas.setAttribute('aria-label',tr("Map. ","Karte. ")+(path.count?pos+'. ':'')+tr("Tap to set a waypoint. Use arrow keys to select a target.","Tippen setzt einen Wegpunkt. Pfeiltasten wechseln das Ziel."));
  if(path.count){
    const pin=path.pin;
    c.save();
    c.beginPath();c.moveTo(x(w.player.pos.x),y(w.player.pos.z));
    for(let i=path.count-1;i>=0;i--){
      const point=path.turns[i];
      c.lineTo(x(point.x),y(point.z));
    }
    c.lineWidth=7.6;c.lineCap='round';c.lineJoin='round';
    c.strokeStyle=ink;c.stroke();
    c.strokeStyle=routeColor;c.lineWidth=4.8;c.setLineDash([9,11]);c.stroke();
    c.setLineDash([]);
    if(fields){
      let prev=w.player.pos;
      c.strokeStyle='#ff8d59';c.lineWidth=5;c.beginPath();
      for(let i=path.count-1;i>=0;i--){
        const to=path.turns[i],steps=Math.ceil(gap(prev,to)/1.2);
        for(let j=0;j<steps;j++){
          const dx=(to.x-prev.x)/steps,dz=(to.z-prev.z)/steps;
          const px=prev.x+j*dx,pz=prev.z+j*dz;
          if(!fields.inView(px+.5*dx,pz+.5*dz))continue;
          c.moveTo(x(px),y(pz));c.lineTo(x(px+dx),y(pz+dz));
        }
        prev=to;
      }
      c.stroke();
    }
    for(let i=1;i<path.count;i++){
      const point=path.turns[i];
      c.fillStyle=routeColor;c.beginPath();c.arc(x(point.x),y(point.z),5.4,0,Math.PI*2);c.fill();
    }
    c.translate(x(pin.x),y(pin.z));
    const r=19;
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);
    c.fillStyle='#281e4e';c.fill();
    c.lineWidth=7;c.strokeStyle=ink;c.stroke();
    c.lineWidth=4.8;c.strokeStyle=routeColor;c.stroke();
    if(!path.link&&!atExit(w)){
      c.fillStyle=routeColor;c.beginPath();c.arc(0,0,5.5,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function symbol(p,k,scale=1) {
    c.save();
    c.translate(x(p.x),y(p.z)); c.scale(scale,scale);
    c.fillStyle=ink;c.strokeStyle=markerColor(k);c.lineWidth=3.4;
    if(k===K.LADDER){
      c.strokeStyle='#ffce80';c.fillRect(-6,-8,12,16);
      for(const q of [-1,1]){c.beginPath();c.moveTo(q*5,-8);c.lineTo(q*5,8);c.stroke();}
      c.fillStyle='#ffce80';c.fillRect(-5,-1,10,2);
    }else if(k===K.PAD){
      c.fillStyle=ink;c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();c.stroke();
    }else if(k===K.SUPPLY){
      c.fillRect(-10,-10,20,20);
      c.fillStyle='white';c.fillRect(-8,-2,16,4);c.fillRect(-2,-8,4,16);
    } else {
      c.rotate(Math.PI/4);c.fillRect(-8,-8,16,16);c.strokeRect(-8,-8,16,16);
      c.fillStyle=markerColor(k);c.fillRect(-2.6,-2.6,5.2,5.2);
    }
    c.restore();
  }
  if(w.mission){
    c.globalAlpha=w.done===w.total?1:.6;
    symbol(w.extract,K.EXIT,1.3);
    c.globalAlpha=1;
  }
  const search=searchArea(w);
  if(search){
    ring(c,search,scale*50,gold,true);
    c.save();c.translate(x(search.x),y(search.z));
    c.fillStyle=ink;c.strokeStyle=gold;c.lineWidth=3.5;
    c.beginPath();c.arc(0,0,14,0,Math.PI*2);c.fill();c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.font='700 25px Line';
    c.fillStyle=gold;c.fillText('?',0,-1);c.restore();
  }
  for(let j=0;j<w.actor_count;j++){
    const a=w.actors[j];
    if(a.hp<=0||w.ops?.systems[j].dormant||!located(w,j))continue;
    const observed=a.marked>0||w.ops?.systems[j].tagged>0;
    if(observed&&w.ops?.perks&K.PREDICT&&w.ops.systems[j].age>0){
      const last=w.ops.systems[j].trail;
      c.save();c.lineWidth=2.7;c.strokeStyle='#ffae7e';
      c.beginPath();c.moveTo(x(last.x),y(last.z));c.lineTo(x(a.pos.x),y(a.pos.z));c.stroke();
      c.restore();
    }
    if(priority(w,j)||isUse(a.kind)||linkTarget(w,j)||w.picked&&w.ops.rogue===j+1){
      const at=a.kind===K.BATTERY?{x:a.pos.x,z:-298}:a.pos;
      symbol(at,a.kind,a.kind===K.LADDER?.81:1);
      if(a.kind===K.PAD&&w.ops.systems[j].identified)ring(c,a.pos,14,mint);
      if(a.kind===K.DIRECTOR&&w.mission===12&&w.ops.systems[j].identified)ring(c,a.pos,17,amber);
      if(linkTarget(w,j))ring(c,a.pos,16,amber,true);
    }else if(observed||w.tactics?.transmitter===j+1){
      c.beginPath();c.arc(x(a.pos.x),y(a.pos.z),6,0,Math.PI*2);
      c.fillStyle='#ff6854'; c.fill();c.strokeStyle=ink;c.stroke();
    }
  }
  if(w.ops?.shell>0)ring(c,w.ops.strike,scale*11,'#ff453b');
  if(w.ops?.hazard)ring(c,w.site.east,scale*43,'#ffd13c',true);
  if(w.ops?.emitter===1)ring(c,w.ops.tripod,7,cyan);
  if(w.ops?.trap===1)ring(c,w.ops.wire,7,mint);
  const p=w.player,o=w.ops;
  if(o?.lens>1){
    const u=x(o.optic.x),v=y(o.optic.z),tone=o.air.strength<.66?amber:mint;
    c.save();
    c.strokeStyle=tone;c.lineWidth=2.2;c.setLineDash([6,7]);
    c.beginPath();c.moveTo(x(p.pos.x),y(p.pos.z));c.lineTo(u,v);c.stroke();c.setLineDash([]);
    c.translate(u,v);c.rotate(o.bearing);
    const cone=.64/o.zoom;
    c.beginPath();c.moveTo(0,0);c.arc(0,0,77,-Math.PI*.5-cone,-Math.PI*.5+cone);
    c.fillStyle=tone+'37';c.fill();
    c.fillStyle=ink;c.strokeStyle=tone;
    c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.stroke();
    c.beginPath();c.moveTo(-7,-12);c.lineTo(0,-21);c.lineTo(7,-12);c.stroke();
    if(o.lens===2){
      for(const i of [-5,5])for(const j of [-5,5]){
        c.beginPath();c.arc(i,j,2.1,0,Math.PI*2);c.stroke();
      }
    }else{c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.stroke();}
    c.restore();
  }
  c.save();
  c.translate(x(p.pos.x),y(p.pos.z));c.rotate(p.look_yaw);
  const arc=p.scoped?.81/p.zoom:.68;
  c.fillStyle='#d5efff32';c.beginPath();c.moveTo(0,0);
  c.arc(0,0,94,-Math.PI*.5-arc,-Math.PI*.5+arc);c.fill();
  c.fillStyle='white';c.strokeStyle=ink;c.lineWidth=3;
  c.beginPath();c.moveTo(0,-18);c.lineTo(12,12);c.lineTo(0,6);c.lineTo(-12,12);c.closePath();c.fill();c.stroke();
  c.restore();
  guide(c,w,zoom);
  c.strokeStyle='#b9e4ff58';c.lineWidth=2;c.strokeRect(1,1,698,698);
}
