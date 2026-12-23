// B1544: E climbs out when the player is stuck between the game's walls (escape-rules.js).
import {trapped,wayOut} from './escape-rules.js'
import {nearby} from './shoulder.js'
import {toast} from './hud.js'
import {local} from './city.js'
import {G,onPrompt,testApi,ask,p,w,net,town,floor,down,distance,plugins} from './game.js'

const walls=()=>nearby(G.solids||G.walls,p.x,p.z,40)
const atDoor=()=>plugins.some(g=>distance(local(...g.manifest.at))<2.1) // the reach of prompts.js
const stuck=()=>p.room==='city'&&!w.game&&!G.indoor&&!p.ride&&!p.seat&&!G.passenger&&!down()&&G.grounded&&trapped(walls(),p.x,p.y,p.z,(x,z)=>town.onRoad(x,z),atDoor())
function out(){
  const spot=wayOut(nearby(G.solids||G.walls,p.x,p.z,121),p.x,p.z,(x,z)=>floor(x,z),(x,z)=>town.onRoad(x,z))
  if(!spot)return toast('Väljapääsu ei leitud')
  w.warp(spot.x,spot.z,spot.a);p.y=spot.y+.09;G.vy=0;net.update()
  toast('Ronisid välja tänavale')
}
let checked=0,was=false
onPrompt(47.5,()=>{
  // Checked a few times a second: the walls around do not change faster than that.
  const t=performance.now()
  if(t-checked>300){checked=t;was=stuck()}
  return was&&ask('E','Roni välja',out)
})
testApi({escape:{stuck,out}})
