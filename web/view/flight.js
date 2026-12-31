import {K} from '../host/layout.js';
import {camera,clamp,compose,mix,rotateX,rotateY,rotateZ,translate,xyz} from './math.js';
import {Stage,randomStream} from './stage.js';

export const strikeAt=3.1, duration=5.7;
const fade=(lo,hi,t)=>{const a=clamp((t-lo)/(hi-lo));return a*a*(3-2*a);};
const point=p=>({x:p.x,y:p.y,z:p.z});
const lerp=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t));
const moved=(p,d,s)=>p.map((v,i)=>v+d[i]*s);
const copyActor=a=>({pos:point(a.pos),angle:a.angle,stride:a.stride,draw:a.draw,kind:a.kind,hp:a.hp,
  visible:a.visible,last_seen:a.last_seen,progress:a.progress,down:a.down,drop:a.drop,suspicion:a.suspicion,phase:a.phase});

// Only mobile actors move between launch and contact. Share static level
// data with the paused renderer. Never retain a view into mutable WASM.
export class Recorder {
  constructor(previous=0){this.frames=[];this.best=null;this.live=false;this.previous=previous;}
  sample(w){
    if(w.shots!==this.shots){
      this.shots=w.shots;
      this.live=w.shots>0;
    }
    const h=w.highlight;
    const best=h.distance>(this.best?.distance||this.previous);
    if(!this.live&&!best)return;
    const time=w.time;
    const flying=w.rounds.some(b=>b.life>0);
    const frames=this.frames;
    if(!best&&!flying){this.live=false;frames.length=0;return;}
    if(!best&&time-(frames.at(-1)?.time??-1)<.032)return;
    const actors=Array.from({length:w.actor_count},(_,j)=>({...copyActor(w.actors[j]),dormant:w.ops?.systems[j].dormant}));
    frames.push({time,actors});
    while(time-frames[0].time>2.53)frames.shift();
    if(best){
      const target=actors[h.index];
      const start=time-h.seconds;
      this.best={
        start,time,launch:xyz(h.launch),impact:xyz(h.impact),curve:xyz(h.curve),seconds:h.seconds,
        distance:h.distance,kind:target.kind,sensor:h.sensor,weapon:h.weapon,index:h.index,
        frames:frames.filter(f=>f.time>=start-.049),mission:w.mission,restored:w.restored,
        departure:w.departure,drift:w.drift,extract:point(w.extract),total:w.total,done:w.done
      };
    }
    if(!flying){this.live=false;frames.length=0;}
  }
}

// The quadratic matches both recorded endpoints. Its second derivative
// is the same acceleration used for this shot by the Blood integrator.
export const arcAt=(h,t)=>moved(lerp(h.launch,h.impact,t),h.curve,t*(t-1));
const yawPitch=d=>[Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];
const aim=(p,q)=>yawPitch(q.map((x,i)=>x-p[i]));
const object=p=>({x:p[0],y:p[1],z:p[2]});

function poseAt(a,b,q){
  const p=a.pos,s=b.pos;
  const mixAngle=(x,y)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*q;
  return {...a,pos:{x:mix(p.x,s.x,q),y:mix(p.y,s.y,q),z:mix(p.z,s.z,q)},
    angle:mixAngle(a.angle,b.angle),stride:mixAngle(a.stride,b.stride),draw:mix(a.draw,b.draw,q)};
}

// Each play uses a private set of actors, particles and lights. Seeking
// backwards is safe, including when a touch slider jumps across contact.
export class Flight extends Stage {
  constructor(base,h,reduced=false){
    // Reuse the already uploaded static scene and shadow map without
    // building a second level or resetting any game timers.
    super(base);
    this.h=h;
    this.reduced=reduced;
    this.w={mission:h.mission,total:h.total,done:h.done,extract:h.extract,
      actor_count:h.frames.at(-1).actors.length,player:{scoped:0,visor:0},rounds:[],pulses:[]};
    this.flashTime=this.recoilTime=this.boltTime=5;
    this.sparks=[];this.fields=[];
    this.seek(0);
  }
  seek(seconds){
    const h=this.h,w=this.w;
    const t=this.reduced?strikeAt:clamp(seconds,0,duration);
    this.clock=t;
    const phase=clamp(t/strikeAt);
    const u=this.reduced?1:phase*(1.15-.15*phase);
    const after=this.reduced?.32:Math.max(0,t-strikeAt)*.43;
    this.u=u;
    this.after=after;
    w.time=h.start+u*h.seconds+after;
    w.restored=h.restored?Math.max(0,h.restored+w.time-h.time):0;
    w.departure=h.departure;w.drift=h.drift;
    const frames=h.frames,last=frames.at(-1);
    let j=0;
    while(j<frames.length-1&&frames[j+1].time<=w.time)j++;
    const a=frames[j],b=frames[j+1]||a;
    const q=clamp((w.time-a.time)/Math.max(.0001,b.time-a.time));
    w.actors=a.actors.map((v,i)=>poseAt(v,b.actors[i],q));
    const subject=w.actors[h.index];
    this.target=subject;
    subject.hp=t<strikeAt?1:0;
    subject.down=after;
    if(t>=strikeAt){
      subject.pos=point(last.actors[h.index].pos);
      this.flash();
    }else{
      this.fields.length=0;this.sparks.length=0;
    }
    this.p=arcAt(h,u);
    this.dir=h.impact.map((v,i)=>v-h.launch[i]+h.curve[i]*(2*u-1));
  }
  flash(){
    const t=this.after;
    this.fields.length=0;this.sparks.length=0;this.rnd=randomStream(324553);
    this.event({kind:K.HIT,arg:this.h.kind,pos:object(this.h.impact)});
    this.event({kind:K.POWER_DOWN,arg:this.h.kind,pos:this.target.pos});
    for(const field of this.fields)field.age=t;
    this.sparks=this.sparks.filter(s=>s.life>=t);
    for(const s of this.sparks){
      s.age=t;s.pos.x+=s.vx*t;s.pos.y+=s.vy*t-5.75*t*t;s.pos.z+=s.vz*t;s.vy-=11.5*t;
    }
  }
  view(aspect){
    const {h,u,p,clock:t}=this;
    const [yaw,pitch]=yawPitch(this.dir);
    const R=[Math.cos(yaw),0,Math.sin(yaw)];
    const U=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)];
    const a=fade(.38,2.38,t),open=fade(1.48,2.87,t),close=fade(2.56,3.21,t);
    const lift=fade(strikeAt,duration,t);
    const reach=4.96-.82*lift;
    const back=mix(.41,reach,open)*clamp(.65/aspect,1,1.58);
    const path=arcAt(h,u-back/h.distance);
    const side=mix(-.472,.12,a)+close*.38+lift*.75;
    const eye=moved(moved(path,R,side*clamp(aspect,.47,1)),U,.06+.049*a-.23*close+.39*lift);
    const focus=moved(moved(p,R,(.053-.036*a)*clamp(aspect,.37,1)),U,.003+.009*a);
    const center=xyz(this.target.pos);
    const disk=h.kind===K.DISK, drone=h.kind===K.DRONE;
    center[1]+=disk?1.66-.22*fade(.05,.66,this.after):drone?0:1.43-.45*fade(0,.71,this.after);
    if(drone){
      const drop=Math.min(this.target.drop,4.8*this.after*this.after);
      center[1]-=drop;eye[1]-=.75*drop;
    }
    const look=lerp(focus,center,close);
    const tan=mix(.222,drone?.36:disk?.324:.366,open)*clamp(.79/aspect,1,1.49);
    return camera(eye,...aim(eye,look),tan,aspect);
  }
  scene(cam,shadow=false){
    super.scene(cam,shadow);
    if(shadow||this.clock>=strikeAt)return;
    const [yaw,pitch]=yawPitch(this.dir);
    this.mesh.capsule.add(compose(translate(...this.p),rotateY(-yaw),rotateX(pitch),
      rotateZ(this.clock*9.31)),0,.95);
  }
  particles(s,cam,dt,reduced){
    super.particles(s,cam,0,reduced);
    if(this.clock>=strikeAt)return;
    const ice=[.08,.72,1],white=[.86,.97,1];
    const h=this.h;
    const back=d=>arcAt(h,this.u-d/h.distance);
    const p=back(.084);
    const falloff=clamp(cam.aspect,.28,1);
    s.add(...p,.104,ice,.34*falloff,1,.34);
    s.add(...p,.014,white,.64*falloff,1,.07);
    for(let i=0;i<17;i++){
      const length=.085+i*.058;
      s.segment(object(back(length)),object(back(length+.059)),.017,ice,(1-i/17)**2*.52);
    }
    s.draw(cam,true);
  }
}
