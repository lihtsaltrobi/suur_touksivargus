// B1255: mist that lies low, in the hollows, by the sea and over the rivers. Pure, for mist.js and the tests.
// It is thickest at the lowest ground around the camera and thins out exponentially with height, so from Toompea
// the lower town lies in it and a street a few metres higher is clearer than the shore.
import {daylightAt} from './clock.js'
import {NONE,FOREST,SCRUB,FIELD,MEADOW,OPEN,WETLAND,BOG,PARK} from './landcover-rules.js'

// How much mist there is now, 0..1: most at dawn (05:30 city time, gone by about 08:00), some all night, none by day;
// most in autumn, least in summer; thinner under a heavy sky and in snow, none in rain (the rain has its own haze).
export const seasons={autumn:1,spring:.8,winter:.65,summer:.5}
// B2432: open: how much open land and water lies around (openness), where the ground cools by night and the mist is thickest in the morning; morning: how
// foggy this day's is (mornings), some hardly and some so that the trees stand in milk.
export const mornings=day=>{let h=Math.imul((day|0)+17,0x5bd1e995);h^=h>>>13;h=Math.imul(h,0x2c1b3c6d);return .65+.6*(((h^h>>>15)>>>0)/4294967296)}
const land={[FIELD]:1,[MEADOW]:.9,[OPEN]:.6,[WETLAND]:1,[BOG]:1,[PARK]:.45}
// bare: hardly a house stands there (HOUSES in its tile): then ground of no known kind is open land too, and the mist of the fields goes in among the trees.
export const HOUSES=12
export const openOf=(kind,water=false,bare=false)=>water?1:land[kind]??(!bare?0:kind===NONE?.8:kind===FOREST||kind===SCRUB?.45:0)
export const openness=list=>{let n=0,sum=0;for(const v of list)if(v===v){sum+=v;n++}return n?sum/n:0}
export function strength({minutes,season,cloud=0,rain=0,snow=false,indoors=false,open=0,morning=1}){
  if(indoors)return 0
  const d=((minutes-330)%1440+2160)%1440-720,dawn=Math.exp(-((d/75)**2))
  const time=Math.max(dawn*morning*(1+.45*open),.55*(1-daylightAt(minutes)))
  return +(time*(seasons[season]??.7)*(1-.45*cloud)*(1-Math.min(1,rain))**2*(snow?.6:1)).toFixed(4)
}
// What the shader reads: the density at the base (per metre of view), the base height, the height in which the
// density falls to a third, and the most of a view it may hide.
export const densest=.018,depth=7,most=.88
// B2432: over open land and water it lies lower and is thicker: one sees the trees' crowns and the roofs stand out of it.
export const layer=(s,base,open=0)=>({x:densest*s*(1+1.1*open),y:base,z:(depth+3*s)*(1-open)+(2+1.6*s)*open,w:s>0?most:0})
// The base: low ground around the camera, the fourth lowest of the points sampled (NaN where no tile is loaded),
// so one underpass or cutting does not sink the whole layer.
// B2432: over open land it lies on the fields themselves, whatever hollow there is near by: half of them lie in it.
export function bedOf(list,open){
  const low=lowest(list);if(low==null||!(open>0))return low
  const near=list.filter(Number.isFinite).sort((a,b)=>a-b);return low+Math.max(0,near[near.length>>1]-low)*Math.min(1,open*1.3)
}
export function lowest(heights,skip=3){
  const h=heights.filter(Number.isFinite).sort((a,b)=>a-b)
  return h.length?h[Math.min(skip,h.length-1)]:null
}
// Where to sample: the camera's own spot and eight directions at 60, 150 and 280 m.
export const ring=[[0,0],...[60,150,280].flatMap(r=>Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4)]))]
// How much of a view ray of this length from height y0 to y1 the mist hides: the same sum as the shader in mist.js.
export function hidden({x:d,y:b,z:H,w:cap},y0,y1,length){
  const a=Math.max(y0-b,0)/H,c=Math.max(y1-b,0)/H
  const mean=Math.abs(c-a)<1e-3?Math.exp(-a):(Math.exp(-a)-Math.exp(-c))/(c-a)
  return cap*(1-Math.exp(-d*length*mean))
}
// The world height of a point from its view position, as the vertex shader finds it: the camera's height plus the
// view position turned back by the view matrix (column-major elements, as three.js keeps them).
export const worldY=(view,cameraY,[x,y,z])=>cameraY+view[4]*x+view[5]*y+view[6]*z
// Smoothly towards the wanted value, so the layer never jumps when the camera moves or the weather turns.
export const ease=(was,want,dt,tau)=>was==null||want==null?want??was:was+(want-was)*(1-Math.exp(-dt/tau))
