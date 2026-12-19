// B1147 (M078, after B729 and B1546): two vehicles that meet share the blow by their weight. A lorry hardly slows down
// on a small car and the car is shoved off and spun; a scooter bounces off a van; two equal cars share it half and
// half. Head-on the blow goes through both centres; from the side it pushes the other one sideways and turns it round
// its centre. A little bounce (restitution) and the friction of the sheet metal keep the cars from flying. Each one
// is dented by the blow it got (blow: the speed of a wall hit that does the same, crash.js dent, crush and glass),
// not both by the same. Then the shoved one slides on its locked tyres to a stop (rest). physics.js drive() asks it,
// rides.js shoves a parked one and accident.js a car of the traffic. No drawing and no game state here.
import {hulls} from './thing-rules.js'
import {weight,masses} from './mass-rules.js'

// How much of the speed they meet with comes back out (0: they stick, 1: they bounce like balls). Cars crumple.
export const bounce=.15
// The friction of sheet metal on sheet metal: the blow along the contact is at most this share of the one across.
export const rub=.3
// A shoved car's tyres slide on the asphalt: m/s² it slows down with, and the longest slide a crash gives.
export const skid=6.5,farthest=14,longest=2.6
// The fastest a blow spins one (rad/s): a light scooter clipped off its centre would whirl like a top, and does not.
export const spinCap=5
// Width and length (m) of what is not in hulls: a bus and a tram.
const sizes={bus:[2.55,12],tram:[2.65,30]}
export const sizeOf=type=>hulls[type]?.size||sizes[type]||hulls.Car.size
// A moving body: weight, centre, heading a (forward is (-sin a, -cos a) as everywhere in the game), its velocity in
// the world (vx, vz) and yaw rate w (da/dt), and size [width, length].
export function body(type,{x=0,z=0,a=0,speed=0,side=0,yaw=0,kg,ridden=true}={}){
  const size=sizeOf(type),m=kg??(masses[type]?weight(type,ridden):1300)
  // side is the speed towards increasing heading, along (-cos a, sin a) (motion.js).
  const vx=-Math.sin(a)*speed-Math.cos(a)*side,vz=-Math.cos(a)*speed+Math.sin(a)*side
  return {type,kg:m,x,z,a,vx,vz,w:yaw,size,inertia:m*(size[0]**2+size[1]**2)/12}
}
// The speed along the nose and sideways, back in the vehicle's own frame (p.speed, p.side).
export const own=(b,vx=b.vx,vz=b.vz)=>({speed:-Math.sin(b.a)*vx-Math.cos(b.a)*vz,side:-Math.cos(b.a)*vx+Math.sin(b.a)*vz})
// A point's velocity on a turning body: v + w × r, which with the game's heading is v + w·(rz, -rx).
const pointVelocity=(b,rx,rz)=>[b.vx+b.w*rz,b.vz-b.w*rx]
const turnOf=(rx,rz,dx,dz)=>rz*dx-rx*dz

// A meets B at the point (cx, cz); (nx, nz) is the unit normal of B's side there, towards A. Answers the new
// velocities and yaw rates of both (a, b: {vx, vz, w, blow, dv}) and the impulse (j across, jt along, N·s), without
// changing A or B. blow is the speed of a wall hit that dents the same: the share of the closing speed one gets.
export function collide(A,B,cx,cz,nx,nz,e=bounce,mu=rub){
  const ax=cx-A.x,az=cz-A.z,bx=cx-B.x,bz=cz-B.z
  const [pax,paz]=pointVelocity(A,ax,az),[pbx,pbz]=pointVelocity(B,bx,bz)
  const rx=pax-pbx,rz=paz-pbz,closing=-(rx*nx+rz*nz)
  const out={j:0,jt:0,closing:Math.max(0,closing),
    a:{vx:A.vx,vz:A.vz,w:A.w,blow:0,dv:0},b:{vx:B.vx,vz:B.vz,w:B.w,blow:0,dv:0}}
  if(closing<=0)return out
  const reach=(dx,dz)=>1/A.kg+1/B.kg+turnOf(ax,az,dx,dz)**2/A.inertia+turnOf(bx,bz,dx,dz)**2/B.inertia
  const j=(1+e)*closing/reach(nx,nz)
  // Along the contact: the rub stops the sliding of the two sheets on each other, as far as friction allows.
  const tx=-nz,tz=nx,slide=rx*tx+rz*tz
  const jt=-Math.sign(slide)*Math.min(Math.abs(slide)/reach(tx,tz),mu*j)
  const ix=nx*j+tx*jt,iz=nz*j+tz*jt
  const apply=(o,b,rx,rz,s)=>{
    o.vx=b.vx+s*ix/b.kg;o.vz=b.vz+s*iz/b.kg;o.w=Math.max(-spinCap,Math.min(spinCap,b.w+s*turnOf(rx,rz,ix,iz)/b.inertia))
    o.dv=Math.hypot(o.vx-b.vx,o.vz-b.vz);o.blow=j/(b.kg*(1+e))
  }
  apply(out.a,A,ax,az,1);apply(out.b,B,bx,bz,-1)
  out.j=j;out.jt=jt
  return out
}
// Where a shoved one comes to rest: it slides on, slowing down evenly (skid), and turns as it slides, its spin
// dying out at the same time. The ease 1-(1-f)² of rides.js flown() is exactly this. Answers the way (dx, dz),
// the turn (rad) and the seconds it takes; capped so a crash never sends a car across the town.
export function rest(o,size=hulls.Car.size){
  const speed=Math.hypot(o.vx,o.vz),reach=Math.hypot(size[0],size[1])/Math.sqrt(12)
  // The spin stops by the tyres too: a turn of w is slowed by skid over the body's turning reach.
  let time=Math.max(speed/skid,Math.abs(o.w)*reach/skid)
  time=Math.min(longest,time)
  let far=speed*time/2
  const k=far>farthest?farthest/far:1
  far*=k
  return {dx:speed?o.vx/speed*far:0,dz:speed?o.vz/speed*far:0,far,turn:o.w*time/2*k,time:time*Math.sqrt(k),angle:Math.atan2(-o.vx,-o.vz)}
}

// For the tests and the check: A at kmh meets B. how:
//   'head'   both at kmh towards each other, nose to nose, a little off centre as real head-ons are,
//   'side'   A into the flank of B standing across its way, a metre (a quarter of a short one) behind B's centre,
//   'parked' A into the back of B standing in its way, straight.
export function meet(typeA,typeB,kmh=50,how='head',kgA,kgB){
  const v=kmh/3.6,[,la]=sizeOf(typeA),[wb,lb]=sizeOf(typeB)
  const A=body(typeA,{x:0,z:0,a:0,speed:v,kg:kgA})
  let B,cx,cz,n
  if(how==='head'){B=body(typeB,{x:.4,z:-(la+lb)/2,a:Math.PI,speed:v,kg:kgB});cx=.2;cz=-la/2;n=[0,1]}
  else if(how==='side'){B=body(typeB,{x:-Math.min(1,lb/4),z:-(la/2+wb/2),a:Math.PI/2,kg:kgB});cx=0;cz=-la/2;n=[0,1]}
  else{B=body(typeB,{x:0,z:-(la+lb)/2,a:0,kg:kgB});cx=0;cz=-la/2;n=[0,1]}
  const hit=collide(A,B,cx,cz,n[0],n[1])
  const after=(b,o)=>({kmh:Math.hypot(o.vx,o.vz)*3.6,...own(b,o.vx,o.vz),spin:o.w,blow:o.blow,rest:rest(o,b.size)})
  return {A,B,hit,a:after(A,hit.a),b:after(B,hit.b)}
}
