// B1093: CapsLock turns a slow walk on and off on foot (stroll-rules.js); movement.js reads G.stroll.
import {toast} from './hud.js'
import {G,onKey,p,w,testApi} from './game.js'

onKey(178,e=>{
  if(e.code!=='CapsLock'||p.ride||w.game)return
  G.stroll=!G.stroll
  toast(G.stroll?'Aeglane kõnd · CapsLock lõpetab':'Tavaline kõnd')
  return true
})
testApi({stroll:()=>!!G.stroll})
