// B896: the city run in Kadriorg (B1758), as hooks. The run itself is in run.js.
import {running} from './run.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,p,w,net,ui,cab,witness,cover,onSetup,onFrame,onEvent,onKey,onPrompt,testApi} from './game.js'
import {releaseMouse} from './input.js'
import {score} from './scores.js'

let run
onSetup(()=>{
  run=w.run=running({w,net,toast,ui,sound,score,release:releaseMouse,vehicle:()=>p.seat||cab.riding||G.passenger?'passenger':p.ride})
  testApi({run})
})
// A witness's call and the protection (305) are more urgent than the run's own line.
onFrame(306,()=>{if(!w.game)G.objective=witness.status()||cover.status()||run.status()||G.objective})
onFrame(516,()=>run.update())
onEvent(136,(e,by)=>{if(e.run)run.receive(e.run,by)})
// After the courier job's X (50), which does not stop the chain.
onKey(51,e=>{if(e.code==='KeyX'&&!w.game&&!cab.riding)run.cancel()})
// After the Christmas market (215), before the wall spot (220).
onPrompt(216,()=>run.prompt())
