precision highp float;
precision highp sampler2DShadow;
uniform sampler2D fields;
uniform vec3 eye, sun, sunlight, sky, horizon, air;
uniform float time, night, fog, thermal;
uniform vec2 viewport;
const vec3 SNOW=vec3(0.88,0.914,0.945);
float s(float f){return clamp(f,0.,1.);}
float grain(vec2 pixel){
    return fract(52.982*fract(dot(pixel,vec2(0.06711056,0.00583715))))-.5;
}
vec3 finish(vec3 value){
    vec2 uv=gl_FragCoord.xy/viewport-.5;
    float vignette=1.-dot(uv,uv)*0.43;
    value=clamp(value,0.,1.18);
    value=mix(value,value*value*(3.-2.*value),0.23);
    return value*vignette+grain(gl_FragCoord.xy)*0.011;
}
vec3 mist(vec3 ray,float distanceToEye,vec3 p,vec3 value){
    float angle=s(dot(sun,ray));
    float glow=pow(angle,7.);
    float belowCloud=exp(-0.012*max(p.y,0.));
    float layer=.32+.68*belowCloud;
    layer+=.25*smoothstep(490.,1100.,distanceToEye);
    float haze=1.-exp(-distanceToEye*fog*layer*smoothstep(-190.,220.,distanceToEye));
    vec3 fogColor=mix(air,horizon,0.64*glow+0.15);
    fogColor+=sunlight*pow(angle,24.)*0.16;
    return mix(value,fogColor,min(haze,0.93));
}
