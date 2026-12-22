import {T} from './art.js'
import {inside,solid} from './city.js'

export const enclosed=type=>Object.hasOwn(vehicles,type)&&!!vehicles[type].mass
export {vehicles} from './motion.js'
import {vehicles,controls,contact} from './motion.js'
import {normalAt,split,throwDistance} from './crash.js'
import {impact as crashRule,weight} from './mass-rules.js'
import {threshold} from './crash-rules.js'
import {body,collide,own} from './collide-rules.js'
import {coming} from './police-ram-rules.js' // B1807
export {crashWear} from './crash.js'
const twoWheels=type=>!enclosed(type)
// B1297: the last hit, for the sparks (sparks.js): where (x, z, inside the solid), the solid's normal towards the
// vehicle, the way it went (ux, uz) and the speeds into and along the solid (m/s). n counts the hits.
// B1147: after a hit on a vehicle that was shoved (collide-rules.js), other is that vehicle and hit the answer.
// B1807: met is the vehicle that stood in the way, shoved or not, mine the player's own speed into it and theirs its
// speed towards the player, so the police know who drove into whom.
export const lastHit={n:0,other:null,hit:null,met:null,mine:0,theirs:0}
// B1147: a vehicle still sliding from a shove, ride → {vx, vz, w}, so a second hit meets it moving (rides.js).
export const sliding=new WeakMap()

// B1359: broad phase once per frame, before the 18 cm contact steps.
// The centre travels at most travel metres. The nose and tail may turn
// through any angle, and inside() expands both local axes of a rotated box.
export function sweepWalls(p,walls,travel,length,r){
  const reach=travel+length,boxReach=reach+Math.SQRT2*r,polyReach=reach+r
  return walls.filter(b=>{
    if(b.h<=p.y+.32)return false
    if(b.line)return !(b.minX>p.x+polyReach||b.maxX<p.x-polyReach||
                       b.minZ>p.z+polyReach||b.maxZ<p.z-polyReach)
    // The sum of half-extents bounds either world axis for every yaw.
    const extent=boxReach+(b.w+b.d)/2
    return Math.abs(b.x-p.x)<=extent&&Math.abs(b.z-p.z)<=extent
  })
}

// Sweep the body in small steps so a fast car cannot cross a thin wall.
// Sample the turn as well as the translation, including the rear overhang.
export function drive(p,throttle,dt,walls,nearby,options={}){
  const {r,length}=vehicles[p.ride]
  const turn=controls(p,throttle,options.steer||0,options.brake,dt,options.grade,options.surface,options.hold)
  // Cars report the path they slid along this frame (forward and sideways
  // from the heading they started with); two-wheelers go along the nose.
  const [X,Y]=p.move||[p.speed*dt,0]
  const travel=Math.hypot(X,Y),steps=Math.ceil((travel+length*Math.abs(turn))/.18)
  if(!steps)return 0
  walls=sweepWalls(p,walls,travel,length,r)
  // Five metres bounds a parked van's diagonal half-extent padded by r.
  // Include our own overhang and the whole step even at turbo speed.
  const range=Math.max(10,travel+length+5)
  let obstacles=nearby.filter(v=>(v.x-p.x)**2+(v.z-p.z)**2<range*range&&
    (v.y===undefined||Math.abs(v.y-p.y)<1.6)).map(v=>{
    const spec=vehicles[v.type],b=solid(v.x,v.z,spec.r*2,(spec.length+spec.r)*2,p.y+2,v.a)
    b.ride=v;return b
  })
  // B1546: the hardest blow of what gave way on the way (mass-rules.js), for the damage.
  let felt=0
  // B1396: a lorry is too long for three probes.
  const probes=length>2?[length,length/2,0,-length/2,-length]:[length,0,-length]
  const s0=Math.sin(p.a),c0=Math.cos(p.a)
  const stepX=(-s0*X-c0*Y)/steps,stepZ=(-c0*X+s0*Y)/steps
  step:for(let i=0;i<steps;i++){
    const a=p.a+turn/steps,dx=-Math.sin(a),dz=-Math.cos(a)
    const x=p.x+stepX,z=p.z+stepZ
    for(const offset of probes){
      const u=x+dx*offset,v=z+dz*offset
      const oldX=p.x-Math.sin(p.a)*offset,oldZ=p.z-Math.cos(p.a)*offset
      const hit=b=>b.h>p.y+.32&&inside(b,u,v,r)&&!inside(b,oldX,oldZ,r)
      const b=walls.find(hit)||obstacles.find(hit)
      if(b){
        // B920: only the speed into the wall counts as impact. A shallow
        // scrape keeps most of the speed along the wall and turns onto it.
        const speed=Math.hypot(p.speed,p.side||0),go=Math.hypot(stepX,stepZ),back=p.speed<0?-1:1,angle=go?Math.atan2(-stepX,-stepZ):p.a
        // B1384, B1546: what a lamp post, a bench or a parked scooter does is the one crash rule of mass-rules.js.
        // knock() breaks the thing, bump() sends the light vehicle flying; one that stands stops the car like a wall.
        // B1147: one vehicle on another is the shove below, even a lorry on a car, not a light thing knocked away
        // (another player's car still gets bump(), which tells them).
        const meets=b.ride&&options.shove&&!twoWheels(p.ride)&&enclosed(b.ride.type)&&typeof b.ride.ride!=='string'
        const o=b.thing?options.knock?.(b.thing,speed,angle):b.ride&&speed&&!meets?crashRule(weight(p.ride),speed,b.ride.type,weight(b.ride.type,!!b.ride.ride)):null
        if(o&&o.gives!=='stops'&&(b.thing||options.bump?.(b.ride,o,angle))){
          if(b.thing)walls=walls.filter(w=>w.thing!==b.thing)
          else obstacles=obstacles.filter(s=>s!==b)
          if(speed){p.speed*=o.after/speed;if(p.side)p.side*=o.after/speed}
          felt=Math.max(felt,o.blow)
          Object.assign(lastHit,{n:lastHit.n+1,x:u,z:v,nx:Math.sin(p.a)*back,nz:Math.cos(p.a)*back,ux:-Math.sin(p.a)*back,uz:-Math.cos(p.a)*back,normal:speed-o.after,along:0,other:null,hit:null,met:null})
          // B1536: a rider who feels it goes down there and flies on over it.
          if(twoWheels(p.ride)&&o.blow>threshold){
            p.speed=p.side=p.yaw=0;delete p.move
            p.hurl={speed,a:angle,at:Date.now(),x:p.x,z:p.z}
            return felt
          }
          i--;continue step
        }
        const ux=go?stepX/go:-Math.sin(p.a)*back,uz=go?stepZ/go:-Math.cos(p.a)*back
        const n=normalAt(b,oldX,oldZ),{normal,along,into}=split(speed,ux,uz,n)
        // B1147: a car, van or lorry that meets another vehicle shares the blow by weight (collide-rules.js): both
        // move on, each dented by its own share. shove() moves the other one and says whether it could.
        if(b.ride&&options.shove&&!twoWheels(p.ride)){
          const moving=sliding.get(b.ride)||b.ride.car&&sliding.get(b.ride.car),B=body(b.ride.type,{x:b.ride.x,z:b.ride.z,a:b.ride.a||0,speed:b.ride.speed||0,kg:b.ride.kg,ridden:!!b.ride.ride})
          if(moving)Object.assign(B,moving)
          const A=body(p.ride,{x:p.x,z:p.z,a:p.a,speed:p.speed,side:p.side||0,yaw:p.yaw||0})
          const cx=u-n[0]*r,cz=v-n[1]*r,hit=collide(A,B,cx,cz,n[0],n[1]),theirs=B.vx*n[0]+B.vz*n[1]
          if(hit.j&&options.shove(b.ride,hit,B,{x:cx,z:cz,nx:n[0],nz:n[1]})){
            const after=own(A,hit.a.vx,hit.a.vz)
            p.speed=after.speed;p.side=after.side;p.yaw=hit.a.w;delete p.move
            Object.assign(lastHit,{n:lastHit.n+1,x:cx,z:cz,nx:n[0],nz:n[1],ux,uz,normal:hit.closing,along,other:b.ride,hit,met:b.ride,mine:hit.closing-theirs,theirs})
            return Math.max(felt,hit.a.blow)
          }
        }
        const heading=Math.atan2(-(ux+into*n[0])*back,-(uz+into*n[1])*back)
        // Turning must not swing the nose or tail into a solid.
        const clear=[length,0,-length].every(o=>!walls.concat(obstacles).some(s=>s.h>p.y+.32&&inside(s,p.x-Math.sin(heading)*o,p.z-Math.cos(heading)*o,r)))
        if(into<.5&&along>1&&clear){p.a=heading;p.speed=along*.85*back}
        else p.speed=0
        p.side=p.yaw=0;delete p.move
        // A rider flies on over a vehicle, but off a wall only along it, with a little bounce.
        if(twoWheels(p.ride)&&normal>0){
          const wall=walls.includes(b),bounce=.25*normal,k=wall?into+bounce/speed:0
          p.hurl={speed:wall?Math.hypot(along,bounce):speed,a:Math.atan2(-ux-n[0]*k,-uz-n[1]*k),at:Date.now(),x:p.x,z:p.z}
        }
        Object.assign(lastHit,{n:lastHit.n+1,x:u,z:v,nx:n[0],nz:n[1],ux,uz,normal,along,other:null,hit:null,met:b.ride||null,mine:normal,theirs:b.ride?coming(b.ride.speed,b.ride.a,n[0],n[1]):0})
        return Math.max(normal,felt)
      }
    }
    p.x=x;p.z=z;p.a=a
    for(const walker of options.walkers||[]){
      const impact=contact(p,walker)
      if(!impact)continue
      options.onContact?.(walker,impact)
      // At walking pace the car keeps rolling and nudges the person along;
      // a harder hit costs speed.
      if(p.side)p.side*=impact.strength<3?1:.72
      if(twoWheels(p.ride)&&impact.strength>=3)p.hurl={speed:Math.abs(p.speed),a:p.a+(p.speed<0?Math.PI:0),at:Date.now(),x:p.x,z:p.z}
      p.speed=impact.strength<3?Math.sign(p.speed)*Math.min(Math.abs(p.speed),2.5):p.speed*(twoWheels(p.ride)?0:.72)
      return felt
    }
  }
  return felt
}

// B920: a rider thrown off a two-wheeler flies on along the crash path, as
// far as the speed carries, but stops at the first wall (slide). Returns the
// push main.js plays out on the ground; null without a fresh crash.
export function fling(p,at,walls){
  const h=p.hurl;delete p.hurl
  if(!h||Date.now()-h.at>3000)return null
  // From the saddle, not the side step off the bike, which may be past a thin wall.
  if(Number.isFinite(h.x)){p.x=h.x;p.z=h.z}
  const distance=slide({x:p.x,y:p.y,z:p.z},h.a,throwDistance(h.speed),walls)
  const reach=Math.hypot(distance.x-p.x,distance.z-p.z)
  p.fallAngle=h.a
  return reach>.05?{angle:h.a,at,duration:.35+reach*.07,distance:reach,used:0}:null
}
export function slide(position,angle,distance,walls){
  const steps=Math.ceil(distance/.12)
  for(let i=0;i<steps;i++){
    const x=position.x-Math.sin(angle)*distance/steps,z=position.z-Math.cos(angle)*distance/steps
    if(walls.some(b=>b.h>position.y+.32&&inside(b,x,z,.32)))break
    position.x=x;position.z=z
  }
  return position
}
// Simulate a short fall in the actor's local frame at fixed 60 Hz. The rigid
// torso and each independent limb follow particles joined by length constraints.
const V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0)
export function tumble(since=0,directed=false){
  // The fall timestamp travels in snapshots. Sample only at creation so a
  // spectator joining halfway through reconstructs exactly the same motion.
  let seed=Math.floor(since)>>>0
  function draw(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const angle=(draw()-.5)*(directed?.6:2*Math.PI)
  const dx=Math.sin(angle),dz=-Math.cos(angle),force=3.7+draw()*1.25
  const launch=.4+draw()*.9
  const impulse=(x,y,z,along,across,vy,r)=>
    joint(x,y,z,dx*along-dz*across,vy,dz*along+dx*across,r)
  const nodes=[],links=[]
  function joint(x,y,z,vx,vy,vz,r){
    const p=new V(x,y,z)
    nodes.push({p,last:p.clone().sub(new V(vx,vy,vz).multiplyScalar(1/60)),r})
    return p
  }
  const link=(a,b)=>links.push([a,b,a.distanceTo(b)])
  const hip=impulse(0,.91,0,.38,0,launch,.2),head=impulse(0,1.81,0,force,0,launch,.24)
  link(hip,head)
  const limbs=[-1,1].map(side=>{
    const knee=impulse(side*.116,.495,0,.4+draw(),side*.55,launch*.6,.12)
    const foot=impulse(side*.116,.1,0,-1-draw(),side*.45,launch+draw(),.1)
    const shoulder=impulse(side*.268,1.455,0,force*.67,0,launch,.13)
    const elbow=impulse(side*.268,1.145,0,1+draw(),side*1.6,launch,.105)
    const hand=impulse(side*.268,.8,-.065,draw()*3,side*(2+draw()*2),1+draw()*2,.11)
    link(hip,knee);link(knee,foot)
    link(hip,shoulder);link(head,shoulder);link(shoulder,elbow);link(elbow,hand)
    return {knee,foot,shoulder,elbow,hand}
  })
  link(limbs[0].shoulder,limbs[1].shoulder)
  const delta=new V()
  let frame=0
  function step(){
    for(const {p,last,r} of nodes){
      const velocity=delta.copy(p).sub(last).multiplyScalar(.99)
      if(p.y<=r+.001)velocity.multiplyScalar(.62)
      last.copy(p);p.add(velocity);p.y-=14/3600
    }
    for(let i=0;i<6;i++){
      for(const [a,b,length] of links){
        const d=delta.copy(b).sub(a)
        d.multiplyScalar(.5*(1-length/Math.max(.0001,d.length())))
        a.add(d);b.sub(d)
      }
      for(const {p,r} of nodes)p.y=Math.max(r,p.y)
    }
  }
  return (model,age)=>{
    while(frame<Math.min(78,Math.floor(age*60))){step();frame++}
    const {body,legs,shins,arms,forearms}=model.userData.joints
    const recover=T.MathUtils.smoothstep(age,1.1,1.65)
    const rest=new V(0,.91,0),center=hip.clone().lerp(rest,recover)
    function orient(o,axis,from,to,parentRotation){
      const direction=to.clone().sub(from).normalize()
      if(parentRotation)direction.applyQuaternion(parentRotation.clone().invert())
      o.quaternion.setFromUnitVectors(axis,direction).slerp(new T.Quaternion(),recover)
    }
    orient(body,up,hip,head)
    body.position.copy(center).sub(rest.applyQuaternion(body.quaternion))
    // The shoe and fist extend past the simulated ankle and wrist. Test the
    // rendered endpoints too, including during the blend back to standing.
    let lift=0
    limbs.forEach(({knee,foot,elbow,hand},i)=>{
      const leg=legs[i]
      leg.position.copy(center);leg.position.x+=(i?1:-1)*.116
      orient(leg,down,hip,knee);orient(shins[i],down,knee,foot,leg.quaternion)
      const shin=shins[i]
      for(const z of [-.24,.13]){
        const sole=delta.set(0,-.49,z).applyQuaternion(shin.quaternion).add(shin.position)
        lift=Math.max(lift,-sole.applyQuaternion(leg.quaternion).add(leg.position).y)
      }
      const arm=arms[i],shoulder=arm.position.clone().applyQuaternion(body.quaternion).add(body.position)
      orient(arm,down,shoulder,elbow,body.quaternion)
      const world=body.quaternion.clone().multiply(arm.quaternion)
      const fore=forearms[i]
      orient(fore,down,elbow,hand,world)
      const fist=delta.set(0,-.342,-.065).applyQuaternion(fore.quaternion).add(fore.position)
      lift=Math.max(lift,.08-fist.applyQuaternion(world).add(shoulder).y)
    })
    body.position.y+=lift
    for(const leg of legs)leg.position.y+=lift
  }
}
// Keyboard movement as a unit vector, so a diagonal is no faster than straight ahead.
export function stride(forward,side){
  const run=Math.hypot(forward,side)
  return run?[forward/run,side/run]:[0,0]
}
