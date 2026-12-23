// B1264: rings and wakes on the water. What falls, swims, rows or lands in it sends out a ring: a short packet of waves
// that runs outwards at SPEED, spreads and dies away. RINGS of them at once, the oldest gives way. What moves faster than
// its rings (a boat, a quick swimmer) draws a wake: the two arms of a V behind it. In the rain every patch of the water
// has its own small rings. All of it is slopes added to the waves' own in the water's shader (sea.js) and the puddles'
// (puddle.js), so rings, waves and wind overlap by themselves and nothing shows where there is no water. The rings are
// a few numbers in uniforms: no texture is drawn or sent. Pure; water-rings.js finds what makes them.
export const RINGS=8,WAKES=3
// The waves in a ring: how fast it runs (m/s), one wave's length (m), how wide the packet is at first and how it widens
// (m, m/s), after how many seconds a third is left, and how steep a ring of strength 1 is.
export const RING={speed:1.15,wave:.8,wide:.6,grows:.16,fades:2.6,steep:1.15,life:9}
// A wake: how far it opens (sideways per metre behind: a ship's 19.5 degrees), its waves' length per (m/s) of speed, how
// many seconds of way it reaches back, and how steep it is at full speed (m/s).
export const WAKE={open:.354,wave:.16,least:.7,back:4.2,steep:1.1,full:9}
// Rain: rings a square metre at once, their reach (m) and life (s), how steep, seen this near (m).
export const RAIN={cell:.42,reach:.17,life:.75,steep:.55,near:26}
// The clock of the water wraps at PERIOD seconds (sea.js tide).
export const PERIOD=4096

const F=v=>Number.isInteger(v)?v+'.':String(v)
export const ageOf=(now,born)=>((now-born)%PERIOD+PERIOD)%PERIOD
// The slope of a ring outwards at distance d (m) from its middle, age seconds old.
export function slope(d,age,strength=1){
  if(age<0||age>RING.life)return 0
  const off=d-RING.speed*age,w=RING.wide+RING.grows*age
  return strength*RING.steep*Math.exp(-age/RING.fades)/Math.sqrt(1+d)*Math.exp(-off*off/(w*w))*Math.sin(off*2*Math.PI/RING.wave)
}
// Its steepest anywhere at that age.
export function steepest(age,strength=1){let m=0;for(let d=0;d<14;d+=.02)m=Math.max(m,Math.abs(slope(d,age,strength)));return m}
// The rings: which slot a new one takes (a free or dead one, else the oldest).
export function slotFor(rings,now){
  let best=0,oldest=-1
  for(let i=0;i<RINGS;i++){
    const s=rings[i*4+3],age=s>0?ageOf(now,rings[i*4+2]):Infinity
    if(age>RING.life)return i
    if(age>oldest){oldest=age;best=i}
  }
  return best
}
// Seconds between the rings of a swimmer going at v m/s: treading water a slow one, faster with each stroke.
export const beat=v=>v>.3?.55:1.6
export const strengthOf=v=>Math.min(1,.28+.12*v)
// The shaders' uniforms (water-rings.js writes them): x, z, born, strength of each ring; x, z of the bow and the way's
// metres a second of each wake; how many of each; how hard it rains.
export const ringUniforms={waterRings:{value:new Float32Array(RINGS*4)},waterWakes:{value:new Float32Array(WAKES*4)},ringCount:{value:0},wakeCount:{value:0},waterRain:{value:0}}
export const shader=`uniform vec4 waterRings[${RINGS}];
uniform vec4 waterWakes[${WAKES}];
uniform float ringCount;
uniform float wakeCount;
// The foam of the wakes at the point ringSlope was last asked for.
float ringFoam=0.;
vec2 ringSlope(vec2 p,float t){
  vec2 s=vec2(0.);
  for(int i=0;i<${RINGS};i++){
    if(float(i)>=ringCount)break;
    vec4 R=waterRings[i];
    float age=mod(t-R.z+${F(PERIOD)},${F(PERIOD)});
    if(R.w<=0.||age>${F(RING.life)})continue;
    vec2 q=p-R.xy;
    float d=length(q),off=d-${F(RING.speed)}*age,w=${F(RING.wide)}+${F(RING.grows)}*age;
    if(abs(off)>3.*w)continue;
    s+=q/max(d,.05)*R.w*${F(RING.steep)}*exp(-age/${F(RING.fades)}-off*off/(w*w))/sqrt(1.+d)*sin(off*${F(+(2*Math.PI/RING.wave).toFixed(4))});
  }
  for(int i=0;i<${WAKES};i++){
    if(float(i)>=wakeCount)break;
    vec4 W=waterWakes[i];
    float v=length(W.zw);
    vec2 way=W.zw/max(v,.01),q=p-W.xy;
    float back=-dot(q,way),side=dot(q,vec2(-way.y,way.x)),tail=v*${F(WAKE.back)};
    if(back<0.||back>tail)continue;
    float off=abs(side)-back*${F(WAKE.open)},w=.35+back*.05,wave=${F(WAKE.least)}+${F(WAKE.wave)}*v;
    float k=min(1.,v/${F(WAKE.full)})*${F(WAKE.steep)}*(1.-back/tail)*smoothstep(0.,1.5,back);
    // The arms, and between them the churned water behind the stern.
    s+=vec2(-way.y,way.x)*sign(side)*k*exp(-off*off/(w*w))*sin(off*6.2832/wave);
    if(off<0.)s+=way*k*.35*sin(back*6.2832/(wave*1.6))*(1.-smoothstep(-w,0.,off));
    // White along the arms' crests and, longer, where the stern churned the water.
    float churn=(1.-smoothstep(.45,1.,abs(side)/(.5+.09*v+back*.035)))*exp(-back/(1.5+v*1.1));
    ringFoam=max(ringFoam,min(1.,v/${F(WAKE.full)})*(1.-back/tail)*smoothstep(.4,5.,back)*max(churn*.8,.7*exp(-off*off/(w*w*.35))*exp(-back/(v*1.4))));
  }
  return s;
}
vec2 rainCell(vec2 p,float t,float amount){
  vec2 c=floor(p/${F(RAIN.cell)});
  float a=fract(sin(dot(mod(c,289.),vec2(12.9898,78.233)))*43758.5453),turn=t/${F(RAIN.life)}+a,n=floor(turn),age=turn-n;
  vec2 h=fract(sin(vec2(a*91.7+mod(n,97.)*3.17,a*47.3+mod(n,89.)*5.71))*43758.5453);
  if(h.x*h.y>amount)return vec2(0.);
  vec2 q=p-(c+.25+.5*h)*${F(RAIN.cell)};
  float d=length(q),off=(d-${F(RAIN.reach)}*age)/.022;
  return q/max(d,.01)*exp(-off*off*.5)*(1.-age)*${F(RAIN.steep)}*sign(-off+.2)*smoothstep(${F(RAIN.cell/2)},${F(+(RAIN.cell*.36).toFixed(3))},d);
}
// amount 0..1: how hard it rains.
vec2 rainSlope(vec2 p,float t,float amount){
  return rainCell(p,t,amount)+rainCell(mat2(.8,-.6,.6,.8)*p+17.3,t+.37,amount)*mat2(.8,-.6,.6,.8);
}
`
