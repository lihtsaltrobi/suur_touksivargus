// B1544: a player stuck where the game's walls leave no way out (fallen through an old town roof into a
// house or a closed courtyard) climbs out with E to the nearest free spot on a street. Pure rules.
import {blocked} from './resume-spot.js'
import {inside} from './city.js'

export const climb=2.2,rays=12,reach=40
// Stuck: inside a house below its roof, or every straight way out meets a wall higher than one can climb before a
// street or 40 m of open ground (a closed courtyard, a gap between houses). What stands free with a way round it
// (the huts of the Christmas market, B1688) shuts nobody in. door: a room's marker is within reach (B968); out in the
// open there its E goes in, also where big buildings close every straight way (the paint factory in Sillamäe).
export function trapped(walls,x,y,z,onRoad,door=false){
  if(blocked(walls,x,y,z,.05))return true
  if(door)return false
  const high=(u,v)=>walls.some(b=>!b.free&&(!b.base||y+1.9>b.base)&&inside(b,u,v,.32)&&(b.roofAt?.(u,v)??b.h)>y+climb)
  for(let i=0;i<rays;i++){
    const a=i*Math.PI*2/rays,s=Math.sin(a),c=Math.cos(a)
    let open=true
    for(let d=.5;d<=reach;d+=.5){
      const u=x+d*s,v=z+d*c
      if(high(u,v)){open=false;break}
      if(onRoad(u,v))return false
    }
    // A long way with no wall at all (a park, a field) is a way out too.
    if(open)return false
  }
  return true
}
// The nearest spot on a street (onRoad) that no wall covers, up to 100 m away.
export function wayOut(walls,x,z,height,onRoad){
  for(let r=1;r<=100;r+=r<10?1:3)for(let i=0;i<32;i++){
    const a=i*Math.PI/16,u=x+r*Math.sin(a),v=z+r*Math.cos(a),y=height(u,v)
    if(onRoad(u,v)&&!blocked(walls,u,y,v,.6))return {x:u,y,z:v,a:Math.atan2(u-x,v-z)}
  }
  return null
}
