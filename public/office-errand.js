// B861: the office's shopping errand, as hooks. The errand itself is in errand.js.
import {errands} from './errand.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,w,net,ui,stats,cab,onSetup,onFrame,onKey,onPrompt,testApi} from './game.js'
import {releaseMouse} from './input.js'

let errand
onSetup(()=>{
  errand=w.errand=errands({w,net,toast,stats,ui,sound,release:releaseMouse})
  testApi({errand})
})
// Below the courier, taxi and run lines: those are against the clock.
onFrame(304,()=>{if(!w.game&&!G.objective)G.objective=errand.status()})
onFrame(517,()=>errand.update())
onKey(52,e=>{if(e.code==='KeyX'&&!w.game&&!cab.riding)errand.cancel()})
// Before the wall spot (220), after the city run (216).
onPrompt(217,()=>errand.prompt())
