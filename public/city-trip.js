// B904: the chosen destination as hooks. The trip itself is in trip.js.
import {trips} from './trip.js'
import {toast} from './hud.js'
import {G,w,p,ui,town,plugins,onSetup,onFrame,onKey,testApi,seldom} from './game.js'

let trip,wait=0
const zoom=d=>trip.zoom(d)
onSetup(()=>{
  trip=w.trip=trips({w,town,plugins,toast,center:()=>p.room==='city'?p:w.back})
  document.getElementById('miniIn').onclick=()=>zoom(-1)
  document.getElementById('miniOut').onclick=()=>zoom(1)
  // B948: the ordered taxi drives the map's way (taxi.js).
  if(w.taxi)w.taxi.router=trip
  testApi({trip})
})
onFrame(518,dt=>{trip.knit();wait+=dt;if(wait>.25){trip.update(wait);wait=0}},{turn:true})
// The last line of all: any job, call or chase is more urgent than the way.
onFrame(307,()=>{if(!w.game&&!G.objective&&!G.goal('trip',trip.status())&&!G.objective)return seldom})
// + and - change the small map while walking or driving. The big map has its own.
onKey(55,e=>{
  if(ui.modal)return
  const d={Equal:-1,NumpadAdd:-1,Minus:1,NumpadSubtract:1}[e.code]||{'+':-1,'-':1}[e.key]
  if(d){zoom(d);return true}
})
