import { camera, clamp, compose, mix, pose, rotateZ, TAU, translate } from './math.js';
import { K } from '../host/layout.js';
import { randomStream,actorPieces } from './stage.js';
import { dialogue } from '../host/dialogue.js';

const amber=[1,.51,.144], ice=[.76,.87,1], jade=[.18,.94,.81];
const start=dialogue.homecoming.lines.at(-1).at;
const fade=(lo,hi,t)=>{const a=clamp((t-lo)/(hi-lo));return a*a*(3-2*a);};

function aim(eye,point,tan,aspect){
  const [x,y,z]=point.map((n,j)=>n-eye[j]);
  return camera(eye,Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z)),tan,aspect);
}
// The hand-made code uses the same three offsets and lengths as
// the radio foley in models/sounds.blood.
export function lightCode(t){
  const elapsed=t-start;
  if(elapsed<0||elapsed>1)return 0;
  let amount=0;
  for(let i=0;i<3;i++){
    const f=elapsed-i*.248;
    amount+=fade(0,.038,f)*(1-fade(i===2?.37:.11,i===2?.49:.195,f));
  }
  return amount;
}

export class Homecoming {
  constructor(mesh,level,reduced){
    this.level=level;this.mesh=mesh;this.reduced=reduced;
    this.w={mission:6,time:0,restored:0,player:{visor:0,scoped:0,zoom:1}};
    this.trees=[];this.flakes=[];
    const rnd=randomStream(443);
    for(let i=0;i<89;i++){
      const sign=i%2?1:-1;
      const x=sign*(6.3+rnd()*23);
      const z=15-rnd()*43;
      const k=.48+rnd()*.81;
      this.trees.push({x,z,r:k*6.4,m:pose(x,-.45,z,rnd()*TAU,k)});
    }
    for(let i=0;i<825;i++)this.flakes.push([rnd()*24,rnd()*17,rnd()*31,.42+.57*rnd()]);
    this.sunset=pose(0,0,0);
    this.seek(0);
  }
  seek(seconds){
    this.w.time=seconds;
    const t=this.reduced?3.5:seconds;
    this.door=fade(start+.59,start+1.63,t);
    this.flash=this.reduced?0:lightCode(t);
    const f=fade(0,4.73,t);
    const x=this.reduced?-2.31:mix(-1.61,-1.49,f)-.73*Math.sin(f*Math.PI);
    this.guide={kind:K.GUIDE_BOT,pos:{x,y:.28+.095*Math.sin(t*2.7),z:mix(7.23,1.72,f)},
      hp:36,progress:1,angle:this.reduced?.49:Math.PI+.28-fade(3.41,5.2,t)*3.27};
  }
  view(aspect){
    const t=this.w.time;
    const extra=Math.max(1,Math.min(2.42,1.11/aspect));
    if(this.reduced)return aim([-2.03,1.92,12],[-.41,2.38,0],.338*extra,aspect);
    if(t<5.29) {
      const f=clamp(t/5.29);
      return aim([mix(-.5,-1.85,f),mix(2.19,1.69,f),mix(16.65,10.05,f)],
        [-.52,mix(2.46,2.07,f),0],.313*extra,aspect);
    }
    if(t<8.24) {
      const f=clamp((t-5.29)/2.95);
      return aim([mix(1.53,1.17,f),mix(1.739,1.643,f),mix(1.33,1.05,f)],
        [1.124,1.403,-.54],.207*extra,aspect);
    }
    const f=fade(7.08,14.67,t);
    return aim([mix(-.466,-1.448,f),1.69+.02*Math.sin(t*3),mix(6.54,3.98,f)],
      [mix(-1.32,-1.898,f),1.656,0],.428*extra,aspect);
  }
  scene(cam,shadow=false) {
    const m=this.mesh,t=this.w.time;
    m.yard.add(this.sunset);m.cottage.add(this.sunset);
    m.front_door.add(pose(-3.06,.371,.097,this.door*1.04));
    for(const side of [-1,1]){
      const x=-2.453+side*.82;
      const angle=Math.sin(t*1.52+side)*.076;
      m.lantern.add(compose(translate(x,2.81,.86),rotateZ(angle),pose(0,-.483,0,0,.695)));
    }
    m.sled.add(pose(-5.34,.24,7.559,2.1));
    // The tight kitchen cut sees only the interior. Avoid routing the
    // forest's masked leaf surfaces through the opaque cottage walls.
    if(!shadow&&this.w.time>=5.29&&this.w.time<8.24&&!this.reduced)return;
    for(const tree of this.trees){
      if(!shadow&&!cam.visible(tree.x,3.7,tree.z,tree.r))continue;
      const far=shadow||this.level===0||Math.abs(tree.x)>12||tree.z< -12;
      m[far?'fir_far':'fir'].add(tree.m);
    }
    if(shadow)return;
    if(this.level>0)m.mountains.add(pose(0,-16,0,1.52,1,.418,1));
    actorPieces(m,this.guide,cam,this.level,t);
  }
  particles(s,cam) {
    const time=this.w.time;
    s.aspect=cam.aspect;
    s.add(-5.34,.25,7.56,2,[.026,.061,.092],.71,5,0);
    const g=this.guide.pos;
    s.add(g.x,.18,g.z,.81,[.026,.061,.092],.54,5,0);
    for(let i=0;i<(this.level+1)*255;i++){
      const [u,v,w,h]=this.flakes[i];
      const x=(u+time*h*.53)%24-12,z=w-8;
      if(Math.abs(x)<4.59&&z<=.2&&z>=-6.21)continue;
      const y=17-(v+time*h*.64)%17;
      if(!cam.visible(x,y,z,.1))continue;
      s.add(x,y,z,h*.017,ice,h*.76,4,.012,.0011);
    }
    for(let i=0;i<16;i++){
      const t=(i/16+time*.114)%1;
      s.add(2.65+t*t*2.31,6.37+t*4,-3.65,.23+t*1.7,ice,(1-t)*.122,3);
    }
    // Warm steam above both mugs.
    for(const sign of [-1,1])for(let i=0;i<26;i++){
      const t=(time*.46+i*.03846+sign*.57+1)%1;
      const x=1.12+.379*sign+Math.sin(7*t+time*2)*t*.053;
      s.add(x,1.43+.547*t,-.59+.081*sign,.072+t*.078,[1,.91,.74],.11*(1-t),3,.26);
    }
    s.draw(cam);
    for(const side of [-1,1]){
      s.add(-1.63+side*1.815,1.29,5.356,1,amber,.56,1,.31);
      s.add(-2.455+side*.82,2.336,1.081,.79+this.flash*.37,amber,.57+this.flash*.34,1,.71);
    }
    s.add(1.13,2.291,-1.026,1.18,amber,.68,1,.67);
    s.add(0,4.163,.308,.88,amber,.34,1);
    s.add(1.08,1.83,.07,2.14,amber,.113,1,.43);
    s.add(g.x,g.y+1.62,g.z+.07,.28+.36*this.flash,jade,.48+.4*this.flash,1,.31);
    if(this.door>0)s.add(-2.14,1.59,.18,2.65,amber,this.door*.35,1,.99);
    s.draw(cam,true);
  }
}
