// B1256: volumetric fog. Pure, for volfog.js (the pass, the mist's patches) and the tests. The mist (B1255), the rain's
// and the snow's haze and the fog of an overcast evening are not only a colour laid over the picture: they take light.
//  - Round every street lamp and in front of every car's headlights the air glows in mist and rain at night: the light
//    scattered towards the eye from each of the nearest lamps is summed along the view ray up to whatever the ray hits,
//    in closed form (single scattering from a point light: the 1/r² along the ray is a Cauchy curve, its integral an
//    arctangent), shaped by the lamp's own cone with a few samples spread by that same curve, so nothing shimmers.
//  - By day with the sun through mist (tier 0 only) the near shadow map is sampled a few times along the ray: sunlit air
//    glows towards the sun, air in a house's shadow does not, so shafts stand between the houses.
//    B1218: and with the sun low in clear air, weakly: the same march through a thin haze (CLEAR).
//  - The low mist (mist.js) is no longer an even layer: a slowly drifting 3D noise thins and thickens it in patches.
// The rest only when the weather calls for it; on a clear day about noon, or on tier 1, nothing is drawn. Quality tiers: 0 all
// three, 1 the lamps and the patches, from 2 nothing (the plain mist as before).
import {air} from './wind-rules.js'
import {fixed4} from './round.js' // B1982

const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}

// Per tier (quality.js, 0 best): the street lamps and the cars whose light is summed (nearest first), the samples
// along the ray per lamp (its cone), the steps of the sun's march (0: no shafts) and the patches' share of the mist.
export const TIERS=[
  {lamps:8,cars:4,taps:3,steps:12,patches:1},
  {lamps:6,cars:2,taps:3,steps:0,patches:1},
]
export const MAX_LIGHTS=TIERS.reduce((m,t)=>Math.max(m,t.lamps+t.cars),0)
export const planFor=tier=>TIERS[Math.max(0,Math.trunc(tier)||0)]??null

// How hazy the air is, 0..1: the mist (mist-rules.js strength 0..1), the rain and snowfall (weather.js 0..1; snow
// scatters more), and a heavy sky in the evening and at night (cloud 0..1, daylight 0..1). Clear and dry: 0.
export const HAZE={rain:.75,snow:1,overcast:.3}
export function hazeAt({mist=0,rain=0,snow=false,cloud=0,day=1}={}){
  const wet=clamp(rain)*(snow?HAZE.snow:HAZE.rain),dim=1-clamp(day)
  const overcast=HAZE.overcast*smooth(.55,.9,cloud)*smooth(.15,.7,dim)
  return fixed4(clamp(clamp(mist)+wet+overcast))
}
// density: the scattering per metre of the hazy air at haze 1 (the low mist at its base hides about as much, mist-rules.js
// densest .018 per unit strength); below `floor` of haze nothing is drawn at all.
export const MEDIUM={density:.03,floor:.03,sky:220,march:70}
// B1218: the shafts in clear air: density per metre, share of the mist's gain, the sine of the sun's height under which
// they come in and are full (none about noon), and how high the air holds them (it is not a layer on the ground).
export const CLEAR={density:.007,share:.55,from:.6,full:.36,height:30}
export const clearAt=({up=1,day=1,cloud=0}={})=>smooth(CLEAR.from,CLEAR.full,up)*smooth(.2,.6,clamp(day))*(1-smooth(.15,.5,cloud))
// What to draw now. halos: the lamps' gain (the lamps themselves are only lit at night), rays: the sun's (tier 0, by
// day, in the mist, or weakly in clear air with the sun low (up: the sine of its height); under a rain or snow cloud there
// is no sun to make them), clear: how much of them are the clear air's, patches: the mist's noise share,
// density: per metre. Indoors, in a minigame, on a low tier: all 0.
export function amountsAt({mist=0,rain=0,snow=false,cloud=0,day=1,indoors=false,tier=0,up=1}={}){
  const plan=planFor(tier),haze=indoors||!plan?0:hazeAt({mist,rain,snow,cloud,day})
  const on=haze>=MEDIUM.floor?smooth(MEDIUM.floor,MEDIUM.floor*4,haze):0,d=clamp(day)
  const mistRays=plan?.steps&&on?smooth(.1,.5,mist)*smooth(.2,.6,d)*(1-.9*smooth(.2,.7,cloud)):0
  const clear=plan?.steps&&!indoors&&!(rain>.02)?clearAt({up,day:d,cloud})*(1-mistRays):0
  return {haze,density:+Math.max(MEDIUM.density*haze*on,CLEAR.density*clear).toFixed(5),
    halos:+(on*smooth(0,.6,1-d)).toFixed(4),
    rays:fixed4(mistRays+CLEAR.share*clear),clear:fixed4(clear),
    patches:plan?plan.patches*on:0}
}
// The sun's shafts: gain against the sun's light (colour × intensity, linear); white: how far its colour goes to white
// in the droplets (an orange glow over a blue sky turns violet); height: the metres above the mist's base in which they
// thin out to a third (e), so the sky over the roofs stays clear; sky: the share laid
// over the open sky, where it is no shaft but a pale wash over the blue. Only light is added, where the sun reaches
// the air: taking some away from the shaded air crushed the dark walls behind it.
export const RAYS={gain:.027,white:.6,height:12,sky:.35}
// Whether there is anything to draw. The eased amounts only near 0 and never reach it: below `least` they count as 0,
// or the pass would run on, drawing nothing, all through a clear day after a misty dawn.
export const least={density:1e-4,light:2e-3}
export const active=a=>a.density>least.density&&(a.halos>least.light||a.rays>least.light)

// The lights. power: the scattered light's scale against the lamp's colour and level; spill: the share it sends every
// way, the rest in its cone; edge: the cosine of the cone's edge (full from halfway to the axis); range: the metres in
// which its light in the air falls to a third (e), so a lamp lights the mist round it and not the whole street's air
// (no veil, B1436); reach: the metres from the camera within which a light counts at all. CORE: a lamp's own radius in
// metres, where the sum peaks.
// B2410: a beam's core is a lens and not a street lamp's globe; keep: what is left of a low beam over its cut-off.
export const LAMP={power:12,spill:.3,edge:-.25,range:9,reach:90}
export const BEAM={power:7,spill:.05,edge:.9,range:18,reach:70,droop:.1,core:.22,keep:.12,apart:[14,22],single:.35}
export const CORE=.4
// The scattering's forward lean (Henyey-Greenstein g): a lamp's halo is brightest looking into it, the sun's glow
// round the sun. Normalised so an even scatter is 1.
export const PHASE={lamp:.2,sun:.62}
export const phase=(cos,g)=>(1-g*g)/Math.pow(1+g*g-2*g*Math.max(-1,Math.min(1,cos)),1.5)
// The most the lamps may add to a pixel (linear light, each channel softly up to it), so a lamp seen through thick
// mist glows and never burns a disc into the picture.
export const MOST=.42
export const soft=(v,most=MOST)=>most*(1-Math.exp(-Math.max(0,v)/most))

// The nearest n of a list of {d,...} (d: metres from the camera), each with a weight w 0..1 that falls to 0 at the
// (n+1)th one's distance (or reach) so a light that drops out of the n was already dark: nothing pops in or out.
export function pick(list,n,reach){
  const s=list.filter(l=>l.d<reach).sort((a,b)=>a.d-b.d),limit=Math.min(reach,s[n]?.d??reach)
  return s.slice(0,n).map(l=>({...l,w:+smooth(0,.35,(limit-l.d)/Math.max(limit,1)).toFixed(4)})).filter(l=>l.w>0)
}

// The light scattered towards the eye from a point light, along a ray from the camera of `length` metres in unit
// direction dir, the light at L (relative to the camera): ∫ lobe·phase·e^(-σ(t+r)-r/range) / r² dt, r the distance from the
// light. With h the ray's nearest distance to the light (at t0) the plain 1/r² sums to (atan((length-t0)/h) -
// atan(-t0/h))/h; the rest is averaged over `taps` points spread evenly in that angle (where the light is), as the
// shader in volfog.js does. lobe(u): the light's share in the unit direction u from it.
export function scatterFrom(L,dir,length,{taps=3,sigma=0,core=CORE,range=Infinity,g=PHASE.lamp,lobe=()=>1}={}){
  const t0=L[0]*dir[0]+L[1]*dir[1]+L[2]*dir[2],h=Math.sqrt(Math.max(0,L[0]**2+L[1]**2+L[2]**2-t0*t0)+core*core)
  const a=Math.atan(-t0/h),b=Math.atan((length-t0)/h)
  if(!(b>a))return 0
  let sum=0
  for(let k=0;k<taps;k++){
    const t=t0+h*Math.tan(a+(b-a)*(k+.5)/taps),p=[dir[0]*t-L[0],dir[1]*t-L[1],dir[2]*t-L[2]],r=Math.hypot(...p)||1e-6,u=p.map(v=>v/r)
    sum+=lobe(u)*phase(-(u[0]*dir[0]+u[1]*dir[1]+u[2]*dir[2]),g)*Math.exp(-sigma*(t+r)-r/range)
  }
  return (b-a)/h*sum/taps
}
// A light's cone: spill every way and the rest from `edge` to halfway between it and the axis.
export const cone=(cos,{spill,edge})=>spill+(1-spill)*smooth(edge,(edge+1)/2,cos)

// The mist's patches: the 3D noise in metres (across, up), how far the mist goes from even (0 even, 1 from about a
// fifth to twice as thick), how far along the view ray it is looked up (the near part, where the patches show) and how
// fast it drifts with the wind (m/s at no wind and more per unit of G.wind, wind.js), along the one wind (wind-rules.js air).
export const PATCH={across:46,up:11,depth:.8,reach:140,still:.35,wind:1.1,least:.15}
// The mist's density is multiplied by this for a noise value 0..1 (mean .5) and an amount 0..1, as the shader does.
export const patchFactor=(noise,amount)=>Math.max(PATCH.least,1+amount*PATCH.depth*3.2*(noise-.5))
export function drift(at,dt,wind=0){
  const v=(PATCH.still+PATCH.wind*Math.max(0,wind))*Math.max(0,Math.min(dt,.5))
  return [at[0]+air.x*v,at[1]+air.z*v] // B1258: the way the wind blows now (wind-rules.js)
}
// Smoothly towards the wanted value (as mist-rules.js ease), so the weather turning or a tier changing never jumps.
export const ease=(was,want,dt,tau)=>was+(want-was)*(1-Math.exp(-Math.max(0,dt)/tau))

// The shaders. A smooth 3D value noise 0..1 (a hash on the lattice, no texture), the same in the fog chunks and the pass.
// The eight corners in two goes of four (B1249): every lit surface has this twice in its program, and a call for each
// corner was a tenth of the time the driver took to build it.
export const noiseGlsl=`vec4 vfHash( vec4 x, vec4 y, float z ) {
	return fract( x * y * z * ( x + y + z ) );
}
float vfNoise( vec3 x ) {
	vec3 i = floor( x ), f = fract( x ), a = fract( i * 0.3183099 + 0.1 ) * 17.0, b = fract( ( i + 1.0 ) * 0.3183099 + 0.1 ) * 17.0;
	f = f * f * ( 3.0 - 2.0 * f );
	vec4 h = mix( vfHash( vec4( a.x, b.x, a.x, b.x ), vec4( a.yy, b.yy ), a.z ), vfHash( vec4( a.x, b.x, a.x, b.x ), vec4( a.yy, b.yy ), b.z ), f.z );
	h.xy = mix( h.xz, h.yw, f.x );
	return mix( h.x, h.y, f.y );
}`
// Into the fog chunks (volfog.js), after the aerial haze's (its vAerialWay is the world-space way from the eye): the
// mist's density times the patches, looked up halfway and at the end of the ray's near part. mistPatch: amount ×
// PATCH.depth (0: off, the mist as before), 1/across, 1/up, reach; mistDrift: the wind's drift in metres (x, z).
export const patchChunks={
  parsFragment:`
#ifdef USE_FOG
uniform vec4 mistPatch;
uniform vec2 mistDrift;
${noiseGlsl}
float mistPatchAt() {
	if ( mistPatch.x <= 0.0 ) return 1.0;
	float len = length( vAerialWay ), reach = min( len, mistPatch.w );
	vec3 dir = vAerialWay / max( len, 1e-3 ), s = vec3( mistPatch.y, mistPatch.z, mistPatch.y ), o = vec3( mistDrift.x, 0.0, mistDrift.y );
	float n = 0.5 * ( vfNoise( ( cameraPosition + dir * ( reach * 0.45 ) - o ) * s ) + vfNoise( ( cameraPosition + dir * reach - o ) * s ) );
	return max( ${PATCH.least.toFixed(2)}, 1.0 + mistPatch.x * 3.2 * ( n - 0.5 ) );
}
#endif`,
  from:'heightFog.x * vFogDepth * mistMean',
  to:'heightFog.x * vFogDepth * mistMean * mistPatchAt()',
}
export function patchMist(fragment){
  if(!fragment.includes(patchChunks.from))throw Error('volfog: the mist (mist.js) is not in fog_fragment')
  return fragment.replace(patchChunks.from,patchChunks.to)
}

// The pass (volfog.js), at half size: for each pixel the ray from the eye to what the depth shows (the sky: MEDIUM.sky
// metres), the lamps' light scattered along it in closed form (scatterFrom), and on tier 0 the sun's, marched through
// the near shadow map with a fixed 4×4 offset per pixel (never with time, so it does not crawl) that the blur removes.
// Out: the light in linear RGB and the distance along the view (for the depth-aware blur and the last pass).
export const passGlsl=({lights,taps,steps})=>`#define LIGHTS ${lights}
#define TAPS ${taps}
#define STEPS ${steps}
uniform sampler2D depthMap;uniform vec2 clip,full;uniform vec4 proj;uniform mat4 camWorld;
uniform vec4 lightAt[LIGHTS],lightWay[LIGHTS],lightSide[LIGHTS],lightColor[LIGHTS];uniform int lightCount;
uniform vec4 medium;uniform vec4 sunPatch;uniform vec2 sunDrift;
uniform float lamp_g;
#if STEPS>0
uniform mat4 shadowMatrix;uniform sampler2DShadow sunShadow;uniform vec3 sunWay,sunColor;uniform float shadowBias,rayLength,sun_g;uniform vec2 rayLow;
#endif
${noiseGlsl}
float ahead(float d){return clip.x*clip.y/(clip.y-(clip.y-clip.x)*d);}
float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*clamp(c,-1.,1.),1.5);}
const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bayer(ivec2 p){p&=3;return (float(B[p.y*4+p.x])+.5)/16.;}
// lightAt: the position (world) and 1/range; lightWay: the cone's axis and its edge's cosine; lightColor: the colour ×
// level × power × weight and the spill (cone above). B2410: lightSide: from there to the right one of a car's two lamps (0: a lamp by itself) and the
// sine of the way up over which nothing shines. A car is one light in the list and has two cones all the same, each from its
// own glass: close by (BEAM.apart, metres) both are summed, further off the one nearer to the ray, and the other put on top by its distance.
float lampSum(int i,vec3 L,vec3 dir,float len,float sigma,int taps){
  float t0=dot(L,dir),fall=lightAt[i].w;
  float core=lightSide[i].w<5.?${(BEAM.core**2).toFixed(4)}:${(CORE*CORE).toFixed(4)},h=sqrt(max(dot(L,L)-t0*t0,0.)+core),a=atan(-t0/h),b=atan((len-t0)/h);
  if(b<=a)return 0.;
  vec3 axis=lightWay[i].xyz;float edge=lightWay[i].w,spill=lightColor[i].w,sum=0.;
  for(int k=0;k<taps;k++){
    float t=t0+h*tan(a+(b-a)*(float(k)+.5)/float(taps));
    vec3 p=dir*t-L;float r=max(length(p),1e-4);vec3 u=p/r;
    float lobe=spill+(1.-spill)*smoothstep(edge,(edge+1.)*.5,dot(u,axis));
    lobe*=1.-${(1-BEAM.keep).toFixed(2)}*smoothstep(0.,.05,u.y-lightSide[i].w);
    sum+=lobe*hg(-dot(u,dir),lamp_g)*exp(-sigma*(t+r)-r*fall);
  }
  return (b-a)/h*sum/float(taps);
}
vec3 lampLight(int i,vec3 eye,vec3 dir,float len,float sigma){
  vec3 L=lightAt[i].xyz-eye,S=lightSide[i].xyz;float sum=0.;
  if(dot(S,S)<1e-4)sum=lampSum(i,L,dir,len,sigma,lightSide[i].w<5.?TAPS*2:TAPS);
  else{
    vec3 A=L+S,B=L-S;float far=smoothstep(${BEAM.apart[0].toFixed(1)},${BEAM.apart[1].toFixed(1)},length(L));
    if(far<1.)sum=(1.-far)*.5*(lampSum(i,A,dir,len,sigma,TAPS*2)+lampSum(i,B,dir,len,sigma,TAPS*2));
    if(far>0.){
      float ta=dot(A,dir),tb=dot(B,dir),ha=max(dot(A,A)-ta*ta,0.)+${(BEAM.core**2).toFixed(4)},hb=max(dot(B,B)-tb*tb,0.)+${(BEAM.core**2).toFixed(4)};
      sum+=far*(.5+.5*sqrt(min(ha,hb)/max(ha,hb)))*lampSum(i,ha<hb?A:B,dir,len,sigma,TAPS);
    }
  }
  return lightColor[i].rgb*sigma*sum;
}
void main(){
  ivec2 q=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(0),ivec2(full)-1);
  float d=texelFetch(depthMap,q,0).x;
  vec2 n=(vec2(q)+.5)/full*2.-1.;
  vec3 v=vec3((n+proj.zw)/proj.xy,-1.);
  float z=d>=1.?medium.z:ahead(d),len=min(z*length(v),medium.z);
  vec3 dir=normalize(mat3(camWorld)*v),eye=camWorld[3].xyz;
  float sigma=medium.x;vec3 sum=vec3(0.);
  for(int i=0;i<LIGHTS;i++){if(i>=lightCount)break;sum+=lampLight(i,eye,dir,len,sigma);}
  sum=${MOST.toFixed(2)}*(1.-exp(-sum/${MOST.toFixed(2)}));
#if STEPS>0
  if(medium.y>0.){
    float run=min(len,rayLength),dt=run/float(STEPS),j=bayer(ivec2(gl_FragCoord.xy)),lit=0.;
    vec3 s=vec3(sunPatch.y,sunPatch.z,sunPatch.y),o=vec3(sunDrift.x,0.,sunDrift.y);
    for(int k=0;k<STEPS;k++){
      float t=(float(k)+j)*dt;vec3 P=eye+dir*t;
      // Outside the map (and fading out towards its edge) nothing is known: no light.
      vec4 c=shadowMatrix*vec4(P,1.);c.xyz/=c.w;vec2 e=min(c.xy,1.-c.xy);
      float edge=smoothstep(0.,.15,min(e.x,e.y))*step(0.,c.z)*step(c.z,1.);
      if(edge<=0.)continue;
      float m=sunPatch.x>0.?max(${PATCH.least.toFixed(2)},1.+sunPatch.x*3.2*(vfNoise((P-o)*s)-.5)):1.;
      lit+=texture(sunShadow,vec3(c.xy,c.z+shadowBias))*edge*m*exp(-sigma*t-max(P.y-rayLow.x,0.)/rayLow.y);
    }
    sum+=(d>=1.?${RAYS.sky.toFixed(2)}:1.)*medium.y*sunColor*hg(dot(dir,sunWay),sun_g)*sigma*dt*lit;
  }
#endif
  gl_FragColor=vec4(sum,z);
}`

// bloom.js's last pass (after ao.js's glsl, whose depthMap, clip and ahead() it shares): the light to add for a full
// pixel, from the four nearest half-size ones weighted by how near they are and how near in distance (so a lamp's
// glow does not bleed over a house's edge onto the sky or back).
export const joinGlsl=`uniform sampler2D volMap;uniform float volOn;uniform vec2 volSize;
vec3 volAt(vec2 uv){
  if(volOn<.5)return vec3(0.);
  float d=texture2D(depthMap,uv).x,z=d>=1.?${MEDIUM.sky.toFixed(1)}:ahead(d);
  vec2 hp=uv*volSize-.5,f=fract(hp);ivec2 b=ivec2(floor(hp)),m=ivec2(volSize)-1;
  vec3 sum=vec3(0.);float wsum=0.;
  for(int j=0;j<2;j++)for(int i=0;i<2;i++){
    vec4 s=texelFetch(volMap,clamp(b+ivec2(i,j),ivec2(0),m),0);
    float k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*(1e-3+max(0.,1.-abs(s.w-z)/(.08*z+.4)));
    sum+=s.rgb*k;wsum+=k;
  }
  return sum/max(wsum,1e-6);
}
`
