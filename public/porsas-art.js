// B1459: the made-up make Põrsas: a rear-engined coupé (119) with round lamps on its wings, a sloping back and a red
// light strip across the tail, and a tall car with the same face (Tšilli). No real badge or name.
// B1883: both are made in Blender (tools/blender/coupe.py, crossover.py) in the shapes this make was meant to have: the classic
// rear-engined coupé and the sporting crossover with the same face. These stand in, on the same wheels, when a file could not be loaded (sport-model.js).
import {T,ink,white,box,orb,cyl,form,group} from './prims-art.js'
import {bodies,wheels,wipers,blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
const glass=0x1f3346,silver=0xc9d3da,red=0xff2a34
// Round lamp at the front end of a wing, looking a little up, with the four small lights in it. The wing's end holds it.
function eye(o,color,x,y,z,size,tilt){
  const g=group(o,x,y,z);g.rotation.x=tilt
  cyl(g,color,0,0,.2,size*1.12,.4,size*1.22).rotation.x=1.57
  cyl(g,ink,0,0,-.002,size*1.02,.012,size*1.12).rotation.x=1.57
  cyl(g,0xf4fbff,0,0,-.01,size*.92,.012,size*1.02).rotation.x=1.57
  for(const u of [-1,1])for(const v of [-1,1])box(g,0x9fb4c4,u*size*.2,v*size*.22,-.018,size*.2,size*.2,.012)
}
bodies.Coupe=(o,color)=>{
  if(blender.Coupe)return blenderBody(o,'Coupe',color,[[.915,1.1,0,-.6],[1.286,0,0,-.13]])
  wheels(o,.765,1.18,.63,5);o=group(o);o.scale.x=.92
  form(o,color,[[.15,1.7,4.2],[.3,1.86,4.46],[.52,1.9,4.44],[.68,1.82,4.2]],-12)
  // Bonnet low between the wings, waist rising to the tail.
  form(o,color,[[.64,1.5,1.5,-1.28],[.78,1.28,1.1,-1.1]],-12)
  form(o,color,[[.64,1.8,3.05,.5],[.82,1.66,2.85,.48]],-12)
  form(o,glass,[[.8,1.6,2.35,.33],[1.03,1.43,1.72,.22],[1.22,1.2,1.12,.16]],-12)
  form(o,color,[[1.19,1.23,1.16,.17],[1.285,1.02,.74,.15]],-12)
  // The back falls in one line from the roof to the bumper, with its window let into it.
  form(o,color,[[.7,1.56,1.5,1.42],[.86,1.4,1.16,1.22],[1.04,1.24,.7,.92],[1.2,1.1,.3,.62]],-12)
  box(o,glass,0,1.07,1.15,.98,.025,.82).rotation.x=.42
  box(o,ink,0,.895,1.68,.86,.02,.2).rotation.x=.4
  for(let i=-3;i<=3;i++)box(o,silver,i*.12,.91,1.68,.012,.02,.19).rotation.x=.4
  box(o,color,0,.83,2.02,1.36,.035,.2).rotation.x=-.1
  box(o,ink,0,.68,2.185,1.62,.12,.05);box(o,red,0,.685,2.205,1.6,.045,.05)
  box(o,ink,0,.31,2.17,1.3,.2,.12);box(o,white,0,.5,2.232,.5,.11,.02)
  box(o,ink,0,.3,-2.2,1.14,.13,.1);box(o,white,0,.44,-2.232,.46,.1,.02)
  for(const d of [-1,1]){
    orb(o,color,d*.68,.6,-1.4,.5,.46,1.5);orb(o,color,d*.76,.62,1.28,.46,.56,1.62)
    eye(o,color,d*.68,.635,-2.17,.31,.5)
    box(o,ink,d*.74,.31,-2.16,.34,.13,.1).rotation.y=-d*.22;box(o,white,d*.74,.41,-2.17,.32,.03,.06).rotation.y=-d*.22
    box(o,ink,d*.94,.22,0,.05,.1,1.8)
    const pillar=box(o,color,d*.712,1.01,-.585,.05,.5,.06);pillar.rotation.set(.86,0,d*.3)
    box(o,ink,d*.73,1,.52,.04,.4,.07).rotation.z=d*.36
    box(o,ink,d*.955,.6,.36,.02,.03,.17)
    box(o,color,d*.93,.9,-.42,.2,.11,.14)
    box(o,ink,d*.66,.66,2.2,.28,.07,.04);box(o,red,d*.68,.7,2.2,.3,.08,.05)
    cyl(o,silver,d*.34,.27,2.25,.15,.08,.1).rotation.x=1.57;cyl(o,ink,d*.34,.27,2.26,.1,.08,.06).rotation.x=1.57
  }
  wipers(o,[.8,1.6,2.35,.33],[1.03,1.43,1.72,.22])
}
bodies.Crossover=(o,color)=>{
  if(blender.Crossover)return blenderBody(o,'Crossover',color,[[1.085,1.35,0,-.93],[1.556,0,0,-.13]])
  wheels(o,.825,1.38,.74,5);o=group(o);o.scale.x=.94
  form(o,color,[[.36,1.84,4.5],[.52,1.98,4.76],[.86,2,4.72],[1.02,1.9,4.5]],-12)
  form(o,color,[[.98,1.5,1.35,-1.48],[1.1,1.3,1.05,-1.36]],-12)
  form(o,glass,[[.99,1.84,3.4,.42],[1.36,1.66,2.75,.38],[1.6,1.46,2,.24]],-12)
  form(o,color,[[1.57,1.5,2.1,.26],[1.69,1.34,1.7,.22]],-12)
  box(o,color,0,1.645,1.2,1.3,.045,.36).rotation.x=.12
  box(o,ink,0,.42,0,1.96,.14,4.5)
  box(o,ink,0,.58,-2.36,1.2,.2,.06);box(o,white,0,.78,-2.385,.48,.11,.02)
  for(const y of [.54,.62])box(o,silver,0,y,-2.395,1.14,.016,.016)
  box(o,ink,0,.98,2.3,1.7,.13,.06);box(o,red,0,.985,2.325,1.68,.05,.05)
  box(o,ink,0,.5,2.34,1.4,.18,.08);box(o,white,0,.78,2.385,.5,.11,.02)
  for(const d of [-1,1]){
    orb(o,color,d*.72,.88,-1.56,.5,.48,1.5);orb(o,color,d*.8,.9,1.35,.44,.5,1.6)
    eye(o,color,d*.72,.9,-2.38,.33,.35)
    box(o,ink,d*.78,.56,-2.32,.34,.16,.1).rotation.y=-d*.18;box(o,white,d*.78,.68,-2.33,.32,.03,.06).rotation.y=-d*.18
    for(const z of [-.04,1.02])box(o,ink,d*.82,1.3,z,.05,.58,.08).rotation.z=d*.28
    for(const z of [.14,1.1])box(o,ink,d*1.004,.9,z,.02,.035,.2)
    box(o,silver,d*.63,1.72,.28,.04,.04,1.8)
    box(o,color,d*1,1.14,-.72,.22,.15,.16)
    box(o,red,d*.78,1,2.32,.28,.1,.05)
    for(const k of [0,1])cyl(o,silver,d*(.5+k*.16),.44,2.4,.13,.08,.1).rotation.x=1.57
  }
  wipers(o,[.99,1.84,3.4,.42],[1.36,1.66,2.75,.38])
}
