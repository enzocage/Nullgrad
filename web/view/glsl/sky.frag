#version 300 es
#include light
in vec2 uv;
uniform vec3 forward, right, up;
uniform vec2 slopes;
uniform float sector;
out vec4 outPixel;
float cloud(vec2 p){
    vec3 a=texture(fields,p).rgb;
    float b=texture(fields,p*2.7+a.gr*0.089).r;
    float c=texture(fields,p*6.23+b*0.07).r;
    return a.r*0.61+b*0.29+c*0.14;
}
void main() {
    vec3 ray=normalize(forward+uv.x*slopes.x*right+uv.y*slopes.y*up);
    float elevation=s(ray.y);
    float alignment=s(dot(ray,sun));
    float glow=pow(alignment,13.);
    vec3 base=mix(horizon,sky,1.-exp(-3.2*elevation));
    vec2 coord=ray.xz/(max(ray.y,0.)+0.125)*vec2(.115,.17)+vec2(time*.00085+sector*.39,.3);
    float density=cloud(coord);
    float wisps=cloud(coord*vec2(.49,1.31)-.14);
    float cover=smoothstep(.35,.68,0.68*density+wisps*.35);
    vec3 storm=mix(vec3(.81,.845,.87),vec3(.29,.375,.46),s((density-.35)*2.68));
    storm*=1.-night*.78;
    storm+=sunlight*glow*(.54-cover*.34);
    base=mix(base,storm,cover*smoothstep(-.095,.27,elevation));
    base+=sunlight*(glow*.21+pow(alignment,210.)*.41+pow(alignment,4600.)*.65)*(1.-.91*cover);
    if(night>.36){
        vec2 st=ray.xz/(.54+elevation);
        vec2 grid=floor(st*550.);
        float rand=fract(sin(dot(mod(grid,256.),vec2(45.123,76.1)))*16878.713);
        float star=smoothstep(.997,1.,rand)*s(1.-length(fract(st*550.)-.5)*2.);
        base+=star*(1.-cover*.77)*night;
        float east=ray.x+ray.z*.43;
        float phase=east*5.2+sin(east*3.1+time*.064);
        float h=ray.y-.37-.13*sin(phase)-.053*sin(phase*2.53+time*.074);
        float ribbon=texture(fields,vec2(east*0.76+time*.003,ray.y*.32)).r;
        float curtain=texture(fields,vec2(east*7.0+time*.013,ray.y*.27)).g;
        float band=smoothstep(-.045,.016,h)*exp(-6.*abs(h))*(.21+curtain*.78)*ribbon;
        base+=mix(vec3(.12,.95,.68),vec3(.5,.31,.79),s(3.2*h))*band*night*.98;
    }
    if(ray.y<-.001){
        // The ocean is intersected analytically. Writing depth clips the
        // submerged part of islands, hulls and scattered pack ice.
        float dist=(-.45-eye.y)/ray.y;
        vec3 p=eye+dist*ray;
        vec2 v=p.xz*vec2(.006,.021);
        vec3 wave=texture(fields,v+vec2(time*.0011,-time*.0028)).rgb;
        float ripples=texture(fields,v*3.+vec2(.0,time*.006)).b;
        float highlight=pow(s(dot(normalize(vec3(ray.x,-ray.y,ray.z)),sun)),28.);
        vec3 sea=mix(vec3(.055,.155,.19),vec3(.26,.39,.45),wave.r*.89+ripples*.24);
        sea*=1.-.67*night;
        sea+=sunlight*highlight*(.43+.72*smoothstep(.52,.86,ripples+wave.r*.27));
        sea+=vec3(.25,.32,.34)*pow(s(wave.r+.24*ripples),5.)*(1.-night*.74);
        sea=mist(ray,dist*.92,p,sea);
        sea=mix(sea,air,smoothstep(330.,1200.,dist));
        base=mix(sea,base,smoothstep(1330.,2280.,dist));
        float z=dist*dot(ray,forward);
        gl_FragDepth=s((2800.-2800.*.07/z)/(2800.-.07));
    } else {
        gl_FragDepth=1.;
    }
    if(thermal>0.5) base=vec3(.055,.087,.095)*(.55+base.r*.66);
    outPixel=vec4(finish(base),1.);
}
