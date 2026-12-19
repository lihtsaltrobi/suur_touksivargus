// B1527: pulling oneself up onto something low: a car (roof, bonnet, boot), a low wall, a fence. Space held while
// walking into it. Higher walls are still climbed hand over hand (movement.js). Pure rules for movement.js, sync.js
// and the tests.
import {inside} from './shapes.js'
import {top} from './car-bodies.js'
import {vaultTime,vaultPose} from './vault-rules.js'
// low..high: how far above the feet a top may be to pull oneself onto it (lower is a step or a hop); time in seconds.
export const mantle={low:.45,high:1.8,time:.65}
// B1105 (M021): at a sprint the pull over is a quick vault, and the run goes on from it (movement.js climb); q.vault
// says so in the snapshot, so everyone's figure takes the same time.
export const vault=.42,carry=.9
// The forward run kept through a vault: most of what it was going in at, never backwards.
export const runOn=(ahead,quick)=>quick?Math.max(0,ahead)*carry:0
// B1103: 'walk' and 'run' are the hand-plant vaults over something low (vault-rules.js), with their own times.
export const climbTime=q=>vaultTime(q)??(q?.vault?vault:mantle.time)
export const reachable=rise=>rise>mantle.low&&rise<=mantle.high
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
// Through a climb at f (0..1): the share of the rise to the edge, the share of the way across onto the landing,
// and the share of the drop from the edge down to a landing lower than it (over a fence).
export const path=f=>({up:smooth(f/.62),on:smooth((f-.28)/.62),down:smooth((f-.72)/.28)})
// Where along a climb from `from` over the edge at height crest to `to` the climber is at f.
export function climbAt(from,crest,to,f){
  const {up,on,down}=path(f)
  return {x:mix(from.x,to.x,on),y:mix(from.y,crest,up)-(crest-to.y)*down,z:mix(from.z,to.z,on)}
}
// The landing on a vehicle ahead of a walker at x,z with feet at y facing a (forward is -sin a,-cos a): a spot well on
// its top that is within reach, nothing higher on it. {x,y,z,b} or null.
export function ledge(boxes,x,z,y,a){
  const sin=Math.sin(a),cos=Math.cos(a),at=d=>[x-d*sin,z-d*cos],[ex,ez]=at(.75)
  for(const b of boxes){
    if(!b.stand||!inside(b,ex,ez,.05)||inside(b,x,z,0))continue
    for(const d of [1,.8,1.25,1.5]){
      const [u,v]=at(d)
      if(!inside(b,u,v,-.25))continue
      const h=top(b,u,v)
      if(!reachable(h-y)||boxes.some(o=>o!==b&&o.stand&&inside(o,u,v,.3)&&top(o,u,v)>h+.32))continue
      return {x:u,y:h,z:v,b}
    }
  }
  return null
}
// The figure: hands up to the edge, a pull with the body over them, one knee up onto it, then standing.
// now and q.mantle are net.clock() milliseconds, as for the jump (jump.js).
export function mantlePose(actor,q,now){
  if(!q.mantle||q.ride||q.swimming||q.seat||q.bus)return
  const f=(now-q.mantle)/1000/climbTime(q)
  if(f<=0||f>=1)return
  if(vaultTime(q))return vaultPose(actor.userData.joints,f)
  const w=smooth(f/.1)*(1-smooth((f-.82)/.18)),hump=(a,b)=>Math.sin(Math.PI*Math.min(1,Math.max(0,(f-a)/b)))
  const reach=1-smooth((f-.3)/.35),pull=hump(.22,.45),knee=hump(.4,.45)
  const {body,legs,shins,arms,forearms}=actor.userData.joints
  body.rotation.x=mix(body.rotation.x,-.5*pull-.2*knee,w)
  for(let i=0;i<2;i++){
    arms[i].rotation.x=mix(arms[i].rotation.x,3.05*reach-.25*(1-reach),w)
    forearms[i].rotation.x=mix(forearms[i].rotation.x,.15+1.3*pull,w)
  }
  legs[0].rotation.x=mix(legs[0].rotation.x,.25*pull+1.55*knee,w);shins[0].rotation.x=mix(shins[0].rotation.x,-.3*pull-1.9*knee,w)
  legs[1].rotation.x=mix(legs[1].rotation.x,-.2*pull+.2*knee,w);shins[1].rotation.x=mix(shins[1].rotation.x,-.5*pull-.3*knee,w)
}
