import {downlink} from '../host/downlink.js';
import {Program} from './gpu.js';

// One extra full-screen triangle, only for a radio camera. Copy after
// particles and before the independent HUD. No CPU readback or depth copy.
export class VideoFeed{
  constructor(gl,sources){
    this.gl=gl;
    this.program=new Program(gl,sources,'sky.vert','feed.frag');
    this.program.use().int('capture',3);
  }
  show(ops,reduced){
    const gl=this.gl,p=this.program;
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    if(!w||!h)return;
    const radio=downlink(ops.air);
    gl.activeTexture(gl.TEXTURE3);
    if(!this.frame){
      this.frame=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,this.frame);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }else gl.bindTexture(gl.TEXTURE_2D,this.frame);
    if(this.width!==w||this.height!==h){
      this.width=w;this.height=h;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    p.use();
    p.pair('pixel',1/w,1/h);
    p.f('time',ops.air.elapsed);
    p.f('loss',radio.loss);
    p.f('burst',reduced?0:radio.power);
    p.f('motion',reduced?0:1);
    p.f('fixedCamera',ops.lens===3?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);
  }
  release(){
    if(!this.frame)return;
    this.gl.deleteTexture(this.frame);
    this.frame=null;
    this.width=this.height=0;
  }
}
