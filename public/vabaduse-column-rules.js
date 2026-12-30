// B2078: the Victory Column's side of Vabaduse väljak: the wide dark stair up to the column's terrace, which stands free
// like a bridge, the ditch along the old bastion under it, the limestone walls and the long concrete bench before them,
// and the old stair up to Harjumägi beside it. A part of vabaduse-rules.js, which asks it by place; vabaduse-column-art.js
// draws it.
//
// Measured, from the Land Board's ALS point cloud of 2024 (tools/pack-vabaduse.py names the sheet): the wide stair's slope
// and both ends (545 points, 4 cm off a plane), the five flights and the landings of the old stair, the tops of the walls,
// parapets and bench, the ditch's floor on both sides of the stair and the slope at its south-west end, the flagpoles, the
// column's plinth, shaft and cross, the light masts with their arms. From OpenStreetMap: the number of steps (21 and 40),
// the corners of the stair and the walls' lines. From photographs of the place: what all is made of, the glass railings,
// the bench's legs, the lanterns, urns and the handrail. Estimated: the steps down to the museum's door are straightened
// out, and the doors in the ditch are drawn shut.
//
// Pure. x, z in the world's metres, heights in metres above sea level.
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,l]}
export const NONE=0,STAIR=1,DITCH=2,OLD=3

// ---- The wide stair ----
// u metres down it from its topmost edge, v along the edge from its north end.
export const corner=[521.9,485.7]
const [ex,ez,WIDE]=unit(corner,[517.1,501.4])
export {WIDE}
export const DOWN=6.9,STEPS=21,TOP=21.22,FOOT=18.12,RISE=(TOP-FOOT)/STEPS
export const uv=(x,z)=>[(x-corner[0])*ez-(z-corner[1])*ex,(x-corner[0])*ex+(z-corner[1])*ez]
export const at=(u,v)=>[corner[0]+u*ez+v*ex,corner[1]-u*ex+v*ez]
export const FROM=-.41,TREAD=(6.87-FROM)/STEPS // the first riser from the top, a little inside the terrace
export const edgeAt=k=>FROM+TREAD*k // where step k from the top begins (k=0: the terrace's edge)
export const plane=u=>clamp(21.047-.42597*u,FOOT,TOP)
export const BEAM=.42 // from the treads' line down to the stair's underside
const FREE=6.45 // so far down the stair there is room under it

// ---- The old stair up to Harjumägi ----
// s metres along it from its foot, c across it to the north. [s, height] where its slope changes, steps in between.
const A=[528.73,470.87],[sx,sz,OSM]=unit(A,[500.81,472.68])
export const LONG=27.4,NORTH=2.2,SOUTH=-1.6,MID=(NORTH+SOUTH)/2
export const along=(x,z)=>[(x-A[0])*sx+(z-A[1])*sz,(z-A[1])*sx-(x-A[0])*sz]
export const on=(s,c)=>[A[0]+sx*s-sz*c,A[1]+sz*s+sx*c]
export const flights=[
  {s0:.02,s1:3.32,h0:17.93,h1:19.70,steps:12},{s0:6.75,s1:9.2,h0:19.72,h1:21.03,steps:9},{s0:12.6,s1:14.55,h0:21.08,h1:22.06,steps:7},
  {s0:18.9,s1:20.65,h0:22.12,h1:23.06,steps:6},{s0:23.85,s1:25.6,h0:23.1,h1:23.94,steps:6}]
const END=24.08 // the ground at its upper end
// The line one walks along there: over the treads' edges.
function old(s){
  if(s<=flights[0].s0)return flights[0].h0
  for(let i=0;i<flights.length;i++){
    const f=flights[i];if(s<f.s0){const p=flights[i-1];return p.h1+(f.h0-p.h1)*(s-p.s1)/(f.s0-p.s1)}
    if(s<=f.s1){const r=(f.h1-f.h0)/f.steps,g=(s-f.s0)/(f.s1-f.s0);return Math.min(f.h1,f.h0+(f.h1-f.h0)*g+r/2*Math.min(1,(s-f.s0)/.12))}
  }
  const f=flights.at(-1);return f.h1+(END-f.h1)*(s-f.s1)/(LONG-f.s1)
}
export const oldAt=old
const oldTread=s=>{for(const f of flights)if(s>=f.s0&&s<=f.s1)return f.h0+(f.h1-f.h0)/f.steps*Math.min(f.steps,Math.floor((s-f.s0)/(f.s1-f.s0)*f.steps)+1);return null}
// The parapets on both sides are level from one pillar to the next: from s0 to s1, their tops.
export const parapets=[[.9,7.1,20.36],[7.1,12.5,21.64],[12.5,18.9,22.7],[18.9,24.6,23.5]]
export const PARAPET=.72 // thick
// The pillars: along the stair, their tops; what stands on them.
export const pillars=[{s:.45,top:20.55,lantern:true},{s:7.3,top:21.86,urn:true},{s:12.7,top:22.92,urn:true},{s:19.1,top:23.5,urn:true},{s:24.7,top:23.72,urn:true}]
export const PILLAR=.95,LANTERN=2.3,URN=1

// ---- The ditch ----
// Convex rings, clockwise as seen from above with north (−z) up, their floors. Before the wall north of the stair, with the
// steps down to the museum in its corner; south of the stair; and behind the low wall the slope up to the car park.
// North of the stair the floor goes on under the bench.
const E=527.4,EN=528,Z0=473.95,[WX,WZ]=at(0,-12.27)
export const STAIRS={x0:526.35,x1:528.35,z0:Z0,z1:475.4,turn:16.1,low:15.6,back:477.4,foot:527.45,out:14.42,side:526.75} // side: so far the wall beside the lower steps goes
const LAST=at((EN-corner[0])/ez,0) // where the stair's side meets the edge
const S=[511.8,517.5]
export const rings={
  stair:[at(FROM,WIDE),at(FROM,0),at(DOWN,0),at(DOWN,WIDE)],
  north:[corner,[WX,Z0],[EN,Z0],LAST],
  entry:[[EN,Z0],[STAIRS.x1,Z0],[STAIRS.x1,STAIRS.z1],[EN,STAIRS.z1]],
  south:[at(0,WIDE),at(DOWN,WIDE),[E,504.65],[E,507.65],S],
  slope:[S,[E,507.65],[E,516.05],[502.4,530],[499.8,525.3]]
}
export const oldRing=[on(0,SOUTH),on(LONG,SOUTH),on(LONG,NORTH),on(0,NORTH)]
const ditch=z=>14.4+.0113*(z-479)
// The slope at the south-west end: down from the car park's level to the lower floor.
const lower=(x,z)=>{const u=(x-500)*.832-(z-527.5)*.555;return Math.min(19.07,Math.max(19.07-.395*u,13.2-.03*(u-14.8),12.85))}
export const COUNT={down:12,turn:3,back:8}
function museum(x,z){ // walk and tread of the steps down to the museum, or its floor
  const q=STAIRS
  if(x>=q.x0&&z<q.z1){const g=clamp((x-q.x0)/(q.x1-q.x0),0,1),h=q.turn+(17.95-q.turn)*g;return [h,q.turn+(17.95-q.turn)*Math.ceil(g*COUNT.down)/COUNT.down,true]}
  if(x<q.x0){const g=clamp((z-q.z1)/.75,0,1);if(z<q.back)return [q.turn+(q.low-q.turn)*g,q.turn+(q.low-q.turn)*Math.floor(g*COUNT.turn)/COUNT.turn,true]}
  else if(z<q.back&&x<q.foot){const g=clamp((x-q.x0)/(q.foot-q.x0),0,1);return [q.low+(q.out-q.low)*g,q.low+(q.out-q.low)*Math.floor(g*COUNT.back)/COUNT.back,true]}
  const h=ditch(z);return [h,h,false]
}
const inRing=(ring,x,z)=>{for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<-1e-9)return false}return true}

// ---- Asked by place ----
export const box={x0:499,x1:529.4,z0:467,z1:530.5}
// NONE, STAIR, DITCH or OLD; into `found` the height one goes along, the stone itself and whether it is a flight.
export function find(x,z,found){
  if(!(x>box.x0&&x<box.x1&&z>box.z0&&z<box.z1))return NONE
  const u=(x-corner[0])*ez-(z-corner[1])*ex,v=(x-corner[0])*ex+(z-corner[1])*ez
  if(v>=-1e-6&&v<=WIDE+1e-6&&u>=FROM&&u<=DOWN){
    found.walk=Math.min(TOP,plane(u)+RISE/2);if(u>DOWN-.45)found.walk=Math.min(found.walk,FOOT-.07+(DOWN-u)/.3*RISE*1.5) // from the stones before it
    found.tread=TOP-RISE*clamp(Math.floor((u-FROM)/TREAD),0,STEPS);found.steps=true;return STAIR
  }
  if(z<476&&x>A[0]-LONG-1){
    const [s,c]=along(x,z)
    if(s>=0&&s<=LONG&&c>=SOUTH&&c<=NORTH){const t=oldTread(s);found.walk=old(s);found.tread=t??found.walk;found.steps=t!==null;return OLD}
  }
  if(inRing(rings.north,x,z)||inRing(rings.entry,x,z)){[found.walk,found.tread,found.steps]=museum(x,z);return DITCH}
  if(inRing(rings.south,x,z)){found.walk=found.tread=ditch(z);found.steps=false;return DITCH}
  if(inRing(rings.slope,x,z)){found.walk=found.tread=lower(x,z);found.steps=false;return DITCH}
  return NONE
}
// The ditch's floor under the stair at x,z, or null where there is no room: the stair rests on the ground at its foot.
export function under(x,z){
  if(!(x>box.x0&&x<box.x1&&z>485&&z<504))return null
  const [u,v]=uv(x,z)
  return u>=0&&u<=FREE&&v>=-1e-6&&v<=WIDE+1e-6?ditch(z):null
}
export const soffit=(x,z)=>plane(uv(x,z)[0])-BEAM

// ---- What stands round it ----
// Limestone volumes with flat tops behind the ditch: rings and tops. [u0,u1,v0,v1] by the stair's own axes.
const slab=(u0,u1,v0,v1)=>[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)]
const [gx,gz,GL]=unit(S,[499.8,525.3])
export const blocks=[
  {ring:slab(-3.75,0,-7,0),top:22.26},{ring:slab(-3.6,0,-10.3,-7),top:20.9},{ring:slab(-3.6,0,-12.27,-10.3),top:20.33},
  {ring:[at(-3.85,WIDE),at(0,WIDE),S,[S[0]-ez*3.85,S[1]+ex*3.85]],top:22.26},
  {ring:[S,[S[0]+gx*GL,S[1]+gz*GL],[S[0]+gx*GL-gz*3.4,S[1]+gz*GL+gx*3.4],[S[0]-gz*3.4,S[1]+gx*3.4]],top:22.26}
]
for(const b of blocks){let s=0;const r=b.ring;r.forEach((a,i)=>{const q=r[(i+1)%r.length];s+=a[0]*q[1]-q[0]*a[1]});if(s<0)r.reverse()}
// The low wall between the ditch and the slope, and the long bench: its two lengths, from and to, how far it stands over the
// square. Along the slope it goes on as a parapet.
export const divider={a:S,b:[E,507.65],top:17,thick:1.3}
export const bench={x0:E,x1:528.6,lengths:[[475.6,487.05],[504.95,516.05]],top:.88}
export const rim={a:[E+.1,516.05],b:[502.4,530],top:.88,thick:.55}
// Glass railings: along both edges of the wide stair, and level ones at the ditch's corners. a, b: [x, z, foot of the pane].
export const rails=[
  ...[.06,WIDE-.06].map(v=>({v,stair:true})),
  {a:at(DOWN,WIDE),b:[E,504.65]},{a:at(DOWN,0),b:[E+.05,487.36]},{a:[WX+.1,Z0],b:[STAIRS.x1,Z0]},{a:[STAIRS.x1,STAIRS.z1],b:[E+.5,STAIRS.z1]}]
export const RAIL=1

// ---- The square ----
// The flagpoles on the terrace; the light masts at the square's east side, whose arms reach ten metres over it; the trees
// in their planters with a bench round them (OpenStreetMap).
export const poles=[[504.95,478.92],[507.48,479.7],[509.65,480.32],[511.95,480.95],[514.35,481.7],[516.4,482.2]],POLE=30.2
// B2202: [x, z, the arm's height above the sea]: level arms nine and a half metres long that fork to 1.2 m at their ends.
export const masts=[[482.4,35.3],[494.2,35.5],[506.2,35.4],[518.2,35.4],[530.2,35.45],[542.2,35.55],[554.3,35.75],[566.3,35.95],[578.3,36.15]].map(([z,top])=>[588.4,z,top]),ARM=9.5,FORK=[3.2,.55]
export const planters=[[589.9,539.6],[590.3,548.2],[590.5,559.6],[590.6,572.1],[599.1,570.6]]
// Smooth granite before the wall, the bench and both stairs; the rest of the square is setts.
export const smooth=[[528.72,468.9],[532.3,468.9],[532.3,516.2],[E,516.1],[E,504.65],at(DOWN,WIDE),at(DOWN,0),LAST,[EN,STAIRS.z1],[STAIRS.x1,STAIRS.z1],[STAIRS.x1,Z0],on(0,SOUTH)]
// What is cut out of the ground, and where nothing grows or parks.
export const holes=[...Object.values(rings),oldRing]
const gap=(a,b,x,z)=>{const dx=b[0]-a[0],dz=b[1]-a[1],f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*f,z-a[1]-dz*f)}
const near=(ring,x,z,r)=>inRing(ring,x,z)||ring.some((a,i)=>gap(a,ring[(i+1)%ring.length],x,z)<r)
export const taken=(x,z)=>x>box.x0-6&&x<box.x1+4&&z>box.z0-3&&z<box.z1+2&&(holes.some(h=>near(h,x,z,1.5))||blocks.some(b=>near(b.ring,x,z,.6))||poles.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.2))||
  x>587&&x<590&&masts.some(m=>Math.hypot(m[0]-x,m[1]-z)<1.2) // B2302: all of them stand at 588.4
// The walkers' way up the old stair, on the right of its handrail (the ends are the map's own points).
export const climb=[[528.7,471],on(-.6,.9),on(.3,1.2),on(LONG+.3,1.2),[500.9,472.4]]
