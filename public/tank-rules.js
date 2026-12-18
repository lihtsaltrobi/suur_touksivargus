// B1572: the tank of the military camps, "Kilpkonn KK-1" (parody-names.js): slow, very heavy (motion.js, mass-rules.js),
// it rolls over cars and leaves them flat, breaks street furniture by the one crash rule (mass-rules.js impact) and
// fires its gun where the turret points. Pure rules for tank.js and the tests.
import {vehicles} from './motion.js'
import {hulls} from './thing-rules.js'
import {weight,pushes} from './mass-rules.js'

export const tank={type:'Tank',slow:.6,ahead:1.4,turn:1.6,gun:{every:4,range:90,reach:7,muzzle:4.4,high:2.05}}
// Whether a vehicle of this type goes flat under the tracks: anything with a hull that the tank outweighs by the
// crash rule's margin (a car, a van, a lorry; not another tank, a bus or a tram).
export const crushable=type=>type!==tank.type&&!!hulls[type]&&weight(type,false)*pushes<=vehicles[tank.type].mass
// Whether a vehicle standing at {x, z, a} with size [w, l] (thing-rules.js hulls) is under the tracks of the tank at
// {x, z, a} going at speed (m/s; less than 0 backwards): its middle within the hull, widened by half its own width,
// and lengthened ahead (or behind) by a little more than half its own length.
export function under(t,v,[w,l],speed){
  if(Math.abs(speed||0)<tank.slow)return false
  const [W,L]=hulls[tank.type].size,dx=v.x-t.x,dz=v.z-t.z
  const ahead=-(dx*Math.sin(t.a)+dz*Math.cos(t.a)),side=dx*Math.cos(t.a)-dz*Math.sin(t.a)
  const turn=v.a-t.a,reach=Math.abs(Math.cos(turn))*l/2+Math.abs(Math.sin(turn))*w/2
  const wide=Math.abs(Math.sin(turn))*l/2+Math.abs(Math.cos(turn))*w/2
  const along=speed>0?ahead:-ahead
  return Math.abs(side)<W/2+wide*.5&&along>-L/2&&along<L/2+tank.ahead+reach*.6
}
// The shared ride of a car the tank went over: a flat wreck for everybody.
export const flat=v=>({...v,wear:3,tyres:15,crushed:true,owner:undefined})
// The gun: it fires every every seconds at most, along the turret (the hull's heading plus the turret's turn) from
// the muzzle; the shell flies on to the first wall or vehicle within range, or to the ground at the end of it.
export const ready=(last,now)=>now-last>=tank.gun.every*1000
export function muzzle(t,turret){
  const a=t.a+turret,m=tank.gun.muzzle
  return {x:t.x-Math.sin(a)*m,z:t.z-Math.cos(a)*m,a}
}
// The first point along the shot where hit(x, z) says something is in the way, checked every metre.
export function impact(from,hit){
  const dx=-Math.sin(from.a),dz=-Math.cos(from.a)
  for(let s=1;s<=tank.gun.range;s++){const x=from.x+dx*s,z=from.z+dz*s;if(hit(x,z))return {x,z,s}}
  return {x:from.x+dx*tank.gun.range,z:from.z+dz*tank.gun.range,s:tank.gun.range}
}
// What the shell does to a person d metres from where it lands: a soldier within reach is knocked down.
export const blast=d=>d<tank.gun.reach?Math.round(60*(1-d/tank.gun.reach)):0
// The turret follows where the driver looks, at most turn radians a second.
export function aim(turret,want,dt){
  const d=Math.atan2(Math.sin(want-turret),Math.cos(want-turret)),most=tank.turn*dt
  return turret+Math.max(-most,Math.min(most,d))
}
