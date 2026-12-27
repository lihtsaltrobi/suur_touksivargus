// B1122 (M040): what stands between the camera and the player turns see-through and back. Pure rules for
// see-through.js: which hits count, how far they fade, how fast, and how long a cleared view keeps them faded.
// Faded things keep about a third of their colour, and go there or back in 0.15 s.
export const faded=.3,fadeTime=.15
// The view is looked through at most every 50 ms (often at once at a low frame rate), at most 24 meshes a time.
export const every=.05,cap=24
// A thing stays faded until the view has been clear for 0.2 s and two looks: no blinking at a low frame rate.
export const hold=.2,misses=2
// Bigger than this a part is a house or the ground (the camera pulls in at a wall, view.js) and stays as it is.
export const partReach=6,unitReach=12
// Within this of the player a hit is the player's own place (the ride, the bench), not in the way.
export const margin=kind=>kind?1.2:.45
// Where the rays go: head, chest and hips on foot; roof and middle of a vehicle (bulk is its extra height).
export function aims(kind,bulk=0,out=[]){
  out.length=0
  if(kind)out.push(1.3+bulk*.8,.7+bulk*.4)
  else out.push(1.62,1.15,.6)
  return out
}
// Nothing to look through in the first-person view, as a passenger, from the drone or through binoculars.
export const looks=({near=false,passenger=false,drone=false,bino=false})=>!near&&!passenger&&!drone&&!bino
// A hit at distance t on a ray of length length is in the way if it is in front of the player.
export const blocks=(t,length,kind)=>t>=0&&t<length-margin(kind)
// Does a sphere (x,y,z,r) touch the segment from a to b, widened by pad metres?
export function touches(ax,ay,az,bx,by,bz,x,y,z,r,pad=.35){
  const ux=bx-ax,uy=by-ay,uz=bz-az,l=ux*ux+uy*uy+uz*uz
  let s=l>0?((x-ax)*ux+(y-ay)*uy+(z-az)*uz)/l:0
  s=s<0?0:s>1?1:s
  const dx=ax+ux*s-x,dy=ay+uy*s-y,dz=az+uz*s-z,q=r+pad
  return dx*dx+dy*dy+dz*dz<=q*q
}
// B1982: how far from its own place a thing may reach, that reaches `reach` in its own measure at a scale of k: twice as much, and
// that of its full size while it is still growing, for its scale may change after it was measured.
export const wideOf=(reach,k)=>reach*2*Math.max(1,k)
// Whether one that far from the eye (dx,dy,dz) is clear of every ray, the longest of which is `far` metres; a ray is .35 m wide.
export const clear=(dx,dy,dz,wide,far)=>{const r=far+wide+.35;return dx*dx+dy*dy+dz*dz>r*r}
// A group of things: left out if too big to be a prop (unless it may be opened up), else one thing to fade.
export const sizeOf=r=>r>unitReach?'open':'unit'
// Progress k from clear (0) to faded (1), moved by time, not by frames.
export function step(k,want,dt){
  const v=Math.min(dt,.5)/fadeTime
  return want?Math.min(1,k+v):Math.max(0,k-v)
}
const smooth=u=>u*u*(3-2*u)
// How opaque at progress k: eased at both ends.
export const opacity=k=>1-(1-faded)*smooth(Math.max(0,Math.min(1,k)))
// Still wanted faded: seen in the last look, or not yet clear long enough.
export const wanted=(since,missed)=>missed<misses||since<hold
// Time for another look?
export const due=(wait,dt)=>wait+dt>=every
