// B1329: the springs and the body of the player's vehicle: a landing thumps, a kerb knocks, cobbles and gravel
// rattle the body, hard braking and cornering make it creak. Pure, for suspension.js and the tests.
import {vehicles} from './motion.js'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))

// What has springs and a body: everything on wheels but a skateboard, skis and a snowboard.
const bare=new Set(['Skate','Ski','Board','Horse'])
export const sprung=type=>!!vehicles[type]&&!bare.has(type)
// 0 for a light car (or anything without a driving model), up to 1 for a lorry.
export const heft=type=>clamp(((vehicles[type]?.mass||1000)-1000)/3000,0,1)
// Landing at `fall` m/s downwards: nothing under 1.5 m/s (a dip in the road); deeper and louder the harder and
// heavier; past 6 m/s the springs bottom out with a clank.
export function landing(fall,heavy=0){
  if(!(fall>=1.5))return null
  const k=clamp((fall-1.5)/7,0,1)
  return {level:.25+.75*k,hz:80-25*heavy-15*k,bottom:fall>6}
}
// A step in the ground under the wheels within one frame: the change of vertical speed (m/s) at road speed. A
// smooth hill changes it slowly; a kerb at once. Nothing at a crawl or for a jump of a metre or more (a warp).
export function kerb(jolt,step,speed){
  if(Math.abs(jolt)<3||Math.abs(step)>=1||Math.abs(speed||0)<1.5)return 0
  return clamp(Math.abs(jolt)/10,.2,1)*clamp(Math.abs(speed)/10,.4,1)
}
// The body rattles on a rough surface (shake: road-surface.js, cobbles .034) with speed; a damaged one more.
export const rattle=(shake,speed,wear=0)=>clamp(shake/.034,0,1)*clamp(Math.abs(speed||0)/12,0,1)*(1+.5*clamp(wear,0,2))/2
// How far the body leans: the sideways pull of a turn (speed × yaw rate) or the forward pull of braking, in
// m/s², over 7. A creak comes once each time it goes past 1.
export const lean=(speed,yaw,ax)=>Math.max(Math.abs((speed||0)*(yaw||0)),-(ax||0))/7
export const creaks=(before,now)=>before<1&&now>=1
// At most three thumps, knocks and creaks sound at once, each kind at most once every `gap` seconds.
export const most=3,gap={thump:.25,knock:.12,creak:1.5,stone:.03}
