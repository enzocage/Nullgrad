#version 300 es
#include light
uniform sampler2DShadow shadows;
uniform sampler2D uplink;
uniform mat4 sunClip;
uniform float pixelStep, gridTime;
uniform int economy;
uniform int weaponView;
uniform float sector;
uniform vec3 hallPos, hallSize, coolant;
uniform vec2 westRoad, eastRoad, northRoad;
in vec3 position,normal,color,local;
in vec2 extra;
flat in int surface;
flat in float heat;
out vec4 outPixel;

float lightVisibility(vec3 n){
    vec3 coord=(sunClip*vec4(position+n*0.057,1.)).xyz*0.5+0.5;
    if(min(coord.x,coord.y)<0.001||max(coord.x,coord.y)>0.999) return 1.;
    coord.z-=0.00029+(1.-s(dot(n,sun)))*0.00034;
    if(economy!=0) return texture(shadows,coord);
    vec2 d=vec2(0.64,0.26)*pixelStep;
    return 0.25*(texture(shadows,coord+vec3(d,0))+
                 texture(shadows,coord+vec3(-d,0))+
                 texture(shadows,coord+vec3(d.y,-d.x,0))+
                 texture(shadows,coord+vec3(-d.y,d.x,0)));
}

vec3 perturb(vec3 p,vec3 n,float field,float amount){
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 t=cross(dy,n),b=cross(n,dx);
    float det=dot(dx,t);
    vec3 r=sign(det)*(dFdx(field)*t+dFdy(field)*b);
    return normalize(max(abs(det),0.0000000001)*n-r*amount);
}

// Endpoints come from the simulated halls. The same three branches
// are plotted on the tactical map. Tracks end on the loading aprons.
float accessTrack(vec2 p,vec2 to){
    vec2 delta=vec2(to.x,-32.);
    vec2 start=vec2(0.,to.y+32.);
    float t=s(dot(p-start,delta)/dot(delta,delta));
    vec2 v=p-start-delta*t;
    v.y-=5.65*sin(6.283185*t);
    return length(v);
}
float road(vec2 p,float random){
    if(sector>=12. && sector<=15.){
        float spine=abs(p.x+11.*sin(p.y*.041+sector*.72));
        float spoke=abs(p.y-180.-sin(.042*p.x)*4.);
        float d=min(spine+max(0.,abs(p.y+14.)-254.),spoke+max(abs(p.x)-216.,0.));
        d=min(d,min(accessTrack(p,westRoad),accessTrack(p,eastRoad)));
        d=min(d,accessTrack(p,northRoad));
        float tire=abs(d-1.42);
        float tread=smoothstep(.33,.86,sin(p.x*3.1+p.y*9.));
        return (1.-smoothstep(2.4,5.4,d+1.79*random))*.454+
            (1.-smoothstep(.085,.44,tire))*(.21+.116*tread);
    }
    float x=p.x-10.*sin(p.y*.066+sector);
    float nearBase=1.-smoothstep(-2.,30.,p.y);
    float main=abs(mix(x,p.x,nearBase));
    float crossStreet=min(abs(p.y+14.),abs(p.y+37.));
    main=min(main,crossStreet+max(0.,abs(p.x)-49.));
    float t=1.-smoothstep(2.1,4.4,main+random*1.9);
    float grooves=1.-smoothstep(0.07,0.34,abs(main-1.11));
    return (t*0.64+grooves*0.31)*(1.-smoothstep(51.,76.,abs(p.y+2.)));
}

void main(){
    vec3 n=normalize(normal);
    // The safe house display uses the workstation's local coordinates.
    if(surface==26){
        vec2 uv=vec2((local.x-1.12)/.9,(1.574-local.y)/.49)+.5;
        vec3 panel=texture(uplink,uv).rgb;
        float x=clamp((time-5.22)/1.44,0.,1.1);
        float scan=1.-smoothstep(.0,.018,abs(x-uv.x));
        float updated=smoothstep(-.05,.05,x-uv.x);
        vec3 waiting=vec3(1.,.32,.08)*panel.g;
        if(uv.y>.85)waiting=vec3(.035,.1,.132);
        if(uv.y<.103)waiting=panel;
        panel=mix(waiting,panel,updated)+scan*vec3(.11,.38,.31);
        panel*=.975+.025*sin(uv.y*743.);
        outPixel=vec4(finish(panel),1.);
        return;
    }
    vec3 albedo=color;
    vec3 offset=position-eye;
    float range=max(0.0001,length(offset));
    vec3 ray=offset/range;
    bool hand=weaponView!=0;
    float visibility=1.;
    float ao=extra.x;
    float metallic=0.;
    float gloss=0.04;
    float emissive=0.;
    vec2 plane=vec2(position.x+position.z*0.29+position.y*0.33,position.z+position.y*0.88);
    vec3 fine=texture(fields,plane*(hand?3.5:0.31)).rgb;
    float broad=texture(fields,plane*0.013).r;
    float mid=texture(fields,plane*0.071).g;
    float rough=fine.b-0.5;
    if(surface==20){
        vec2 xz=position.xz;
        vec3 fleck=texture(fields,xz*0.058+vec2(broad)*0.03).rgb;
        float trail=road(xz,fleck.g-0.56);
        float base=(1.-smoothstep(58.,77.,abs(xz.x)))*(1.-smoothstep(-4.,11.,xz.y));
        if(sector>=12.)base=0.;
        float scree=smoothstep(.31,.56,0.55*(1.-n.y)+fleck.g*0.48+broad*0.19+fine.b*0.07);
        float low=1.-smoothstep(-0.30,1.42,position.y);
        float dirt=s(trail + base*(0.12+0.62*scree) + low);
        float compacted=.92+fleck.r*.14+fine.b*.07-.105;
        vec3 stony=mix(vec3(.31,.31,.29),vec3(.56,.545,.51),fine.g);
        float cuts=smoothstep(.36,.58,(1.-n.y)*1.28+mid*.38+fine.b*.059);
        albedo=mix(SNOW*compacted,stony,s(dirt+cuts*0.74));
        albedo*=.9+.08*fine.b+.115*broad;
        float packed=texture(fields,xz*vec2(.085,.29)+fleck.rr*.073).r;
        n=perturb(position,n,fine.g+fine.b*.15+packed*2.7,.0079);
        gloss=0.10;
    } else if(surface==11 || surface==7){
        bool far=surface==11;
        vec2 stoneUV=vec2(plane.x+position.y*0.19,plane.y+position.y*0.67);
        vec3 detail=texture(fields,stoneUV*(far?0.012:0.107)).rgb;
        float vein=texture(fields,stoneUV*(far?0.048:0.63)).g;
        float horizontal=smoothstep(.45,.88,n.y+detail.g*.61+vein*.32-(far?.716:.48));
        float ice=far?smoothstep(32.,113.,position.y)*.42:0.0;
        float snow=s(horizontal+ice*smoothstep(.2,.72,detail.g));
        vec3 stone=albedo*(0.26+vein*.51+detail.g*.45);
        albedo=mix(stone,SNOW*(.89+0.11*detail.r),snow);
        n=perturb(position,n,detail.g*0.7+vein*0.51,far?1.84:.054);
        gloss=0.11;
    } else if(surface==25){
        vec2 st=vec2(plane.x*.038+plane.y*.008,position.y*.127+.014*plane.x);
        vec3 rock=texture(fields,st+vec2(fine.g*.024,broad*.071)).rgb;
        float strata=texture(fields,st*vec2(.8,2.1)+rock.gr*.09).r;
        float snow=smoothstep(.22,.91,n.y+rock.g*.94+strata*.47-.63);
        albedo=mix(color*(.24+.49*rock.g+.66*strata+.23*fine.b),SNOW*(.74+.28*rock.g),snow);
        n=perturb(position,n,rock.g*.92+strata*.7,.91);
        gloss=.024;
    } else if(surface==24){
        float vein=texture(fields,position.xy*vec2(.047,.009)+fine.rr*.022).g;
        float cap=smoothstep(.22,.82,n.y+(vein-.41)*.88);
        float tide=smoothstep(-.4,4.2,position.y);
        vec3 ice=mix(vec3(.134,.33,.406),vec3(.75,.85,.87),s(vein*.78+broad*.48));
        albedo=mix(ice*(.55+.18*vein+.28*tide),SNOW,cap);
        n=perturb(position,n,fine.g*.28+vein,.34);
        gloss=.21;
    } else if(surface==2){
        albedo*=0.89+fine.b*0.14;
        n=perturb(position,n,fine.g,.009);
        gloss=0.08;
    } else if(surface==17){
        emissive=heat<.21?.19:1.55+.12*sin(time*6.);
    } else if(surface==3 || surface==13){
        emissive=(surface==3?1.13:(sin(time*4.0)>-.4?1.4:0.48));
    } else if(surface==4){
        albedo+=vec3(.095,.12,.17)*s(reflect(ray,n).y+.45);
        metallic=0.63;
        gloss=0.82;
    } else if(surface==6){
        albedo*=0.78+0.35*mid+0.35*rough;
        n=perturb(position,n,fine.r,.032);
    } else if(surface==9){
        // Coated convex glass. Distort an analytic sky reflection with
        // the eye position and use local coordinates on the front element.
        vec2 st=(local.xy-vec2(0.,.109))/(local.z>0.?.033:.039);
        float rad=length(st);
        vec2 uv=st*.51+ray.xy*.24;
        float peak=uv.y+.07+.067*sin(uv.x*21.)+.028*sin(uv.x*44.);
        float ridge=smoothstep(-.025,.016,peak);
        vec3 reflection=mix(vec3(.026,.078,.09),vec3(.132,.34,.39),ridge);
        reflection+=vec3(.09,.3,.28)*exp(-9.*abs(peak));
        float arc=exp(-92.*abs(length(uv+vec2(.09,.26))-.54));
        reflection+=vec3(.38,.67,.71)*arc;
        reflection+=vec3(.93,.57,.17)*exp(-12.*length(uv-vec2(.1,.218)));
        reflection+=vec3(.09,.13,.27)*pow(s(rad),3.);
        albedo=reflection*(1.-smoothstep(.59,1.08,rad)*.86);
        emissive=1.0;
    } else if(surface==21){
        float rings=texture(fields,local.xy*vec2(.132,1.34)).r;
        albedo*=.77+.3*rings+.21*rough;
        n=perturb(position,n,fine.g+.25*rings,.008);
        gloss=.115;
    } else if(surface==22){
        vec3 lamp=vec3(1.13,2.38,-1.15);
        float warmth=.95+.26*dot(n,normalize(lamp-position));
        emissive=(.79+.41*ao)*warmth+.18;
        if(color.g>.78)emissive=1.36;
        albedo*=.86+fine.g*.29;
    } else if(surface==10){
        vec2 weave=vec2(local.x+.6*local.y,local.z+.51*local.y);
        vec3 fabric=texture(fields,weave*1.52).rgb;
        albedo*=0.72+0.48*fabric.g+0.14*rough;
        if(hand && color.r>0.42) {
            float mask=texture(fields,floor(weave*254.)/134.).r;
            albedo*=mix(.37,1.02,smoothstep(.37,.4,mask+rough*.04));
        }
        gloss=0.025;
    } else {
        metallic=surface==1||surface==5||surface==16?.78:.09;
        gloss=mix(.054,.27,metallic);
        if(surface==14) albedo=mix(color,vec3(.08,.095,.105),step(0.48,fract((local.x+local.z-local.y*0.72)*2.1)));
        float panel=0.;
        if(surface==5){
            float ribs=fract((local.x+local.z)*2.75);
            panel=smoothstep(0.3,0.43,ribs)*(1.-smoothstep(0.54,0.73,ribs));
            panel*=1.-smoothstep(.0,.23,fwidth(ribs));
        }
        float scratch=smoothstep(.702,.85,fine.g+rough*.21);
        if(hand) {
            vec2 uv=vec2(local.z+local.x*.47,local.y+local.x*.73);
            vec3 wear=texture(fields,uv*vec2(4.,13.4)).rgb;
            float chipped=smoothstep(.79,.963,wear.g+wear.b*.29+.06*rough);
            albedo=mix(albedo,vec3(.65,.665,.672),chipped*.26*metallic);
            albedo*=.86+wear.b*.26;
        }
        albedo=albedo*(.86+.15*fine.g+rough*.09+.06*mid+panel*.11)+scratch*.049;
        if(!hand && surface!=14 && heat<.5) {
            float snow=smoothstep(.79,1.09,n.y+(fine.r-.5)*.51);
            albedo=mix(albedo,SNOW,snow*.62);
        }
        n=perturb(position,n,fine.g+0.35*rough,hand?.00013:.0034);
    }
    if(!hand && surface!=11) visibility=lightVisibility(n);
    vec3 l=hand?normalize(vec3(-.51,.92,.35)):sun;
    float diffuse=max(0.,dot(n,l));
    float hemi=n.y*0.42+0.55;
    float rim=pow(s(1.-abs(dot(-ray,n))),3.);
    vec3 halfway=normalize(l-ray);
    float shine=pow(s(dot(halfway,n)),mix(24.,85.,metallic))*gloss;
    float spec=pow(s(dot(halfway,n)),255.)*metallic*.46;
    vec3 lit;
    if(hand) {
        vec3 key=mix(vec3(0.98,1.0,1.04),sunlight,0.22);
        float upper=s(reflect(ray,n).y);
        lit=albedo*(.43+.51*hemi)*vec3(.85,.96,1.04)*ao;
        lit+=key*(albedo*(diffuse*.56)+shine*.92+spec*.7);
        lit+=vec3(.61,.72,.84)*metallic*(.32*rim+.37*upper*upper)*ao;
        lit*=1.-night*.32;
    } else {
        vec3 shade=mix(vec3(.32,.33,.346),vec3(.57,.674,.78),hemi)*(1.-night*.53);
        vec3 ambient=shade*ao;
        lit=albedo*ambient;
        lit+=sunlight*(albedo*diffuse*.92+shine+spec)*visibility*mix(.44,1.,ao);
        lit+=sky*rim*metallic*.36*ao;
        if(surface==3 || surface==13) lit+=color*0.35;
    }
    if(emissive>0.) lit=mix(lit,albedo*emissive,0.96);
    if(surface==20 && gridTime>0. && gridTime<8.) {
        float arrival=.19+length(position.xz-vec2(0.,-34.))*.045;
        float charge=1.-smoothstep(.0,.13,abs(arrival-gridTime));
        lit+=charge*vec3(.04,.31,.26)*(.24+.76*mid);
    }
    if(sector>=12. && sector<=15. && !hand && surface!=11){
        // Warm work lights above both lanes and cyan light on the wall
        // controls. The light mask follows the actual building footprint.
        vec3 p=position-hallPos;
        if(hallSize.x>0. && abs(p.x)<hallSize.x+1. && abs(p.z)<hallSize.z+1. &&
            p.y<hallSize.y && p.y>-.45){
            vec3 q=abs(p)-vec3(3.06,hallSize.y-.47,3.94);
            q.y*=.63;
            float pool=1.36/(1.+dot(q,q)*.147);
            vec3 cabinet=abs(p)-vec3(hallSize.x-1.83,2.50,hallSize.z-.94);
            float lamp=1.88/(1.+dot(cabinet,cabinet));
            float edge=min(hallSize.x-abs(p.x),hallSize.z-abs(p.z));
            vec3 work=hallSize.y>7.?vec3(.60,.88,1.):vec3(1.,.693,.37);
            lit+=albedo*(work*pool+vec3(.14,.72,1.)*lamp)*(.55+.45*ao)*smoothstep(-.4,.74,edge);
        }
        // The hazard radius and the lethal cold shoreline match hazards()
        // in Blood. Make both legible through the scope and on foot.
        if(sector==13. && coolant.y>0. && position.y<coolant.y+1.35){
            vec3 delta=position-coolant;
            float d=length(delta.xz);
            float wet=1.-smoothstep(42.32,43.,d);
            float wave=.5+.5*sin(.41*d+mid*3.1-time*1.12);
            float streak=1.-smoothstep(.0,.19,abs(sin(d*1.11-time*1.37+3.*mid)));
            float flow=wet*(1.-smoothstep(.04,1.33,delta.y));
            lit=mix(lit,vec3(.034,.32,.41)*(.68+.33*wave)+vec3(.07,.31,.4)*streak,flow*.77);
            lit+=wet*vec3(.08,.69,.78)*smoothstep(41.8,42.59,d)*.51;
        }
        if(sector==14. && surface==20 && position.x< -235. && position.y<1.12){
            float wet=smoothstep(235.,236.6,-position.x)*(1.-smoothstep(.87,1.12,position.y));
            float water=.5+.5*sin(position.z*1.14-time*1.46+mid*6.);
            vec3 brash=mix(vec3(.12,.38,.50),vec3(.57,.84,.91),.49*broad+water*.24);
            lit=mix(lit,brash,wet*.86);
        }
    }
    if(sector==16. && !hand && surface!=11 && surface!=22) {
        vec3 win=position-vec3(1.11,1.84,.39);
        vec3 light=position-vec3(-2.44,2.35,.86);
        vec3 fence=position-vec3(position.x>-.95?.185:-3.445,1.29,5.2);
        // Amber pools on the snow with the shadows of the window muntins.
        float glass=2.2/(1.+dot(win*vec3(.69,1.,.51),win));
        float lantern=1.58/(1.+dot(light,light));
        float shade=smoothstep(.03,.20,abs(abs(win.x)-.934-.14*win.z));
        glass*=.58+.42*shade;
        float garden=1.03/(1.+dot(fence,fence));
        vec3 bounce=vec3(1.,.555,.231);
        lit+=bounce*albedo*(glass+lantern+garden)*(.41+.59*ao);
        if(surface==21)lit+=albedo*(.113+.14*max(0.,n.z));
    }
    if(!hand) {
        lit=mist(ray,range,position,lit);
        if(surface==11) lit=mix(lit,mix(air,horizon,.27),.37*exp(-max(0.,position.y)*.021));
    }
    if(thermal>0.5 && !hand) {
        float cold=dot(lit,vec3(.16,.27,.12))*.65 + 0.056;
        float hot=heat*(.79+.2*diffuse)*ao;
        if(emissive>0.) hot=max(hot,.52);
        lit=mix(vec3(cold*.75,cold,cold*1.07),vec3(1.,.96,.79),s(hot*1.18));
        lit+=grain(gl_FragCoord.xy+time)*.052;
    }
    outPixel=vec4(finish(lit),1.);
}
