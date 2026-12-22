// B1537: glass, lamps and paint of the cars. Pure rules for car-shine.js, so node tests check them. Every part of a
// car's baked model is one of these kinds; the shared car material reads it per vertex (no extra draw call):
// glass is dark and glossy with a streak of sky in it, lamps glow by their own colour from dusk on, paint shines a little.
export const PLAIN=0,GLASS=1,HEAD=2,TAIL=3,PAINT=4
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}

// How bright the lamps glow (emissive, times their own colour) by the share of night (1 - clock.js daylightAt): off by
// day, coming on through the dusk (20:30-21:40) and full at night. The tail lamps a little weaker, they are red.
export function lensGlow(night){
  const k=smooth((clamp(night)-.15)/.75)
  return {head:+(1.7*k).toFixed(3),tail:+(1.25*k).toFixed(3)}
}
// B1716: the light people, cars and animals keep of their own in the deep night (light-rules.js deep, 0-1), when the sky's
// fill hardly lights them: flat, this share of their own colour, and rim, a cool edge of the night sky where a
// surface turns away from the eye. So a walker or a patrol car off the lamps' pools still stands out from the road.
// soft and paint: the power the rim falls off by; on a car's paint it keeps to the very edge, or a black roof looks grey.
export const FIGURE={flat:.045,rim:[.018,.024,.045],soft:2,paint:6}
// The sky the glass mirrors: pale blue by day, the dark blue of the evening at night.
export const skyIn=day=>{const d=clamp(day);return [.04+.14*d,.05+.18*d,.09+.24*d].map(v=>+v.toFixed(3))}

// The window colours of the car models (vehicles-art.js, porsas-art.js, varbola-cars-art.js, patrol.js, parked-cars.js).
export const glassy=new Set([0x23476c,0x323d61,0x214065,0x264f71,0x344964,0x1f3346,0x26384a,0x1d2a3a,0x23303f])

// [hue 0-360, saturation, lightness] of an 0xrrggbb colour.
export function hsl(hex){
  const r=(hex>>16&255)/255,g=(hex>>8&255)/255,b=(hex&255)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min
  if(!d)return [0,0,l]
  const s=d/(1-Math.abs(2*l-1)),h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4
  return [h*60,s,l]
}
const lightLens=([,,l])=>l>.78 // white or pale blue glass; the amber indicators stay dark
const redLens=([h,s,l])=>(h<14||h>340)&&s>.5&&l>.3&&l<.75
// The kind of one part of a body that faces -z: hex its colour, centre and size its box in the model's frame, low and
// high the model's box (vectors {x,y,z}), paint the body colour, single when the vehicle has one lamp in the middle.
// A lamp sits at the very end of the body, at the side of the plate and the grille (unless single), and is small.
export function kindOf(hex,centre,size,low,high,paint=null,single=false){
  if(hex===paint)return PAINT
  if(glassy.has(hex))return GLASS
  const c=hsl(hex),wide=Math.max(size.x,size.y)
  if(centre.z<low.z+.36&&wide<=.9&&(single||Math.abs(centre.x)>.25)&&lightLens(c))return HEAD
  if(centre.z>high.z-.36&&wide<=1.8&&redLens(c))return TAIL
  return PLAIN
}
