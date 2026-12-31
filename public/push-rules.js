// B2327: what lies about on the street and may be pushed on by a foot or a bumper. Pure: things.js uses it.
import {matrix} from './topple-rules.js'

// foot: the round of a walker's feet (m); step: how high over his own a thing may lie for him to kick it; kg: a walker's weight, and the
// heaviest thing his foot moves. slow: slower than this (m/s) nothing is pushed.
export const rule={foot:.3,step:.9,walker:80,heaviest:55,slow:.6,crawl:1}
const local=[0,0,0],m=[]
// The place x,y,z as the thing b ({p,q}) has it, into local.
function inFrame(b,x,y,z){
  matrix(b.q,m);const X=x-b.p[0],Y=y-b.p[1],Z=z-b.p[2]
  local[0]=m[0]*X+m[3]*Y+m[6]*Z;local[1]=m[1]*X+m[4]*Y+m[7]*Z;local[2]=m[2]*X+m[5]*Y+m[8]*Z
  return local
}
// How far (m) x,z at the height of its middle is from its box; 0 inside.
export function gapTo(b,x,z){
  const l=inFrame(b,x,b.p[1],z)
  return Math.hypot(...l.map((v,i)=>Math.max(0,Math.abs(v)-b.half[i])))
}
// The blow a walker at {x,y,z} going (vx,vz) gives it, or null: {angle, speed}. It leaves faster than he walks, the lighter the faster, the
// way he goes, and off to the side he did not meet it on.
export function kick(b,kg,{x,y,z,vx,vz}){
  const v=Math.hypot(vx,vz)
  if(v<rule.slow||kg>rule.heaviest||Math.abs(b.p[1]-y)>rule.step||gapTo(b,x,z)>rule.foot)return null
  const dx=b.p[0]-x,dz=b.p[2]-z,d=Math.hypot(dx,dz)||1,ux=vx/v,uz=vz/v
  if(d>.05&&(dx*ux+dz*uz)/d<.1)return null // beside or behind him
  const X=ux+dx/d*.6,Z=uz+dz/d*.6
  return {angle:Math.atan2(-X,-Z),speed:Math.min(7,v*(.5+1.1*rule.walker/(rule.walker+kg*2)))}
}
// The same of a vehicle: at {x,y,z,a} going speed m/s forward (back below 0), wide and long metres.
export function bump(b,kg,{x,y,z,a,speed,kg:own},wide,long){
  if(Math.abs(speed)<rule.crawl||b.p[1]-y>1.4||b.p[1]-y<-.8)return null
  const sin=Math.sin(a),cos=Math.cos(a),dx=b.p[0]-x,dz=b.p[2]-z,on=-(dx*sin+dz*cos),side=dx*cos-dz*sin,r=Math.min(b.half[0],b.half[2])
  if(Math.abs(side)>wide/2+r||Math.abs(on)>long/2+r)return null
  const s=Math.sign(speed)
  if(on*s<-long/4)return null // it lies behind already
  return {angle:(s>0?a:a+Math.PI)-s*Math.max(-1,Math.min(1,side/(wide/2)))*.5,speed:Math.abs(speed)*Math.min(1,1.25*own/(own+kg)),left:own/(own+kg)}
}
// Two who take the same thing in one moment: the one whose number is lower has it; for so long (s) after his own hand the other may lose it.
export const RACE=2
export const loses=(mine,other,since)=>since<RACE&&other!==undefined&&other!==mine&&other<mine
