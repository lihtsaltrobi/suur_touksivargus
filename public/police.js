import {inside} from './city.js'
import {slide} from './physics.js'

// Where a policeman arrives: a point on a nearby street, about twenty metres
// from the player and outside every building. Without one he appears off to
// the player's side as before.
// The police station closest to a point, or the fallback when the list is
// still empty. Stations are {x,z,name}.
export function nearestStation(stations,x,z,fallback){
  let best=fallback,score=Infinity
  for(const s of stations){
    const d=Math.hypot(s.x-x,s.z-z)
    if(d<score){best=s;score=d}
  }
  return best
}
export function arrivalSpot(ways,player,walls){
  let best=null,score=Infinity
  for(const {line,width} of ways){
    if(width<3)continue
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
      for(let d=0;d<=len;d+=6){
        const X=x+(u-x)*d/len,Z=z+(v-z)*d/len,away=Math.hypot(X-player.x,Z-player.z)
        if(away<14||away>40||Math.abs(away-20)>=score)continue
        if(walls.some(b=>inside(b,X,Z,.6)))continue
        best=[X,Z];score=Math.abs(away-20)
      }
    }
  }
  return best||[player.x+12,player.z+8]
}

// The patrol car closest to the player, if any tile has one on the streets.
export function nearestPatrol(cars,player){
  let best=null,near=Infinity
  for(const car of cars){
    if(!car.police||!car.actor.parent)continue
    const d=Math.hypot(car.actor.position.x-player.x,car.actor.position.z-player.z)
    if(d<near){best=car;near=d}
  }
  return best
}

// True when no wall stands between two people at chest height.
// B849: only walls whose bounds touch the segment are stepped through; the
// city has thousands, and a far-away check used to walk all of them.
export function lineOfSight(from,to,walls){
  const dx=to.x-from.x,dz=to.z-from.z,steps=Math.ceil(Math.hypot(dx,dz)/.2)
  const near=crossing(walls,from,to,from.y+1)
  for(let i=1;i<steps&&near.length;i++){
    const f=i/steps,x=from.x+dx*f,z=from.z+dz*f
    if(near.some(b=>inside(b,x,z,.01)))return false
  }
  return true
}
// The walls taller than y whose bounding box overlaps the box around a and b.
export function crossing(walls,a,b,y=-Infinity){
  const x0=Math.min(a.x,b.x)-.05,x1=Math.max(a.x,b.x)+.05,z0=Math.min(a.z,b.z)-.05,z1=Math.max(a.z,b.z)+.05
  return walls.filter(w=>{
    if(!(w.h>y))return false
    if(w.line)return w.maxX>=x0&&w.minX<=x1&&w.maxZ>=z0&&w.minZ<=z1
    const r=Math.hypot(w.w,w.d)/2
    return w.x+r>=x0&&w.x-r<=x1&&w.z+r>=z0&&w.z-r<=z1
  })
}

// One step towards the player that respects walls: straight ahead when
// possible, otherwise angled off to either side to get around the obstacle.
export function approach(position,angle,step,walls){
  const {x,z}=position
  for(const turn of [0,.8,-.8,1.5,-1.5]){
    slide(position,angle+turn,step,walls)
    if(Math.hypot(position.x-x,position.z-z)>step*.5)break
  }
  return position
}
