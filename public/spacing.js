// Return a safe distance along the current lane, measured from the bumper.
// Only obstacles on the same road level and ahead of us count.
// pushing (patience below): crossing and oncoming traffic is let be, but never a player, a pedestrian or
// the queue ahead.
export function clearance(origin,yaw,van,obstacles,pushing=false){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let gap=Infinity
  for(const p of obstacles){
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65)continue
    if(pushing&&p.flow&&!p.hard&&Math.cos(p.a-yaw)<.8)continue
    // B1001: the road a bus or tram is about to cover only stops a car crossing it; one alongside
    // or behind keeps its gap to the body itself.
    if(p.claim&&Math.abs(Math.cos(p.a-yaw))>.7)continue
    const along=x*dx+z*dz
    if(along<=0||Math.abs(x*dz-z*dx)>(p.ride?1.99:1.43))continue
    gap=Math.min(gap,along-(van?2.55:2.22)-(p.half??(p.ride?2.4:.38))-.65)
  }
  return Math.max(0,gap)
}

// B937: how far a traffic car at this lane position should move to its right (or left, below zero)
// to let an oncoming car or bus by. Two lanes of a split road can overlap, and without this both
// wait for each other for good. Only traffic itself (flow) counts, never a player.
export function sidestep(origin,yaw,obstacles){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let shift=0
  for(const p of obstacles){
    if(!p.flow)continue
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65||Math.cos(p.a-yaw)>-.6)continue
    const along=x*dx+z*dz,right=z*dx-x*dz
    if(along<-5||along>13||Math.abs(right)>=2.15)continue
    const move=right>.8?right-2.15:right+2.15
    if(Math.abs(move)>Math.abs(shift))shift=move
  }
  return shift
}

// B950: two cars that cross at a junction can wait for each other for good. One that has stood still for
// `wait` seconds pushes on for a few; the waits differ from car to car, so only one of them goes.
export function patience(wait){
  let stood=0,until=-Infinity
  return {
    pushing:time=>time<until,
    stand(time,dt,gap){
      if(gap>=.15||time<until){stood=0;return}
      stood+=dt
      if(stood>=wait){stood=0;until=time+4}
    }
  }
}

export function travelSpeed(speed,dt,gap){
  if(dt<=0)return speed
  return Math.min(7,speed+dt*3.2,Math.sqrt(10*gap),gap/dt)
}

// Resolve a person against an already placed neighbour. Never change a
// remote player's position or push someone through a solid wall.
export function separate(p,q,blocked,sign=1){
  const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz
  if(d2>=.72*.72||Math.abs(p.y-q.y)>1.55)return
  const d=Math.sqrt(d2)
  const x=q.x+(d?dx*.72/d:sign*.72),z=q.z+(d?dz*.72/d:0)
  if(!blocked(x,z)){p.x=x;p.z=z}
  else if(!blocked(x,p.z))p.x=x
  else if(!blocked(p.x,z))p.z=z
}