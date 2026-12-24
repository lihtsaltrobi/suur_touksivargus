// B1964: the corner of two carriageways that meet with no pavement between them. Each was a strip with straight edges, so
// the lawn between them came to a point on the road, a hard corner no car could keep off. The asphalt runs round it in an
// arc instead, as wheels do. Pure, for streets.js and the tests.
// R: the arc's radius goes by the two half widths, between least and most; angle: the corners that get one, degrees between
// the two arms (a sharper one is a fork, a flatter one a bend); arc: its pieces; short: no arc under so many metres of edge.
export const CORNER={by:.75,least:2,most:6,angle:[35,150],arc:4,short:.6}
// at: [x, z] where the arms meet; a, b: arms {dx, dz (unit, away from it), width, len (metres it runs straight)}. Returns the
// fillet as {tip (where the two edges cross), arc: [points from a's edge to b's]} or null.
export function fillet([x,z],a,b){
  const dot=a.dx*b.dx+a.dz*b.dz,sin=Math.abs(a.dx*b.dz-a.dz*b.dx),angle=Math.atan2(sin,dot)
  if(angle<CORNER.angle[0]*Math.PI/180||angle>CORNER.angle[1]*Math.PI/180)return null
  const ha=a.width/2,hb=b.width/2,tip=[x+(a.dx*hb+b.dx*ha)/sin,z+(a.dz*hb+b.dz*ha)/sin],tan=Math.tan(angle/2)
  // How far up each arm the tip lies, and what is left of its straight piece past that.
  const left=arm=>arm.len-((tip[0]-x)*arm.dx+(tip[1]-z)*arm.dz)
  const R=Math.min(Math.max(CORNER.least,Math.min(CORNER.most,CORNER.by*(ha+hb))),Math.min(left(a),left(b))*tan),reach=R/tan
  if(!(reach>=CORNER.short))return null
  const mid=Math.hypot(a.dx+b.dx,a.dz+b.dz),out=R/Math.sin(angle/2),c=[tip[0]+(a.dx+b.dx)/mid*out,tip[1]+(a.dz+b.dz)/mid*out]
  const from=[tip[0]+a.dx*reach-c[0],tip[1]+a.dz*reach-c[1]],to=[tip[0]+b.dx*reach-c[0],tip[1]+b.dz*reach-c[1]]
  const turn=Math.atan2(from[0]*to[1]-from[1]*to[0],from[0]*to[0]+from[1]*to[1])
  return {tip,arc:Array.from({length:CORNER.arc+1},(_,i)=>{const t=turn*i/CORNER.arc,u=Math.cos(t),v=Math.sin(t);return [c[0]+from[0]*u-from[1]*v,c[1]+from[0]*v+from[1]*u]})}
}
// The arms round a junction in pairs of neighbours, each with the gap between them under half a turn.
export function gaps(arms){
  const list=[...arms].sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx))
  return list.map((a,i)=>[a,list[(i+1)%list.length]]).filter(([a,b])=>a!==b&&a.dx*b.dz-a.dz*b.dx>0)
}
