// B956: what a wall does to who runs into it, a vehicle or a walker. Pure rules for physics.js drive() and movement.js.
//
// A vehicle used to have two answers to a wall: under 30 degrees its nose snapped onto the wall within one frame, over
// that it stopped dead. Now the wall pushes back where it was touched, as in any rigid-body game: an impulse along its
// normal that takes the speed into it (and gives a little back), and the friction of the sheet metal along it. Off the
// centre it also turns the car, so the nose is thrown off, the tail comes round and slaps, and the tyres (motion.js) catch
// the slide. The method is the usual one: Chris Hecker, "Rigid Body Dynamics, part 3: Collision Response" (Game
// Developer, 1997), and Box2D-Lite's contact with restitution and Coulomb friction (Erin Catto, GDC 2006); own code.
import {hulls} from './thing-rules.js'
import {rub} from './collide-rules.js'

// The share of the speed into the wall that comes back: a bumper gives at walking pace, the sheet metal crumples at speed;
// leaning on a wall (under rest m/s) does not bounce at all, or a car held against it would tremble.
export const rest=.6
export const springy=closing=>closing<rest?0:.08+.22*Math.exp(-closing/5)
// Below this (m/s into the wall) a touch goes on from the one before: no new blow, thud or dent.
export const blowFrom=.5
// The fastest a wall turns a car (rad/s); more than between cars (collide-rules.js), as a wall does not give way.
export const spinMost=8
// The radius of gyration squared (m²): the same box as collide-rules.js body().
const boxes={}
export const gyration=type=>boxes[type]??=((hulls[type]||hulls.Car).size[0]**2+(hulls[type]||hulls.Car).size[1]**2)/12

// A car of type at x,z with the velocity vx,vz and the yaw rate w touches a wall at the point cx,cz; nx,nz is the wall's
// normal towards it; ox,oz how fast the wall itself moves (a bus). Answers in `out`, one shared object, so that a
// scrape makes no garbage: the new vx,vz,w and closing, the speed into the wall at the point that touched.
const out={vx:0,vz:0,w:0,closing:0}
export function rebound(type,x,z,vx,vz,w,cx,cz,nx,nz,ox=0,oz=0){
  const rx=cx-x,rz=cz-z,k=gyration(type),tx=-nz,tz=nx
  // A point's velocity on a turning body is v + w·(rz, -rx) with the game's heading (collide-rules.js).
  const px=vx+w*rz-ox,pz=vz-w*rx-oz,closing=-(px*nx+pz*nz)
  out.vx=vx;out.vz=vz;out.w=w;out.closing=Math.max(0,closing)
  if(closing<=0)return out
  const an=rz*nx-rx*nz,at=rz*tx-rx*tz
  const j=(1+springy(closing))*closing/(1+an*an/k),slide=px*tx+pz*tz
  const f=-Math.sign(slide)*Math.min(Math.abs(slide)/(1+at*at/k),rub*j)
  out.vx+=nx*j+tx*f;out.vz+=nz*j+tz*f
  out.w=Math.max(-spinMost,Math.min(spinMost,w+(an*j+at*f)/k))
  return out
}

// Where a circle at x,z touches b: the nearest point of a box, so that a post off the middle of the bumper turns the car;
// of a house line, the point r behind its normal n.
export function touching(b,x,z,n,r){
  if(b.line)return [x-n[0]*r,z-n[1]*r]
  const dx=x-b.x,dz=z-b.z,u=Math.max(-b.w/2,Math.min(b.w/2,dx*b.c-dz*b.s)),v=Math.max(-b.d/2,Math.min(b.d/2,dz*b.c+dx*b.s))
  return [b.x+u*b.c+v*b.s,b.z-u*b.s+v*b.c]
}

// A two-wheeler, a board or a quad has no sideways slide: it goes where its wheel points. Meeting a wall at up to `most`
// from along it, the wall turns the wheel, as a kerb does, at `turn` radians a second, and it loses speed by how far it is
// turned (loss for each radian), the same at any frame rate. More squarely than that it bounces back off its front wheel.
export const deflect={most:65*Math.PI/180,turn:9,loss:.6}

// ---- On foot. Going at a wall the walker slides along it with what is left of the step, whichever way the wall is
// turned. Before, the step was tried along the map's x and then its z: right for a house that stands square on the map,
// but at one turned to it both were refused and the player stood still (Tallinn's streets run every way).
// to: {x,z}, moved in place by up to dx,dz. blocker(x0,z0,x1,z1) says what stands in the way of that step, or nothing;
// normal(b,x,z) its normal there. Answers the last thing that stopped a part of the step, or null.
const hair=1e-4
export function slideAlong(to,dx,dz,blocker,normal){
  const x=to.x,z=to.z
  if(!dx&&!dz)return null
  let b=blocker(x,z,x+dx,z+dz)
  if(!b){to.x=x+dx;to.z=z+dz;return null}
  const first=b
  // Along the first wall, then along the first and the second, then along the second alone: a house front of many
  // pieces side by side stands in the way with the narrow end of the next piece too, which is no wall at all.
  let ux=dx,uz=dz
  for(let i=0;i<3;i++){
    if(i===2){ux=dx;uz=dz}
    const n=normal(b,x,z),into=ux*n[0]+uz*n[1]
    if(into>=0)break // it closes in from the side (the edge of a passage): the old way below
    ux-=n[0]*(into-hair);uz-=n[1]*(into-hair)
    if(ux*dx+uz*dz<=0){if(i===1)continue;break}
    const next=blocker(x,z,x+ux,z+uz)
    if(!next){to.x=x+ux;to.z=z+uz;return first}
    if(!i)b=next
  }
  if(!blocker(x,z,x+dx,z))to.x=x+dx
  if(!blocker(to.x,z,to.x,z+dz))to.z=z+dz
  return first
}
