// B867: programming work at the office computers, as a hook. The panel is in desk.js.
import {desk} from './desk.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {w,ui,net,onSetup,onPrompt,onKey,testApi} from './game.js'
import {releaseMouse} from './input.js'
import {gate} from './employ.js'
import {arcade} from './fps.js'
import {title} from './fps-rules.js'

let work,retro
onSetup(()=>{
  retro=arcade({release:releaseMouse})
  work=desk({w,toast,ui,sound,net,release:releaseMouse,gate,play:['Mängi · '+title,()=>retro.open()]})
  net.onDesk=work.receive // B1566: answers from the server and Koodiabi 3000's news
  testApi({work,retro})
})
// B1492: while Raudkoridor is on the screen it takes every key, before the bug report (5) and the phone (10),
// so WASD and the city's letters stay out of the city.
onKey(3,e=>retro?.key(e))
// Before the wall spot (220), after the shopping errand (217).
onPrompt(218,()=>work.prompt())
