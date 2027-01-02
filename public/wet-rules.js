// B1244: rain wets the streets themselves. The carriageway, pavements, kerbs, cobbles, roofs and the splash zone at the
// foot of walls go darker and glossier while it rains and dry again after it, the high and sunlit spots first and the
// gutters and the shade last. How wet the city is comes from the shared weather (grip-rules.js wetness, 0..1), so every
// player sees the same streets. Pure: wet.js puts the same numbers into the shared materials' shaders, puddle.js feeds
// the weather to them and the lamp pools (night.js, lamps.js) shine brighter on wet asphalt.

// What each group of surfaces does when soaked: how much of its colour it loses (dark), the roughness it falls to
// (rough; a dry road is 1) and how much of the sky it mirrors at a grazing angle (sheen).
export const LOOK={
  road:{dark:.5,rough:.2,sheen:.2}, // asphalt carriageways, markings and cycle paths
  walk:{dark:.4,rough:.38,sheen:.12}, // pavements, kerbs, cobbles and pavers
  roof:{dark:.34,rough:.32,sheen:.12},
  wall:{dark:.38,rough:.6,sheen:.04} // only the splash zone (SPLASH)
}
export const GROUPS=Object.keys(LOOK)
// A spot dries once the city's wetness has fallen below SPREAD × its spot value (0 the last to dry, 1 the first); over
// SOFT more it goes from dry to soaked, so in full rain (wetness 1) every spot is soaked.
export const SPREAD=.6,SOFT=.4
// B2432: how wet the streets and roofs look, 0..1, from the shared weather of the last minutes (forecast(seconds, season)): they darken drop by drop as the
// rain sets in (WETS seconds of heavy rain) and dry for DRIES seconds, longer under clouds, ahead of the puddles (puddle-rules.js dry). Tyres have their grip back sooner
// (grip-rules.js wetness). The steps lie on fixed seconds of the clock and the last is a part of one, so it never jumps. In winter the salted streets stay damp.
export const WETS=28,DRIES=240,DAMP=.3
export function soak(seconds,season,forecast,step=6){
  let w=0
  for(let t=Math.floor(seconds/step)*step-Math.ceil(DRIES*1.7/step)*step;t<seconds;t+=step){
    const f=forecast(Math.max(0,t),season),dt=Math.min(step,seconds-t),rain=clamp(f.rain/.42)
    w=rain>.06?Math.max(w-dt/DRIES,Math.min(Math.max(w,rain),w+rain*dt/WETS)):Math.max(0,w-dt/DRIES*(1-.35*clamp(f.cloud||0)))
  }
  return season==='winter'?DAMP+(1-DAMP)*w:w
}
// What makes a spot dry early: its height in the ground's small hills and hollows (a world-placed noise), the sun on
// it. A gutter by the kerb is the last to dry, whatever else.
export const HIGH=.62,SUN=.38
// The noise of the high and low spots: three octaves, metres⁻¹, turned against each other so nothing repeats.
export const NOISE=[.045,.17,.53]
// The splash zone at a wall's foot: soaked to SPLASH.low metres, dry from SPLASH.high, its top edge wandering.
export const SPLASH={low:.45,high:.95,wander:.25}
// Gloss and the sun's sharp highlight fade out between FADE.near and FADE.far metres from the camera, where a glossy
// road would only shimmer; the darkening and the sky's soft sheen stay.
export const FADE={near:45,far:160}
// Loose ground (gravel, dirt, grass tracks) darkens but hardly shines.
export const LOOSE=.2
// B1742: the sun's own highlight on a soaked surface is as narrow and bright as on glass. By night the same light is the
// moon (light-rules.js), faint, and nobody sees a moon: its highlight still burnt a white patch into the road by the
// player's feet, cut off straight by shadows and by the road's flat triangles. So from dusk on a wet surface stays at
// least this rough to the lights (the sky it mirrors stays sharp, wet.js), which spreads that highlight to nothing; all of it from half daylight down (day 1 noon, 0 night).
export const MOON=.6
// B1206: an overcast sky (grey, 0-1: sky-rules.js overcastAt) spreads the sun's highlight too, wholly: the ground is as
// rough to it as when dry. A low sun behind the clouds is many times the moon, and at MOON it still lay on the road.
export const calm=(day,grey=0)=>Math.max(MOON*smooth(0,.5,1-clamp(day)),clamp(1.15*clamp(grey)))

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// How early a spot dries, 0..1: high a 0..1 height from the noise, sun 0..1 how sunlit it is now (the daylight on it
// times its shadow), gutter 0..1 how much of it lies in the gutter.
export const spot=(high,sun=0,gutter=0)=>clamp(HIGH*clamp(high)+SUN*clamp(sun))*(1-clamp(gutter))
// How wet a spot is, 0..1, when the city's wetness is w.
export const local=(w,s)=>smooth(SPREAD*clamp(s),SPREAD*clamp(s)+SOFT,clamp(w))
// The share of the wet gloss left d metres from the camera.
export const glossFade=d=>1-smooth(FADE.near,FADE.far,d)
// How much of a wall's height h (metres over its foot) lies in the splash zone; n 0..1 wanders its top edge.
export const splash=(h,n=.5)=>h<0?0:1-smooth(SPLASH.low,SPLASH.high+SPLASH.wander*(n-.5)*2,h)

// B891: what the season lets show, for each group: dark (the darkening) and gloss (the lower roughness and the sheen).
// Winter keeps its snow and slush (winter.js) as they are: snow does not go dark, and only the carriageway's slush,
// which is wet already, shines. The salted streets stay damp all winter (grip-rules.js damp), so the gloss is milder.
export function gates(season){
  const all={road:1,walk:1,roof:1,wall:1}
  if(season!=='winter')return {dark:{...all},gloss:{...all}}
  return {dark:{road:0,walk:0,roof:0,wall:0},gloss:{road:.6,walk:0,roof:0,wall:0}}
}
// What a soaked share wet of a surface of group does to it: the factor on its colour, its roughness (from r, the dry
// one) and the share of the sky it mirrors, d metres from the camera.
export function look(group,wet,{season='spring',r=1,d=0,loose=false}={}){
  const k=LOOK[group],g=gates(season),shine=g.gloss[group]*(loose?LOOSE:1)*clamp(wet)
  return {
    colour:1-k.dark*g.dark[group]*clamp(wet),
    rough:r+(Math.min(r,k.rough)-r)*shine*glossFade(d),
    sheen:k.sheen*shine
  }
}
// The street lamps' and headlights' pools of light on a wet road: dimmer, and a lamp's drawn out towards the viewer
// as its reflection is (stretch along the line to the camera, shift metres towards it). B1641: milder (was boost .9,
// stretch 1.4, shift 3): since B1262 the wet road has the lamps' own streaks (wet-reflect.js), and the pool drawn out
// on top of them, 2.4 times as long and twice as bright, washed the whole street in a warm smear in the rain.
// B2447 (rob, 2.01.2027: the dimmer one is the better): a wet road mirrors the lit street already, and the pool multiplies what is there: with a boost on top
// of that it burnt yellow under the headlights. Now the wet takes up to `dim` of the pool instead of adding to it.
export const POOL={dim:.5,stretch:.5,shift:1.5}
// B1716: in the deep night (deep 0-1, light-rules.js) the pools are strong and wide already and the wet road has its
// streaks, so they stay nearly as on a dry one; brighter still, the lawns by the kerb went mustard yellow.
export const pool=(wet,deep=0,w=wet*(1-.9*deep))=>({boost:1-POOL.dim*clamp(wet),stretch:1+POOL.stretch*clamp(w),shift:POOL.shift*clamp(w)})
// B1982: the same as the street lamps' pools are laid by. Through dusk and dawn, and while the road gets wet or dries, the strength is
// another in every picture, and each pool was laid on the ground anew ten times a second. So while it changes it stays until it is off by
// LAG (some 4 cm at the end of the pool, where it gives no light any more): a pool lies as it did a moment ago. Once it stands still it is the very strength.
export const LAG=1/128
export function drawnOut(){
  let held=-1,damp=-1,last=NaN,past=NaN,out=pool(0)
  return (wet,deep=0)=>{
    const w=clamp(wet*(1-.9*deep)),q=clamp(wet),still=w===last&&q===past;last=w;past=q
    // (How dim it is goes by the wet alone, how long by the night too: B2447. From w alone a wet road in the deep night had its pools at full strength.)
    if((w!==held||q!==damp)&&(still||Math.abs(w-held)>LAG||Math.abs(q-damp)>LAG)){held=w;damp=q;out=pool(wet,deep)}
    return out
  }
}

const f=v=>(+v).toFixed(4)
// The shader's own copy of spot, local, glossFade and splash; wetNoise is the world-placed high/low noise. pix is the
// ground's metres per pixel, which fades out the finest octave before it could flicker. The four corners of a cell go
// through the hash together: a call for each is copied out four times and the driver builds it slower (B1249).
export const glsl=`
float wetValue(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 c=mod(vec4(i,i+1.),289.);const vec2 k=vec2(127.1,311.7);
  c=fract(sin(vec4(dot(c.xy,k),dot(c.zy,k),dot(c.xw,k),dot(c.zw,k)))*43758.5);
  c.xy=mix(c.xz,c.yw,f.x);return mix(c.x,c.y,f.y);}
float wetNoise(vec2 q,float pix){
  float a=wetValue(q*${f(NOISE[0])}+vec2(3.7,11.2)),b=wetValue(mat2(.8,.6,-.6,.8)*q*${f(NOISE[1])}+vec2(17.1,5.3));
  float c=mix(wetValue(mat2(.6,-.8,.8,.6)*q*${f(NOISE[2])}+vec2(41.,29.)),.5,smoothstep(.4,1.6,pix*${f(NOISE[2])}*4.));
  return smoothstep(.22,.78,.4*a+.35*b+.25*c);
}
float wetSpot(float high,float sun,float gutter){return clamp(${f(HIGH)}*clamp(high,0.,1.)+${f(SUN)}*clamp(sun,0.,1.),0.,1.)*(1.-clamp(gutter,0.,1.));}
float wetLocal(float w,float s){float e=${f(SPREAD)}*clamp(s,0.,1.);return smoothstep(e,e+${f(SOFT)},clamp(w,0.,1.));}
float wetGlossFade(float d){return 1.-smoothstep(${f(FADE.near)},${f(FADE.far)},d);}
float wetSplash(float h,float n){return h<0.?0.:1.-smoothstep(${f(SPLASH.low)},${f(SPLASH.high)}+${f(SPLASH.wander)}*(n-.5)*2.,h);}
const vec4 wetDarkK=vec4(${GROUPS.map(g=>f(LOOK[g].dark)).join(',')});
const vec4 wetRoughK=vec4(${GROUPS.map(g=>f(LOOK[g].rough)).join(',')});
const vec4 wetSheenK=vec4(${GROUPS.map(g=>f(LOOK[g].sheen)).join(',')});
const float wetLoose=${f(LOOSE)};`
