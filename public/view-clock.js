// B1635: the town's time on this screen (view-clock-rules.js): the server clock, held back in slow motion and
// caught up after it. town.update and the rides' warps read viewNow() instead of net.now().
import {follow} from './view-clock-rules.js'
import {G,onFrame,testApi,net} from './game.js'

let lag=0,last=null
export const viewNow=()=>net.now()-lag*1000
// Before slowmo.js sets the next frame's speed (3), so the frame that ran at G.slow is the one counted.
onFrame(2.5,()=>{
  const t=performance.now()/1000,real=last===null?0:Math.min(.075,t-last)
  last=t;lag=follow(lag,real,G.slow??1)
})
testApi({viewClock:{get lag(){return lag},viewNow}})
