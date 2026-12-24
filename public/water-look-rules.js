// B1265: water with a bottom and a picture in it. At a natural shore the bed shows through the shallows and goes under
// in the water's own colour with the depth; the eye's ray is bent at the surface, so the bed and the foot of a post in
// the water stand nearer the waterline than they are, and sway with the waves, while the post over the water stays
// straight. The surface mirrors the houses of the panorama (mirror-rules.js) and the boats, posts and cars close by
// (street-mirror-rules.js), torn by the waves: the calmer the water the clearer. One shader for the sea and the ponds
// (sea.js), no second pass. Pure: the same numbers in the shader and in JS for the tests.
import {HAZE,thick} from './skyline-rules.js'

export const AIR=1/1.333
// The bed at a natural shore: `foot` metres at the line, falling `fall` a metre and faster further out (`curve`); under
// a quay it lies `quay` metres deep, where nothing of it is seen. show: deeper than this the bed is not worked out.
export const BED={foot:.03,fall:.075,curve:.0045,quay:6,show:4}
// What a metre of the water takes of the light of each colour: a yellowish green is left, as in the Baltic and in a pond.
export const TAKES=[.95,.6,.95]
// A pond is murkier than the bay (times as much is taken) and has mud for sand (its bed's colour times this).
export const POND={murk:2.6,mud:[.42,.42,.34]}
// A lake's or river's own depth map (sea.js depthOf): a point every 3.125 m, as its ground's mesh, full scale `full` metres.
export const DEPTH={size:97,full:5}
// How much a wave's slope sways the picture of the houses and boats, and how much more it blurs it.
export const SWAY={blur:.22,least:.02}
// How far the waves follow the wind (wind-rules.js): a layer running with it `along`, one across it `across`; a flat
// calm keeps `still` of their height, a gust runs over them as a darker, rougher patch.
export const WIND={along:1.15,across:.55,still:.42,full:1.5}

const F=v=>Number.isInteger(v)?v+'.':String(v),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
// The bed's depth (m) d metres out from the shore line; soft 1 a beach, 0 a quay.
export const bedAt=(d,soft=1)=>BED.quay+(Math.min(BED.quay,BED.foot+BED.fall*d+BED.curve*d*d)-BED.quay)*clamp(soft)
// The slope (rise per metre along) of the eye's ray under the surface: down is how steeply it came (sine of its angle).
export function under(down){const across=Math.sqrt(1-down*down)*AIR;return {across,down:Math.sqrt(1-across*across)}}
// The share of each colour of the bed that comes back through depth h seen at that angle.
export const through=(h,down=1)=>{const u=under(down);return TAKES.map(k=>Math.exp(-k*(h+h/u.down)*.5))}
// How far (m) from where a straight look would meet it a point h deep is seen: always nearer the eye's side.
export const shift=(h,down)=>h*Math.sqrt(1-down*down)/down-h*under(down).across/under(down).down
// How high the waves are for the wind's power (0 calm .. 2 storm).
export const height=power=>WIND.still+(1-WIND.still)*Math.min(WIND.full,Math.max(0,power)/.6)
export const encodeDepth=m=>Math.round(255*clamp(m/DEPTH.full))

// B1963: the water far out, for the bay past the waves (sea.js) and the far sea up to the shore (skyline.js): the sky's colour in its
// direction, lifted by the waves nobody tells apart any more, over the dark water. FADE: from where to where the waves give way to it, in
// shares of the fog's beginning. at: world metres, way: from the eye to it. Linear light.
export const FADE=[.55,1.02]
// The far sea lies in a steady haze (skyline-rules.js HAZE). Under the street fog alone the bay came into it between 300 and 330 m, two rows
// of pixels from a boat: a hard line. So the waves take it on by and by from HAZY[0] to HAZY[1] of the fog's beginning, evenly in the
// logarithm of the distance (evenly on the screen, about), less what the fog there does itself. seaHaze: the far sea's share.
// In rain and mist the fog is a gradual one from near on, and does it alone.
export const HAZY=[.3,1.07]
const step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const seaHaze=fogFar=>{const all=thick(fogFar);return all+HAZE.land*(1-all)}
// What the waves' own shader adds, and both together, as shares of the sky's colour, d metres off.
export const ownHaze=(d,near,far)=>step(HAZE.stormFar,HAZE.clearFar,far)*clamp(1-(1-seaHaze(far)*step(Math.log(HAZY[0]),Math.log(HAZY[1]),Math.log(Math.max(d,1)/near)))/Math.max(.02,1-step(near,far,d)))
export const bayHaze=(d,near,far)=>1-(1-ownHaze(d,near,far))*(1-step(near,far,d))
export const hazeShader=`
float seaHaze(float d,float near,float end){
  float clear=smoothstep(${F(HAZE.stormFar)},${F(HAZE.clearFar)},end),all=${F(HAZE.base)}+${F(+(HAZE.wet-HAZE.base).toFixed(4))}*(1.-clear);
  float most=all+${F(HAZE.land)}*(1.-all);
  return clear*clamp(1.-(1.-most*smoothstep(${F(+Math.log(HAZY[0]).toFixed(4))},${F(+Math.log(HAZY[1]).toFixed(4))},log(max(d,1.)/near)))/max(.02,1.-smoothstep(near,end,d)),0.,1.);
}`
export const farShader=`
vec3 farWater(sampler2D waves,vec2 at,vec3 way,float t,float day,float wet){
  vec2 tilt=(texture2D(waves,at/47.-vec2(197.,15.)*(t/4096.)).xy-.5)*.34+(texture2D(waves,mat2(.8,-.6,.6,.8)*at/311.-vec2(31.,3.)*(t/4096.)).xy-.5)*.3;
  vec3 n=normalize(vec3(tilt.x,1.,tilt.y)),r=reflect(way,n);
  float edge=1.-clamp(dot(n,-way),0.,1.),seen=min(.62,.021+.979*edge*edge*edge*edge*edge);
  vec3 sky=vec3(0.);
  #ifdef USE_FOG
    sky=aerialSkyLinear(normalize(vec3(r.x,abs(r.y)+.09,r.z)));
  #endif
  return mix(vec3(.012,.085,.1)*(.025+day*(.98-.43*wet)),sky,seen);
}`
export const shader=`
float waterBed(float d,float soft){return mix(${F(BED.quay)},min(${F(BED.quay)},${F(BED.foot)}+d*(${F(BED.fall)}+${F(BED.curve)}*d)),soft);}
// The bed itself at q (world metres): sand in ripples, darker weed and stones, and by day the sun's bright net on it.
vec3 waterFloor(sampler2D waves,vec2 q,float h,float t,float sun,float fine){
  float broad=texture2D(waves,q/61.).z,stones=texture2D(waves,mat2(.8,-.6,.6,.8)*q/9.).z,grain=texture2D(waves,q/2.1).z;
  vec3 c=mix(vec3(.36,.29,.17),vec3(.47,.4,.26),smoothstep(.35,.7,broad))*(.82+.36*grain);
  c=mix(c,vec3(.11,.12,.075),smoothstep(.56,.74,stones)*.75);
  if(fine>.5&&sun>.01){
    float a=texture2D(waves,q/3.1+vec2(.021,.013)*t).z,b=texture2D(waves,mat2(.6,.8,-.8,.6)*q/2.6-vec2(.017,.024)*t).z;
    c*=1.+min(sun,1.)*.9*pow(max(0.,1.-abs(a-b)*6.),3.)*smoothstep(0.,.35,h)*exp(-h*.5);
  }
  return c;
}
float waterAlong(vec2 dir,vec2 way){return mix(${F(WIND.across)},${F(WIND.along)},clamp(dot(dir,way),0.,1.));}
`
