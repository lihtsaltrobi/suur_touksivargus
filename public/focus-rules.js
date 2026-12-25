// B1312: the depth of field of the phone's camera (focus.js): what stands at the chosen distance is sharp, what is well
// in front of it or behind it is blurred. Pure: the shaders draw with `glsl`, `blurOf` and `eased` are its twins for the tests.
// R: the widest blur, as a share of the picture's height (its radius); BAND: how far off the focus, as a share, all is
// still sharp, so a whole person is; NEAR: up to how far off the thing in focus may be (m) for the full blur, as with a
// real lens a far one leaves nearly everything sharp, but never less than LEAST of it; TAPS: samples of the disc.
export const R=.014,BAND=.12,NEAR=7,LEAST=.3,TAPS=48
// How quickly the focus goes over to another thing (s, to 63 % of the way), in 1/m, as a lens's own ring turns.
export const EASE=.18
// How far the sky counts as (m).
export const FAR=2000
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// How blurred a thing z metres off is with the lens at f metres: 0 sharp, 1 fully behind it, -1 fully in front of it.
// front: where the sharp part begins when it is not all at f (a talk: from the player to the other one).
export function blurOf(z,f,front=f){
  const s=z>f?1-f/z:z<front?1-front/z:0,off=Math.abs(s)-BAND
  return off<=0?0:clamp(Math.sign(s)*off*clamp(NEAR/f,LEAST,1)*1.6,-1,1)
}
// The share of the way to the new focus after dt seconds.
export const eased=dt=>1-Math.exp(-clamp(dt,0,1)/EASE)
// How far a colour near full is opened up before the blur (rise in focus.js), by night more than under a white sky.
export const lift=day=>.92-.37*clamp(day,0,1)
// The place of tap i in the disc (a sunflower: as many everywhere), radius 0..1.
export const tap=i=>{const r=Math.sqrt((i+.5)/TAPS),a=i*2.39996323;return [Math.cos(a)*r,Math.sin(a)*r]}
// Where on the picture (0..1, from the lower left corner) a click at x, y on a w×h page is.
export const pointOf=(x,y,w,h)=>[clamp(x/w,0,1),clamp(1-y/h,0,1)]

const n=v=>Number.isInteger(v)?v+'.':String(v)
export const glsl={
  // inv: 1/distance of the thing; focus: 1/distance of what is sharp, its far and its near end.
  blur:`float blurOf(float inv,vec2 focus){float s=inv<focus.x?1.-inv/focus.x:inv>focus.y?1.-inv/focus.y:0.;
return clamp(sign(s)*max(abs(s)-${n(BAND)},0.)*clamp(${n(NEAR)}*focus.x,${n(LEAST)},1.)*1.6,-1.,1.);}\n`,
  ahead:'uniform vec2 clip;\nfloat nearness(float d){return (clip.y-(clip.y-clip.x)*d)/(clip.x*clip.y);}\n',
}
