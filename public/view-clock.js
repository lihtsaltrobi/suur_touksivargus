// B1635: the town's time on this screen (view-clock-rules.js): the server clock, held back in slow motion and
// caught up after it. town.update and the rides' warps read viewNow() instead of net.now().
import {follow,beside} from './view-clock-rules.js'
import {G,onFrame,testApi,net} from './game.js'

let lag=0,last=null,seat=0
// B1921: a passenger sees the driver's car where it was `behind` ms ago (interp.js); the town is then shown at that same
// moment, so the car meets the traffic on this screen just where it did on the driver's. seatLag: those ms now.
let behind=()=>0
export const setBehind=f=>{behind=f}
export const seatLag=()=>seat*1000
export const viewNow=()=>net.now()-(lag+seat)*1000
// Before slowmo.js sets the next frame's speed (3), so the frame that ran at G.slow is the one counted.
onFrame(2.5,()=>{
  const t=performance.now()/1000,real=last===null?0:Math.min(.075,t-last)
  last=t;lag=follow(lag,real,G.slow??1);seat=beside(seat,behind()/1000,real)
})
testApi({viewClock:{get lag(){return lag},seatLag,viewNow}})
