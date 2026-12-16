import {T} from './art.js'
import {inside,solid} from './city.js'

export const enclosed=type=>Object.hasOwn(vehicles,type)&&type!=='Bolt'&&type!=='Moto'
export {vehicles} from './motion.js'
import {vehicles,controls,contact} from './motion.js'
import {normalAt,split,throwDistance} from './crash.js'
export {crashWear} from './crash.js'
const twoWheels=type=>type==='Bolt'||type==='Moto'

// Sweep the body in small steps so a fast car cannot cross a thin wall.
// Sample the turn as well as the translation, including the rear overhang.
export function drive(p,throttle,dt,walls,nearby,options={}){
  const {r,length}=vehicles[p.ride]
  const turn=controls(p,throttle,options.steer||0,options.brake,dt,options.grade,options.surface)
  // Cars report the path they slid along this frame (forward and sideways
  // from the heading they started with); two-wheelers go along the nose.
  const [X,Y]=p.move||[p.speed*dt,0]
  const steps=Math.ceil((Math.hypot(X,Y)+length*Math.abs(turn))/.18)
  if(!steps)return 0
  const obstacles=nearby.filter(v=>Math.hypot(v.x-p.x,v.z-p.z)<10&&
    (v.y===undefined||Math.abs(v.y-p.y)<1.6)).map(v=>{
    const spec=vehicles[v.type]
    return solid(v.x,v.z,spec.r*2,(spec.length+spec.r)*2,p.y+2,v.a)
  })
  const s0=Math.sin(p.a),c0=Math.cos(p.a)
  const stepX=(-s0*X-c0*Y)/steps,stepZ=(-c0*X+s0*Y)/steps
  for(let i=0;i<steps;i++){
    const a=p.a+turn/steps,dx=-Math.sin(a),dz=-Math.cos(a)
    const x=p.x+stepX,z=p.z+stepZ
    for(const offset of [length,0,-length]){
      const u=x+dx*offset,v=z+dz*offset
      const oldX=p.x-Math.sin(p.a)*offset,oldZ=p.z-Math.cos(p.a)*offset
      const hit=b=>b.h>p.y+.32&&inside(b,u,v,r)&&!inside(b,oldX,oldZ,r)
      const b=walls.find(hit)||obstacles.find(hit)
      if(b){
        // B920: only the speed into the wall counts as impact. A shallow
        // scrape keeps most of the speed along the wall and turns onto it.
        const speed=Math.hypot(p.speed,p.side||0),go=Math.hypot(stepX,stepZ),back=p.speed<0?-1:1
        const ux=go?stepX/go:-Math.sin(p.a)*back,uz=go?stepZ/go:-Math.cos(p.a)*back
        const n=normalAt(b,oldX,oldZ),{normal,along,into}=split(speed,ux,uz,n)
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
        return normal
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
      return 0
    }
  }
  return 0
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
export function tumble(){
  const nodes=[],links=[]
  function joint(x,y,z,vx,vy,vz,r){
    const p=new V(x,y,z)
    nodes.push({p,last:p.clone().sub(new V(vx,vy,vz).multiplyScalar(1/60)),r})
    return p
  }
  const link=(a,b)=>links.push([a,b,a.distanceTo(b)])
  const hip=joint(0,.91,0,.2,1,-.38,.2),head=joint(0,1.81,0,.62,1,-3.3,.24)
  link(hip,head)
  const limbs=[-1,1].map(side=>{
    const knee=joint(side*.13,.49,0,side*.7,.6,-1,.12)
    const foot=joint(side*.16,.12,0,side*.35,1.2,1.7,.1)
    const hand=joint(side*.33,.78,0,side*3,2.4,-1.7,.1)
    link(hip,knee);link(knee,foot);link(head,hand)
    return {knee,foot,hand}
  })
  let frame=0
  function step(){
    for(const {p,last,r} of nodes){
      const velocity=p.clone().sub(last).multiplyScalar(.99)
      if(p.y<=r+.001)velocity.multiplyScalar(.62)
      last.copy(p);p.add(velocity);p.y-=14/3600
    }
    for(let i=0;i<6;i++){
      for(const [a,b,length] of links){
        const d=b.clone().sub(a)
        d.multiplyScalar(.5*(1-length/Math.max(.0001,d.length())))
        a.add(d);b.sub(d)
      }
      for(const {p,r} of nodes)p.y=Math.max(r,p.y)
    }
  }
  return (model,age)=>{
    while(frame<Math.min(78,Math.floor(age*60))){step();frame++}
    const {body,legs,shins,arms}=model.userData.joints
    const recover=T.MathUtils.smoothstep(age,1.1,1.65)
    const rest=new V(0,.91,0),center=hip.clone().lerp(rest,recover)
    function orient(o,axis,from,to,parent){
      const direction=to.clone().sub(from).normalize()
      if(parent)direction.applyQuaternion(parent.quaternion.clone().invert())
      o.quaternion.setFromUnitVectors(axis,direction).slerp(new T.Quaternion(),recover)
    }
    orient(body,up,hip,head)
    body.position.copy(center).sub(rest.applyQuaternion(body.quaternion))
    limbs.forEach(({knee,foot,hand},i)=>{
      const leg=legs[i]
      leg.position.copy(center);leg.position.x+=(i?1:-1)*.116
      orient(leg,down,hip,knee);orient(shins[i],down,knee,foot,leg)
      orient(arms[i],down,hip.clone().lerp(head,.61),hand,body)
    })
  }
}
// Keyboard movement as a unit vector, so a diagonal is no faster than straight ahead.
export function stride(forward,side){
  const run=Math.hypot(forward,side)
  return run?[forward/run,side/run]:[0,0]
}
