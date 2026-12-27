// B1928: whoever is near Kalamaja rahvamaja hears that the sing-along evening is about to begin.
import {w,p,net,onFrame,distance,inTime} from './game.js'
import {toast} from './hud.js'
import {nextShow,calls,callText,marker,near} from './plugins/rahvamaja/rules.js'

let told=0,look=0
onFrame(331,()=>{
  const now=net.now()
  if(now<look&&look-now<2000)return inTime((look-now)/1000)
  look=now+1000
  if(w.game||p.room!=='city')return
  const next=nextShow(now),left=(next-now)/1000,call=calls.findLast(s=>left<=s&&left>s-8)
  if(!call||told===next-call||distance(marker)>near)return
  told=next-call;toast(callText(call))
})
