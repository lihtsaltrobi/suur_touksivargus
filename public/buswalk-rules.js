// B1362: walking about inside a bus, trolleybus, tram or coach. Pure, so node tests and the server
// import it. A cabin is in the vehicle's own frame (it faces -z): x to the right, where the doors
// are, z back from the centre of the first section; a tram's later sections go on at z+(L+gap).
import {trainCabin} from './trainride-rules.js'
import {gap,shapes} from './transit-kinds-rules.js'
export {gap}
// B1821: the doors of section s, metres from its middle.
export const doorsIn=(c,s)=>c.doorsBy?.[s]||c.doors
// Single seats facing the front along both walls, cut away opposite the doors on the right.
function seats(c){
  const out=[],w=(c.half-c.aisle)/2
  for(let s=0;s<c.n;s++){
    const at=s*(c.L+gap),last=s===c.n-1
    for(let z=c.rows[0];z<=c.rows[1]+1e-6;z+=c.pitch)for(const side of [-1,1]){
      if(side>0&&(doorsIn(c,s).some(d=>Math.abs(d-z)<.8)||c.bar&&Math.abs(c.bar.z-z)<c.bar.hz))continue
      // B1478: a city bus has seats along the left wall at the back, facing the aisle (a: the way a seat faces).
      if(side<0&&c.side!=null&&last&&z>=c.side-1e-6||last&&c.bench&&z>c.bench-.7)continue
      for(const k of [0,1])out.push({x:side*(c.aisle+w*(k+.5)),z:at+z,hx:w/2,hz:.24,a:0})
    }
    if(c.side!=null&&s===c.n-1)for(let z=c.side+.03;z<c.bench-.7;z+=.48)out.push({x:-c.half+.27,z:at+z,hx:.27,hz:.23,a:-Math.PI/2})
    // A back bench of five across the last section's rear wall.
    if(c.bench&&s===c.n-1)for(let k=0;k<5;k++)out.push({x:-c.half+c.half*2*(k+.5)/5,z:at+c.bench,hx:c.half/5,hz:.24,a:0})
  }
  return out
}
function make(o){
  const c={r:.2,...o}
  c.seats=seats(c)
  // What the feet bump into: seats and the driver's cab.
  c.blocks=[...c.seats,...c.cab?[c.cab]:[],...c.bar?[c.bar]:[]]
  c.end=(c.n-1)*(c.L+gap)+c.L/2
  // The inner walls, for the camera.
  c.walls={x:c.half+.02,front:-c.L/2+.25,back:c.rear??c.end-.25,top:c.ceil-.12}
  return c
}
const bus={L:12,n:1,floor:.35,ceil:2.75,half:1.18,aisle:.42,doors:[-4.61,0,4.61],rows:[-3.4,4.3],pitch:.85,bench:5.5,side:3,
  front:-5.6,back:5.75,cab:{x:-.6,z:-5.2,hx:.62,hz:.95}}
const body=k=>({L:shapes[k].length,n:shapes[k].sections,doorsBy:shapes[k].doors,doors:shapes[k].doors[0]})
export const cabins={
  1:make(bus),2:make(bus),
  // B1821: the 18 m bus with a joint; the new tram, whose nose leaves the saloon shorter (rearAt: where its back wall
  // stands in the last section); the old tram of two sections.
  long:make({...bus,...body('long'),rows:[-1.9,3.6],bench:3.9,side:1.5,front:-4,back:9.2+4.15,cab:{x:-.6,z:-3.6,hx:.62,hz:.95}}),
  4:make({...bus,...body(4),rows:[-1.4,3.5],bench:3.4,side:null,rearAt:3.7,rear:20+3.5,wide:1.3,front:-2.95,back:20+3.1,cab:{x:0,z:-4,hx:1.2,hz:.8}}),
  old:make({...bus,...body('old'),rows:[-1.5,3.5],bench:3.85,side:null,wide:1.24,front:-3.15,back:9.3+3.95,cab:{x:0,z:-4,hx:1.2,hz:.55}}),
  // The coaches (coach-cabin.js): seats two by two from z -4.5 every .86 m, the floor over the hold. B1408: bar is the
  // counter with the free coffee machine, half way along on the right. ceil, shelf and rear keep the camera at eye
  // height, below the lockers over the seats (shelf over the floor) and off the back wall.
  8:make({L:13.6,n:1,floor:1.3,ceil:3.2,shelf:1.55,rear:6.3,half:1.07,aisle:.21,doors:[-5.55],rows:[-4.5,5.9],pitch:.86,
    front:-5.7,back:6.3,r:.15,cab:{x:-.66,z:-5.98,hx:.55,hz:.82},bar:{x:.66,z:1.09,hx:.41,hz:.76}}),
  // B1438: the Vikerrong trains, bays of seats in every car (trainride-rules.js).
  16:trainCabin(16),32:trainCabin(32)
}
// By the body (transit-kinds-rules.js bodyOf), which for most is the line's mode.
export const cabin=body=>cabins[body]||null
const inside=(c,x,z,r)=>Math.abs(x)<=c.half-r+1e-9&&z>=c.front-1e-9&&z<=c.back+1e-9
const blocked=(c,x,z,r)=>c.blocks.some(b=>Math.abs(x-b.x)<b.hx+r-1e-9&&Math.abs(z-b.z)<b.hz+r-1e-9)
// The nearest place to (x,z) where someone of radius r stands: in the cabin, out of seats and the cab.
export function clamp(c,x,z,r=c.r){
  if(!Number.isFinite(x))x=0
  if(!Number.isFinite(z))z=0
  x=Math.max(-c.half+r,Math.min(c.half-r,x));z=Math.max(c.front,Math.min(c.back,z))
  for(let pass=0;pass<3;pass++){
    let hit=false
    for(const b of c.blocks){
      if(Math.abs(x-b.x)>=b.hx+r||Math.abs(z-b.z)>=b.hz+r)continue
      // Step out of the block by the shortest way that stays in the cabin.
      let ways=[[b.x-b.hx-r,z],[b.x+b.hx+r,z],[x,b.z-b.hz-r],[x,b.z+b.hz+r]].filter(([u,v])=>inside(c,u,v,r))
      const clear=ways.filter(([u,v])=>!blocked(c,u,v,r))
      if(clear.length)ways=clear
      if(!ways.length)continue
      ;[x,z]=ways.reduce((m,q)=>Math.hypot(q[0]-x,q[1]-z)<Math.hypot(m[0]-x,m[1]-z)?q:m)
      hit=true
    }
    if(!hit)break
  }
  return {x,z}
}
// Which body section a cabin z is in.
export const section=(c,z)=>Math.max(0,Math.min(c.n-1,Math.floor((z+c.L/2+gap/2)/(c.L+gap))))
// A cabin point in the world: boxes are the vehicle's placed sections (buses.js v.boxes, x,y,z,a),
// so the spot rides along through every pull-away, brake, curve and stop. a is that section's yaw.
export function toWorld(c,boxes,x,z){
  const i=section(c,z),b=boxes[i]||boxes[0],u=z-i*(c.L+gap),cs=Math.cos(b.a),sn=Math.sin(b.a)
  return {x:b.x+x*cs+u*sn,y:b.y+c.floor,z:b.z-x*sn+u*cs,a:b.a}
}
// A step of walking: forward and side (-1..1) at speed m/s for dt, looking yaw a in the cabin.
export function step(c,s,forward,side,speed,dt){
  const sn=Math.sin(s.a),cs=Math.cos(s.a),f=forward*speed*dt,l=side*speed*dt
  return {...clamp(c,s.x-sn*f+cs*l,s.z-cs*f-sn*l),a:s.a}
}
// The free seat within reach of (x,z): taken lists where others stand.
export function freeSeat(c,x,z,taken=[],reach=1){
  let best=null,near=reach
  for(const s of c.seats){
    const d=Math.hypot(s.x-x,s.z-z)
    if(d<near&&!taken.some(t=>Math.hypot(t.x-s.x,t.z-s.z)<.45)){near=d;best=s}
  }
  return best
}
// The nearest door, as the cabin point just outside it on the kerb side.
export function doorway(c,z){
  let best=null
  if(c.doorsAt){for(const u of c.doorsAt)if(!best||Math.abs(u-z)<Math.abs(best.z-z))best={x:c.half+1.1,z:u};return best}
  for(let s=0;s<c.n;s++)for(const d of doorsIn(c,s)){const u=s*(c.L+gap)+d;if(!best||Math.abs(u-z)<Math.abs(best.z-z))best={x:c.half+1.1,z:u}}
  return best
}
// The camera behind the eye at (x,z) looking yaw a, pulled in so it stays within the cabin walls;
// local x, y over the floor, z and how far back it is.
export function eye(c,s,pitch=.126,back=1.7){
  const sn=Math.sin(s.a),cs=Math.cos(s.a),{x:wx,front,back:end,top}=c.walls
  let d=back
  for(const [p,v,lo,hi] of [[s.x,sn,-wx+.1,wx-.1],[s.z,cs,front,end]]){
    if(v>1e-6)d=Math.min(d,(hi-p)/v)
    else if(v<-1e-6)d=Math.min(d,(lo-p)/v)
  }
  // B1478: and out of the driver's cab, which has glass above its low walls.
  const b=c.cab,e=.08
  if(b&&!(Math.abs(s.x-b.x)<b.hx+e&&Math.abs(s.z-b.z)<b.hz+e)){
    let t0=0,t1=d
    for(const [p,v,m,h] of [[s.x,sn,b.x,b.hx+e],[s.z,cs,b.z,b.hz+e]]){
      if(Math.abs(v)<1e-9){if(Math.abs(p-m)>=h)t0=Infinity;continue}
      const a=(m-h-p)/v,q=(m+h-p)/v;t0=Math.max(t0,Math.min(a,q));t1=Math.min(t1,Math.max(a,q))
    }
    if(t0<=t1)d=t0
  }
  d=Math.max(0,d)
  const x=s.x+sn*d
  let z=s.z+cs*d,cap=top-c.floor
  // B1408: over the seats the lockers are above you, and turned to a side you look past your own shoulder.
  if(c.shelf){
    cap-=Math.max(0,Math.min(1,(Math.abs(x)-.2)/.35))*Math.max(0,cap-c.shelf)
    z=Math.max(front,Math.min(end,z-sn*Math.abs(sn)*.45))
  }
  return {x,y:Math.max(.6,Math.min(cap,1.95+d*Math.tan(pitch))),z,d}
}
// A standing spot from a snapshot, clamped to the cabin of that kind; undefined if unusable.
export function validStand(s,mode){
  const c=cabin(mode)
  if(!c||!s||typeof s!=='object'||![s.x,s.z].every(Number.isFinite))return undefined
  const a=Number.isFinite(s.a)?s.a-2*Math.PI*Math.round(s.a/(2*Math.PI)):0
  // B1438: sitting in a train seat, which is where no one could stand (B1478: or a bus seat).
  const seat=s.sit&&c.seats.find(q=>Math.abs(q.x-s.x)<.02&&Math.abs(q.z-s.z)<.02)
  const q=seat||clamp(c,s.x,s.z)
  return {x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100,a:Math.round(a*1000)/1000,...seat&&{sit:1}}
}
