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
// Telemetry stays optically sharp, even during a video packet loss.
export function videoOverlay(h,w,cam){
  const {c,cx,cy,font,portrait,width,height,scale}=h,o=w.ops,a=o.air;
  const drone=o.lens===2,v=a.velocity;
  const small=width<400||height<=370;
  const top=portrait?Math.max(145,cy*.49):Math.max(37,cy*.27);
  const x=portrait?cx-font*1.35:Math.min(cx-Math.min(156*scale+34,cx*.49),cy*1.60);
  const bottom=Math.min(cy*(portrait?1.52:1.70),(h.captionTop??height)-font*1.55);
  const y=cy-top,y2=Math.max(font*4.8,bottom-cy);
  const signalColor=a.strength<.66?mark:signal;
  const len=font*1.9;
  c.save();
  c.translate(cx,cy);
  c.lineWidth=Math.max(1.3,1.66*scale);c.strokeStyle=glass;
  c.shadowBlur=2;c.shadowColor=dark;
  for(const s of [-1,1]){
    c.beginPath();
    c.moveTo(s*(x-len),-y);c.lineTo(s*x,-y);c.lineTo(s*x,-y+len);
    c.moveTo(s*(x-len),y2);c.lineTo(s*x,y2);c.lineTo(s*x,y2-len);
    c.stroke();
  }
  const label=(text,x,y,color,align)=>h.label(text,x,y,color,align,font,true);
  const inset=font*1.36;
  const id=drone?'UAV  '+Math.ceil(o.drone)+'s':'CAM  '+String(o.camera).padStart(2,'0');
  label(id,-x+inset,-y+inset,drone&&o.drone<7?mark:glass,'left');
  label(Math.round(100*a.strength)+'%',x-inset,-y+inset,signalColor,'right');
  c.fillStyle=signalColor;
  for(let i=0;i<5;i++){
    c.globalAlpha=i<Math.ceil(a.strength*5)?1:.28;
    const n=(.30+i*.18)*font;
    c.fillRect(x-font*(5.97-.36*i),-y+inset+font*.42-n,font*.227,n);
  }
  c.globalAlpha=1;
  scaleTape(h,o.bearing,-y+inset,Math.min(x-8.3*font,8*font));
  const readY=y2-inset;
  if(drone){
    label('ALT '+Math.round(a.agl)+' m',-x+inset,readY,signal,'left');
    label(decimal(Math.hypot(v.x,v.z))+' m/s',x-inset,readY,signal,'right');
  }
  label(decimal(o.zoom)+'×  '+rangeLabel(w),0,readY,glass,'center');
  const r=Math.max(12,scale*16);
  c.save();
  c.rotate(cam.roll);
  c.lineWidth=Math.max(1,scale);
  c.strokeStyle=glass;
  c.beginPath();
  for(const s of [-1,1]){
    c.moveTo(s*r*1.66,0);c.lineTo(s*r*3.04,0);
    c.moveTo(s*r*3.04,-r*.36);c.lineTo(s*r*3.04,r*.36);
    if(!small){
      c.moveTo(s*r*3.04,0);c.lineTo(s*r*4.45,0);
      c.moveTo(s*r*5.31,0);c.lineTo(s*r*5.97,0);
    }
  }
  c.stroke();c.restore();
  // Gimbal elevation scale and moving horizon, separate from the target.
  const degrees=o.elevation*360/TAU;
  const rollY=clamp(y2-inset*2.7,30,102);
  c.strokeStyle=glass;c.lineWidth=1;
  for(let d=Math.ceil((degrees-20)/5)*5;d<=degrees+20;d+=5){
    if(d>90||d< -90)continue;
    const tick=(degrees-d)*rollY/20;
    c.globalAlpha=1-.65*Math.abs(tick)/rollY;
    c.beginPath();c.moveTo(-x,tick);c.lineTo(-x+(d%10===0?11:5),tick);c.stroke();
  }
  c.globalAlpha=1;
  label(Math.round(degrees)+'°',-x+font*1.99,0,glass,'left');
  const r0=r*.83;
  c.strokeStyle=glass;c.lineWidth=Math.max(1.35,1.44*scale);
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(-r0,-r0*.44);c.lineTo(-r0,-r0);c.lineTo(-r0*.44,-r0);
    c.stroke();c.rotate(Math.PI*.5);
  }
  c.fillStyle=signal;c.fillRect(-1.5,-1.5,3,3);
  const aim=w.player.aiming_at;
  if(aim){
    const identify=w.mission===K.T3&&w.actors[aim-1].kind===K.DIRECTOR;
    const progress=clamp(w.player.tag_time/(identify?1.35:.31));
    c.beginPath();c.strokeStyle=signal;c.lineWidth=2;
    c.arc(0,0,r*1.32,-TAU*.25,TAU*(progress-.25));c.stroke();
  }
  c.restore();
}
