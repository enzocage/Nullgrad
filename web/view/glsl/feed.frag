#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D capture;
uniform vec2 pixel;
uniform float time, loss, burst, fixedCamera, motion;
out vec4 outPixel;

// A low-cost block hash, shared by fragments in the same lost packet.
float hash(vec2 p) {
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
void main() {
    vec2 p=uv*.5+.5;
    float frame=floor(time*17.);
    float row=floor(p.y*47.);
    float lane=hash(vec2(row,frame+2.));
    float tear=step(.72-.22*loss,lane)*burst;
    float tile=hash(vec2(floor(p.x*24.)+frame,row));
    // Keep the crosshair registered with the true scene through a dropout.
    float rim=smoothstep(.04,.31,dot(uv,uv));
    float intensity=motion*rim;
    float block=step(.76,tile)*tear*intensity;
    vec2 at=p;
    at.x+=(lane-.5)*tear*.090*intensity;
    at.y+=(tile-.45)*.021*block;
    at=mix(at,(floor(at*vec2(260.,146.))+.5)/vec2(260.,146.),block);
    vec3 col=texture(capture,at).rgb;
    if(tear>0.04){
        vec2 shift=vec2((2.+6.*tile)*tear*pixel.x*intensity,0.);
        col.r=texture(capture,at+shift).r;
        col.b=texture(capture,at-shift).b;
    }
    float grey=dot(col,vec3(.2126,.7152,.0722));
    vec3 tint=mix(vec3(.86,1.055,1.10),vec3(.88,1.12,1.01),fixedCamera);
    col=mix(col,grey*tint,.38+.29*fixedCamera+.22*loss);
    col=(col-.42)*1.095+.427;
    col+=vec3(.004,.023,.03)*(1.-grey);
    float grain=hash(gl_FragCoord.xy+frame*motion);
    float scan=mod(gl_FragCoord.y,3.)<1. ? .973 : 1.;
    col*=scan*(1.-.16*smoothstep(.31,2.1,dot(uv,uv)));
    col+=(grain-.5)*(.022+motion*(.054*loss+.15*tear));
    col+=block*(tile-.91)*.54;
    outPixel=vec4(col,1.);
}
