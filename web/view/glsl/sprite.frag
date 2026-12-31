#version 300 es
precision highp float;
in vec4 color;
in vec2 local;
flat in float shape;
out vec4 outPixel;
void main(){
    float x=dot(local,local);
    float falloff=max(0.,1.-x);
    float f=falloff*falloff;
    if(shape==6.) f=exp(-5.*abs(local.x))+.28*(1.-abs(local.x));
    if(shape==7.) f=exp(-26.*abs(x-.69))+.08*falloff;
    if(shape==5.) f=mix(f,1.-smoothstep(.41,1.,x),.49);
    if(shape==1.) f*=0.115/(.05+x)+.13;
    if(shape==2.) f=1.-smoothstep(.0,.48,x);
    if(shape==3.) f=f*(.75+.25*cos(local.y*23.+local.x*17.));
    outPixel=vec4(color.rgb,color.a*f);
}
