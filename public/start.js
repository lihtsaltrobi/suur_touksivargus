// B1482: remember where this browser last stood in the city, for "Viimane asukoht" on the welcome screen
// (start-map.js). Only firm ground counts: not swimming, flying, sailing, on a bus or lying down.
import {onUi,p,w,G,down} from './game.js'
import {keys} from './start-rules.js'

let next=0
function save(){
  if(w.game||p.room!=='city'||p.swimming||p.seat||G.passenger||G.heli||G.boat||G.rescue||down())return
  try{localStorage.setItem(keys.last,JSON.stringify({x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10,a:Math.round(p.a*100)/100}))}catch{}
}
onUi(900,()=>{const t=performance.now();if(t>=next){next=t+3000;save()}})
addEventListener('pagehide',()=>{try{save()}catch{}})
