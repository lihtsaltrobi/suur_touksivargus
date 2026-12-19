// B1170 (M102): the cover system's pure rules, for takecover.js and the tests. A cover is one face of something
// solid near the player: a wall, a parked car, a bin, a crate or a low fence. The face is a line: its origin (ox,oz),
// its direction along (tx,tz), its normal out towards the player (nx,nz) and how far it runs each way (lo..hi along).
// The player stands `gap` off the face: crouched behind low cover, flat against high cover.
export const rule={
  reach:1.5, // how far from the face a press of the key still finds cover
  gap:.45, // the player's middle off the face
  keep:.3, // stopped this far inside an end, so the body stays covered
  face:.8, // a face narrower than this (a post, a tree) is no cover
  low:.7, // lower than this over the feet hides nothing
  high:1.65, // from this height up the player stands; below it crouches
  speed:2.2, // sliding along, m/s
  away:.7, // a push this much straight away from the face leaves it
  corner:.9, // within this of an end of high cover, aiming steps out round the corner
  out:.35, // and the middle goes this far past the end
  shield:.34 // a shooter within about 70 degrees of straight across the face is stopped by it
}
// How tall cover is over the player's feet: 'low' (crouch, peek over), 'high' (stand, peek round an end) or null.
export function kindOf(height){
  if(!(height>=rule.low))return null
  return height<rule.high?'low':'high'
}
// The nearest face of an oriented box ({x,z,w,d,a}, as shapes.js solid() makes them) to the point x,z, or null
// when the point is inside. The box's own frame: u along its width, v along its depth (shapes.js inside()).
export function boxFace(b,x,z){
  const c=b.c??Math.cos(b.a||0),s=b.s??Math.sin(b.a||0),X=x-b.x,Z=z-b.z
  const u=X*c-Z*s,v=Z*c+X*s,hw=b.w/2,hd=b.d/2
  const ou=Math.abs(u)-hw,ov=Math.abs(v)-hd
  if(ou<=0&&ov<=0)return null
  // From local (u,v) to the world: x=u*c+v*s, z=-u*s+v*c.
  const world=(U,V)=>[U*c+V*s,-U*s+V*c]
  let face
  if(ou>=ov){ // on a width end: the face runs along v
    const su=Math.sign(u)
    const [nx,nz]=world(su,0),[tx,tz]=world(0,1),[ox,oz]=world(su*hw,0)
    face={ox:b.x+ox,oz:b.z+oz,nx,nz,tx,tz,lo:-hd,hi:hd,t:v}
  }else{
    const sv=Math.sign(v)
    const [nx,nz]=world(0,sv),[tx,tz]=world(1,0),[ox,oz]=world(0,sv*hd)
    face={ox:b.x+ox,oz:b.z+oz,nx,nz,tx,tz,lo:-hw,hi:hw,t:u}
  }
  face.dist=(x-face.ox)*face.nx+(z-face.oz)*face.nz
  // Off past an end a corner is nearer than the face itself; that counts as the distance.
  const past=Math.max(0,face.lo-face.t,face.t-face.hi)
  face.dist=Math.hypot(Math.max(0,face.dist),past)
  return face
}
// The face a wall line from a to b shows to x,z: the normal on the point's side.
export function segmentFace(ax,az,bx,bz,x,z){
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(!(len>0))return null
  const tx=dx/len,tz=dz/len,ox=(ax+bx)/2,oz=(az+bz)/2
  const t=(x-ox)*tx+(z-oz)*tz,side=(x-ox)*-tz+(z-oz)*tx
  const sn=side<0?-1:1,nx=-tz*sn,nz=tx*sn
  const past=Math.max(0,Math.abs(t)-len/2)
  return {ox,oz,nx,nz,tx,tz,lo:-len/2,hi:len/2,t,dist:Math.hypot(Math.abs(side),past)}
}
// The best cover for a player at x,z standing on y: boxes ({x,z,w,d,h,a,base?}, h the top's height) and lines
// ({ax,az,bx,bz,h}). The nearest face within reach that is wide and tall enough; null if none.
// The spot: the face, the kind, where along it the player stands (t) and the top's height.
export function findCover({boxes=[],lines=[]},x,z,y,reach=rule.reach){
  let best=null
  const consider=(f,h,ref)=>{
    if(!f||f.dist>reach||f.hi-f.lo<rule.face)return
    const kind=kindOf(h-y)
    if(!kind)return
    if(best&&best.dist<=f.dist)return
    best={...f,kind,top:h,ref}
  }
  for(const b of boxes){
    if(b.base>y+1.2||!(b.w>0&&b.d>0))continue // overhead, or no footprint
    consider(boxFace(b,x,z),b.h,b.ref??b)
  }
  for(const l of lines)consider(segmentFace(l.ax,l.az,l.bx,l.bz,x,z),l.h,l.ref??l)
  if(!best)return null
  best.t=clampAlong(best,best.t)
  return best
}
// Where along the face the player may stand: inside both ends by `keep`, or the middle of a short face.
export function clampAlong(f,t){
  const lo=f.lo+rule.keep,hi=f.hi-rule.keep
  if(lo>hi)return (f.lo+f.hi)/2
  return Math.max(lo,Math.min(hi,t))
}
// The player's spot for a position t along the face.
export const spotAt=(f,t,gap=rule.gap)=>({x:f.ox+f.tx*t+f.nx*gap,z:f.oz+f.tz*t+f.nz*gap})
// What the keys ask for in the world, from the view's heading a: forward is (-sin a,-cos a), right (cos a,-sin a).
export function intent(a,forward,side){
  const s=Math.sin(a),c=Math.cos(a)
  return {x:-s*forward+c*side,z:-c*forward-s*side}
}
// One step along the face: the part of the push along it, stopped at the ends. edge: -1 or 1 at an end pushed
// against, 0 otherwise. away: how much of the push points straight off the face (1 is straight away).
export function slide(f,t,move,dt,speed=rule.speed){
  const len=Math.hypot(move.x,move.z)
  const along=move.x*f.tx+move.z*f.tz,away=len?(move.x*f.nx+move.z*f.nz)/len:0
  const want=t+along*speed*dt,next=clampAlong(f,want)
  const edge=Math.abs(along)>.2&&next!==want?Math.sign(along):0
  return {t:next,edge,away,moving:Math.abs(next-t)>1e-6}
}
// Aiming pops out: over low cover standing up where one is, round the nearer end of high cover when close to it,
// else not at all (high cover in the middle of a wall has nothing to look round).
export function peekOf(f,t){
  if(f.kind==='low')return {kind:'over',t}
  if(t-f.lo<=rule.corner)return {kind:'left',t:f.lo-rule.out}
  if(f.hi-t<=rule.corner)return {kind:'right',t:f.hi+rule.out}
  return null
}
// Why the player leaves cover now, or null to stay. key: the cover key again; sprint; jump; away: the push off the
// face; gone: the cover itself went (a car drove off); busy: down, riding, swimming, a game, carrying.
export function leaveWhy({key,sprint,jump,away=0,gone,busy}={}){
  if(busy)return 'busy'
  if(gone)return 'gone'
  if(key)return 'key'
  if(sprint)return 'sprint'
  if(jump)return 'jump'
  if(away>=rule.away)return 'away'
  return null
}
// The pose in the snapshot, for the others: a, the angle of the normal (the back points against the cover); low
// crouches; peek is popped out.
export const hideOf=(f,peek)=>({a:Math.round(Math.atan2(f.nx,f.nz)*100)/100,low:f.kind==='low',peek:!!peek})
export function validHide(v){
  if(!v||typeof v!=='object'||!Number.isFinite(v.a)||Math.abs(v.a)>3.2)return undefined
  return {a:Math.round(v.a*100)/100,low:v.low===true,peek:v.peek===true}
}
// The heading that turns a figure's face along the normal (back to the cover): its face points (-sin a,-cos a).
export const facing=hide=>Math.atan2(-Math.sin(hide.a),-Math.cos(hide.a))
// Whether the cover stops a shot from `from` at the player `me` in the pose `hide`: not when popped out, and only
// from the far side, within about 70 degrees of straight across the face.
export function shielded(hide,me,from){
  if(!hide||hide.peek)return false
  const dx=from.x-me.x,dz=from.z-me.z,d=Math.hypot(dx,dz)
  if(!(d>.5))return false
  const nx=Math.sin(hide.a),nz=Math.cos(hide.a)
  return -(dx*nx+dz*nz)/d>=rule.shield
}
