import {T} from './art.js'
import {inside,solid} from './city.js'

export const enclosed=type=>type==='Car'||type==='Van'
export const vehicles={
  Bolt:{speed:11,r:.32,length:.42,label:'Ride Bolt'},
  Moto:{speed:31,r:.42,length:.74,label:'Ride motorbike'},
  Van:{speed:18,r:1,length:1.41,label:'Drive van'},
  Car:{speed:25,r:.95,length:1.27,label:'Drive car'}
}
// Sweep three discs along the vehicle. Substeps stop a fast car crossing a thin wall.
export function drive(p,throttle,dt,walls,nearby){
  const {speed,r,length}=vehicles[p.ride]
  const target=p.wear>=3?0:throttle*speed*(1-(p.wear||0)*.24)
  const accel=dt*(throttle?18:32)
  p.speed=(p.speed||0)+T.MathUtils.clamp(target-(p.speed||0),-accel,accel)
  const steps=Math.ceil(Math.abs(p.speed)*dt/.21)
  const dx=-Math.sin(p.a),dz=-Math.cos(p.a)
  const obstacles=nearby.filter(v=>Math.hypot(v.x-p.x,v.z-p.z)<10).map(v=>{
    const spec=vehicles[v.type]
    return solid(v.x,v.z,spec.r*2,(spec.length+spec.r)*2,p.y+2,v.a)
  })
  for(let i=0;i<steps;i++){
    const step=p.speed/steps*dt
    const x=p.x+dx*step,z=p.z+dz*step
    for(const offset of [Math.sign(step)*length,0,-Math.sign(step)*length]){
      const u=x+dx*offset,v=z+dz*offset
      const hit=b=>b.h>p.y+.32&&inside(b,u,v,r)&&!inside(b,u-dx*step,v-dz*step,r)
      if(walls.some(hit)||obstacles.some(hit)){
        const impact=Math.abs(p.speed)
        p.speed=0
        return impact
      }
    }
    p.x=x;p.z=z
  }
  return 0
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