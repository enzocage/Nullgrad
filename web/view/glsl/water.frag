#version 300 es
#include light
in vec3 position;
out vec4 outPixel;
void main(){
    vec3 offset=position-eye;
    float dist=length(offset);
    vec3 ray=offset/max(dist,.001);
    vec2 v=position.xz*vec2(.006,.021);
    vec3 wave=texture(fields,v+vec2(time*.0011,-time*.0028)).rgb;
    float ripples=texture(fields,v*3.+vec2(.0,time*.006)).b;
    float highlight=pow(s(dot(vec3(ray.x,-ray.y,ray.z),sun)),28.);
    vec3 sea=mix(vec3(.055,.155,.19),vec3(.26,.39,.45),wave.r*.89+ripples*.24);
    sea*=1.-.67*night;
    sea+=sunlight*highlight*(.43+.72*smoothstep(.52,.86,ripples+wave.r*.27));
    sea+=vec3(.25,.32,.34)*pow(s(wave.r+.24*ripples),5.)*(1.-night*.74);
    sea=mist(ray,dist*.92,position,sea);
    sea=mix(sea,air,smoothstep(330.,1200.,dist));
    sea=mix(sea,horizon,smoothstep(1330.,2280.,dist));
    if(thermal>0.5)sea=vec3(.055,.087,.095)*(.55+sea.r*.66);
    outPixel=vec4(finish(sea),1.);
}
