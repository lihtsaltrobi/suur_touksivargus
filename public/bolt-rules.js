// B1616: most taxis are ride-hailing cars: a compact hatch or its estate (the Touring, with roof rails) in the plain
// white, silver, dark grey or black of the drivers' own cars, the brand's wordmark on both front doors and a small
// sticker in the windscreen. The rest stay the green TAKSO with the roof light. Pure, so node tests check them and
// every client picks the same car for the same taxi.
//
// The brand on the doors and the sticker: change it here and every car and label follows.
export const brand={name:'Bolt',of:'Bolti',green:'#34d186',ink:'#ffffff'} // of: the Estonian genitive (Bolti juht)
// The classic taxi's green (taxi.js draws it with the roof light).
export const takso=0x27c46f
// Of all taxis about this share is a ride-hailing car.
export const share=.8
// [paint, body, weight]. The paint names the body: the ride and the player snapshots already carry the colour, so a
// stolen, parked or driven one stays the same car for everybody without a field of its own. Street paints of
// traffic.js (white, silver, dark grey, black); the estate is the more common one.
export const fleet=[
  [0xf1f1ec,'Touring',6],[0xc3c9cf,'Touring',3],[0x3a3f47,'Touring',3],[0x16181c,'Touring',3],
  [0xe8e6df,'Hatch',2],[0x8c9399,'Hatch',1],[0x4a4f57,'Hatch',1],[0x1d1f24,'Hatch',1]
]
const bodies=new Map(fleet.map(([paint,body])=>[paint,body])),total=fleet.reduce((n,f)=>n+f[2],0)
function hash(id){
  let h=2166136261
  for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619)
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16
  return h>>>0
}
// The ride-hailing look of the taxi with this id, {paint, body}, or null for a classic green TAKSO.
export function taxiLook(id){
  const h=hash(id)
  if(h%1000>=share*1000)return null
  let k=(h>>>10)%total
  for(const [paint,body,weight] of fleet){if(k<weight)return {paint,body};k-=weight}
  return null
}
// The paint a taxi with this id carries (its ride's colour): the ride-hailing car's, or the TAKSO green.
export const taxiPaint=id=>taxiLook(id)?.paint??takso
// The body a taxi of this colour is drawn with, 'Hatch' or 'Touring', or null for the classic TAKSO.
export const bodyOf=color=>bodies.get(color)??null
// On a dark paint the wordmark is white: green on black cannot be read.
export const isDark=color=>((color>>16&255)*.3+(color>>8&255)*.59+(color&255)*.11)<160
export const isBolt=(taxi,color)=>!!taxi&&bodies.has(color)
// A taxi's colour as it goes into a ride: its own if it is a ride-hailing car, otherwise the TAKSO green.
export const cabPaint=color=>bodies.has(color)?color:takso
// What the game calls it in prompts and toasts.
export const cabName=(taxi,color)=>isBolt(taxi,color)?brand.name:'taxi'

// The two bodies (tools/blender/hatch.py) and, for the dents at their ends and sides (vehicles-art.js), their width and
// twice the distance from the middle to the tail.
export const hailed=['Hatch','Touring'],sizes={Hatch:[1.76,4.2],Touring:[1.76,4.7]}
// The decals on the model (hatch-art.js), shared by both bodies (same front half): centre, half of its width as a
// vector (along which the word reads, so it reads from outside), half of its height as a vector, and which picture: 0
// the wordmark, 1 the sticker (2: the wordmark in white, platesOf).
// The model faces -z; the front doors stand at |x| .855-.868 between z -.7 and .4 (acts.js doors.Hatch).
// The windscreen where the sticker sits, at x .34 low on the passenger's (right) side, runs from low (y, z) up to high,
// and bends back from the middle to the side by `bend` m a metre.
export const screen={low:[.992,-.976],high:[1.428,-.137],bend:.19}
const dy=screen.high[0]-screen.low[0],dz=screen.high[1]-screen.low[1],len=Math.hypot(dy,dz),up=[0,dy/len,dz/len],out=[0,up[2],-up[1]]
export const plates=[
  [[.875,.62,-.15],[0,0,-.39],[0,.117,0],0],
  [[-.875,.62,-.15],[0,0,.39],[0,.117,0],0],
  [[.34,screen.low[0]+up[1]*.13+out[1]*.012,screen.low[1]+up[2]*.13+out[2]*.012],[-.11,0,-.11*screen.bend],up.map(v=>v*.055),1]
].map(([c,u,v,part])=>[c.map(n=>+n.toFixed(4)),u.map(n=>+n.toFixed(4)),v.map(n=>+n.toFixed(4)),part])
// The decals for a car of this paint.
export const platesOf=dark=>dark?plates.map(([c,u,v,part])=>[c,u,v,part===0?2:part]):plates
// B1616: a front door that swings open (acts.js door(), getting in or out) carries its own wordmark, so the word goes
// with the door and never hangs over the opening; the dark opening drawn behind it is deep enough to cover the body's
// own wordmark there. d: the door of acts.js doors.Hatch ({half, hinge, length, sill, waist}), side -1 left or 1 right.
// opening: [x, y, z, width, height, depth] of the dark box in the car's frame; plate: the wordmark in the frame of the
// leaf (at side * (half + .02), 0, hinge, swinging about y), whose outer skin is .03 out from its middle.
export function doorDecal(d,side,dark=false){
  const [c,u,v,part]=plates.find(([m,,,k])=>k===0&&Math.sign(m[0])===side),x=side*(d.half+.02)
  return {
    opening:[side*(d.half+.014),(d.sill+d.waist)/2,d.hinge+d.length/2,.04,d.waist-d.sill,d.length],
    plate:[[side*.036,c[1],c[2]-d.hinge],u,v,dark?2:part],
    leaf:[x,0,d.hinge]
  }
}
