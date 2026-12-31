import { K } from '../host/layout.js';
import { mul,compose,transform,translate,pose,rotateY,rotateX,rotateZ,clamp,TAU } from './math.js';

export const conifers=['fir','silver_fir','alpine_fir','korean_fir'];
export const species=(setting,x,z)=>conifers[setting?setting-1:Math.abs(Math.floor(x*41.7+z*13.9))%4];
const props=[null,'station','hangar','pallet','container','watch','mast','dish','wall','truck',
  'crane','silo','dome','windmill','light','basalt','fir','ship','barrier','gate','generator','exit','flag','pipe','floe','stump','sled',
  'skerry','lighthouse','boathouse','harbor_span','moraine','cable_horse','cable_tracks','spillway','juniper','reedbed',
  'crawl',null,'cladding','ceiling','ladder','shelves','laboratory','bunker','cladding','maintenance','winch'];
const actorModels=[null,'patrol','director','sentry','relay','capacitor','drone','plate','terminal','lumo','intel','case','warden','jammer',
  'cctv','turret','mortar','fuse','mine','jammer','battery'];
Object.assign(actorModels,{[K.PAD]:'pad',[K.SERVICE]:'service',[K.CODE]:'ledger',[K.CHART]:'ledger',[K.VALVE]:'valve'});
const reach=[0,10,15,2,4,8,21,11,4,6,30,9,10,28,5,4,8,36,2,8,4,5,6,5,6,2,3,2.4,22,10,180,167,32,106,119,2.38,2.14,1.8,0,1.66,1.65,.81,2.32,1.82,1.82,1.66,1.82,3.8];
const heights=[0,3,4,1,1,6,16,6,1,1,12,5,8,17,3,1,5,7,1,3,2,1,2,1,0,1,1,0,18,3,28,21,22,-7,26,.76,.53,.5,0,.5,.5,.53,1.05,.5,.5,.5,.5,1.31];
const cold=[0.89,0.94,1.0], amber=[1,.52,.18], signal=[1,.18,.04], safe=[.16,.95,.77];
const blue=[.14,.77,1.0], arcWhite=[.79,.98,1.0], violet=[.56,.31,1.0];
const walker=k=>k===K.PATROL||k===K.DIRECTOR||k===K.SENTRY||k===K.WARDEN;

export function randomStream(seed) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

export class Stage {
  constructor(game,meshes,level){
    if(game instanceof Stage){
      for(const k of ['mesh','objects','loose','lamps','halls','level','weather','forest'])this[k]=game[k];
      return;
    }
    this.forest=0;
    this.game=game;
    this.w=game.world;
    this.mesh=meshes;
    this.level=level;
    this.objects=[];
    this.loose=[];
    this.sparks=[];
    this.fields=[];
    this.lamps=[];
    this.halls=[];
    this.weather=[];
    this.sway=0;
    this.recoilTime=2;
    this.boltTime=2;
    this.flashTime=2;
    this.flashKind=0;
    this.rnd=randomStream(76973+this.w.mission*10);
    this.populate();
  }

  light(p,r,c,strength,blink=0,kind=0) { this.lamps.push([p,r,c,strength,blink,kind]); }

  populate(){
    const w=this.w;
    for(let i=0;i<w.prop_count;i++){
      const b=w.props[i],k=b.kind, p=b.pos;
      const trim=k===K.LAB||k===K.BUNKER||k===K.MAINTENANCE;
      const m=trim?pose(p.x,p.y,p.z):pose(p.x,p.y,p.z,b.angle,b.scale.x,b.scale.y,b.scale.z);
      if(trim){
        const number=this.halls.length+1;
        const tint=k===K.LAB?blue:amber;
        this.halls.push({x:p.x,y:p.y,z:p.z,width:b.scale.x,height:b.scale.y,depth:b.scale.z});
        for(const side of [-1,1]){
          const x=p.x-5.73*side,y=p.y+2.49,z=p.z+side*(b.scale.z+.418);
          this.objects.push({name:'number_'+number,k:0,m:pose(x,y,z,side===1?0:Math.PI),tint:0,cy:y,r:1.24});
          this.light([p.x+side*(b.scale.x-1.83),p.y+2.57,p.z+side*(b.scale.z-.92)],.92,blue,.58);
          for(const d of [-1,1]){
            this.light([p.x+3.06*d,p.y+b.scale.y-.47,p.z+3.94*side],1.54,tint,.88);
          }
          this.light([p.x+side*2.99,p.y+3.55,p.z+b.scale.z+.57],1.2,k===K.LAB?blue:amber,.5);
        }
      }
      if(k===K.RUNG)this.light([p.x,p.y+b.scale.y*1.115,p.z],1.21,amber,.47);
      let name=props[k];
      if(k===K.STONE && b.palette===1) name='shale';
      if(!name) continue;
      const ridge=w.mission>=K.T3&&this.mesh[name+'_ridge']?name+'_ridge':null;
      this.objects.push({name,k,m,ridge,tint:b.palette,cy:p.y+heights[k]*b.scale.y,r:reach[k]*Math.max(b.scale.x,b.scale.y,b.scale.z)});
      if(k===K.LIGHTHOUSE)this.light(transform(m,0,31,2.48),9.78,[1,.79,.43],.86,0,k);
      if(k===K.SPAN)for(const d of [-63,63])this.light(transform(m,d,66.4,5.49),3.29,signal,.82,1,k);
      if(k===K.PYLON)this.light(transform(m,0,47.02,6.51),3.38,signal,.85,1,k);
      if(k===K.SPILLWAY){
        for(const d of [-49,49])this.light(transform(m,d,55.44,11.44),9.83,amber,.66,0,k);
        for(let j=-8;j<=8;j+=2)this.light(transform(m,12*j,41.43,2.44),4.45,amber,.74,0,k);
      }
      if(k===K.ANTENNA) this.light(transform(m,0,34.9,0),2.15,signal,.96,1,k);
      if(k===K.SLED) for(const side of [-1,1])this.light(transform(m,side*.241,.95,1.58),.84,amber,.68);
      if(k===K.CRANE) this.light(transform(m,0,24.45,1.5),1.9,signal,.84,1);
      if(k===K.WINDMILL) this.light(transform(m,0,27.47,-2.16),1.75,signal,.81,1);
      if(k===K.TOWER) {
        this.light(transform(m,1.63,13.4,-1.4),1.15,signal,.83,1);
        this.light(transform(m,0,10.55,1.87),2.1,amber,.44);
      }
      if(k===K.LIGHT) this.light(transform(m,0,5.45,.27),3.7,amber,.77);
      if(k===K.CABIN||k===K.WAREHOUSE){
        const big=k===K.WAREHOUSE;
        const span=big?7.73:3.73;
        for(let j=-1;j<2;j++) this.light(transform(m,j*span,big?6.86:4.66,big?6.63:4.63),1.92,amber,.42);
      }
      if(k===K.EXIT) for(const side of [-1,1]) this.light(transform(m,side*2.39,2.1,.12),2,safe,.75);
    }
    const rand=this.rnd;
    const wide=w.mission>=K.T3;
    const buildings=wide?w.props.slice(0,w.site.blocks).filter(b=>b.kind===K.DECK):[];
    for(let i=0;i<(wide?6300:2900);i++){
      const x=wide?rand()*612-306:rand()*208-104,z=wide?rand()*612-306:rand()*202-100;
      if(wide&&buildings.some(b=>Math.abs(x-b.pos.x)<b.half.x+2&&Math.abs(z-b.pos.z)<b.half.z+2))continue;
      if(Math.abs(x)<53&&z<5&&z>-76) continue;
      if(z>0&&Math.abs(x-10*Math.sin(z*.066+w.mission))<3.51&&z<61) continue;
      const y=this.game.elevation(x,z);
      if(y<0.24) continue;
      const stone=rand()<.22;
      const size=stone?.025+rand()**3*.165:.37+rand()*.84;
      this.loose.push({x,y,z,stone,m:pose(x,y,z,rand()*TAU,size,size*(stone?.56:.95),size)});
    }
    for(let i=0;i<1350;i++) this.weather.push([rand()*36,rand()*24,rand()*36,.38+rand()*.66]);
  }

  lighting(program,eye) {
    // Limit expensive local lighting to the building near the viewer.
    // No additional shadow pass, even in a yard with two open doors.
    let nearest,dist=68**2;
    for(const hall of this.halls){
      const d=(hall.x-eye[0])**2+(hall.z-eye[2])**2;
      if(d<dist){nearest=hall;dist=d;}
    }
    const a=nearest;
    const west=this.halls[1],right=this.halls[2],north=this.halls[3];
    if(west&&right&&north){
      program.pair('westRoad',west.x,west.z+32);
      program.pair('eastRoad',right.x,right.z+32);
      program.pair('northRoad',north.x,north.z+32);
    }
    program.v('hallSize',a?[a.width,a.height,a.depth]:[0,0,0]);
    if(a) program.v('hallPos',[a.x,a.y,a.z]);
    const east=this.halls[2];
    program.v('coolant',this.w.ops?.hazard&&east?[east.x,east.y,east.z]:[0,-100,0]);
  }

  scene(cam,shadow=false) {
    const mesh=this.mesh,w=this.w,t=w.time;
    const link=w.restored;
    this.freighter=null;
    mesh.terrain.add(pose(0,0,0));
    if(!shadow) {
      // A second distant ridge only costs fragments in gaps of the first.
      const wide=w.mission>=K.T3;
      mesh.mountains.add(pose(0,-6,0,w.mission*.49,wide?2.54:1,wide?1.26:w.mission===3?.585:.448,wide?2.54:1));
      if(this.level===2) mesh.mountains.add(pose(0,-12,0,2.74+w.mission*.36,wide?3.5:2.12,wide?1.65:1.08,wide?3.5:2.12));
    }
    // Change detail by projected size. A magnified view must recover a
    // distant wall aperture or ladder before it fills the crosshair.
    const threshold=[47,79,141][this.level]*.522/Math.max(.007,cam.tan);
    for(const obj of this.objects) {
      const {k,tint,r,cy,ridge}=obj;
      let m=obj.m;
      const active=link>0&&(k===K.ANTENNA||k===K.DISH||k===K.SHIP);
      if(k===K.SHIP) {
        const d=w.mission>=K.T3&&tint===1?0:w.drift;
        const roll=Math.sin(t*.48)*.008;
        if(w.mission>=K.T3)m=compose(translate(d,.065*Math.sin(t*.61),0),m,rotateZ(roll));
        else m=compose(translate(d*.52,.085*Math.sin(t*.61),-d),m,rotateY(1.09*(1-Math.exp(-d*.11))),rotateZ(roll));
        if(!shadow)this.freighter=m;
      }
      if(active&&k===K.DISH&&!shadow){
        const q=clamp(link*.285);
        m=mul(m,rotateY(q*q*(3-2*q)*(.64-m[12]*.012)));
      }
      const x=m[12],z=m[14];
      if(!shadow&&!cam.visible(x,cy,z,r)) continue;
      if(shadow&&(k===K.SHIP||k===K.FLOE||k>=K.SKERRY&&k<=K.SPILLWAY)) continue;
      let name=obj.name;
      if(k===K.FIR) {
        const far=(x-cam.eye[0])**2+(z-cam.eye[2])**2;
        name=species(this.forest,x,z);
        if(ridge&&far>threshold*threshold*4)name+='_ridge';
        else if(shadow||far>[1250,3500,7700][this.level]*Math.min(8,.53/cam.tan))name+='_far';
      }else if(ridge&&((shadow&&this.level===0)||(x-cam.eye[0])**2+(cy-cam.eye[1])**2+(z-cam.eye[2])**2>threshold*threshold)){
        name=ridge;
      }else if(k===K.BRUSH||k===K.REEDS){
        const d=(x-cam.eye[0])**2+(z-cam.eye[2])**2;
        if(shadow||d>[230,690,1630][this.level]*Math.min(5,.56/cam.tan))name+='_far';
      }
      if(k===K.TRACKS){
        for(const dir of [-1,1]){
          const u=.5+dir*.443*Math.sin(t*.078-.38);
          const car=compose(m,translate(200*u-100,56*u*(u-1),dir*5.92),rotateZ(.017*Math.sin(t*1.23)),
            rotateX(.042*Math.sin(t*1.31+dir)));
          mesh.cable_car.add(car);
        }
      }
      mesh[name].add(m,tint,0,k===K.FLAG?1:active?2:k===K.BRUSH||k===K.REEDS?3:0);
      if(k===K.WINDMILL&&!shadow) mesh.blades.add(compose(m,translate(0,26,2),rotateZ(t*.34+x)));
    }
    if(shadow) return;
    const max=(this.level+1)*29 + Math.min(42,5/cam.tan);
    for(const l of this.loose) {
      const d=(l.x-cam.eye[0])**2+(l.z-cam.eye[2])**2;
      if(d>max*max || !cam.visible(l.x,l.y,l.z,1)) continue;
      mesh[l.stone?'pebble':'grass'].add(l.m);
    }
    if(w.ops?.emitter===1){
      const o=w.ops,p=o.tripod,a=w.actors[o.lock-1]?.pos;
      mesh.tripod.add(pose(p.x,p.y-1.4,p.z,a?Math.atan2(p.x-a.x,p.z-a.z):0));
    }
    if(w.ops?.trap===1){const p=w.ops.wire;mesh.mine.add(pose(p.x,p.y,p.z));}
    for(let i=0;i<w.actor_count;i++){
      const a=w.actors[i],sys=w.ops?.systems[i];
      if(a.dormant||sys?.dormant||a.kind===K.LADDER||w.ops?.camera===i+1)continue;
      actorPieces(mesh,a,cam,this.level,t,sys,w.ops?.motors?.[i]);
    }
  }

  event(e){
    const k=e.kind,p=e.pos;
    if(k===K.SHOT) {
      this.recoilTime=0;
      this.flashKind=e.arg;
      this.flashTime=0;
    }
    if(k===K.RACK)this.boltTime=0;
    const machine=k===K.POWER_DOWN&&(walker(e.arg)||e.arg===K.DRONE);
    if(k===K.INCOMING||machine||[K.HIT,K.SURGE,K.IMPACT,K.DISCHARGE,K.RICOCHET].includes(k)){
      const radius=k===K.SURGE?3.46:machine?1.26:k===K.HIT?.86:k===K.IMPACT?1.53:.43;
      const at={x:p.x,y:p.y+(machine&&walker(e.arg)?1.39:0),z:p.z};
      const color=k===K.INCOMING||k===K.DISCHARGE?violet:k===K.RICOCHET?cold:blue;
      const time=machine||k===K.SURGE?1.57:k===K.INCOMING?.19:.54;
      this.fields.push({at,size:radius,color,age:0,time});
      const rnd=this.rnd;
      for(let j=0;j<Math.ceil((this.level+1)*Math.min(14,radius*6));j++){
        if(this.sparks.length>=220)break;
        const t=rnd()*TAU,d=2.14+rnd()*3;
        this.sparks.push({pos:{...at},vx:Math.cos(t)*d,vy:(rnd()-.18)*6.7,vz:Math.sin(t)*d,
          color:j%4===0?amber:arcWhite,age:0,life:time*(.36+rnd()*.55)});
      }
    }
  }

  electric(s,cam,dt,reduced){
    const w=this.w;
    const charge=(b,color,size,stretch)=>{
      if(b.life<=0)return;
      const p=b.pos,v=b.velocity;
      const dist=Math.hypot(p.x-cam.eye[0],p.y-cam.eye[1],p.z-cam.eye[2]);
      if(dist<1.38)return;
      const q={x:p.x-v.x*stretch,y:p.y-v.y*stretch,z:p.z-v.z*stretch};
      s.segment(p,q,size,color,.91);
      s.add(p.x,p.y,p.z,size*4.31,color,.73,1,.087,.0043);
      s.add(p.x,p.y,p.z,size,arcWhite,.85,0,.033,.0022);
    };
    for(const b of w.rounds)charge(b,blue,.057,.006);
    for(const b of w.pulses)charge(b,violet,.113,.021);
    for(const f of this.fields) {
      f.age+=dt;
      const p=f.at;
      if(f.age>=f.time||!cam.visible(p.x,p.y,p.z,f.size*2.7))continue;
      const power=clamp(1-f.age/f.time);
      const flash=power**3*(reduced?.24:.74);
      s.add(p.x,p.y,p.z,f.size*(1+power),f.color,flash,1,.31,.06);
      if(!reduced)s.add(p.x,p.y,p.z,f.size*(3.92-power*3.47),blue,power**4*.62,7,.72,.034);
      const seed=Math.floor(f.age*(reduced?6:23));
      const random=randomStream(seed*9317+76945);
      for(let j=0;j<(reduced?2:6);j++){
        let last=p;
        const angle=(j+random()*.83)*TAU/6;
        const radius=f.size*(.76+random()*.77);
        const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius,dz=(random()-.5)*radius;
        for(let k=1;k<=6;k++){
          const t=k/6;
          const jitter=()=>(random()-.5)*radius*.23;
          const q={x:p.x+dx*t+jitter(),y:p.y+dy*t+jitter()-(1-power)*.53,z:p.z+dz*t+jitter()};
          s.segment(last,q,.062,blue,power*.76);
          s.segment(last,q,.02,arcWhite,power);
          last=q;
        }
      }
    }
    for(const spark of this.sparks) {
      const p=spark.pos;
      spark.age+=dt;
      spark.vy-=11.5*dt;
      p.x+=spark.vx*dt;p.y+=spark.vy*dt;p.z+=spark.vz*dt;
      const tail={x:p.x-spark.vx*.028,y:p.y-spark.vy*.028,z:p.z-spark.vz*.028};
      s.segment(p,tail,.026,spark.color,clamp(1-spark.age/spark.life));
    }
    if(this.fields.length)this.fields=this.fields.filter(f=>f.age<f.time);
    if(this.sparks.length)this.sparks=this.sparks.filter(f=>f.age<f.life);
  }

  contacts(s,cam) {
    const w=this.w;
    for(let i=0;i<w.actor_count;i++){
      const a=w.actors[i],p=a.pos,k=a.kind;
      if(a.dormant||w.ops?.systems[i].dormant||k===K.LADDER||k===K.PAD||w.ops?.camera===i+1)continue;
      if(k===K.DRONE){
        if(a.hp<=0&&a.drop-4.8*a.down*a.down<1.6){
          s.add(p.x,p.y-a.drop-.449,p.z,1.48,[.018,.046,.069],.6,5,.31);
        }
        continue;
      }
      if(!cam.visible(p.x,p.y,p.z,3.8))continue;
      const robot=walker(k);
      if(a.hp<=0&&!robot&&![K.RELAY,K.JAMMER,K.TERMINAL,K.CELL,K.DISK].includes(k)) continue;
      const folded=a.down>0, small=k===K.INTEL||k===K.SUPPLY;
      const length=folded?.64:small?.25:robot?2.16:1.04;
      const radius=folded?1.04:robot?.83:small?.73:1.02;
      const x=p.x,z=p.z;
      s.add(x,p.y+.043,z,radius,[.025,.064,.088],.68,5,0);
      s.add(x,p.y+.035,z,radius*.57,[.026,.061,.092],.37,5,length);
    }
    s.draw(cam);
  }

  particles(s,cam,dt,reduced){
    const w=this.w,time=w.time, c=cam.eye;
    s.aspect=cam.aspect;
    this.contacts(s,cam);
    const near=cam.tan<.20;
    const count=Math.floor((this.level+1)*(w.mission===5?410:235));
    const dx=Math.sin(time*.23)*12;
    this.boltTime+=dt;
    this.recoilTime+=dt;
    this.flashTime+=dt;
    const wrap=(v,m)=>v-m*Math.floor(v/m);
    for(let i=0;i<count;i++){
      const q=this.weather[i],h=q[3];
      const x=wrap(q[0]+dx*h+time*.86-c[0],36)+c[0]-18;
      const y=wrap(q[1]-time*(.34+h)-c[1],24)+c[1]-12;
      const z=wrap(q[2]+time*.17-c[2],36)+c[2]-18;
      if(!cam.visible(x,y,z,.1))continue;
      s.add(x,y,z,.011*h,cold,(near?.22:.66)*h,4,.009,.0013);
    }
    s.draw(cam);
    if(!w.player.visor) {
      if(w.ops?.hazard&&this.halls[2]){
        const b=this.halls[2];
        for(let i=0;i<64;i++){
          const a=i*2.39996,age=reduced?.42:wrap(time*.44+i*.289,1);
          const range=i<12?1.43:Math.sqrt((i-12)/51)*40;
          const x=b.x+(i<12?4:0)+Math.cos(a)*(range+age*.71);
          const z=b.z+(i<12?-1.25:0)+Math.sin(a)*range;
          const y=b.y+.05+age*.83;
          if(cam.visible(x,y,z,2))s.add(x,y,z,1.76+age,blue,.23*Math.sin(age*Math.PI),3);
        }
      }
      for(const [p,size,col,strength,blink,kind] of this.lamps) {
        if(!cam.visible(...p,size))continue;
        if(kind===K.SPILLWAY&&w.restored<=.19+Math.hypot(p[0],p[2]+34)*.045)continue;
        if(kind===K.LIGHTHOUSE){
          const angle=Math.atan2(c[0]-p[0],c[2]-p[2]);
          const u=Math.cos(angle-time*.79+1.23);
          const f=reduced?.7:.15+.85*clamp((u-.865)*7.5)**2;
          s.add(...p,size*(.85+.48*f),col,strength*f,1,.21,.012);
          continue;
        }
        const linked=kind===K.ANTENNA&&w.restored>0;
        const power=blink&&!linked&&Math.sin(time*4)<-.4?.18:1;
        s.add(...p,size,linked?safe:col,strength*power*.55,1,.21,.012);
        if(linked&&w.restored<4&&!reduced) {
          const u=wrap(w.restored*.72,1);
          s.add(...p,1+u*19,safe,.55*(1-u),7,.27,.005);
        }
      }
      if(this.freighter){
        const mast=transform(this.freighter,-14.21,17.44,0);
        const running=w.departure>0;
        s.add(...mast,2.4,w.restored?safe:signal,running?.71:.41,1,.22,.006);
        if(running) {
          for(let i=0;i<38;i++){
            const t=wrap(time*.23+i/38,1),side=i%2?1:-1;
            const [x,,z]=transform(this.freighter,-22-t*14,0,side*(3.25+3.1*t+Math.sin(i*2.7)));
            s.add(x,-.37,z,1.5+t*2,cold,.22*(1-t)*clamp(w.drift*.34),3);
          }
        }
      }
      for(let i=0;i<w.actor_count;i++) {
        const a=w.actors[i],p=a.pos;
        if(a.dormant||w.ops?.systems[i].dormant||w.ops?.camera===i+1)continue;
        if(w.mission===12&&a.hp>0&&a.kind===K.DIRECTOR&&w.ops){
          const beat=wrap(time,2.1);
          if(beat<.21||(i+1===w.ops.primary&&beat>.39&&beat<.6)) {
            s.add(p.x,p.y+2.56,p.z,1.23,amber,.97,1,.36,.027);
            s.add(p.x,p.y+2.56,p.z,.48,arcWhite,.85,1,.25,.016);
          }
        }
        if(a.hp>0&&w.ops?.systems[i].disrupted>0&&w.ops?.systems[i].disrupted<20)
          s.add(p.x,p.y+1.71,p.z,1.98,blue,.36,7,.25,.013);
        if(a.kind===K.GUIDE_BOT&&a.progress>=1){
          s.add(p.x+.41*Math.sin(a.angle),p.y+1.12,p.z+.41*Math.cos(a.angle),.69,safe,.56,1,.18,.01);
          continue;
        }
        if(a.hp<=0 || !a.visible) continue;
        if(a.kind===K.RELAY||a.kind===K.JAMMER) s.add(p.x,p.y+1.35,p.z+.59,.94,signal,.3,1,.11,.015);
        if(a.kind===K.DRONE) s.add(p.x,p.y-.25,p.z,.8,signal,.32,1);
        if(a.kind===K.SENTRY&&a.suspicion>.1&&w.time-a.last_seen<.12){
          const power=clamp(a.suspicion*1.35);
          const light=power*(reduced?.84:.74+.18*Math.sin(time*5.2));
          const u=p.x+.39*Math.sin(a.angle),v=p.y+2.18,z=p.z-.39*Math.cos(a.angle);
          s.add(u,v,z,2.75,arcWhite,light,1,.25,.016);
          s.add(u,v,z,.54,[1,.93,.68],power,1,.12,.007);
        }
        if(walker(a.kind)){
          const facing=Math.sin(a.angle)*(c[0]-p.x)-Math.cos(a.angle)*(c[2]-p.z);
          if(facing>0)s.add(p.x+.32*Math.sin(a.angle),p.y+2.18,p.z-.32*Math.cos(a.angle),.36,a.kind===K.DIRECTOR?blue:signal,.34,1,.12,.007);
        }
        if(a.kind===K.GUIDE_BOT)s.add(p.x,p.y+1.1,p.z+.46,.62,safe,.55,1,.22,.02);
      }
      if(w.done===w.total && w.mission) {
        const p=w.extract;
        for(let i=0;i<19;i++) {
          const t=wrap(time*.52+i/19,1);
          s.add(p.x+t*t*3,p.y+4*t,p.z,.62+t,safe,.19*(1-t),3);
        }
      }
    }
    this.electric(s,cam,dt,reduced);
    s.draw(cam,true);
  }

  gun(p,cam,scopeFraction) {
    const k=p.weapon;
    const kick=p.kick, bounce=clamp(p.speed*.3);
    const weaponMove=this.w.time;
    const bob=Math.cos(p.walk*2)*.005*bounce-.004*Math.sin(weaponMove*1.8);
    const reload=p.reload>0?Math.sin(Math.PI*p.reload/p.reload_time):0;
    const changing=Math.sin(Math.PI*clamp(p.switch_time/.48));
    const tuck=reload*.14+changing*.23;
    const narrow=clamp(cam.aspect/1.49,.55,1);
    const lateral=.014*bounce*Math.sin(p.walk)+.003*Math.cos(weaponMove*1.35);
    const mount=compose(
      translate((k===3?.105:.147)*narrow+lateral, (k===3?-.131:-.195)+bob-tuck, (k===3?-.56:-.515)+kick*1.61),
      rotateY((k===3?.172:.252)*narrow+reload*.37),
      rotateX(kick*2.1+.024+reload*.79+scopeFraction*.077),
      rotateZ(-.038+lateral*1.34-reload*.74+changing*.52)
    );
    weaponPieces(this.mesh,k,mount,true,this.boltTime);
  }

}

// The rotor plane tilts into the motion. Its suspended optical pod
// counter-rotates independently to keep surveying the ground in a turn.
function patrolAircraft(m,a,root,cam,level,time,dark,v){
  const down=a.down||0,phase=a.phase||0;
  const distance=Math.hypot(a.pos.x-cam.eye[0],a.pos.y-cam.eye[1],a.pos.z-cam.eye[2]);
  const far=distance*cam.tan>[18,26,38][level];
  const yaw=Math.PI-a.angle,c=Math.cos(yaw),s=Math.sin(yaw);
  const x=v?.x||0,z=v?.z||0,side=x*c-z*s,forward=x*s+z*c;
  const falling=down>0?clamp((a.drop-4.8*down*down)*.85):0;
  const roll=dark?falling*.73*Math.sin(down*4.8):-.033*side+.017*Math.sin(phase+time*3.1);
  const pitch=dark?falling*down*1.14:.026*forward+.014*Math.sin(1.9*time+phase);
  root=compose(root,rotateZ(roll),rotateX(pitch));
  const strength=dark?-1:.94;
  if(far){
    m.drone_far.add(root,0,strength);
    return;
  }
  m.drone.add(root,0,strength);
  const swivel=dark?0:.32*Math.sin(time*.85+phase);
  const target=a.investigate&&a.noise?Math.atan2(a.pos.y-a.noise.y,
    Math.hypot(a.pos.x-a.noise.x,a.pos.z-a.noise.z)):.27+.13*Math.sin(time*1.36+phase);
  const tilt=dark?.79:clamp(target,.08,1.48);
  const head=compose(root,translate(0,-.26,.24),rotateX(dark?0:-pitch),rotateZ(dark?0:-roll),
    rotateY(a.investigate?0:swivel),rotateX(tilt));
  m.drone_head.add(head,0,strength);
  const spin=dark?down?time-down+.31*(1-Math.exp(-down/.31)):0:time;
  for(const s of [-1,1])for(const end of [-1,1]){
    const shaft=spin*(56+2.6*s+end*1.5)+phase+end*.79;
    m.vane.add(mul(root,pose(.71*s,.35,.58*end,s*end*shaft)),0,strength);
  }
}

export function actorPieces(m,a,cam,level,time,sys,motor){
  const p=a.pos, k=a.kind;
  const walking=walker(k);
  const drop=k===K.DRONE&&a.down?Math.min(a.drop||0,4.8*a.down*a.down):0;
  if(!cam.visible(p.x,p.y+1.23-drop,p.z,2.52))return;
  const linked=k===K.GUIDE_BOT&&a.progress>=1;
  const dark=!!sys?.disrupted||a.hp<=0&&(k===K.RELAY||k===K.CELL||k===K.JAMMER||k===K.DISK||k===K.DRONE);
  if(a.hp<=0&&!walking&&!linked&&!dark&&k!==K.TERMINAL)return;
  const heat=a.hp<=0?.17:k===K.GUIDE_BOT?.67:.99;
  if(!walking) {
    const t=time;
    const yaw=linked?a.angle:k===K.GUIDE_BOT?Math.sin(t)*.32:Math.PI-a.angle;
    const power=k===K.GUIDE_BOT?.67:k===K.DISK||k===K.CELL?.51:0;
    const drift=k===K.GUIDE_BOT?.055*Math.sin(t*2.7):0;
    const root=pose(p.x,p.y+drift-drop,p.z,yaw);
    if(k===K.DRONE)return patrolAircraft(m,a,root,cam,level,time,dark,motor);
    if(k===K.DISK){
      const fold=clamp(((a.down||0)-.055)/.605);
      const tilt=-1.24*fold*fold*(3-2*fold);
      m.rings.add(compose(root,translate(0,1.31,0),rotateX(tilt),translate(0,-1.31,0)),0,dark?-1:power);
    }
    m[actorModels[k]]?.add(root,k===K.AEGIS?1:0,dark||a.hp<=0?-1:power);
    if(k===K.GUIDE_BOT){
      for(const side of [-1,1])m.vane.add(mul(root,pose(.722*side,1.234,0,side*(time*72+.37),.42)));
    }
    return;
  }
  const distance=Math.hypot(p.x-cam.eye[0],p.z-cam.eye[2]);
  const lod=distance*cam.tan>[12,20,32][level];
  const add=(name,matrix)=>m[name].add(matrix,k,heat);
  const t=clamp(a.down*1.52),fold=t*t*(3-2*t);
  const stride=a.draw*(1-fold),motion=Math.sin(a.stride)*stride;
  const height=1.159-.724*fold-.054*stride*Math.abs(Math.sin(a.stride));
  const base=pose(p.x,p.y,p.z,-a.angle);
  const root=mul(base,translate(0,height-1.159,0));
  const tracking=a.visible&&a.suspicion>.9&&a.hp>0;
  const pitch=tracking?Math.atan2(cam.eye[1]-p.y-1.65,distance):0;
  const body=compose(root,translate(0,1.21,0),rotateY(motion*.063),
    rotateX(pitch*.39-.053*stride-fold*.63),translate(0,-1.21,0));
  if(lod&&!fold){
    add('unit_far',body);
    for(const s of [-1,1]) {
      const pivot=mul(base,translate(s*.183,1.115,0));
      add('track_far',mul(pivot,rotateX(s*motion*.33)));
    }
    return;
  }
  add(actorModels[k],body);
  add('sensor',compose(body,translate(0,2.18,-.045),
    rotateX(pitch*.55-.49*fold),rotateY(Math.sin(time*.83+a.phase)*.24*(1-a.suspicion))));
  for(const s of [-1,1]){
    const phase=s*Math.sin(a.stride);
    const bend=Math.max(0,s*Math.cos(a.stride))*.59*stride;
    const swing=phase*.42*stride;
    const thigh=compose(base,translate(.182*s,height,0),rotateX(swing+.28*bend+1.24*fold));
    add('drive',thigh);
    const knee=compose(thigh,translate(0,-.542,0),rotateX(-bend-2.38*fold));
    add('strut',knee);
    const ready=s===1&&tracking;
    const actuator=compose(body,translate(.513*s,1.816,0),
      rotateZ(s*.117),rotateX(ready?.99:-s*motion*.27-.13+.31*fold));
    add('actuator',actuator);
    const angle=ready?.59+pitch*.61:.52+.13*s*motion+.67*fold;
    add(s===1?'emitter':'claw',compose(actuator,translate(0,-.405,0),rotateX(angle)));
  }
}

export function weaponPieces(mesh,k,mount,held=false,boltTime=2){
    if(k===3){mesh.pistol.add(mount);return;}
    mesh['stock'+k].add(mount);
    mesh.scope.add(mount);
    if(held) mesh.hand.add(mount);
    if(k!==2) {
      const amount=held && boltTime<.55?Math.sin(boltTime/.55*Math.PI):0;
      mesh.bolt.add(compose(mount,translate(0,0,amount*.076),rotateZ(amount*1.07)));
    }
}
