#version 300 es
#include light
in vec3 position,normal,color,local;
in vec2 extra;
flat in int surface;
flat in float heat;
out vec4 outPixel;

void main(){
    vec3 n=normalize(normal);
    vec3 ray=position-eye;
    float distanceToEye=length(ray);
    if(heat < -1.5){
        float open=smoothstep(1.34,2.38,distanceToEye);
        if(open<.01 || (open<1. && grain(floor(gl_FragCoord.xy*.5))+.5>open)) discard;
    }
    ray/=max(.001,distanceToEye);
    vec3 albedo=color;
    float ao=extra.x;
    vec2 plane=vec2(position.x+position.z*.29+position.y*.33,position.z+position.y*.88);
    bool drift=surface==27||surface==28;
    if(drift){
        // Coherent snow fields in world space with a subtle low-poly facet.
        vec3 micro=texture(fields,plane*.125).rgb;
        vec3 facet=normalize(cross(dFdx(position),dFdy(position)));
        if(dot(facet,n)<0.)facet=-facet;
        n=normalize(mix(n,facet,.76)+.041*(micro.bgr-.5));
        float crown=smoothstep(.15,2.1,length(local.xz)+local.y*.13);
        float powder=smoothstep(.36,.44,color.g);
        ao=.74+.13*crown+.13*smoothstep(2.,10.,local.y);
        albedo=mix(vec3(.092,.24,.231)*(.84+micro.g*.34),SNOW*(.93+.09*micro.b),powder);
    }else if(surface==8){
        float spray=texture(fields,extra).a;
        if(spray<.32)discard;
        vec3 fine=texture(fields,plane*.31).rgb;
        ao=.69+.31*extra.y;
        float frost=smoothstep(.69,.99,spray+(fine.b-.5)*.21+max(0.,n.y)*.065);
        albedo=mix(color*(.73+.4*spray),SNOW*.89,frost);
        n=normalize(n+vec3((fine.b-.5)*.6,.15,fine.g-.5));
    }else{
        float bark=texture(fields,plane*.071).g;
        albedo*=.74+.45*bark;
    }
    float hemi=n.y*.42+.55;
    vec3 shade=mix(vec3(.32,.33,.346),vec3(.57,.674,.78),hemi)*(1.-night*.53);
    vec3 lit=albedo*(shade*ao+sunlight*max(0.,dot(n,sun))*.8*mix(.37,1.,ao));
    if(drift){
        float edge=pow(1.-s(abs(dot(n,ray))),3.);
        lit+=albedo*(sunlight*edge*.11+vec3(.11,.14,.196)*(1.-hemi)*(1.-.7*night));
    }
    lit+=sunlight*.079*s(dot(ray,sun));
    lit=mist(ray,distanceToEye,position,lit);
    if(thermal>.5){
        float cold=dot(lit,vec3(.16,.27,.12))*.65 + .056;
        lit=vec3(cold*.75,cold,cold*1.07)+grain(gl_FragCoord.xy+time)*.052;
    }
    outPixel=vec4(finish(lit),1.);
}
