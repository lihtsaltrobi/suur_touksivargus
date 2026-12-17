// B867: programming work at the office computers, as a hook. The panel is in desk.js.
import {desk} from './desk.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {w,ui,stats,onSetup,onPrompt,testApi} from './game.js'
import {releaseMouse} from './input.js'
import {gate} from './employ.js'

let work
onSetup(()=>{work=desk({w,toast,stats,ui,sound,release:releaseMouse,gate});testApi({work})})
// Before the wall spot (220), after the shopping errand (217).
onPrompt(218,()=>work.prompt())
