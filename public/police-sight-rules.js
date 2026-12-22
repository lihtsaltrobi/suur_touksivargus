// B1195 (M128): the police chase what they see. Within range metres and in the line of sight of an officer, a
// squad van or a patrol car the player is in sight; out of it the police search round where they saw it last (a
// ring of radius by the stars), and the wanted seconds run down slower in sight, faster once out of the ring.
// B1811: until the first police of a chase have seen the player they are on their way ('coming'): a star is ten
// seconds, less than a patrol car takes to come after a witness's call, so nobody ever came.
// Pure rules for police-sight.js.
export const range=55,every=.25
// How fast the wanted seconds run down, a second: in sight, searched for within the ring, out of it.
export const drain={seen:.4,search:1,lost:2.5,coming:.25}
export const radius=wanted=>25+10*Math.ceil(Math.max(0,wanted)/10)
// The chase's state: 'seen', or 'search' within the ring round the last sighting, 'lost' outside it; met: whether
// the police have seen the player in this chase, before that 'coming'.
export function state(seen,last,x,z,wanted,met=true){
  if(seen||!last)return 'seen'
  if(!met)return 'coming'
  return Math.hypot(x-last.x,z-last.z)>radius(wanted)?'lost':'search'
}
// Where officer i searches at time t round the last sighting (x,z): the first at the very spot, the others spread
// round it out to half the ring, going slowly round.
export const turn=.06
export function hunt(last,i,t,wanted){
  if(!i)return {x:last.x,z:last.z}
  const r=radius(wanted)*(.2+.3*((i*.618034)%1)),a=i*2.39996+t*turn
  return {x:last.x+r*Math.cos(a),z:last.z+r*Math.sin(a)}
}
