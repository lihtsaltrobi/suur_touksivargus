// B891: Tallinn slush. In winter a car picks up dirt as it drives (more on the salted streets),
// rain rinses it in the other seasons and Pesula at any fuel station cleans it for a few euros.
// p.dirt rides in the shared snapshot, so everyone sees the same dirty car.
import {G,onFrame,onPrompt,ask,testApi,p,w,town,stats,scene,everybody} from './game.js'
import {toast} from './hud.js'
import {now} from './season.js'
import {today} from './weather.js'
import {wheelSpots} from './tyres.js'
import {grow,rinse,wire,washPrice} from './dirt-rules.js'
import {price} from './policy.js'
import {mud,cover} from './winter.js'
import {paving} from './surface.js'
import {loose} from './road-surface.js'

const {actors}=G
const car=()=>!w.game&&p.room==='city'&&!!wheelSpots[p.ride]
onFrame(230,dt=>{
  if(!car())return
  const before=p.dirt||0
  const k=paving(p.x,p.z),muddy=loose(k)&&!today.snow&&today.rain>.2
  let dirt=grow(before,Math.abs(p.speed||0)*dt,now.season,!!k,muddy)
  if(!muddy)dirt=rinse(dirt,dt,today.rain,today.snow)
  if(dirt!==before)p.dirt=dirt
})
// After syncActors (470) has (re)built every player's actor.
onFrame(475,()=>{
  for(const q of everybody()){
    const o=actors.get(q===p?'me':q.id)
    if(o&&wheelSpots[q.ride])mud(o,q.ride,q===p?wire(q.dirt):q.dirt)
  }
})
const pump=()=>[...town.tiles.values()].some(t=>t.pumps.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<8))
export function wash(){p.dirt=0;toast('Pesula · auto on puhas')}
// B918: the city policy may make the wash dearer or free.
const washCost=()=>price('wash',washPrice)
onPrompt(75.5,()=>car()&&(p.dirt||0)>.04&&Math.abs(p.speed||0)<3&&pump()&&ask('E','Pesula · €'+washCost(),()=>{
  const cost=washCost()
  if(stats.money<cost)return toast('Pesula · vaja €'+cost)
  stats.money-=cost;wash()
}))
testApi({slush:{now,cover,today,wash,washCost,dirt:()=>p.dirt||0,scene:()=>scene}})
