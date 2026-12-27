import {inside} from './city.js'
import {slide} from './physics.js'
import {among} from './wall-grid.js'
import {anyAt} from './shapes.js'

// B1758: the station that serves until the server's list of the real ones is in: Kesklinna politseijaoskond on Kolde pst
// (server/police.json), whose yard holds its patrol cars (server/depots.json). There is none at the office.
export const main={x:-1611.07,z:-22.81,a:-2.733,name:'Kesklinna politseijaoskond'}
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

// B850: where someone led out of a building stands, the station point being
// inside its walls. The pavement on the building's side of the nearest street
// comes first, then any free ground around it, within 60 m.
export function exitSpot(home,ways,walls){
  const near=crossing(walls,{x:home.x-62,z:home.z-62},{x:home.x+62,z:home.z+62}).filter(b=>!(b.base>2))
  const clear=(x,z)=>!anyAt(near,x,z,.6)
  let best=null,score=60
  for(const {line,width,bridge} of ways){
    if(bridge)continue
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
      for(let d=0;d<=len;d+=1.5){
        const X=x+(u-x)*d/(len||1),Z=z+(v-z)*d/(len||1),to=Math.hypot(home.x-X,home.z-Z)
        if(to-width/2-1.2>=score)continue
        const k=to>.01?Math.min(to,width/2+1.2)/to:0
        for(const [P,Q] of [[X+(home.x-X)*k,Z+(home.z-Z)*k],[X+(home.x-X)*k/2,Z+(home.z-Z)*k/2],[X,Z]]){
          const s=Math.hypot(P-home.x,Q-home.z)
          if(s<score&&clear(P,Q)){best=[P,Q];score=s}
        }
      }
    }
  }
  if(best)return best
  for(let r=0;r<=60;r+=1.5)for(let i=0;i<24;i++){
    const a=i/24*2*Math.PI,x=home.x+Math.sin(a)*r,z=home.z+Math.cos(a)*r
    if(clear(x,z))return [x,z]
  }
  return [home.x,home.z]
}

// B851: police notice a crime only from within this many metres, with nothing
// in the way, so an unseen crime raises no stars.
export const witnessRange=50
export function witnessed(at,watchers,walls,range=witnessRange){
  return watchers.some(q=>Math.hypot(q.x-at.x,q.z-at.z)<=range&&lineOfSight({x:q.x,y:q.y??at.y,z:q.z},at,walls))
}

// The patrol car closest to the player, if any tile has one on the streets.
export function nearestPatrol(cars,player){
  let best=null,near=Infinity
  for(const car of cars){
    if(!car.police||!car.actor.parent||car.crash||car.pursuit&&!car.homing)continue // B1807: one that was hit stands there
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
    if(anyAt(near,x,z,.01))return false
  }
  return true
}
// The walls taller than y whose bounding box overlaps the box around a and b.
export function crossing(walls,a,b,y=-Infinity){
  const x0=Math.min(a.x,b.x)-.05,x1=Math.max(a.x,b.x)+.05,z0=Math.min(a.z,b.z)-.05,z1=Math.max(a.z,b.z)+.05
  const out=[],found=among(walls,x0,x1,z0,z1),n=found?found.length:0,from=found?walls.kept.length:0 // B1982: by the grid
  for(let k=0,all=n+walls.length-from;k<all;k++){
    const w=walls[k<n?found[k]:from+k-n]
    if(!(w.h>y))continue
    if(w.line){if(w.maxX>=x0&&w.minX<=x1&&w.maxZ>=z0&&w.minZ<=z1)out.push(w);continue}
    const r=Math.hypot(w.w,w.d)/2
    if(w.x+r>=x0&&w.x-r<=x1&&w.z+r>=z0&&w.z-r<=z1)out.push(w)
  }
  return out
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
