// B896, B1942: the city run in Hirvepark, as hooks. The run itself is in run.js.
import {quits} from './pad-extras.js'
import {running} from './run.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,p,w,net,ui,cab,pad,down,witness,cover,onSetup,onFrame,onKey,onPrompt,onUi,testApi} from './game.js'
import {releaseMouse} from './input.js'

let run
const sprinting=()=>w.keys.has('ShiftLeft')||w.keys.has('ShiftRight')||pad.on&&pad.sprint
onSetup(()=>{
  run=w.run=running({w,net,toast,ui,sound,release:releaseMouse,sprinting,lying:()=>down(),trained:()=>G.trained})
  testApi({run})
})
// After the legs on a hill (223), the powers (224) and what one carries: nothing makes a runner faster than the others.
onFrame(228,()=>{if(run.mine)G.pace=(run.fair?Math.min(1,G.pace??1):G.pace??1)*run.pace(net.now())})
// A witness's call and the protection (305) are more urgent than the run's own line.
onFrame(306,()=>{if(!w.game&&!(G.objective&&(G.goalId==='witness'||G.goalId==='away')))G.goal('run',run.status())})
onFrame(516,dt=>{
  run.update(dt)
  if(run.tripped&&!down()){p.fall=net.now();G.vy=0;net.update()}
})
onUi(314,()=>run.draw())
quits(()=>run.mine&&!w.game?'Linnajooks':'')
// After the courier job's X (50), which does not stop the chain.
onKey(51,e=>{if(e.code==='KeyX'&&!w.game&&!cab.riding)run.cancel()})
// Before robbing somebody (rob.js, 196): the others at the start must not hide the way in.
onPrompt(119,()=>run.prompt())
