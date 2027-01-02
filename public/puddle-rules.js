// B1261: puddles on streets and pavements (puddle.js). They fill while it rains, the deepest hollows first, and dry
// slowly after. Both where they lie and how wet it is follow from the shared weather and the place alone, so every
// player sees the same puddles. Pure, no three.js.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
// B2422: they used to be there only within 40 m, all at full strength, so on the road they sprang up before one. Now each is
// seen as far as it is more than a line of pixels high (seenTo), the big ones farthest, and comes in by and by (shows).
export const cell=5,most=600
// pixels: how many a metre spans at one metre (1080 lines, 59 degrees); least: lines high where it is gone; eye: the least and the most
// height of the eye that counts, or from a helicopter there would be thousands; whole: up to this share of the way at full strength.
export const SEEN={pixels:950,least:.8,eye:[1.5,4],whole:.55}
export const seenTo=(r,up)=>Math.sqrt(2*SEEN.pixels/SEEN.least*r*Math.min(SEEN.eye[1],Math.max(SEEN.eye[0],up)))
export const reach=Math.ceil(seenTo(2.2,SEEN.eye[1]))
export const shows=(d,r,up)=>{const t=clamp((d/seenTo(r,up)-SEEN.whole)/(1-SEEN.whole));return 1-t*t*(3-2*t)}
// The hollows are looked for a block of ground at a time. A block lies wholly in one tile (300 m, its edges at 150 m).
export const BLOCK=50
// The blocks that come within reach of x, z, the nearest first: [[i, j]].
export function blocksAt(x,z,r=reach){
  const out=[],gap=(v,i)=>Math.max(0,i*BLOCK-v,v-(i+1)*BLOCK)
  for(let i=Math.floor((x-r)/BLOCK);i*BLOCK<=x+r;i++)for(let j=Math.floor((z-r)/BLOCK);j*BLOCK<=z+r;j++){
    const d=Math.hypot(gap(x,i),gap(z,j));if(d<=r)out.push([d,i,j])
  }
  return out.sort((a,b)=>a[0]-b[0]).map(q=>[q[1],q[2]])
}
// Seconds of full rain to fill every hollow, and to dry a full puddle (B2432: longer than the streets take, wet-rules.js DRIES).
export const fill=70,dry=420

// How wet the ground is now, 0 to 1: the last fifteen minutes of the shared weather (forecast(seconds, season)).
// Snow freezes it over.
export function wetness(seconds,season,forecast,step=10,span=900){
  let w=0
  for(let t=seconds-span;t<=seconds+1e-9;t+=step){
    const f=forecast(Math.max(0,t),season)
    w=f.snow?0:f.rain>.05?Math.min(1,w+clamp(f.rain)*step/fill):Math.max(0,w-step/dry)
  }
  return w
}

// Five numbers 0 to 1 from a cell, the same on every computer.
export function hash(ix,iz){
  let h=(Math.imul(ix|0,73856093)^Math.imul(iz|0,19349663)^0x5bd1e995)>>>0
  const out=[]
  for(let k=0;k<5;k++){h=Math.imul(h^h>>>15,0x2c1b3c6d)>>>0;h=Math.imul(h^h>>>12,0x297a2d39)>>>0;h=(h^h>>>15)>>>0;out.push(h/4294967296)}
  return out
}
// The hollow in a cell, if it has one (about one cell in three): where, how big when full, how it lies, and how wet
// the ground must be before it shows (deep hollows at 0.15, shallow ones at 0.7).
export function hollow(ix,iz){
  const [a,b,c,d,e]=hash(ix,iz)
  if(a>=.34)return null
  const rx=.7+1.5*c
  return {x:(ix+.5)*cell+(b-.5)*2,z:(iz+.5)*cell+(e-.5)*2,rx,rz:rx*(.5+.45*d),turn:d*Math.PI,from:.15+.55*b}
}
// Its size now, 0 to 1 of full: it grows from nothing once the ground is wet enough.
export const size=(h,wet)=>h&&wet>h.from?Math.sqrt(clamp((wet-h.from)/(1-h.from))):0
// Puddles lie only on flat paved ground in the open: on a road or pavement (paved), not in water, not on a slope,
// not under a bridge deck or a roof.
export const fits=({paved,water,slope,deck,covered})=>!!paved&&!water&&slope<.12&&deck<.3&&!covered
// How much of the sky a puddle shows: the flatter you look across it, the more it mirrors.
export const mirror=facing=>.25+.75*(1-clamp(facing))**3
