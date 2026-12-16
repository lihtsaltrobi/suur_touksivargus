// Return a safe distance along the current lane, measured from the bumper.
// Only obstacles on the same road level and ahead of us count.
export function clearance(origin,yaw,van,obstacles){
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw)
  let gap=Infinity
  for(const p of obstacles){
    const x=p.x-origin.x,z=p.z-origin.z
    if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(p.y-origin.y)>1.65)continue
    const along=x*dx+z*dz
    if(along<=0||Math.abs(x*dz-z*dx)>(p.ride?1.99:1.43))continue
    gap=Math.min(gap,along-(van?2.55:2.22)-(p.ride?2.4:.38)-.65)
  }
  return Math.max(0,gap)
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