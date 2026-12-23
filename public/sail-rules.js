// B1657: the Purjekas, a sailing boat. Pure rules for boats.js, the server and the tests: the wind over the sea, the
// polar curve (how fast the boat sails at each angle to the wind), the stall inside the no-go zone, the boom's side,
// the heel and the compact sail state the others see.
import {boats,stepBoat,validBoat} from './boat-rules.js'
import {wayAt,gustAt,phases} from './wind-rules.js'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const deg=Math.PI/180

// B1657: the wind blows the way the trees lean (B1258: wind-rules.js wayAt, which turns slowly with the shared clock t
// in seconds) and as hard as the shared weather says (wind-rules.js strength, G.wind, 0 to about 2), a little more in
// the gusts that pass over the boat at x,z. speed: metres a second, 3 to about 11.
export function windOf(strength=0,t=0,x=0,z=0){
  const speed=3+4*Math.max(0,strength)*(.7+.3*gustAt(x,z,phases(t)))
  return {...wayAt(t),speed}
}
// The wind's angle off the bow, -π…π: 0 when it comes from dead ahead, positive when it comes from the right
// (starboard). a: the boat's heading (nose at -z for a=0, as boat-rules.js); w: windOf() (the way it blows to).
export function offBow(a,w){
  const fx=-Math.sin(a),fz=-Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a)
  return Math.atan2(-w.x*rx-w.z*rz,-w.x*fx-w.z*fz)
}
// Inside this angle of the wind a sail gives no headway: the boat stalls ("Vastu tuult") and drifts downwind.
export const noGo=40*deg
// The polar curve: the share of the top speed at an angle θ (0…π) off the wind. Nothing inside the no-go zone, .45 just
// outside it, the most on a beam reach (90°), and a quarter less dead downwind.
export function polar(θ){
  θ=Math.abs(θ)
  if(θ<noGo)return 0
  if(θ<=Math.PI/2)return .45+.55*smooth((θ-noGo)/(Math.PI/2-noGo))
  return 1-.25*smooth((θ-Math.PI/2)/(Math.PI/2))
}
// The Purjekas's top speed on a beam reach in a wind of `speed` m/s: twice the wind (an arcade boat), 6 to 22 m/s, well
// within the server's 45 m/s for a boat (server/leap.mjs topSpeed).
export const sailTop=speed=>2*speed
// The rig: seconds to hoist or lower the sails, how fast the boom swings over, the most it swings out and heels, and
// how fast a stalled boat drifts downwind.
export const rig={hoist:2.5,swing:1.6,boomMax:85*deg,heelMax:.2,drift:.8}
// The boom lies on the side away from the wind (leeward), let out further the further the wind comes from behind:
// about 12° close-hauled, 42° on a beam reach, 85° dead downwind. Signed like the boat's local x: + is to the right.
// In the no-go zone the sail luffs on the centreline.
export function boomAngle(φ){
  const θ=Math.abs(φ)
  if(θ<noGo)return 0
  return (φ>0?-1:1)*clamp((θ-20*deg)*.6,4*deg,rig.boomMax)
}
// How far the boat leans over (radians, signed like the boom: it heels to leeward) with its speed and sails up.
export function heelOf(speed,hoist,boom){
  if(!boom)return 0
  return Math.sign(boom)*rig.heelMax*clamp(hoist,0,1)*clamp(Math.abs(speed)/14,0,1)
}
export const isSailboat=type=>!!validBoat(type)&&!!boats[type].sails
// A fresh sail state on a craft (boat-rules.js craft): sails down.
export const rigged=b=>Object.assign(b,{hoist:0,up:false,boom:0,heel:0})

// One step of the Purjekas. input {throttle,turn} as stepBoat; w: windOf(). The sails go up or down towards b.up over
// rig.hoist seconds; the motor drives with the sails down, the wind with them up. Returns stepBoat's result ('' or
// 'bump') and what the hint needs: φ the wind off the bow, the polar share and whether it is stalled.
export function stepSail(b,input,dt,water,w){
  const s=boats[b.type],{throttle=0}=input
  b.hoist=clamp(b.hoist+(b.up?1:-1)*dt/rig.hoist,0,1)
  const φ=offBow(b.a,w),share=polar(φ),stalled=b.hoist>.5&&share===0
  const motor=throttle>0?throttle*s.speed:throttle*s.back
  const want=motor*(1-b.hoist)+share*sailTop(w.speed)*b.hoist
  // Stalled, it drifts downwind; the helm still answers a little, so one can bear away.
  const drift=stalled?{x:w.x*rig.drift*b.hoist,z:w.z*rig.drift*b.hoist}:null
  const out=stepBoat(b,input,dt,water,{want,drift,grip:.35*b.hoist})
  const to=b.hoist>0?boomAngle(offBow(b.a,w)):0
  b.boom+=clamp(to-b.boom,-rig.swing*dt,rig.swing*dt)
  b.heel+=(heelOf(b.speed,b.hoist,b.boom)-b.heel)*(1-Math.exp(-2*dt))
  return {out,φ,share,stalled}
}

// The sail state the others see, one integer: tenths hoisted ×100 plus the boom in fortieths of a right angle +50.
// 50 is sails down on the centreline; any other boat sends nothing.
export function packSail(hoist,boom){
  return Math.round(clamp(hoist,0,1)*10)*100+Math.round(clamp(boom/(Math.PI/2),-1,1)*40)+50
}
export function unpackSail(v){
  if(validSail(v)===undefined)return {hoist:0,boom:0}
  return {hoist:Math.floor(v/100)/10,boom:(v%100-50)/40*Math.PI/2}
}
export const validSail=v=>Number.isInteger(v)&&v>=0&&v<=1090&&v%100>=10&&v%100<=90?v:undefined
// The wind for the hint: its strength in m/s and where it comes from relative to the bow in words.
export function windWords(φ){
  const θ=Math.abs(φ)/deg,side=φ>0?'paremalt':'vasakult'
  if(θ<noGo/deg)return 'vastu'
  if(θ<70)return 'poolvastu '+side
  if(θ<110)return 'külje pealt '+side
  if(θ<160)return 'tagant '+side
  return 'otse tagant'
}
