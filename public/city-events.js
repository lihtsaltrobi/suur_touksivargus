// B887 Christmas market on Raekoja plats and B895 the flag on Pikk Hermann, as hooks.
import {shopping} from './market.js'
import {hoisting} from './flag.js'
import {crimes} from './chase.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {give} from './snack.js'
import {G,w,net,stats,ui,town,outside,onSetup,onFrame,onEvent,onPrompt,testApi} from './game.js'
import {releaseMouse} from './input.js'
import {offend} from './police-play.js'

let market,hermann
onSetup(()=>{
  market=shopping({w,net,toast,stats,ui,world:outside,height:town.height,release:releaseMouse,offend:()=>offend(crimes.shoplifting),give(i){sound.clang();give('turg:'+i)}})
  hermann=hoisting({w,town,toast,world:outside})
  testApi({market,hermann})
})
// Right after the witness and cover updates, as in the old frame.
onFrame(515,()=>{market.update();hermann.update(G.minutes,G.elapsed,G.wind)},{turn:true})
onEvent(135,(e,by)=>{if(e.market&&!w.game)market.receive(e.market,by)})
// After climbing (210), before the wall spot (220).
onPrompt(215,()=>market.prompt())
