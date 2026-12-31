#version 300 es
precision highp float;
layout(location=0) in vec3 localPosition;
layout(location=1) in vec2 auxiliary;
layout(location=2) in vec3 localNormal;
layout(location=3) in vec4 pigment;
layout(location=4) in mat4 model;
uniform mat4 clip;
uniform vec3 origin, span;
uniform float time, gridTime;
out vec3 position, normal, color, local;
out vec2 extra;
flat out int surface;
flat out float heat;
void main(){
    local=origin+localPosition*span;
    vec4 p=model*vec4(local,1.);
    mat3 m=mat3(model);
    vec3 n=localNormal*2.-1.;
    normal=normalize(m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    surface=int(pigment.a*255.+0.5);
    heat=model[1].w;
    extra=auxiliary;
    color=pigment.rgb;
    if(surface==5){
        float variant=model[0].w;
        color=variant<0.5 ? vec3(0.71,0.294,0.133) :
              variant<1.5 ? vec3(0.36,0.465,0.49) : vec3(0.66,0.63,0.485);
    }
    if(surface==23){
        float variant=model[0].w;
        color=variant<.5?vec3(.69,.167,.105):variant<1.5?vec3(.96,.63,.24):vec3(.69,.84,.83);
        surface=21;
    }
    if(surface==16||surface==17) {
        float role=model[0].w;
        if(surface==16){
            color=role<1.5?vec3(.155,.258,.28):role<2.5?vec3(.99,.31,.053):
                role<4.?vec3(.68,.77,.81):vec3(.86,.61,.143);
        } else {
            color=role<1.5?vec3(1.,.352,.083):role<2.5?vec3(.26,.96,1.):
                role<4.?vec3(.94,.15,.082):vec3(.77,.37,1.);
        }
        if(heat<.21) color=surface==17?vec3(.09,.18,.21):color*.59;
    }
    if(surface==3 && heat>.15 && heat<.19){
        color=vec3(.09,.18,.21);
        surface=1;
    }
    if(surface==18) {
        float reach=.19+length(model[3].xz-vec2(0.,-34.))*.045;
        surface=gridTime>reach?3:4;
        if(surface==4) color=vec3(.113,.172,.208);
    }
    if(heat<-.5){
        if(surface==3 || surface==13){
            color=vec3(.061,.108,.13);
            surface=1;
        } else color*=.62;
        heat=0.;
    }
    if(surface==13 && model[2].w==2.) {
        surface=3;
        color=vec3(.09,.96,.72);
    }
    if(surface==27||surface==28) p.x+=sin(time*.61+p.z*.1+p.x*.15)*min(.045,max(0.,local.y)*.0042);
    if(surface==8) p.x+=sin(time*1.35+p.z*0.39+p.x*0.26)*min(0.067,local.y*0.006)*auxiliary.y;
    if(model[2].w==3.){
        // Near-camera sprays part around a crawling operator.
        heat=-2.;
        p.x+=.052*max(0.,local.y)*sin(time*2.15+p.x*.72+p.z*.37);
    }
    if(model[2].w==1.) p.z+=local.x*0.12*sin(time*4.2+local.x*3.1);
    position=p.xyz;
    gl_Position=clip*vec4(position,1.);
}
