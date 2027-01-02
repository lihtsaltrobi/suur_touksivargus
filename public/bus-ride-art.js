// B2443: a city bus and a trolleybus as somebody drives them: the body of the line's own (transit-model.js) in its paint, what stands over the
// windscreen now, and the poles of a trolleybus lying on its roof. busRide(actor) opens and shuts their doors: the same shape with the
// doorways cut out that the line's buses have (doorway.js), so open or shut it is one mesh.
import {box,sign,bodies} from './art.js'
import {dressed} from './vehicles-art.js'
import {models,assemble,paints,wipes} from './transit-model.js'
import {shapes} from './transit-kinds-rules.js'
import {doorsOn} from './doorway.js'
import {busDoors} from './doorway-rules.js'
import {glassOf} from './car-lamps-rules.js'

export const BOARD='EI TEENINDA',paintOf={Bus:paints[1].color,Troll:paints[2].color}
const kinds={Bus:1,Troll:2},packs={Bus:['Bus','gas'],Troll:['Bus','troll']}
// Stands in while the file of the model is not there.
function plain(o,color){
  box(o,color,0,.95,0,2.5,1.2,11.9);box(o,0x1b2735,0,1.95,0,2.48,.85,11.8);box(o,0xfff9e9,0,2.7,0,2.46,.6,11.8)
  for(const x of [-1.06,1.06])for(const z of [-3.3,2.5])box(o,0x1a1f28,x,.48,z,.32,.96,.96)
}
for(const type of ['Bus','Troll']){
  bodies[type]=(o,color)=>{
    if(models.has(kinds[type]))assemble(o,'bus',packs[type],{paint:color},0,shapes[kinds[type]].axles[0],undefined,wipes[kinds[type]])
    else plain(o,color)
    if(type==='Troll')for(const x of [-.25,.25])box(o,0x2c3339,x,3.2,1.5,.07,.07,6.2).rotation.x=-.024
  }
  dressed[type]=o=>{
    o.userData.busBody=o.children[0];if(typeof document==='undefined')return // the node tests
    sign(o,BOARD,0,2.61,-5.865,1.96,.32,'#151b22','#ffb21e').rotation.y=Math.PI
    sign(o,BOARD,1.285,2.6,-3.4,.9,.26,'#151b22','#ffb21e').rotation.y=Math.PI/2
  }
}
const found=new WeakMap()
function body(actor){
  let m=found.get(actor)
  if(!m?.parent){m=null;actor.traverse(q=>{m??=q.userData.busBody||null});found.set(actor,m)}
  return m
}
// The doors of one that is driven or stands left: shut or open. Whether it has them (its body is built).
export function busRide(actor,open){
  const m=body(actor);if(!m)return false
  const u=m.userData
  if(!u.doors){
    if(!open)return true
    const shut=u.whole||m.geometry
    u.doors=doorsOn(m,'ride-'+(shut.userData.key||shut.uuid),()=>busDoors(1,0))
  }
  if(u.open!==!!open){u.open=!!open;u.doors(u.open,true)}
  return true
}
