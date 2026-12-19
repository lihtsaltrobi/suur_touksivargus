// B1125 (M043): the camera glides from one way of looking to the next (getting into or out of a vehicle, first or
// third person, a boat, a plane, a seat, the drone) instead of jumping. Pure rules for camera-blend.js.
export const time=.5,jump=15
// What the camera is doing now, as one string: when it changes, a glide starts.
export const mode=({ride='',seat='',passenger=false,first=false,drone=false,boat=false,heli=false,cabin=false,bino=false,room=''})=>
  [ride,seat,passenger?'bus':'',first?'eyes':'',drone?'drone':'',boat?'boat':'',heli?'heli':'',cabin?'cabin':'',bino?'bino':'',room].join('|')
// No glide across a jump of the player (a door into a room, a respawn, a ride's own move) or into a film.
export const glides=(moved,film)=>!film&&moved<jump
// B1153 (M084): getting in to drive or out again, the player's place jumps from beside the door to the middle of the
// vehicle and back, so the glide starts from where the camera was in the world, not beside the player, and takes as
// long as climbing in (acts.js boarding).
export const boardTime=.8
export const boarded=(was,now)=>was.split('|')[0]!==now.split('|')[0]
// Eased progress: slow start, slow end.
export const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}
