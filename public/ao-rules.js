// B1213 + B1214: ambient occlusion, the darkening of corners and contact points (where a wall meets the ground, in
// window and door reveals, under eaves, under cars and in wheel arches, round tree trunks). Pure, for ao.js, bloom.js
// and the tests. ao.js works it out in screen space from the depth of the drawn city (GTAO-style horizons, half size),
// blurs it along the depth and bloom.js multiplies the picture by it in its last pass. Only the ambient (sky) light
// should be occluded, not the sun, the lamps or lit glass: the sun's share is worked out from the normal and the sun's
// shadow map (share), other lights are guessed from the finished colour (shield). See share for the limits.
export const modes=['off','moderate','strong']
export const labels={off:'Väljas',moderate:'Mõõdukas',strong:'Tugev'}
export const storeKey='ao'
// The quality level (quality.js) from which it is off by default: as bloom-rules.js and contact-rules.js LOW, where
// the contact shadows' cheap pads remain.
export const LOW=2
export const known=v=>modes.includes(v)?v:null
export const defaultFor=(level=0)=>level>=LOW?'off':'moderate'
export const active=(choice,level=0)=>known(choice)??defaultFor(level)

// radius: how far round a point other surfaces occlude it, in metres. intensity: how much of the occlusion is shown
// (0 none, 1 all of it). power: steepens the corners (1 as computed). slices: directions round each pixel, steps: taps
// along each side of a direction; together the cost (slices × steps × 2 taps of the depth per half-size pixel).
export const looks={
  moderate:{radius:1.25,intensity:1,power:1.6,slices:2,steps:4},
  strong:{radius:1.5,intensity:1,power:2.6,slices:3,steps:5}
}
// A sample must rise this much (in the cosine of its angle) above the pixel's own surface to occlude it, so the
// depth's own steps on far, grazing ground do not draw lines across the road.
export const bias=.04
// Nor does anything rising less than this above the pixel's own plane (metres; softly between): road markings and
// decals lie a few centimetres up; a kerb (12-15 cm) and a window's reveal still darken.
export const low=[.025,.08]
export const look=mode=>looks[mode]?{...looks[mode]}:null

// Far off it fades away, before the fog and the huge depth steps against the sky at the horizon would ring the
// skyline with halos: full up to `from` metres, nothing from `to` on.
export const far={from:100,to:150}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const fade=(distance,f=far)=>1-smooth(f.from,f.to,distance)

// XeGTAO's falloff: a sample counts fully up to 38.5 % short of the radius and not at all at the radius, so the
// occlusion ends softly instead of at a hard ring. As weight=clamp(distance×mul+add).
export function falloff(radius){
  const range=.615*radius,from=radius*(1-.615)
  return {mul:-1/range,add:from/range+1}
}
export const weight=(distance,f)=>clamp(distance*f.mul+f.add)

// The radius on screen in half-size pixels for a point `depth` metres away: projection scale P11 × half the height of
// the half-size picture. At most `most` pixels (a wall next to the camera would sample the whole screen) and nothing
// under `least` (the occlusion is too small to see there and only costs).
export const most=64,least=1.5
export function pixels(radius,depth,p11,halfHeight){
  if(!(depth>0))return 0
  const r=radius*p11*halfHeight/2/depth
  return r<least?0:Math.min(most,r)
}

// The half-size picture the occlusion is worked out in.
export const half=(width,height)=>[Math.max(1,Math.ceil(width/2)),Math.max(1,Math.ceil(height/2))]

// The shading kept from the occlusion `vis` (0 fully hidden, 1 open), with the mode's strength and the far fade.
export const shade=(vis,{intensity,power},fadeBy=1)=>1-clamp(intensity*fadeBy)*(1-Math.pow(clamp(vis),power))

// Only the ambient light is occluded. The sun's share of the light on a surface is worked out per half-size pixel the
// way three.js lights it (the diffuse part, the same for every albedo): the sky (the hemisphere light, its sky colour
// above, ground colour below, by the normal's height) against the sun (its colour × intensity × the cosine to the sun
// × lit, from the sun's own shadow map, as the city was drawn: outside the shadow's reach nothing is shaded, so it
// counts as lit there too). The occlusion darkens only the sky's share. Lights the pass knows nothing of are guessed
// from the colour in the last pass (shield): a channel near full (a lamp, a lit window, a sign, a headlight, a neon) is
// light itself and keeps all of it; at night a pixel much brighter than a wall lit by the night sky (a lamp's pool,
// a lit shop window) keeps most of it.
export const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b
export function share({sky,ground,up},{sun,facing,lit}){
  const a=Math.max(0,ground+(sky-ground)*clamp(.5+.5*up)),d=Math.max(0,sun)*clamp(facing)*clamp(lit)
  return a+d>0?a/(a+d):1
}
export const glow=[.8,.96]
export function shield(day=1,room=false){
  const d=clamp(Number.isFinite(day)?day:1)
  return {from:.35,to:.7,most:room?.4:+(.85*(1-d)).toFixed(4)}
}
// The share of the occlusion taken away from a screen colour (sRGB 0..1): 0 keeps all of it, 1 none.
export function shielded(colour,s){
  return Math.max(s.most*smooth(s.from,s.to,lum(colour)),smooth(glow[0],glow[1],Math.max(...colour)))
}
// The factor the colour is multiplied by: the occlusion, darkening only the sky's share, less where a light is seen.
export const applied=(colour,ao,s,sky=1)=>1-(1-clamp(ao))*clamp(sky)*(1-shielded(colour,s))

// B1769: depth in the shade. Everything the sun does not reach got one and the same light, so a shaded house or street
// was one flat patch. Real shade is lit by the sunlit ground and walls it looks out on: bright at a shadow's edge, on
// the upper floors and across from a wall in the sun, dark and cool at the foot of a house in a narrow street. For each
// half-size pixel `taps` points in the open before its surface, `near` to `wide` metres off, are looked up in the sun's
// farthest shadow map (houses and trees, out to 200 m); the share of them in the sun is how open the shade is. The
// sky's share of the light there is multiplied by deep (none in the sun) to open (all of them): on average as bright
// as before (docs/art-direction.md: the shade is not made darker as a whole). Fades out between the fade distances,
// and with the sun: none by night or under a full cloud.
export const DEPTH={deep:.4,open:1.6,taps:8,near:3,wide:26,fade:[140,190],cool:.35}
export const opened=(share,strength=1,d=DEPTH)=>1+(d.deep+(d.open-d.deep)*clamp(share)-1)*clamp(strength)
// sun, sky: their light on a level place in the open (luminance × intensity).
export const sunny=(sun,sky)=>sky>0?smooth(.25,1.1,sun/sky):0

// The blur keeps a neighbour as near in depth as this share of the pixel's own depth (and a few centimetres), so a
// car's dark arch does not bleed onto the wall behind it and the edges do not ring.
export const edge={share:.04,metres:.05}
export const near=(depth,other,e=edge)=>Math.max(0,1-Math.abs(other-depth)/(e.share*depth+e.metres))
