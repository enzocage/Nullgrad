import {K} from '../host/layout.js';
import { t as tr } from '../host/language.js';
import { clamp, TAU } from '../view/math.js';
import { routeColor } from './map.js';
import { decimal } from './content.js';

const east=['N','NE','E','SE','S','SW','W','NW'];
const ost=['N','NO','O','SO','S','SW','W','NW'];
const orange='#ff7138';
const white='#eaf3f7';
const plane='#0c161b';
function trace(c,x,y,u,v){c.moveTo(x,y);c.lineTo(u,v);}
function arc(c,x,y,r,width,color){
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}
export function drawCompass(hud,w) {
  const {c,cx,scale,small,font,portrait,width}=hud;
  const heading=((w.player.look_yaw*360/TAU)%360+360)%360;
  const span=portrait?width*.29:Math.min(width*.157,231*scale);
  const xPer=span/38,y=portrait?Math.max(98,hud.height*.134):small?19:35*scale;
  c.save();
  c.translate(cx,y);c.shadowColor='#03121c';c.shadowBlur=3;
  c.lineWidth=1.5;
  for(let i=5*Math.floor(heading/5)-35;i<heading+38;i+=5){
    const x=(i-heading)*xPer;
    const k=(i+360)%360;
    const major=k%15===0;
    c.globalAlpha=clamp((span-Math.abs(x))/(span*.36))* (major?.95:.63);
    c.strokeStyle='#e3f0f3';
    if(Math.abs(x)>1.9*font){
      c.beginPath();trace(c,x,0,x,major?7:4);c.stroke();
      if(major)hud.label(k%45===0?tr(east,ost)[k/45]:String(k),x,7+font,k===0?orange:white);
    }
  }
  c.globalAlpha=1;
  c.fillStyle=orange;c.beginPath();c.moveTo(-4,-6);c.lineTo(4,-6);c.lineTo(0,-1);c.fill();
  hud.label(String(Math.round(heading)%360).padStart(3,'0')+'°',0,font*.93,white,'center',font+2);
  if(w.path.count){
    const turn=w.path.turns[w.path.count-1],p=w.player.pos;
    const bearing=Math.atan2(turn.x-p.x,p.z-turn.z)-w.player.look_yaw;
    // Keep the compass readable alongside an active countdown.
    const flip=w.deadline>0||w.departure>0;
    const x=flip&&!portrait?span*.73:0;
    const yy=font*2.15+11;
    const len=font*.62;
    c.translate(x,yy+(flip&&portrait?1:0));
    const label=Math.round(w.path.distance)+' m';
    c.font='500 '+font+'px Coord, monospace';
    const wide=c.measureText(label).width+len*5;
    c.fillStyle='#06121ed9';c.fillRect(-wide*.5,-font,wide,font*2);
    hud.label(label,len*1.08,0,routeColor);
    c.translate(-wide*.5+len*1.73,0);c.rotate(bearing);
    c.beginPath();c.moveTo(0,-len*1.14);c.lineTo(len*.87,len);c.lineTo(0,len*.52);c.lineTo(-len*.87,len);
    c.closePath();c.fillStyle=routeColor;c.fill();
  }
  c.restore();
}

function lensShade(c,r) {
  const g=c.createRadialGradient(0,0,r*.44,0,0,r*1.08);
  g.addColorStop(0,'#00000000');
  g.addColorStop(.52,'#06101a08');
  g.addColorStop(.75,'#04101833');
  g.addColorStop(.84,'#0309127d');
  g.addColorStop(.867,'#06101ce8');
  g.addColorStop(.88,'#050a0e');
  g.addColorStop(.887,'#27353e');
  g.addColorStop(.898,'#080e13');
  g.addColorStop(.93,'#020507');
  g.addColorStop(.95,'#141b20');
  g.addColorStop(1,'#04080b');
  return g;
}

function reticle(h,r,tone) {
  const {c,scale}=h;
  const step=r/22;
  const lw=Math.max(.79,scale*.93);
  c.strokeStyle=tone;c.lineWidth=lw;
  c.beginPath();
  for(let j=0;j<4;j++){
    c.rotate(TAU/4);
    trace(c,step*.41,0,r*.88,0);
    for(let i=1;i<=13;i++){
      const l=i%5===0?step*.57:i%2===0?step*.36:step*.21;
      trace(c,step*i,-l,step*i,l);
    }
  }
  c.stroke();
  c.fillStyle=tone;
  for(let j=0;j<4;j++){
    c.rotate(TAU/4);
    const thick=step*.22;
    c.beginPath();c.moveTo(r*.62,0);c.lineTo(r*.66,-thick);c.lineTo(r*.96,-thick);
    c.lineTo(r*.96,thick);c.lineTo(r*.66,thick);c.closePath();c.fill();
  }
  c.lineWidth=lw;
  for(let j=1;j<=4;j++){
    const y=step*2.5*j;
    c.fillStyle=tone;
    for(let i=-j;i<=j;i++){
      if(!i)continue;
      c.beginPath();c.arc(step*i,y,lw*.89,0,TAU);c.fill();
    }
  }
  c.strokeStyle=tone;c.lineWidth=lw;
  for(let dir of [-1,1]){
    for(let i=5;i<=10;i+=5){
      h.label(String(i),dir*step*i,step+3,tone,'center',clamp(h.font*.77,8,15));
    }
  }
  c.beginPath();c.arc(0,0,lw*1.22,0,TAU);c.fill();
}

export function drawLens(h,w,cam,r,zoom){
  const {c,cx,cy,cache,scale,font}=h,p=w.player;
  const pistol=p.weapon===3;
  const light=!!p.visor||w.mission===4;
  const tone=light?'#f0fafa':'#081218';
  c.save();c.translate(cx,cy);
  c.globalAlpha=clamp((zoom-.43)*2.87);
  if(!pistol){
    const shade=cache.lens??=lensShade(c,r);
    c.fillStyle=shade;c.fillRect(-cx,-cy,2*cx,2*cy);
    arc(c,0,0,r*.99,1,'#45505783');
    arc(c,0,0,r*.972,1.3,'#05090b9e');
    arc(c,0,0,r*.955,.8,'#89abbe45');
    // Four short, engraved arcs catch light on the edge of the eyepiece.
    for(let j=0;j<4;j++){
      c.beginPath();c.arc(0,0,r*.956,j*TAU/4-.143,j*TAU/4+.143);
      c.strokeStyle='#a1bed26d';c.lineWidth=.85;c.stroke();
    }
    c.save();
    c.shadowColor=light?'#071219':'#f3ffff5e';
    c.shadowBlur=light?2.45:1.04;
    reticle(h,r,tone);
    c.restore();
  } else {
    c.save();c.strokeStyle='#061016a0';c.lineWidth=r*.04;
    c.beginPath();c.arc(0,0,r*.57,0,TAU);c.stroke();
    arc(c,0,0,r*.552,2,'#0e1116');
    arc(c,0,0,r*.588,2,'#53636a');
    arc(c,0,0,r*.084,1.4,'#e94d21');
    c.restore();
  }
  const focal=cy/cam.tan;
  const predict=h.options.ballistics;
  const x=predict?p.bias_x*focal:0,y=predict?-p.bias_y*focal:0;
  if(Math.abs(y)<r*.82&&Math.abs(x)<r*.82){
    c.fillStyle=orange;c.shadowBlur=3;c.shadowColor=plane;
    c.beginPath();c.arc(x,y,Math.max(2.05,scale*2.4),0,TAU);c.fill();
    c.lineWidth=.8;c.strokeStyle='#592012';c.stroke();c.shadowBlur=0;
  }
  const mark=p.aiming_at?w.actors[p.aiming_at-1]:null;
  if(mark&&mark.marked<=0) {
    c.strokeStyle=orange;c.lineWidth=1.68;c.beginPath();c.arc(0,0,14*scale,-TAU/4,TAU*(clamp(p.tag_time/.31)-.25));c.stroke();
  }
  if(!pistol){
    const cross=w.wind*Math.cos(p.look_yaw);
    const amount=decimal(Math.abs(cross));
    const format=cross<0?'← '+amount+' m/s':amount+' m/s →';
    const spread=h.caption&&!h.portrait;
    const y=r*(spread?.576:.659),sz=clamp(font,10,19);
    const d=p.range>(w.mission>=K.T3?859:329)?'–––':Math.round(p.range)+' m';
    h.label(d,-r*.171,y,white,'center',sz+1,true);
    h.label(format,r*.171,y,white,'center',sz,true);
    if(spread)h.label(decimal(p.zoom)+'×',-r*.49,y,white,'center',sz,true);
    else h.label(decimal(p.zoom)+'×',0,r*.792,white,'center',sz,true);
    const width=r*.33;
    const yy=-r*.771;
    c.fillStyle='#06121dbf';c.fillRect(-width*.5,yy,width,3);
    c.fillStyle=p.exhausted>0?'#f77d4e':p.steady?'#8df3de':'#eaf3fa';
    c.fillRect(-width*.5,yy,width*p.breath,3);
    if(w.ops?.active&&(w.ops.zeroing||w.ops.bipod)){
      const value=[w.ops.zeroing?w.ops.zeroing+' m':'',w.ops.bipod?tr('BIPOD','ZWEIBEIN'):''].filter(Boolean).join(' · ');
      h.label(value,0,r*.643,white,'center',font,true);
    }
    if(p.steady||p.exhausted>0) h.label(p.exhausted>0?tr('RECOVER','ERHOLEN'):tr('STEADY','ATEM RUHIG'),0,yy+font*1.6,white,'center',font,true);
  }
  c.restore();
}
