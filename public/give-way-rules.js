// B1184 (M116): local avoidance for walkers. A walker sees who stands or comes in its way a few metres ahead (players
// and other walkers) and steps aside to pass them: left of one a little to its right, right of one a little to its
// left, and right of one straight ahead, so two who meet both keep right. road-art.js eases the walker off its way
// towards that, at most `most` metres and only where walls, islands and medians leave room; with no room it waits for
// a player as before. Pure rules, so node tests can check them.
export const look=3.2,keep=.8,most=.9,slide=1.4,every=.25
// x,z,y: the walker's point on its way; dx,dz: its way (unit); others: positions {x,y,z} (cars have ride and are
// left to the road, and a pram to who pushes it: B2094); self: its own, to skip; also: its company's (B1183), who walk with it and are no obstacle. Returns null when the way is clear, else [first, other]: how far to the
// right (+) or left (-) of its way to walk to pass the nearest one in it, first choice and the other side (null
// when that is too far).
export function swerve(x,z,y,dx,dz,others,self,also=null){
  let first=look,side=null
  for(const o of others){
    if(o===self||o.ride||o.pram||also?.includes(o))continue
    const rx=o.x-x,rz=o.z-z
    if(Math.abs(rx)>look||Math.abs(rz)>look||Math.abs((o.y??y)-y)>1.5)continue
    const along=rx*dx+rz*dz
    if(along<.3||along>=first)continue
    const s=rz*dx-rx*dz // to the right of the way is (-dz, dx)
    if(Math.abs(s)>=keep)continue
    first=along;side=s
  }
  if(side===null)return null
  const right=side+keep,left=side-keep,clip=v=>Math.abs(v)<=most?v:null
  return side>.1?[Math.max(-most,left),clip(right)]:[Math.min(most,right),clip(left)]
}
// The offset eased towards where it should be, at slide metres a second.
export const ease=(now,to,dt)=>now+Math.max(-slide*dt,Math.min(slide*dt,to-now))
// Whether a player stands in the walker's way close enough to wait for: ahead, near and not beside it.
export function inWay(ax,az,fx,fz,px,pz){
  const x=px-ax,z=pz-az
  return x*fx+z*fz>0&&Math.hypot(x,z)<1.4&&Math.abs(x*fz-z*fx)<.6
}
