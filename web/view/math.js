export const TAU = Math.PI * 2;
export const clamp = (x, a=0, b=1) => Math.min(b,Math.max(a,x));
export const mix = (a,b,t) => a+(b-a)*t;
export const lerpExp = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
export const norm = a => {
  const d=Math.hypot(...a)||1;
  return a.map(x=>x/d);
};
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const rgb = h => [h>>16,(h>>8)&255,h&255].map(n=>n/255);
export const xyz = p => [p.x,p.y,p.z];
export const identity = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
export function mul(a,b) {
  const result = Array(16);
  for (let j=0; j<16; j+=4) {
    for(let i=0;i<4;i++) result[j+i] = a[i]*b[j]+a[4+i]*b[j+1]+a[8+i]*b[j+2]+a[12+i]*b[j+3];
  }
  return result;
}
export function translate(x,y,z) {
  return [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
}
export function rotateX(a) {
  const c=Math.cos(a),s=Math.sin(a);
  return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1];
}
export function rotateY(a) {
  const c=Math.cos(a),s=Math.sin(a);
  return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];
}
export function rotateZ(a) {
  const c=Math.cos(a),s=Math.sin(a);
  return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];
}
export const compose = (...m) => m.reduce(mul);
export function pose(x,y,z,angle=0,sx=1,sy=sx,sz=sx) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [c*sx,0,-s*sx,0, 0,sy,0,0, s*sz,0,c*sz,0, x,y,z,1];
}
export function transform(m,x,y,z) {
  return [x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];
}
export function perspective(tan,aspect,n,far) {
  const f=1/tan,z=(n+far)/(n-far);
  return [f/aspect,0,0,0, 0,f,0,0, 0,0,z,-1, 0,0,2*n*far/(n-far),0];
}

export function camera(eye,yaw,pitch,tan,aspect,roll=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.sin(pitch),v=Math.cos(pitch);
  // Roll around the viewing ray. The reticle stays on the Blood ray
  // even when sighting a drone at the zenith.
  const a=Math.sin(roll),b=Math.cos(roll);
  const F=[s*v,u,-c*v], R=[c*b-s*u*a,v*a,s*b+c*u*a], U=[-s*u*b-c*a,v*b,c*u*b-s*a];
  const view=[R[0],U[0],-F[0],0, R[1],U[1],-F[1],0, R[2],U[2],-F[2],0,
    -dot(R,eye),-dot(U,eye),dot(F,eye),1];
  const matrix=mul(perspective(tan,aspect,0.07,2800),view);
  const tx=tan*aspect, rx=Math.sqrt(1+tx*tx), ry=Math.sqrt(1+tan*tan);
  return {
    eye,yaw,pitch,roll,F,R,U,matrix,tan,tx,aspect,
    visible(x,y,z,radius) {
      x-=eye[0]; y-=eye[1]; z-=eye[2];
      const d=x*F[0]+y*F[1]+z*F[2];
      return d+radius>0 && Math.abs(x*R[0]+y*R[1]+z*R[2])<tx*d+rx*radius &&
        Math.abs(x*U[0]+y*U[1]+z*U[2])<tan*d+ry*radius;
    },
    project(x,y,z) {
      const px=x-eye[0],py=y-eye[1],pz=z-eye[2];
      const d=px*F[0]+py*F[1]+pz*F[2];
      return [(px*R[0]+py*R[1]+pz*R[2])/(tx*d),(px*U[0]+py*U[1]+pz*U[2])/(tan*d),d];
    },
  };
}

export function sunlight(sun,extent=147) {
  const R=norm(cross([0,1,0],sun)), U=cross(sun,R);
  const k=1/extent, z=-1/Math.max(310,extent*1.42);
  return [R[0]*k,U[0]*k,sun[0]*z,0, R[1]*k,U[1]*k,sun[1]*z,0,
    R[2]*k,U[2]*k,sun[2]*z,0, 0,-9*k,0,1];
}
