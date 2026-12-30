// B2107: the bin lorry's own works: where its lift is, when a bin stands right for it, how the lift goes while the button is held,
// and the press. Pure: the page draws it at once, the server does the same from when the button went down and up (server/waste.mjs).
import {clamp} from './plain-math.js'
import {toWorld} from './props-rules.js'

export const type='BinLorry',colour=0xe8842a
export const size=[2.5,8.8],tail=4.4 // the lift's face is so far behind the middle (m)
export const still=.4 // m/s: faster than that the lift stays shut
// The bin's place at the lift, its handle away from the lorry, and how far from it still counts as lined up.
export const dock={back:tail+.5,side:.42,deep:.5,turn:.5,near:3.2,swing:1.9}
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const dockAt=v=>({...toWorld(v.x,v.z,v.a,0,dock.back),a:v.a+Math.PI})
// The bin b as the lorry v sees it: {side, deep: metres off, turn: radians off, ok, far}.
export function lined(v,b){
  const dx=b.x-v.x,dz=b.z-v.z,c=Math.cos(v.a),s=Math.sin(v.a),side=dx*c-dz*s,deep=dx*s+dz*c-dock.back,turn=angle(v.a+Math.PI,b.a)
  return {side,deep,turn,far:Math.hypot(side,deep),ok:Math.abs(side)<dock.side&&Math.abs(deep)<dock.deep&&Math.abs(turn)<dock.turn}
}
// Beside the lift but not straight, or with the handle to the lorry: it is swung round where it stands, which takes a moment, longer with a
// heavy one. from: the bin when it began, k 0..1; the hand goes round with it.
export const swingTime=heavy=>1+1.3*heavy
export function swung(v,from,k){const to=dockAt(v),e=k*k*(3-2*k);return {x:from.x+(to.x-from.x)*e,z:from.z+(to.z-from.z)*e,a:from.a+angle(from.a,to.a)*e}}
// ---- The lift: y from the ground (0) to the hopper (1). Held it gathers speed, let go it slows. At `over` the rubbish falls; whoever
// comes there faster than `calm` throws some of it past the hopper.
export const lift={up:.52,brake:.7,top:.78,over:.8,calm:.45,down:.3,hold:900}
export const fresh=()=>({y:0,v:0,on:false,out:0,spill:0})
export function raise(l,on,dt){
  l.on=on
  for(let left=Math.min(dt,8);left>0;left-=1/60){
    const h=Math.min(left,1/60)
    if(l.out){if(l.y<1)l.y=Math.min(1,l.y+Math.max(l.v,.25)*h);continue}
    l.v=on?Math.min(lift.top,l.v+lift.up*h):Math.max(-lift.down,l.v-lift.brake*h)
    l.y=Math.max(0,l.y+l.v*h);if(!l.y&&l.v<0)l.v=0
    if(l.y>=lift.over){l.out=1;l.spill=l.v>lift.calm?clamp(.06+(l.v-lift.calm)*.7,0,.3):0}
  }
  return l.out
}
// Emptied it comes down by itself, `ms` after the rubbish fell: its height then, and the press's stroke 0..1..0.
export const falling=ms=>ms<lift.hold?1:Math.max(0,1-(ms-lift.hold)/1900)
export const press=ms=>ms<1500||ms>5200?0:Math.sin(Math.PI*(ms-1500)/3700)
export const cycle=2900 // ms from the fall until the bin stands on the ground again
// How the bin hangs on the lift at y: up along the comb, then over: [up, back towards the lorry, tilt].
export function carry(y){const k=clamp((y-.45)/.55,0,1),e=k*k*(3-2*k);return [1.62*Math.min(1,y/.62),.62*e,2.35*e]}
// The box holds so much; the tailgate lifts and the plate pushes it all out in so many ms.
export const hold=2400,empties=6500
