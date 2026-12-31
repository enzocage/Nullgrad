import {K} from '../host/layout.js';
import {TAU,clamp} from '../view/math.js';
import {decimal} from './content.js';

const glass='#c8e5e9',signal='#98f7dc',mark='#ff884e',dark='#04131c';

// A single continuous outline removes the seam where the two eyepieces
// overlap. The mask and marker clip share a boundary at every aspect.
export function eyepieces(width,height){
  const spread=clamp(.43+.059*width/height,.47,.548);
  const r=Math.min(height*.447,width*.48/(1+spread));
  return {r,d:r*spread,waist:r*Math.sqrt(1-spread**2)};
}

// Distance along a projected ray to the nearer rim on this half of the glass.
export function glassLimit({r,d},x,y){
  const u=Math.abs(x)/(Math.hypot(x,y)||1);
  return d*u+Math.sqrt(r*r-d*d*(1-u*u));
}

function contour(cx,cy,r,d){
  const a=Math.acos(d/r);
  const p=new Path2D();
  p.arc(cx-d,cy,r,a,TAU-a);
  p.arc(cx+d,cy,r,Math.PI+a,Math.PI+TAU-a);
  p.closePath();
  return p;
}

function binocularMask(h){
  const {c,cx,cy,width,height}=h,{r,d,waist}=eyepieces(width,height);
  const outline=k=>contour(cx,cy,r*k,d);
  const inner=outline(1),mask=outline(1);
  mask.rect(0,0,width,height);
  const frame=c.createLinearGradient(0,cy-r,0,cy+r);
  frame.addColorStop(0,'#677781');
  frame.addColorStop(.15,'#14222d');
  frame.addColorStop(.54,'#02070b');
  frame.addColorStop(.86,'#192731');
  frame.addColorStop(1,'#425361');
  const rims=[[outline(1.071),'#10161c',.033],[outline(1.046),frame,.024],
    [outline(1.02),'#49576199',.005],[outline(1.006),'#79a0b64a',.006],
    [outline(.988),'#71a3ac4d',.006],[outline(.965),'#091c26ba',.008]];
  const fog=[];
  for(const s of [-1,1]){
    const x=cx+s*d;
    const g=c.createRadialGradient(x,cy,.48*r,x,cy,1.012*r);
    g.addColorStop(0,'#00152400');g.addColorStop(.46,'#0723360d');
    g.addColorStop(.74,'#09213141');g.addColorStop(.90,'#05213391');
    g.addColorStop(.963,'#01090dd8');g.addColorStop(1,'#04080aff');
    fog.push(g);
  }
  return {r,d,mask,inner,waist,rims,fog};
}

export const rangeLabel=w=>w.player.range>(w.mission>=K.T3?859:329)?'–––':Math.round(w.player.range)+' m';

function reticle(h,w,r){
  const {c,scale}=h,p=w.player;
  const unit=Math.max(4,r*.028);
  c.save();
  c.shadowBlur=2;c.shadowColor=dark;
  c.lineWidth=Math.max(.88,scale);c.strokeStyle=glass;
  c.beginPath();
  for(const s of [-1,1]){
    c.moveTo(s*unit*1.35,0);c.lineTo(s*unit*11,0);
    for(let i=2;i<=10;i++){
      const len=i%5===0?.81:i%2===0?.49:.28;
      c.moveTo(s*unit*i,-unit*len);c.lineTo(s*unit*i,unit*len);
    }
    c.moveTo(0,s*unit*1.35);c.lineTo(0,s*unit*2.7);
  }
  c.stroke();c.strokeStyle=mark;c.lineWidth=1.48;
  c.beginPath();c.arc(0,0,unit*.62,0,TAU);c.stroke();
  if(p.aiming_at&&!w.ops.disrupted){
    const target=w.actors[p.aiming_at-1];
    const identify=w.mission===K.T3&&target.kind===K.DIRECTOR;
    const fraction=identify?clamp(p.tag_time/1.35):target.marked?1:clamp(p.tag_time/.31);
    c.strokeStyle=signal;c.lineWidth=1.9;
    c.beginPath();c.arc(0,0,unit*3.4,-TAU*.25,TAU*(fraction-.25));c.stroke();
  }
  c.restore();
}

function scaleTape(h,bearing,y,span){
  const {c,font}=h;
  const degrees=(bearing*360/TAU%360+360)%360,step=span/14;
  c.save();c.translate(0,y);
  c.shadowColor=dark;c.shadowBlur=2;c.strokeStyle=glass;c.lineWidth=1;
  for(let i=Math.ceil(degrees-14);i<=degrees+14;i++){
    const x=(i-degrees)*step;
    if(Math.abs(x)<font*2.44)continue;
    c.globalAlpha=clamp(1.72-Math.abs(x)/span,.22,.93);
    c.beginPath();c.moveTo(x,2);c.lineTo(x,i%5===0?-5:-1);c.stroke();
  }
  c.globalAlpha=1;
  h.label(String(Math.round(degrees)%360).padStart(3,'0')+'°',0,0,glass,'center',font,true);
  c.fillStyle=mark;c.beginPath();c.moveTo(-3,font);c.lineTo(3,font);c.lineTo(0,font+4);c.fill();
  c.restore();
}

// Draw the mask after the scene markers, so even off-axis objectives
// cannot appear on the rubber around the optical field.
export function binoculars(h,w){
  const {c,cx,cy,width,height,font}=h;
  const {r,d,mask,inner,waist,rims,fog}=h.cache.binocular??=binocularMask(h);
  c.save();
  c.fillStyle='#030609';c.fill(mask,'evenodd');
  c.save();c.clip(inner);
  for(let i=0;i<2;i++){
    c.fillStyle=fog[i];c.fillRect(cx*i,0,cx,height);
  }
  c.restore();
  for(const [path,color,size] of rims){
    c.strokeStyle=color;c.lineWidth=Math.max(.85,r*size);c.stroke(path);
  }
  c.translate(cx,cy);
  // Fine silver light catches the machined top edges.
  c.strokeStyle='#c2d7e794';c.lineWidth=Math.max(.9,r*.0045);
  for(const s of [-1,1]){
    c.beginPath();c.arc(d*s,0,r*1.045,TAU*.684,TAU*.797);c.stroke();
  }
  reticle(h,w,r);
  scaleTape(h,w.ops.bearing,-waist*.787,r*.68);
  const y=Math.min(waist*.78,(h.captionTop??height)-cy-font*1.44);
  const label=decimal(w.ops.zoom)+'×   /   '+rangeLabel(w);
  h.label(label,0,y,signal,'center',font,true);
  c.restore();
}
