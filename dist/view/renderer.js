import { t as tr } from '../host/language.js';
import { camera, compose, lerpExp, mix, perspective, rotateX, rotateY, rotateZ, sunlight, translate, xyz } from './math.js';
import { fetchAssets, makeGround } from './assets.js';
import { Mesh, Program, ShadowMap, Sprites, fetchShaders, texture } from './gpu.js';
import { K } from '../host/layout.js';
import { Stage, weaponPieces, actorPieces, conifers } from './stage.js';
import { VideoFeed } from './feed.js';
import { uplink } from './uplink.js';
import { Homecoming } from './village.js';
import { weather, refuge } from './weather.js';
const foliage=[...conifers.flatMap(name=>[name,name+'_far',name+'_ridge']),'juniper','juniper_far','juniper_ridge','reedbed','reedbed_far','reedbed_ridge'];

export function loadResources() {
  return Promise.all([fetchAssets(),fetchShaders()]);
}

export class Renderer {
  constructor(canvas,resources,level=1){
    this.canvas=canvas;
    this.level=level;
    this.gl=canvas.getContext('webgl2',{
      alpha:true,antialias:level===2,preserveDrawingBuffer:false,powerPreference:'high-performance',
    });
    if(!this.gl) throw Error(tr("This game requires WebGL 2 and hardware acceleration.","Dieses Gerät braucht WebGL 2 und aktive Hardwarebeschleunigung."));
    this.init(...resources);
  }
  init(assets,sources){
    const gl=this.gl;
    this.surfaces=texture(gl,assets.texture);
    this.program=new Program(gl,sources,'world.vert','world.frag');
    this.depth=new Program(gl,sources,'world.vert','depth.frag');
    this.foliage=new Program(gl,sources,'world.vert','spruce.frag');
    this.water=new Program(gl,sources,'water.vert','water.frag');
    this.feed=new VideoFeed(gl,sources);
    this.sky=new Program(gl,sources,'sky.vert','sky.frag');
    this.sprites=new Sprites(gl,new Program(gl,sources,'sprite.vert','sprite.frag'));
    this.mesh={};
    // Draw the two large ground surfaces early. Opaque roofs and walls
    // then mask needles and the sky before their fragment work starts.
    this.mesh.terrain=null;this.mesh.yard=null;this.mesh.cottage=null;
    for(const [name,model] of assets.models) if(name!=='mountains') this.mesh[name]=new Mesh(gl,model);
    this.mesh.mountains=new Mesh(gl,assets.models.get('mountains'));
    this.foliage.use().int('fields',0);
    this.water.use().int('fields',0);
    this.program.use().int('shadows',1);
    this.program.int('uplink',2);
    this.depth.use().int('fields',0);
    this.sky.use().int('fields',0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(.11,.15,.19,1);
    this.width=0;
    this.height=0;
    this.stats={calls:0,triangles:0};
    this.scale=1;
  }
  resize(width,height,ratio=window.devicePixelRatio || 1) {
    const aspect=width/height;
    const maxPixels=[620000,1240000,2450000][this.level];
    const dpr=Math.min(ratio,[1.15,1.6,2.2][this.level],Math.sqrt(maxPixels/(width*height)))*this.scale;
    const x=Math.max(2,Math.round(width*dpr/2)*2),y=Math.max(2,Math.round(height*dpr/2)*2);
    if(this.width!==x||this.height!==y){
      this.width=this.canvas.width=x;
      this.height=this.canvas.height=y;
      this.gl.viewport(0,0,x,y);
    }
    this.aspect=aspect;
  }
  mount(game,level=this.level) {
    this.level=level;
    this.w=game.world;
    this.atmo=weather(this.w.mission);
    this.light=sunlight(this.atmo.sun,this.w.mission>=K.T3?430:147);
    this.sprites.program.use().v('sun',this.atmo.sun);
    this.mesh.terrain?.dispose();
    this.ground=makeGround(game,this.w,this.w.mission>=K.T3?240:level===0?144:224,level);
    this.mesh.terrain=new Mesh(this.gl,this.ground);
    this.stage=new Stage(game,this.mesh,level);
    this.stage.forest=this.forest||0;
    this.zoomFraction=0;
    this.shadows([1024,2048,3072][level]);
  }
  shadows(size){
    this.lightMap?.dispose();
    this.lightMap=new ShadowMap(this.gl,size);
    this.lightMap.begin();
    const depth=this.depth.use();
    depth.mat('clip',this.light); depth.f('time',0);
    this.stage.scene(this.view(),true);
    this.flush(depth);
    this.lightMap.end();
  }
  village(){
    this.atmo=weather(refuge);
    this.uplink=uplink(this.gl,this.uplink);
    this.light=sunlight(this.atmo.sun,37);
    this.sprites.program.use().v('sun',this.atmo.sun);
    this.stage=new Homecoming(this.mesh,this.level,this.reduced);
    this.stage.forest=this.forest||0;
    this.w=this.stage.w;
    this.zoomFraction=0;
    this.shadows([768,1024,1536][this.level]);
  }
  endFrame(seconds){
    this.stage.seek(seconds);
    return this.draw(0,this.stage.view(this.aspect));
  }
  studio() {
    const gl=this.gl, main=this.program;
    if(!this.lightMap)this.lightMap=new ShadowMap(gl,4);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.clearColor(.11,.15,.19,1);
    main.use();
    main.int('weaponView',1);
    main.f('night',0);
    main.f('gridTime',0);
    main.v('sunlight',[1,.95,.89]);
    main.v('eye',[0,0,0]);
    main.pair('viewport',this.width,this.height);
    main.f('time',0);
    return main;
  }
  inspect(kind,angle,elevation,zoom=1){
    const main=this.studio();
    const lumo=kind===K.GUIDE_BOT,drone=kind===K.DRONE;
    const flying=lumo||drone;
    const radius=drone?1.29:lumo?1.03:1.43;
    const height=drone?0:lumo?1.11:1.25+(zoom-1)*.52;
    const tan=.182,distance=radius/(tan*Math.min(1,this.aspect)*zoom);
    const horizontal=distance*Math.cos(elevation);
    const eye=[-Math.sin(angle)*horizontal,height+distance*Math.sin(elevation),Math.cos(angle)*horizontal];
    const cam=camera(eye,angle,-elevation,tan,this.aspect);
    main.v('eye',eye);
    main.mat('clip',cam.matrix);
    actorPieces(this.mesh,{kind,hp:100,pos:{x:0,y:0,z:0},angle:Math.PI,stride:1.37,draw:.45,
      visible:false,down:0,phase:.39,suspicion:.07},cam,2,flying?0:1);
    this.flush(main);
  }
  catalog(k,angle=1.46,elevation=.08) {
    const main=this.studio();
    const stock=this.mesh['stock'+k];
    const center=stock.origin[2]+stock.size[2]*.5;
    const tan=Math.max(.098,.385/this.aspect);
    const pose=compose(translate(0,0,-2.14),rotateZ(-.07),rotateX(elevation),rotateY(angle),translate(0,0,-center));
    main.mat('clip',perspective(tan,this.aspect,.01,8));
    weaponPieces(this.mesh,k,pose);
    this.flush(main);
  }
  view() {
    if(this.stage instanceof Homecoming)return this.stage.view(this.aspect);
    const p=this.w.player;
    const base=0.522*Math.max(1,Math.min(1.54,1.06/this.aspect));
    const o=this.w.ops;
    if(o?.lens)return camera(xyz(o.optic),o.bearing,o.elevation,base/o.zoom,this.aspect,!this.reduced&&o.lens===2?o.air.roll:0);
    const zoom=mix(1,p.zoom,this.zoomFraction*this.zoomFraction);
    const roll=this.reduced||p.scoped||this.zoomFraction>.01?0:
      Math.sin(p.walk)*p.speed*.00096*(1-p.stance*.34)*Math.cos(p.look_pitch);
    return camera(xyz(p.pos),p.look_yaw,p.look_pitch,base/zoom,this.aspect,roll);
  }
  flush(program,cam=null) {
    for(const name in this.mesh) {
      const m=this.mesh[name];
      if(!m?.used)continue;
      if(program===this.program&&foliage.includes(name))continue;
      this.stats.triangles+=m.draw(program,cam);
      this.stats.calls+=m.batches;
    }
    this.gl.bindVertexArray(null);
  }
  common(program,cam) {
    const a=this.atmo;
    program.use();
    for(const key of ['sun','sunlight','air','sky','horizon'])program.v(key,a[key]);
    for(const key of ['fog','night','sector'])program.f(key,a[key]);
    program.pair('viewport',this.width,this.height);
    program.v('eye',cam.eye);
    program.f('time',this.w.time);
    program.f('thermal',this.w.player.visor);
  }
  event(e){ this.stage.event(e); }
  replay(film,t){
    const {w,stage,cam,zoomFraction}=this;
    try{
      this.stage=film;this.w=film.w;
      film.seek(t);
      this.draw(0,film.view(this.aspect));
    }finally{
      Object.assign(this,{stage,w,cam,zoomFraction});
    }
  }
  backdrop(cam){
    const gl=this.gl;
    const trees=this.foliage;
    if(foliage.some(name=>this.mesh[name].used)){
      this.common(trees,cam);
      trees.mat('clip',cam.matrix);
      for(const name of foliage){
        const m=this.mesh[name];
        if(!m.used)continue;
        this.stats.triangles+=m.draw(trees,cam);
        this.stats.calls+=m.batches;
      }
    }
    // A real sea plane writes hardware depth. Only pixels left beyond
    // ridges, trees and sea run the atmospheric shader.
    gl.bindVertexArray(null);
    if(this.w.mission!==refuge){
      this.common(this.water,cam);
      this.water.mat('clip',cam.matrix);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      this.stats.calls++;this.stats.triangles+=2;
    }
    this.common(this.sky,cam);
    this.sky.v('forward',cam.F);
    this.sky.v('right',cam.R);
    this.sky.v('up',cam.U);
    this.sky.pair('slopes',cam.tx,cam.tan);
    gl.drawArrays(gl.TRIANGLES,0,3);
    this.stats.calls++;this.stats.triangles++;
  }
  draw(dt,lens=null,masked=false) {
    const gl=this.gl;
    const w=this.w, p=w.player, main=this.program;
    this.stats.calls=0; this.stats.triangles=0;
    this.zoomFraction=lerpExp(this.zoomFraction,p.scoped,21,dt);
    const cam=lens||this.view();
    this.cam=cam;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const crop=masked&&!w.ops?.lens&&this.zoomFraction>.82&&p.weapon!==3;
    if(crop){
      // The outside of the opaque scope is never exposed by the HUD.
      const half=Math.ceil(Math.min(this.width,this.height)*.48);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(this.width/2-half,this.height/2-half,half*2,half*2);
    }
    this.common(main,cam);
    main.mat('clip',cam.matrix);
    main.mat('sunClip',this.light);
    if(w.mission>=K.T3&&w.mission<refuge)this.stage.lighting(main,cam.eye);
    main.f('gridTime',w.mission===5||w.mission===11?(this.reduced&&w.restored?9:w.restored):0);
    main.int('economy',this.level===0?1:0);
    main.f('pixelStep',1/this.lightMap.size);
    main.int('weaponView',0);
    this.stage.scene(cam);
    this.flush(main,cam);
    this.backdrop(cam);
    this.stage.particles(this.sprites,cam,dt,this.reduced);
    if(!lens&&!w.ops?.lens&&!w.ops?.ladder&&this.zoomFraction<.39 && !this.hideWeapon){
      gl.clear(gl.DEPTH_BUFFER_BIT);
      main.use();
      main.int('weaponView',1);
      main.v('eye',[0,0,0]);
      const tan=.479*Math.max(1,Math.min(1.44,.95/this.aspect));
      main.mat('clip',perspective(tan,this.aspect,.015,8.0));
      this.stage.gun(p,cam,this.zoomFraction);
      this.flush(main);
    }
    if(crop)gl.disable(gl.SCISSOR_TEST);
    if(!lens&&w.ops?.lens>1){
      this.feed.show(w.ops,this.reduced);
      this.stats.calls++;this.stats.triangles++;
    }else this.feed.release();
    return cam;
  }
}
