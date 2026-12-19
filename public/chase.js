// Rules of a police chase, kept free of the browser so they can be tested.

export const crimes={shooting:'Shooting',pedestrian:'Hit a pedestrian',theft:'Car theft',explosion:'Explosion',arson:'Arson',assault:'Assault',shoplifting:'Shoplifting',robbery:'Robbery',speeding:'Speeding',cropTheft:'Crop theft',crash:'Traffic accident',vandalism:'Vandalism',redLight:'Red light'}

// The line under the stars: what the police are after and for how long.
// B1195: and whether the police see the player (police-sight.js w.sight).
export const sightText={seen:'in sight',search:'searching',lost:'lost you'}
export function pursuit(wanted,crime,sight=null){
  return wanted>0?crime+' · '+Math.ceil(wanted)+' s'+(sightText[sight]?' · '+sightText[sight]:''):''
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
// Who answers a chase at a given wanted level: patrol officers up to three
// stars, a K-komando squad in a dark van at four, KAPO at five.
export function response(wanted){
  const stars=Math.ceil(wanted/10)
  if(stars>=5)return {label:'KAPO',officers:4,hp:6,speed:5.5,van:true}
  if(stars>=4)return {label:'K-KOMANDO',officers:3,hp:5,speed:5,van:true}
  return {label:'POLITSEI',officers:Math.max(1,stars),hp:3,speed:4,van:false}
}

// The wanted level after one more crime. The first crime of a chase is worth
// a full star; repeating the same crime adds less than switching to another,
// so the heavy units come only after a long or varied crime spree.
export function escalate(wanted,crime,lastCrime){
  const step=wanted<=0?10:crime===lastCrime?4:7
  return Math.min(maxWanted,wanted+step)
}

// Where a hit came from, as the screen rotation of the warning arrow:
// 0 is straight ahead and a positive angle is clockwise, towards the right.
export function threatAngle(player,from){
  const heading=Math.atan2(player.x-from.x,player.z-from.z)
  const turn=player.a-heading
  return Math.atan2(Math.sin(turn),Math.cos(turn))
}
