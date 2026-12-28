// B1635: the town's time on this screen (view-clock-rules.js): the server clock, held back in slow motion and
// caught up after it. town.update and the rides' warps read viewNow() instead of net.now().
import {follow,beside,steady} from './view-clock-rules.js'
import {G,onFrame,testApi,net} from './game.js'

let lag=0,last=null,seat=0,at=null,read=0,seen=null
// B1921: a passenger sees the driver's car where it was `behind` ms ago (interp.js); the town is then shown at that same
// moment, so the car meets the traffic on this screen just where it did on the driver's. seatLag: those ms now.
let behind=()=>0
export const setBehind=f=>{behind=f}
export const seatLag=()=>seat*1000
// B1982: one moment for the whole frame, the frame's own (steady()). Long after the last frame (a hidden tab) the clock itself.
export const viewNow=()=>(at!==null&&performance.now()-read<1000?at:net.now())-(lag+seat)*1000
// Before slowmo.js sets the next frame's speed (3), so the frame that ran at G.slow is the one counted.
onFrame(2.5,()=>{
  read=performance.now();const wall=net.now()
  const t=(G.now??read)/1000,by=last===null?0:t-last,real=Math.max(0,Math.min(.075,by))
  at=wall===seen||net.held?.()?wall:steady(at,by*1000,wall,read-t*1000);seen=wall // (held: dev/debug.js, for pictures)
  last=t;lag=follow(lag,real,G.slow??1);seat=beside(seat,behind()/1000,real)
})
testApi({viewClock:{get lag(){return lag},seatLag,viewNow}})
