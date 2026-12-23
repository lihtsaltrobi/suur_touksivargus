// B1537: glass, lamps and paint of the cars. Pure rules for car-shine.js, so node tests check them. Every part of a
// car's baked model is one of these kinds; the shared car material reads it per vertex (no extra draw call):
// glass is dark and glossy with a streak of sky in it, lamps glow by their own colour from dusk on, paint shines a little.
// B1821: ROOM is the inside of a bus, tram, coach or train seen through its open doors: it glows by its own colour from dusk
// on, as the lamps in there are lit. LIT is the glass of their windows: by day as any glass, in the evening with that light behind it.
export const PLAIN=0,GLASS=1,HEAD=2,TAIL=3,PAINT=4,ROOM=5,LIT=6
// B1251: an animal's ear, thin enough for the sun behind it to shine through (back-light-rules.js).
export const THIN=7
// B1228: bare metal: bolts, levers, chrome and where the paint is worn off. bare: how much of a metal it is with the sky to
// mirror and without, and its roughness.
export const METAL=8,bare={metal:.75,plain:.35,rough:.32}
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}

// B1772: how bright the lamps of a car with somebody at the wheel glow by the share of night (1 - clock.js daylightAt).
// core: the lamp in the middle of a headlight, on by day too (a small bright point); head: the lens round it, coming on
// through the dusk (20:30-21:40); tail: the tail lamps, off by day; brake: the same lamps when braking, day and night.
export function lensGlow(night){
  const k=smooth((clamp(night)-.15)/.75),v=x=>+x.toFixed(3)
  return {core:v(.7+1.3*k),head:v(.95*k),tail:v(.6*k),brake:v(1.4+.8*k)}
}
// B1772: what the lamps of one car do. OFF: nobody in it (a parked car); the shared levels above are for the others.
export const OFF=0,RUNNING=1,BRAKING=2
export const lampState=(engine,braked)=>!engine?OFF:braked?BRAKING:RUNNING
// An instanced car carries the state in the same number as its share of a cross-fade (fade-art.js standFade, -1..1), so
// it takes no attribute more: share + 4 × state.
export const withLamps=(share,state)=>share+4*state
export const lampsOf=v=>Math.floor((v+2)/4),shareOf=v=>v-4*lampsOf(v)
// B1772: where in its lens each corner of a lamp is, across and up from its middle, -1..1 (the shader draws the lamp, the
// reflector's ribs and the dark edge by it). It goes into the green and blue of the baked colour in even steps: colour +
// 2 × step, as the kind is in the red. coords and colors: the baked numbers, three a corner; from, to: the lamp's
// corners. One part may hold several lamps (a pair, the high brake light, a van's upper and lower ones): what hangs
// together, corner on corner, is one lens.
export const LENS=16
export function lensCorners(coords,colors,from,to){
  const first=new Map(),up=[],top=k=>{while(up[k]!==k)k=up[k]=up[up[k]];return k},of=[],boxes=[]
  for(let i=from;i<to;i++){
    const key=[0,1,2].map(k=>Math.round(coords[i*3+k]*500)).join()
    if(!first.has(key)){first.set(key,up.length);up.push(up.length)}
    of.push(first.get(key))
  }
  for(let t=0;t<of.length;t+=3){up[top(of[t+1])]=top(of[t]);up[top(of[t+2])]=top(of[t])}
  for(let i=from;i<to;i++){
    const b=boxes[top(of[i-from])]??=[Infinity,-Infinity,Infinity,-Infinity],x=coords[i*3],y=coords[i*3+1]
    b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)
  }
  const step=(v,a,b)=>b-a<1e-6?LENS:Math.round((v-a)/(b-a)*2*LENS)
  for(let i=from;i<to;i++){
    const b=boxes[top(of[i-from])]
    colors[i*3+1]+=2*step(coords[i*3],b[0],b[1]);colors[i*3+2]+=2*step(coords[i*3+1],b[2],b[3])
  }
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
