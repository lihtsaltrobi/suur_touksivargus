import {onTrack} from './track-way.js' // B2139
// One trip, measured in game metres. Ignore position changes outside drive().
export function carefulTrip(){
  let metres=0,clean=true
  return {
    contact(){clean=false},
    move(distance,speed,impact){
      if(Math.abs(speed)>7||impact>0)clean=false
      metres+=distance
    },
    qualifies(speed,parked){
      return clean&&metres>=35&&Math.abs(speed)<.35&&parked
    }
  }
}

export function parkedAside(p,town,distance){
  const tile=town.current(p.x,p.z)
  if(!tile?.built||town.water(p.x,p.z))return false
  // The office forecourt is the marked scooter bay.
  const u=(p.x+p.z)/Math.SQRT2,v=(p.z-p.x)/Math.SQRT2
  if(u>11&&u<14&&Math.abs(v)>3&&Math.abs(v)<17)return true
  return tile.ways.some(w=>w.width>=4&&distance(w.line,p.x,p.z)<w.width/2+4)&&
    !tile.ways.some(w=>distance(w.line,p.x,p.z)<w.width/2+.5)&&
    !onTrack(tile,p.x,p.z,.3)
}