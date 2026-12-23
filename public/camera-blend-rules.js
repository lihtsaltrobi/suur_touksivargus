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
// B1958: to the eyes and back with the phone (first-person.js lent), as fast as the hand comes up. Not with reduced
// motion, nor when the view would turn right round (from a selfie), nor through anything solid: then it cuts.
export const phoneTime=.25,most=1.6
export const eyesOnly=(was,now)=>{const a=was.split('|'),b=now.split('|');return a.every((k,i)=>i===3||k===b[i])&&a[3]!==b[3]}
// The way at s 0..1 from a to b, {x,y,z}. over: null, straight; in a vehicle a height straight above the end that is the
// driver's view (eye: 'a' or 'b'), so that the camera passes over the roof and not through it.
export function way(a,b,s,over=null,eye='b'){
  if(over==null)return {x:a.x+(b.x-a.x)*s,y:a.y+(b.y-a.y)*s,z:a.z+(b.z-a.z)*s}
  const e=eye==='b'?b:a,i=(1-s)**2,j=2*s*(1-s),k=s*s
  return {x:a.x*i+e.x*j+b.x*k,y:a.y*i+over*j+b.y*k,z:a.z*i+e.z*j+b.z*k}
}
// How high that must be for the way to keep above top over the vehicle: within reach of its middle (0,0) and further than
// front from the driver's view.
export function overRoof(a,b,eye,top,reach,front=.5,room=.2){
  const e=eye==='b'?b:a
  let h=Math.max(a.y,b.y,top)
  for(let n=0;n<40;n++,h+=.25){
    let ok=true
    for(let s=.05;s<1&&ok;s+=.05){const q=way(a,b,s,h,eye);if(Math.hypot(q.x,q.z)<reach&&Math.hypot(q.x-e.x,q.z-e.z)>front&&q.y<top+room)ok=false}
    if(ok)return h
  }
  return h
}
