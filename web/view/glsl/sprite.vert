#version 300 es
precision highp float;
layout(location=0) in vec4 locationSize;
layout(location=1) in vec4 tint;
layout(location=2) in vec4 factors;
uniform mat4 clip;
uniform float focal;
uniform vec3 sun;
uniform float aspectRatio;
out vec4 color;
out vec2 local;
flat out float shape;
void main() {
    vec4 projected=clip*vec4(locationSize.xyz,1.);
    vec2 corner=vec2((gl_VertexID==1||gl_VertexID==2)?1.:-1.,gl_VertexID<2?-1.:1.);
    local=corner;
    shape=factors.x;
    if(shape==6.){
        vec4 endPoint=clip*vec4(locationSize.xyz+factors.yzw,1.);
        vec2 screen=vec2(aspectRatio,1.);
        vec2 direction=(endPoint.xy/max(.01,endPoint.w)-projected.xy/max(.01,projected.w))*screen;
        vec2 tangent=vec2(-direction.y,direction.x)/max(.000001,length(direction));
        vec4 p=mix(projected,endPoint,.5+corner.y*.5);
        float radius=clamp(locationSize.w*focal,p.w*.0025,p.w*.12);
        p.xy+=corner.x*tangent*radius/screen;
        gl_Position=p;
        color=tint;
        return;
    }
    if(shape==5.) {
        vec2 axis=normalize(sun.xz);
        vec2 scale=locationSize.w*corner;
        vec2 delta=axis*(scale.y-factors.y*(corner.y+1.)*.45/max(sun.y,.32));
        delta+=vec2(-axis.y,axis.x)*scale.x;
        gl_Position=clip*vec4(locationSize.xyz+vec3(delta.x,0.,delta.y),1.);
        color=tint;
        return;
    }
    float maxSize=factors.y;
    float minSize=factors.z;
    vec2 offset=corner*clamp(locationSize.w*focal/max(projected.w,.001),minSize,maxSize);
    if(shape==4.) offset.y*=1.81;
    float aspect=factors.w;
    projected.xy+=vec2(offset.x/aspect,offset.y)*projected.w;
    gl_Position=projected;
    color=tint;
}
