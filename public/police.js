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
export function lineOfSight(from,to,walls){
  const dx=to.x-from.x,dz=to.z-from.z,steps=Math.ceil(Math.hypot(dx,dz)/.2)
  for(let i=1;i<steps;i++){
    const f=i/steps,x=from.x+dx*f,z=from.z+dz*f
    if(walls.some(b=>b.h>from.y+1&&inside(b,x,z,.01)))return false
  }
  return true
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
