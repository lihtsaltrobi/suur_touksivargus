// B1243: dirt at the foot of walls and street things: rain splashes and road spray leave a darker, brownish grey band
// where a wall meets the ground, highest next to a road and on old, Soviet and industrial houses, faint on a new glass
// office. Pure: grime.js puts the same numbers into the shared materials' shaders, the builders give each wall its
// base height and strength.

// How dirty each kind of wall gets, 0..1 (before the road): the housing types (housing-rules.js) and the general looks
// (facades.js architecture styles).
export const TYPE_GRIME={panel9:.85,khrushchovka:.85,farmbuilding:.95,tallinnamaja:.7,woodhouse:.55,functionalist:.65,newbuild:.22,teach:.5,bigshop:.45,
  taluhoone:.5,laudmaja:.5,palkmaja:.4,krohveramu:.55,silikaatmaja:.55,alevimaja:.65,kortermaja:.75,krohvmaja:.75,paneelmaja:.8,laudkuur:.5,kivikuur:.75,laut:.85,kuun:.55,hall:.6} // B2262
// Styles of the shared atlas: 0 brick, 1-3 plaster, 4 office and glass, 5/13 concrete blocks, 8/9 wood, 10/11 old
// town plaster, 12 industrial, 16 church stone.
export const STYLE_GRIME={0:.65,1:.6,2:.6,3:.6,4:.22,5:.8,8:.55,9:.55,10:.75,11:.75,12:.95,13:.8,16:.6}
export const OLD_TOWN={house:.75,fort:.9} // oldtown.js: the merchants' houses and the town wall
export const THINGS=.55 // posts, shelters, kiosks, fences, bins: the batched street things of a tile
export const TOWNHOUSE={glass:.22,other:.62} // townhouse.js, by the wall's material

// The share of the dirt a wall keeps d metres from the nearest street's edge: all of it at the kerb, about half far
// from any road.
export const ROAD={near:3,far:30,least:.6}
export function roadFactor(d){
  if(!(d<Infinity))return ROAD.least
  const t=Math.min(1,Math.max(0,(d-ROAD.near)/(ROAD.far-ROAD.near)))
  return 1-(1-ROAD.least)*t*t*(3-2*t)
}
// A wall's strength: its kind's dirt times the road's share. kind: {type} of a housing type or {style} of the general
// look; road: metres to the nearest street.
export function strength({type,style}={},road=Infinity){
  const base=TYPE_GRIME[type]??STYLE_GRIME[style]??.6
  return Math.round(base*roadFactor(road)*1000)/1000
}

// The band's height in metres for a strength: 0.4 m on a clean wall up to 1.2 m on the dirtiest by a road.
export const BAND={low:.4,span:.8}
export const band=k=>BAND.low+BAND.span*Math.min(1,Math.max(0,k))
// The top edge wanders with a noise n (0..1) between EDGE.low and EDGE.low+EDGE.span of the band; the dirt is darkest
// at the ground and gone at the edge. DARK is how far the strongest wall darkens towards TINT.
export const EDGE={low:.7,span:.6,foot:.35}
export const DARK=.8
export const TINT=[.55,.5,.42]
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// The share of TINT at rise metres above the wall's foot (the GLSL in grime.js computes the same).
export function fade(rise,k,n=.5){
  if(!(k>0))return 0
  const top=band(k)*(EDGE.low+EDGE.span*n),a=1-smooth(top*EDGE.foot,top,rise)
  return k*DARK*a
}
// The colour a wall of colour rgb gets rise metres up.
export function dirty(rgb,rise,k,n=.5){
  const a=fade(rise,k,n)
  return rgb.map((c,i)=>c*(1-a+a*TINT[i]))
}

// In winter a drift of snow hides the lowest part of the band: SNOW.low..SNOW.low+SNOW.span metres high.
export const SNOW={low:.16,span:.22,cover:.8}

// A distance function remembered for cells of size metres, so a tile asks the streets once per cell, not per wall.
export function cached(fn,size=6){
  const memo=new Map()
  return (x,z)=>{
    const i=Math.round(x/size),j=Math.round(z/size),key=i*100003+j
    let d=memo.get(key)
    if(d===undefined){d=fn(i*size,j*size);memo.set(key,d)}
    return d
  }
}

const f=v=>(+v).toFixed(3)
// The shader's own copy of band and fade.
export const glsl=`
float grimeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 m=mod(vec4(i,i+1.),1024.);
  vec4 h=fract(sin(m.xzxz*127.1+m.yyww*311.7)*43758.5);h.xy=mix(h.xy,h.zw,f.y);return mix(h.x,h.y,f.x);}
float grimeFade(float rise,float k,float n){
  float top=(${f(BAND.low)}+${f(BAND.span)}*clamp(k,0.,1.))*(${f(EDGE.low)}+${f(EDGE.span)}*n),a=1.-smoothstep(top*${f(EDGE.foot)},top,rise);
  return k*${f(DARK)}*a;
}
const vec3 grimeTint=vec3(${TINT.map(f).join(',')});`
