// Rules of a police chase, kept free of the browser so they can be tested.

export const crimes={shooting:'Shooting',pedestrian:'Hit a pedestrian'}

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

// Where a hit came from, as the screen rotation of the warning arrow:
// 0 is straight ahead and a positive angle is clockwise, towards the right.
export function threatAngle(player,from){
  const heading=Math.atan2(player.x-from.x,player.z-from.z)
  const turn=player.a-heading
  return Math.atan2(Math.sin(turn),Math.cos(turn))
}
