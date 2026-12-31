import { K } from '../host/layout.js';
import { t as tr } from '../host/language.js';
import { media } from '../host/media.js';
import { clamp } from './math.js';

async function binary(name) {
  const response = await media('assets/models/'+name+'.gz');
  if (!response.ok) throw Error(tr("Missing model library","Modellbibliothek fehlt"));
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes.buffer; // HTTP content decoding
  if (!globalThis.DecompressionStream) throw Error(tr("Use a current browser with gzip support.","Bitte nutze einen aktuellen Browser mit Gzip-Unterstützung."));
  const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export function readLibrary(buffer) {
  const stream=new DataView(buffer);
  const decode = new TextDecoder('ascii');
  if (decode.decode(new Uint8Array(buffer,0,4)) !== 'ICE1') throw Error(tr("Unknown model format","Unbekanntes Modellformat"));
  const models=new Map();
  let at=4;
  while (at<buffer.byteLength) {
    const name=decode.decode(new Uint8Array(buffer,at,24)).replace(/\0.*/,'');
    const vertices=stream.getUint32(at+24,true), count=stream.getUint32(at+28,true);
    const origin=new Float32Array(buffer,at+32,3);
    const size=new Float32Array(buffer,at+44,3);
    at+=56;
    const data=new Uint8Array(buffer,at,vertices*16);
    at+=vertices*16;
    const indices=new Uint16Array(buffer,at,count);
    at+=count*2+(count%2)*2;
    if (!name || models.has(name) || !vertices || count%3) throw Error(tr("Invalid model library entry","Ungültiger Eintrag in der Modellbibliothek"));
    models.set(name,{name,data,indices,origin,size});
  }
  if(at!==buffer.byteLength) throw Error(tr("Invalid model size","Ungültige Modellgröße"));
  return models;
}

export async function fetchAssets() {
  const [meshes,texture] = await Promise.all([binary('arctic.ice'),binary('fields.rgba')]);
  if (texture.byteLength !== 512*512*4) throw Error(tr("Incomplete texture","Unvollständige Textur"));
  const models=readLibrary(meshes);
  const relief=models.get('mountains');
  partition(relief,480,64);
  return {models, texture:new Uint8Array(texture)};
}

// All surface heights come from the same Blood function used for collisions.
// A height grid is re-used by the local map and the transient shadow decals.
export function makeGround(sim, w, subdivisions=224,level=2) {
  const n=subdivisions, row=n+1, extent=w.mission>=K.T3?K.OUTER:131, cell=extent*2/n;
  const h=new Float32Array(row*row);
  const ao=new Float32Array(row*row).fill(1);
  const data=new Uint8Array(row*row*16), words=new Uint16Array(data.buffer);
  const indices=new Uint16Array(n*n*6);
  for(let j=0;j<=n;j++) {
    for(let i=0;i<=n;i++) h[i+j*row]=sim.elevation(i*cell-extent,j*cell-extent);
  }
  // Diffuse contact shadows under foundations and grouped branches.
  for(let k=0;k<w.prop_count;k++) {
    const b=w.props[k];
    if(!b.solid || b.pos.y>sim.elevation(b.pos.x,b.pos.z)+0.4) continue;
    const reach=b.kind===16?2.45*b.scale.y:b.half.y>2?1.95:1.04;
    const cx=(b.pos.x+extent)/cell, cz=(b.pos.z+extent)/cell;
    const rx=(b.half.x+reach)/cell, rz=(b.half.z+reach)/cell;
    for(let j=Math.max(0,Math.floor(cz-rz));j<=Math.min(n,cz+rz);j++) {
      for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(n,cx+rx);i++) {
        const dx=Math.max(0,Math.abs(i-cx)*cell-b.half.x), dz=Math.max(0,Math.abs(j-cz)*cell-b.half.z);
        const t=clamp(1-Math.hypot(dx,dz)/reach);
        ao[i+j*row]*=1-t*t*0.49;
      }
    }
  }
  let ix=0;
  for(let z=0;z<=n;z++) for(let x=0;x<=n;x++) {
    const i=x+z*row, b=i*16;
    const a=h[i-(x>0?1:0)]-h[i+(x<n?1:0)];
    const c=h[i-(z>0?row:0)]-h[i+(z<n?row:0)];
    const mag=Math.hypot(a,cell*2,c);
    words[8*i]=Math.round(65535*x/n);
    words[8*i+1]=Math.round(65535*(h[i]+12)/78);
    words[8*i+2]=Math.round(65535*z/n);
    data[b+6]=Math.round(clamp(ao[i])*255);
    data[b+8]=Math.round(127.5+127.5*a/mag);
    data[b+9]=Math.round(127.5+127.5*cell*2/mag);
    data[b+10]=Math.round(127.5+127.5*c/mag);
    data[b+12]=224; data[b+13]=233; data[b+14]=240; data[b+15]=20;
    if(x<n && z<n) {
      indices[ix++]=i; indices[ix++]=i+row; indices[ix++]=i+1;
      indices[ix++]=i+1; indices[ix++]=i+row; indices[ix++]=i+row+1;
    }
  }
  const model={name:'terrain',data,indices,heights:h,cells:n,origin:[-extent,-12,-extent],size:[extent*2,78,extent*2]};
  partition(model,row,row);
  if(w.mission>=K.T3&&level<2&&n%16===0)simplifyGround(model,level===0?.092:.043);
  return model;
}

// A two-cell patch can omit an edge midpoint only if both adjoining
// patches reach exactly the same decision. Compare height and ambient
// occlusion there, keep sharp ridges and contact shadows. The full height
// samples are still available for the chart, terrain and collision tests.
function simplifyGround(model,error){
  const {heights:h,cells:n,tiles,data}=model,row=n+1,indices=model.indices;
  const keep=(i,d)=>Math.abs(h[i]-.5*(h[i-d]+h[i+d]))>error||
    Math.abs(data[16*i+6]-.5*(data[16*(i-d)+6]+data[16*(i+d)+6]))>25;
  let at=0,tile=0;
  const emit=(a,b,c)=>{indices[at++]=a;indices[at++]=b;indices[at++]=c;};
  const edge=(from,mid,to,center,refine)=>{
    if(refine){emit(from,mid,center);emit(mid,to,center);}
    else emit(from,to,center);
  };
  const side=n/8;
  for(let tz=0;tz<n;tz+=side)for(let tx=0;tx<n;tx+=side){
    tiles[tile++].first=at;
    for(let z=tz;z<tz+side;z+=2)for(let x=tx;x<tx+side;x+=2){
      const a=x+z*row,b=a+2*row,c=b+2,d=a+2,i=a+row+1;
      const left=keep(i-1,row),bottom=keep(i+row,1),right=keep(i+1,row),top=keep(i-row,1);
      if(!left&&!bottom&&!right&&!top&&!keep(i,row-1)){
        emit(a,b,d);emit(d,b,c);
      }else if(!left&&!bottom&&!right&&!top&&!keep(i,row+1)){
        emit(a,b,c);emit(a,c,d);
      }else{
        edge(a,i-1,b,i,left);edge(b,i+row,c,i,bottom);
        edge(c,i+1,d,i,right);edge(d,i-row,a,i,top);
      }
    }
  }
  model.indices=indices.subarray(0,at);
}

// Group the two structured grids in contiguous tiles. The renderer can skip
// whole runs before vertex processing. The polar grid wraps at its seam.
export function partition(model,columns,rows) {
  const ring=model.name==='mountains';
  const w=ring?columns:columns-1, h=rows-1;
  const dx=ring?15:w/8, dz=ring?21:h/8;
  const src=model.indices;
  if(src.length!==6*w*h || w%dx || h%dz) throw Error(tr("Unexpected terrain grid","Unerwartetes Geländeraster"));
  const indices=new Uint16Array(src.length);
  const verts=new Uint16Array(model.data.buffer,model.data.byteOffset,model.data.byteLength/2);
  const tiles=[];
  let at=0;
  for(let tz=0;tz<h;tz+=dz) for(let tx=0;tx<w;tx+=dx) {
    const first=at;
    const min=[65535,65535,65535],max=[0,0,0];
    for(let z=tz;z<tz+dz;z++){
      const index=(tx+z*w)*6;
      indices.set(src.subarray(index,index+6*dx),at);
      at+=6*dx;
    }
    for(let i=first;i<at;i++){
      const off=indices[i]*8;
      for(let d=0;d<3;d++){
        min[d]=Math.min(min[d],verts[off+d]);
        max[d]=Math.max(max[d],verts[off+d]);
      }
    }
    for(let d=0;d<3;d++) {
      min[d]=model.origin[d]+min[d]*model.size[d]/65535-.002;
      max[d]=model.origin[d]+max[d]*model.size[d]/65535+.002;
    }
    tiles.push({first,min,max});
  }
  model.indices=indices;
  model.tiles=tiles;
}
