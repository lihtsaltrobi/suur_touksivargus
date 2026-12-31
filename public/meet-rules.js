// B2331: what somebody on foot meets of vehicles and things that something else has set going. Pure: rides.js, meet.js and the tests use it.
import {matrix} from './topple-rules.js'
import {solid} from './shapes.js'

const m=[]
// Whether it stands on its wheels, more or less: its up still points up.
export const wheelsDown=q=>1-2*(q.x*q.x+q.z*q.z)>.9
// The body of a vehicle that lies on its side, its roof or anyhow, as a walker's solid (shapes.js): at {x,y,z}, between its wheels, turned by q
// {x,y,z,w}; size [width, length] and high in metres. It has a flat top one can stand on.
export function lain(at,q,[w,l],high){
  matrix([q.x,q.y,q.z,q.w],m)
  const flat=Math.hypot(m[2],m[8])>.3,a=flat?Math.atan2(m[2],m[8]):Math.atan2(-m[6],m[0]),c=Math.cos(a),s=Math.sin(a),half=[w/2,high/2,l/2]
  let across=0,along=0,tall=0
  for(let i=0;i<3;i++){across+=Math.abs(m[i]*c-m[6+i]*s)*half[i];along+=Math.abs(m[i]*s+m[6+i]*c)*half[i];tall+=Math.abs(m[3+i])*half[i]}
  const x=at.x+m[1]*half[1],y=at.y+m[4]*half[1],z=at.z+m[7]*half[1]
  return {...solid(x,z,across*2,along*2,y+tall,a),base:y-tall,stand:true}
}
// least: slower than this (m/s, what the walker is left with) nobody is moved; reach: how near a body's side counts as touching.
export const met={least:.8,reach:.45,walker:80}
// What is left to a walker of a blow by kg kilos at speed m/s: they go on together.
export const left=(speed,kg)=>speed*kg/(kg+met.walker)
// The body b (a solid) goes (vx,vz) m/s and weighs kg: the blow to one who stands at x,z with the feet at y, {strength, angle} as physics.js contact()
// has it, or null. Only what comes at him counts, not what slides past or away.
export function blow(b,vx,vz,kg,x,z,y){
  if(b.h<y+.3||b.base>y+1.8)return null
  const dx=x-b.x,dz=z-b.z,u=dx*b.c-dz*b.s,v=dz*b.c+dx*b.s,cu=Math.max(-b.w/2,Math.min(b.w/2,u)),cv=Math.max(-b.d/2,Math.min(b.d/2,v))
  let nu=u-cu,nv=v-cv;const d=Math.hypot(nu,nv)
  if(d>met.reach)return null
  // Inside it already: out by the nearest side.
  if(d<1e-6){if(b.w/2-Math.abs(u)<b.d/2-Math.abs(v)){nu=Math.sign(u)||1;nv=0}else{nu=0;nv=Math.sign(v)||1}}else{nu/=d;nv/=d}
  const nx=nu*b.c+nv*b.s,nz=nv*b.c-nu*b.s,strength=left(vx*nx+vz*nz,kg)
  if(strength<met.least)return null
  const speed=Math.hypot(vx,vz),X=nx+vx/speed,Z=nz+vz/speed // half the way it goes, half off its side
  return {strength,angle:Math.atan2(-X,-Z)}
}
// Whether a vehicle that goes (vx,vz) slides sideways, or is pushed, rather than drives the way it is turned.
export const slides=(a,vx,vz)=>Math.abs(vx*Math.cos(a)-vz*Math.sin(a))>.35*Math.hypot(vx,vz)
