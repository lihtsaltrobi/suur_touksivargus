// B1255: mist that lies low, in the hollows, by the sea and over the rivers. Pure, for mist.js and the tests.
// It is thickest at the lowest ground around the camera and thins out exponentially with height, so from Toompea
// the lower town lies in it and a street a few metres higher is clearer than the shore.
import {daylightAt} from './clock.js'

// How much mist there is now, 0..1: most at dawn (05:30 city time, gone by about 08:00), some all night, none by day;
// most in autumn, least in summer; thinner under a heavy sky and in snow, none in rain (the rain has its own haze).
export const seasons={autumn:1,spring:.8,winter:.65,summer:.5}
export function strength({minutes,season,cloud=0,rain=0,snow=false,indoors=false}){
  if(indoors)return 0
  const d=((minutes-330)%1440+2160)%1440-720,dawn=Math.exp(-((d/75)**2))
  const time=Math.max(dawn,.55*(1-daylightAt(minutes)))
  return +(time*(seasons[season]??.7)*(1-.45*cloud)*(1-Math.min(1,rain))**2*(snow?.6:1)).toFixed(4)
}
// What the shader reads: the density at the base (per metre of view), the base height, the height in which the
// density falls to a third, and the most of a view it may hide.
export const densest=.018,depth=7,most=.88
export const layer=(s,base)=>({x:densest*s,y:base,z:depth+3*s,w:s>0?most:0})
// The base: low ground around the camera, the fourth lowest of the points sampled (NaN where no tile is loaded),
// so one underpass or cutting does not sink the whole layer.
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
