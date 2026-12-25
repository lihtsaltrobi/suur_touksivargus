// B1311: motion blur at speed (speed-blur.js): when it is there, how strong, and how far a point streaks. Pure, for the tests.
// It goes by the way the vehicle one is in moves through the world and by nothing else. The camera's turning, its swing round
// the vehicle with the mouse, its shake and its easing do not count, so looking about never smears the picture.
import {LOW} from './bloom-rules.js'
export const modes=['off','on'],labels={off:'Väljas',on:'Sees'},storeKey='speedBlur'
export const known=v=>modes.includes(v)?v:null
// By itself on the high graphics setting only, never where fingers point nor for one who asked their system for less motion.
export const defaultFor=(level=0,coarse=false,calm=false)=>level>=LOW||coarse||calm?'off':'on'
export const active=(choice,level=0,coarse=false,calm=false)=>known(choice)??defaultFor(level,coarse,calm)

export const SHUTTER=1/60 // seconds the picture is open for, whatever the frame rate
export const SLOW=5,FULL=12 // m/s: none up to the one, all of it from the other (18 and 43 km/h)
export const LEAP=130 // m/s: faster than this it was put there
export const EASE=.08 // seconds the speed is smoothed over
export const FADE=.25 // seconds in and out when something else than the speed switches it
export const TAPS=9
export const LONGEST=.035 // of the picture's height: no streak is longer
export const MOST=8 // boxes: what one is in (up to four) and the nearest others
export const HOLD=10 // seconds its picture is kept after the last use: a stop at the lights does not make it anew

export const strength=v=>{const t=Math.max(0,Math.min(1,(v-SLOW)/(FULL-SLOW)));return t*t*(3-2*t)}
// Carried by something, the camera behind or in it, and nothing on the screen that wants it still.
export const fits=({carried,city,game,scene,modal,phone,flying,aiming,down,far})=>
  !!carried&&!!city&&!game&&!scene&&!modal&&!phone&&!flying&&!aiming&&!down&&!(far>30)
export const step=(t,on,dt)=>Math.max(0,Math.min(1,t+(on?dt:-dt)/FADE))
// The velocity v {x,y,z} of what was at `at` and is now at (x,y,z), smoothed; false: a leap, and it starts from rest.
// known false: seen for the second time only, so its speed is taken as it is.
export function follow(v,at,x,y,z,dt,known=true){
  const dx=x-at.x,dy=y-at.y,dz=z-at.z;at.x=x;at.y=y;at.z=z
  if(!(dt>0))return true
  if(!(Math.hypot(dx,dy,dz)<=LEAP*dt)){v.x=v.y=v.z=0;return false}
  const k=known?1-Math.exp(-dt/EASE):1
  v.x+=(dx/dt-v.x)*k;v.y+=(dy/dt-v.y)*k;v.z+=(dz/dt-v.z)*k
  return true
}
// How far along the view a depth (0-1) lies, m.
export const away=(d,near,far)=>2*near*far/(far+near-(2*d-1)*(far-near))
// The streak in pixels of a point at ndc (-1..1), w metres along the view, in a width×height picture. shift [x,y,w]: the
// view-projection of the way it goes past the camera while the shutter is open. What stands still in the world needs no
// matrix of the frame before, so nothing of the camera's turning can get in.
export function streak([x,y],w,[sx,sy,sw],width,height){
  const then=Math.max(w+sw,w*.3),dx=(x-(x*w+sx)/then)*width/2,dy=(y-(y*w+sy)/then)*height/2
  const long=Math.hypot(dx,dy),k=long>0?Math.min(1,LONGEST*height/long):0
  return [dx*k,dy*k]
}
export const glsl=`
float along(float d){return 2.*clip.x*clip.y/(clip.y+clip.x-(2.*d-1.)*(clip.y-clip.x));}
vec2 streak(vec2 at,float w,vec3 shift){
  vec2 v=(at-(at*w+shift.xy)/max(w+shift.z,w*.3))*size*.5;
  return v*min(1.,${LONGEST}*size.y/max(length(v),1e-4));
}
`
// The room a vehicle and who rides it take, in its own frame {x: half the width, floor, z: half the length, high}. base: its
// hull's box (taa-movers-rules.js boxOf), null for a horse or skis; open: the rider sticks out over it.
export const roomOf=(base,open)=>{
  const b=base||{x:.75,floor:.04,z:1.5,high:2.7}
  return open||!base?{x:Math.max(b.x,.75),floor:.04,z:Math.max(b.z,.95),high:Math.max(b.high,2.25)}:{x:b.x,floor:b.floor,z:b.z,high:b.high}
}
