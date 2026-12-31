// B861: the office's shopping errand, as hooks. The errand itself is in errand.js.
import {quits} from './pad-extras.js'
import {errands} from './errand.js'
import * as sound from './sound.js'
import {toast} from './hud.js'
import {G,w,net,ui,stats,cab,onSetup,onFrame,onKey,onPrompt,testApi,distance,seldom} from './game.js'
import {releaseMouse} from './input.js'
import {track} from './job-registry.js'
import {office} from './job-list.js'
import {total,missing,listText} from './errand-rules.js'

let errand
onSetup(()=>{
  errand=w.errand=errands({w,net,toast,stats,ui,sound,release:releaseMouse})
  testApi({errand})
})
// B1881: the steps for the phone's Tööotsad.
track('errand',{
  step(){
    const e=errand.state,at=errand.pin&&{x:errand.pin.x,z:errand.pin.z,label:'Toidupood 62'}
    if(!e)return distance(office)<25?{i:1,at:null}:{i:0,at:office}
    const open=missing(e.errand.list,e.bag,e.basket)
    if(total(open))return {i:2,at,text:'Võta Toidupoest: '+listText(open)}
    return total(e.basket)?{i:3,at}:{i:4,at:office}
  }
})
// Below the courier, taxi and run lines: those are against the clock.
onFrame(304,()=>{if(!w.game&&!G.objective&&!G.goal('errand',errand.status())&&!G.objective)return seldom})
onFrame(517,()=>errand.update())
quits(()=>errand.state&&!w.game?'Poeskäik: '+errand.state.errand.title:'')
onKey(52,e=>{if(e.code==='KeyX'&&!w.game&&!cab.riding)errand.cancel()})
// Before the wall spot (220), after the city run (216).
onPrompt(217,()=>errand.prompt())
