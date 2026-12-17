// B1081: notes the player's last key, click, mouse move or touch for the server, which marks them away
// after three quiet minutes (away-rules.js), and welcomes them back.
import {toast} from './hud.js'
import {onSetup,testApi,p,net} from './game.js'

function acted(e){
  // Only real input counts, not events a page script makes.
  // A browser also reports a still mouse as moved when the page changes under it.
  if(!e.isTrusted||e.type==='mousemove'&&!e.movementX&&!e.movementY)return
  p.input=Math.round(net.clock())
  if(!p.away)return
  p.away=false;net.update()
  toast('Oled tagasi · kaitse lõppes')
}
onSetup(()=>{
  p.input=Math.round(net.clock())
  for(const kind of ['keydown','mousemove','pointerdown','wheel','touchstart','touchmove'])addEventListener(kind,acted,{capture:true,passive:true})
})
testApi({away:{get on(){return !!p.away},get input(){return p.input}}})
