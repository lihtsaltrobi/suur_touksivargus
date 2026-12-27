// B894: tells everybody in the city when the next song festival is about to start.
import {w,net,onFrame,seldom} from './game.js'
import {toast} from './hud.js'
import {nextFestival,calls,callText} from './plugins/laulupidu/rules.js'

let told=0
onFrame(330,()=>{
  const now=net.now()/1000,left=nextFestival(now)-now,call=calls.findLast(s=>left<=s&&left>s-8)
  if(!call)return seldom
  const key=nextFestival(now)-call
  if(told===key)return seldom
  told=key;if(!w.game)toast(callText(call))
})
