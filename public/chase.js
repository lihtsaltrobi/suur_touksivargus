// Rules of a police chase, kept free of the browser so they can be tested.

export const crimes={shooting:'Shooting',pedestrian:'Hit a pedestrian',theft:'Car theft'}

// The line under the stars: what the police are after and for how long.
export function pursuit(wanted,crime){
  return wanted>0?crime+' · '+Math.ceil(wanted)+' s':''
}

// An officer who keeps a player on foot within reach this long makes the arrest.
export const grabTime=1.2
export function grabbed(grab,dt,inReach){
  const held=inReach?grab+dt:0
  return {grab:held,busted:held>=grabTime}
}

export const bail=30

// The wanted level runs to five stars, ten seconds each.
export const maxWanted=50
// Who answers a chase at a given wanted level: patrol officers, then a
// K-komando squad in a dark van, then KAPO.
export function response(wanted){
  const stars=Math.ceil(wanted/10)
  if(stars>=5)return {label:'KAPO',officers:4,hp:6,speed:5.5,van:true}
  if(stars>=3)return {label:'K-KOMANDO',officers:3,hp:5,speed:5,van:true}
  return {label:'POLITSEI',officers:Math.max(1,stars),hp:3,speed:4,van:false}
}

// Where a hit came from, as the screen rotation of the warning arrow:
// 0 is straight ahead and a positive angle is clockwise, towards the right.
export function threatAngle(player,from){
  const heading=Math.atan2(player.x-from.x,player.z-from.z)
  const turn=player.a-heading
  return Math.atan2(Math.sin(turn),Math.cos(turn))
}
