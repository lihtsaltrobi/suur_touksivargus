// B1098 (M013): the feet stand on the ground under them. A figure stood at the height of the ground under its middle,
// so on a slope the foot uphill went into the ground and the one downhill hung in the air. Now the figure is let down
// until the lower foot reaches its ground, and the leg on the higher ground bends at the hip and the knee by as much
// as its ground is higher, up to most metres. Pure, for foot-plant.js and the tests.
import {nearest} from './grades.js'
import {topAt} from './stairs-rules.js'
export const thigh=.415,shin=.495,hip=.116,most=.25,still=.01
// Where the sole of a leg is under a figure facing local -z (side -1 left, +1 right), from the leg's swing at the hip
// and the knee (rotation.x, + forwards) and its spread out to the side (rotation.z).
export const footAt=(side,leg,knee,spread=0)=>({x:side*hip+(thigh+shin)*Math.sin(spread),z:-(thigh*Math.sin(leg)+shin*Math.sin(leg+knee))})
// rise: how much higher the ground under each foot is than under the figure. drop: how far the figure goes down;
// bend: the angle the hip swings forward by for each leg, the knee bending back twice as far, so the foot comes up by
// (thigh+shin)(1-cos) and stays under the hip.
// B1101: on a stair both feet may stand higher than the middle (the walk line runs over the treads' edges); then the
// figure is lifted (a negative drop) until the lower foot stands on its tread.
// was (B2078): the drop it had the picture before, f: the share of the way it goes from there now. On a stair the drop
// changes by a whole tread whenever a foot swings over an edge, some five times a second, and the figure hopped with it.
export function plant(rise,was=0,f=1){
  const flat=rise.every(h=>Math.abs(h)<still)
  if(flat&&(f>=1||Math.abs(was)<still))return null
  const want=flat?0:Math.min(most,Math.max(-most,-Math.min(...rise))),drop=f>=1?want:was+(want-was)*f
  const bend=rise.map(h=>{const s=Math.min(most,Math.max(0,h+drop));return s>.004?Math.acos(1-s/(thigh+shin)):0})
  return {drop,bend}
}
// B2078: how far the drop goes in ms milliseconds: nine tenths of the way in a quarter of a second.
export const easing=ms=>1-Math.exp(-Math.max(0,ms)/110)
// B1101 (M016): the top of the tread at s metres along a flight of g.steps steps (as patkuli-rules.js treads draws it).
export function treadTop(g,s){
  if(g.kind==='stair')return topAt(g,s) // B2157: with its landings
  const n=g.steps,h0=g.line[0][2],h1=g.line.at(-1)[2],rise=(h1-h0)/n,k=Math.max(0,Math.min(n-1,Math.floor(s/(g.length/n))))
  return h0+rise*(rise>0?k+1:k)
}
// The tread a foot at x,z near the height y stands on, of the flights among grades, or null off the stairs.
export function stepAt(grades,x,z,y){
  for(const g of grades||[])if(g.steps){const p=nearest(g.line,x,z);if(p&&p.d<=g.half&&Math.abs(p.h-y)<1.2)return treadTop(g,p.s)}
  return null
}
// A leg pose that the bend may go on: standing or walking, not sitting, riding or lying.
export const upright=(legs,shins)=>legs.every(l=>Math.abs(l.rotation.x)<.9)&&shins.every(s=>s.rotation.x<.1&&s.rotation.x>-1.2)
