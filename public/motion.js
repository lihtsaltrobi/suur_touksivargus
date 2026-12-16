// Shared by the game and the multiplayer relay. Distances are in metres.
export const vehicles={
  Bolt:{speed:11,r:.32,length:.42,accel:3.5,wheelbase:1.1,label:'Ride Bolt'},
  Moto:{speed:31,r:.42,length:.74,accel:8,wheelbase:1.5,label:'Ride motorbike'},
  Van:{speed:18,r:1,length:1.41,accel:3.6,wheelbase:3,label:'Drive van'},
  Car:{speed:25,r:.95,length:1.27,accel:5.8,wheelbase:2.7,label:'Drive car'},
  Sport:{speed:50,r:.95,length:1.3,accel:11,wheelbase:2.6,brake:14,grip:11,label:'Drive sports car'},
  SUV:{speed:22,r:1,length:1.35,accel:4.8,wheelbase:2.9,offRoad:.85,label:'Drive SUV'},
  Estate:{speed:23,r:.95,length:1.4,accel:4.6,wheelbase:2.85,label:'Drive estate'}
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
// surface is 1 on a road; off it (grass, sand, verges) the top speed and
// the acceleration drop and rolling drag grows.
export const offRoad=.55
// How far the rear swings out in a full handbrake drift, in radians.
export const driftAngle=.65
export function controls(p,throttle,steer,brake,dt,grade=0,surface=1){
  const spec=vehicles[p.ride]
  let v=p.speed||0
  const limit=spec.speed*(1-(p.wear||0)*.24)*surface
  const braking=brake||throttle*v<0
  if(braking||!throttle){
    const drag=(braking?spec.brake||10:1.1+.003*v*v)*(2-surface)
    v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*drag)
  }else{
    v+=throttle*spec.accel*(p.turbo?1.35:1)*surface*dt*(1-.48*Math.abs(v)/limit)
    if(Math.abs(v)>limit)v=Math.sign(v)*Math.max(limit,Math.abs(v)-dt*6)
  }
  if(!braking&&Math.abs(v)>.2)v-=9.81*dt*clamp(grade,-.4,.4)
  p.speed=p.wear>=3?0:clamp(v,-Math.min(6,limit*.42),Math.max(limit,Math.abs(v)))
  // Smooth the front wheel, then limit lateral acceleration in tight turns.
  p.steer=(p.steer||0)+(clamp(steer,-1,1)-(p.steer||0))*(1-Math.exp(-9*dt))
  // The handbrake in a car at speed lets the rear slide: the nose swings
  // further into the turn while the car keeps travelling where it was going,
  // which is the drift. Letting go straightens it out again.
  const sliding=brake&&p.ride!=='Moto'&&p.ride!=='Bolt'&&Math.abs(p.speed)>5
  const slip=sliding?clamp(p.steer,-1,1)*driftAngle:0
  p.drift=(p.drift||0)+(slip-(p.drift||0))*(1-Math.exp(-(sliding?4:3.5)*dt))
  const yaw=p.speed*Math.tan(p.steer*.57)/spec.wheelbase*(sliding?1.8:1)
  const grip=(spec.grip||8)/Math.max(1,Math.abs(p.speed))*(sliding?2.2:1)
  if(p.ride==='Moto'){
    // Bank into the turn, then derive curvature from the lateral acceleration.
    const target=Math.atan(clamp(yaw,-grip,grip)*p.speed/9.81)
    p.lean=(p.lean||0)+(target-(p.lean||0))*(1-Math.exp(-8*dt))
    if(Math.abs(p.speed)<.1)return 0
    const limit=Math.min(grip,Math.abs(p.speed)*Math.tan(.57)/spec.wheelbase)
    return clamp(9.81*Math.tan(p.lean)/p.speed,-limit,limit)*dt
  }
  return clamp(yaw,-grip,grip)*dt
}

// Test a person against the leading cap of the vehicle. Ignore different
// floors and contacts moving away. A glancing impact transfers less momentum.
export function contact(car,person,tolerance=0){
  if(!Object.hasOwn(vehicles,car.ride)||!Number.isFinite(car.speed)||Math.abs(car.speed)<.2)return
  if(Math.abs(car.y-person.y)>1.45)return
  const spec=vehicles[car.ride],dir=Math.sign(car.speed)
  const dx=-Math.sin(car.a)*dir,dz=-Math.cos(car.a)*dir
  const x=person.x-car.x,z=person.z-car.z
  const along=x*dx+z*dz-spec.length,side=x*dz-z*dx
  const r=spec.r+.32
  if(along<-.1||Math.abs(side)>r||Math.hypot(along,side)>r+tolerance)return
  const strength=Math.min(Math.abs(car.speed),spec.speed)*Math.sqrt(1-(side/r)**2)
  const angle=Math.atan2(-dx,-dz)+.65*side/r
  return {angle,strength}
}