import { t as tr } from '../host/language.js';
import { media } from '../host/media.js';
import { mul } from './math.js';

// WebGL2 host. Each model shares its vertex/index buffers across the whole
// level. Only the visible instance matrices are streamed for each pass.
const shaderFiles=['world.vert','world.frag','depth.frag','light.glsl','sky.vert','sky.frag','feed.frag',
  'water.vert','water.frag','spruce.frag','sprite.vert','sprite.frag'];
export async function fetchShaders() {
  const sources={};
  await Promise.all(shaderFiles.map(async file=>{
    const r=await media('view/glsl/'+file);
    if(!r.ok) throw Error(tr("Missing shader · ","Shader fehlt · ")+file);
    sources[file]=await r.text();
  }));
  for (const name in sources) sources[name]=sources[name].replace('#include light',sources['light.glsl']);
  return sources;
}

function compile(gl,type,source,name) {
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(name+' · '+gl.getShaderInfoLog(shader));
  return shader;
}

export class Program {
  constructor(gl,sources,vs,fs) {
    this.gl=gl;
    this.handle=gl.createProgram();
    const vert=compile(gl,gl.VERTEX_SHADER,sources[vs],vs);
    const frag=compile(gl,gl.FRAGMENT_SHADER,sources[fs],fs);
    gl.attachShader(this.handle,vert);
    gl.attachShader(this.handle,frag);
    gl.linkProgram(this.handle);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    if(!gl.getProgramParameter(this.handle,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(this.handle));
    this.loc=Object.create(null);
    const n=gl.getProgramParameter(this.handle,gl.ACTIVE_UNIFORMS);
    for(let i=0;i<n;i++) {
      const field=gl.getActiveUniform(this.handle,i);
      this.loc[field.name]=gl.getUniformLocation(this.handle,field.name);
    }
  }
  use(){ this.gl.useProgram(this.handle); return this; }
  f(name,v){ if(this.loc[name]) this.gl.uniform1f(this.loc[name],v); }
  int(name,v){ if(this.loc[name]) this.gl.uniform1i(this.loc[name],v); }
  pair(name,x,y){ if(this.loc[name]) this.gl.uniform2f(this.loc[name],x,y); }
  v(name,value){ if(this.loc[name]) this.gl.uniform3fv(this.loc[name],value); }
  mat(name,m){ if(this.loc[name]) this.gl.uniformMatrix4fv(this.loc[name],false,m); }
}

export function texture(gl,data) {
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

function attribute(gl,slot,components,type,stride,offset,divisor=0) {
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot,components,type,type!==gl.FLOAT,stride,offset);
  if(divisor) gl.vertexAttribDivisor(slot,divisor);
}

export class Mesh {
  constructor(gl,model) {
    Object.assign(this,{gl,name:model.name,origin:model.origin,size:model.size,count:model.indices.length});
    this.instances=new Float32Array(16*8);
    this.tiles=model.tiles;
    this.used=0;
    this.vao=gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER,model.data,gl.STATIC_DRAW);
    attribute(gl,0,3,gl.UNSIGNED_SHORT,16,0);
    attribute(gl,1,2,gl.UNSIGNED_BYTE,16,6);
    attribute(gl,2,3,gl.UNSIGNED_BYTE,16,8);
    attribute(gl,3,4,gl.UNSIGNED_BYTE,16,12);
    this.indexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
    this.stream=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.stream);
    for (let j=0;j<4;j++) attribute(gl,4+j,4,gl.FLOAT,64,j*16,1);
    gl.bindVertexArray(null);
  }
  add(matrix,tint=0,heat=0,motion=0) {
    const off=this.used*16;
    if (off===this.instances.length) {
      const bigger=new Float32Array(off*2);
      bigger.set(this.instances);
      this.instances=bigger;
    }
    const a=this.instances;
    a.set(matrix,off);
    // The affine bottom row is free for material variations.
    a[off+3]=tint; a[off+7]=heat; a[off+11]=motion;
    this.used++;
  }
  draw(program,cam) {
    const gl=this.gl;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.stream);
    program.v('origin',this.origin);
    program.v('span',this.size);
    let triangles=0;
    this.batches=0;
    if(!this.tiles || !cam) {
      gl.bufferData(gl.ARRAY_BUFFER,this.instances,gl.STREAM_DRAW,0,this.used*16);
      gl.drawElementsInstanced(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0,this.used);
      this.batches=1;
      triangles=this.count*this.used/3;
    } else for(let j=0;j<this.used;j++) {
      gl.bufferData(gl.ARRAY_BUFFER,this.instances,gl.STREAM_DRAW,j*16,16);
      const m=mul(cam.matrix,this.instances.subarray(j*16,j*16+16));
      let start=-1;
      // Coalesce neighbouring tiles into one indexed draw, keeping the
      // vertex and index buffers immutable even as the camera moves.
      for(let k=0;k<=this.tiles.length;k++){
        const tile=this.tiles[k];
        if(tile && inFrustum(m,tile)) {
          if(start===-1) start=tile.first;
        } else if(start!==-1) {
          const count=(tile?.first ?? this.count)-start;
          gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,2*start,1);
          this.batches++;
          triangles+=count/3;
          start=-1;
        }
      }
    }
    this.used=0;
    return triangles;
  }
  dispose(){
    const gl=this.gl;
    gl.deleteVertexArray(this.vao);
    for(const b of [this.vbo,this.stream,this.indexBuffer]) gl.deleteBuffer(b);
  }
}

export class ShadowMap {
  constructor(gl,size) {
    this.gl=gl;
    this.size=Math.min(size,gl.getParameter(gl.MAX_TEXTURE_SIZE));
    this.buffer=gl.createFramebuffer();
    this.tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,this.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,this.size,this.size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.tex,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error(tr("Missing depth buffer","Tiefenpuffer fehlt"));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE0);
  }
  begin(){
    const gl=this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.buffer);
    gl.viewport(0,0,this.size,this.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.0,1.0);
    gl.colorMask(false,false,false,false);
  }
  end(){
    const gl=this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.colorMask(true,true,true,true);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
  }
  dispose(){
    this.gl.deleteTexture(this.tex);
    this.gl.deleteFramebuffer(this.buffer);
  }
}

export class Sprites {
  constructor(gl,program) {
    this.gl=gl;
    this.program=program;
    this.items=new Float32Array(12*3000);
    this.count=0;
    this.vao=gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    for (let i=0;i<3;i++) attribute(gl,i,4,gl.FLOAT,48,i*16,1);
    gl.bindVertexArray(null);
  }
  add(x,y,z,radius,clr,alpha=1,kind=0,maxSize=.30,minSize=0){
    const p=this.count*12;
    if (p>=this.items.length || alpha<.002) return;
    this.count++;
    const a=this.items;
    a[p]=x; a[p+1]=y; a[p+2]=z; a[p+3]=radius;
    a[p+4]=clr[0]; a[p+5]=clr[1]; a[p+6]=clr[2]; a[p+7]=alpha;
    a[p+8]=kind; a[p+9]=maxSize; a[p+10]=minSize; a[p+11]=this.aspect;
  }
  segment(p,q,width,color,alpha){
    if(alpha<.002||this.count*12>=this.items.length)return;
    const i=this.count*12;
    this.add(p.x,p.y,p.z,width,color,alpha,6,q.x-p.x,q.y-p.y);
    this.items[i+11]=q.z-p.z;
  }
  draw(cam,add=false){
    if (!this.count) return;
    const gl=this.gl;
    const program=this.program.use();
    program.mat('clip',cam.matrix);
    program.f('focal',1/cam.tan);
    program.f('aspectRatio',cam.aspect);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,this.items,gl.STREAM_DRAW,0,this.count*12);
    gl.drawArraysInstanced(gl.TRIANGLE_FAN,0,4,this.count);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    this.count=0;
  }
}

// AABB against the support points of the six local-space clip planes.
export function inFrustum(m,{min,max}){
  for(let i=0;i<3;i++) for(let sign=-1;sign<=1;sign+=2) {
    const a=m[3]+sign*m[i], b=m[7]+sign*m[i+4], c=m[11]+sign*m[i+8];
    if(a*(a>0?max[0]:min[0])+b*(b>0?max[1]:min[1])+c*(c>0?max[2]:min[2])+m[15]+sign*m[i+12]<0) return false;
  }
  return true;
}
