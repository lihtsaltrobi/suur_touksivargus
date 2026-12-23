// B1487: the two cars on the verge by the Varbola school court. Made-up makes (parody-names.js), no real badge:
// a big boxy mid-90s estate with a long flat roof, roof rails and a near-upright tailgate (Kahju Oktaav), and a low
// silver sedan of around 2000 with twin round lamps under one glass, a short boot and black strips along the doors
// (Kahju Suurepärane). Both face -z like every body in vehicles-art.js.
// B1819: both are now a modern family saloon and its estate made in Blender (tools/blender/saloon.py, models/saloon.glb,
// sport-model.js); the two below stand in when that file cannot be had, on its wheels (tyres.js).
import {ink,white,box,cyl,form} from './prims-art.js'
import {bodies,wheels,wipers,blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
const glass=0x1d2a3a,chrome=0xc4ccd3,red=0xd8262e,amber=0xf2a33a
const screen=(foot,top)=>[[foot,1.1,0,-.945],[top,0,0,-.285]] // the foot and the top of the windscreen, for the wipers

bodies.Wagon=(o,color)=>{
  if(blender.Wagon)return blenderBody(o,'Wagon',color,screen(1,1.345))
  form(o,color,[[.22,1.8,4.62],[.4,1.88,4.78],[.78,1.88,4.72],[.93,1.8,4.56]],-12)
  // The glass and the long roof run almost to the back, so the tailgate stands nearly upright.
  form(o,glass,[[.9,1.76,3.62,.42],[1.42,1.52,3.18,.62]],-12)
  form(o,color,[[1.4,1.54,3.2,.62],[1.48,1.44,3.06,.62]],-12)
  box(o,ink,0,.36,0,1.9,.1,4.66)
  // Square face: a low grille between wide flat lamps, the bumper with its rubbing strip.
  box(o,ink,0,.64,-2.38,.56,.18,.04);for(const y of [.6,.68])box(o,chrome,0,y,-2.4,.54,.014,.02)
  box(o,ink,0,.42,-2.39,1.78,.07,.05);box(o,white,0,.46,-2.41,.48,.11,.02)
  box(o,ink,0,.42,2.39,1.78,.07,.05);box(o,white,0,.62,2.39,.48,.11,.02)
  box(o,ink,0,1.07,2.33,1.3,.36,.02) // the tailgate window
  box(o,red,0,.84,2.37,.62,.06,.03) // and the red band between the lamps
  for(const d of [-1,1]){
    box(o,white,d*.6,.66,-2.37,.5,.16,.05);box(o,amber,d*.88,.66,-2.36,.07,.15,.05)
    box(o,red,d*.66,.82,2.37,.4,.2,.05)
    // Roof rails on short feet.
    box(o,ink,d*.6,1.56,.62,.05,.05,2.86);for(const z of [-.7,1.95])box(o,ink,d*.6,1.51,z,.06,.06,.1)
    for(const z of [-.55,.45,1.4])box(o,ink,d*.83,1.16,z,.05,.5,.08).rotation.z=d*.2
    box(o,ink,d*.945,.6,0,.03,.07,3.6)
    for(const z of [-.2,.92])box(o,ink,d*.945,.82,z,.03,.03,.18)
    box(o,color,d*.98,1,-.82,.2,.12,.15)
  }
  wheels(o,.775,1.29,.64,5);wipers(o,[.9,1.76,3.62,.42],[1.42,1.52,3.18,.62])
}
bodies.Saloon=(o,color)=>{
  if(blender.Saloon)return blenderBody(o,'Saloon',color,screen(1.035,1.375))
  form(o,color,[[.17,1.74,4.36],[.34,1.84,4.5],[.66,1.84,4.44],[.84,1.74,4.24]],-12)
  // A low glasshouse set well back, then a short level boot.
  form(o,glass,[[.82,1.68,2.7,.12],[1.3,1.34,1.5,.22]],-12)
  form(o,color,[[1.28,1.36,1.56,.22],[1.36,1.24,1.36,.24]],-12)
  box(o,color,0,.88,1.86,1.62,.08,.78)
  box(o,ink,0,.3,0,1.86,.08,4.4)
  // Twin round lamps each side under one glass, a narrow grille between them.
  box(o,ink,0,.66,-2.22,.34,.14,.03);for(let i=-2;i<=2;i++)box(o,chrome,i*.06,.66,-2.235,.012,.12,.012)
  box(o,ink,0,.36,-2.24,1.6,.12,.06);box(o,white,0,.36,-2.275,.46,.1,.02)
  box(o,ink,0,.36,2.24,1.6,.12,.06);box(o,white,0,.62,2.235,.44,.11,.02)
  for(const d of [-1,1]){
    box(o,0x9fb0bd,d*.6,.66,-2.2,.44,.2,.05)
    for(const x of [.48,.72]){cyl(o,0xf4f8fb,d*x,.66,-2.23,.17,.03,.17).rotation.x=1.57;cyl(o,ink,d*x,.66,-2.245,.08,.02,.08).rotation.x=1.57}
    // L-shaped tail lamps that run onto the boot lid.
    box(o,red,d*.64,.74,2.22,.42,.16,.05);box(o,red,d*.42,.84,2.2,.18,.08,.05)
    // The black strip along the doors, the pillars and the mirror.
    box(o,ink,d*.93,.56,.06,.03,.06,3.1)
    for(const z of [-.28,.62])box(o,ink,d*.76,1.06,z,.05,.44,.07).rotation.z=d*.28
    box(o,color,d*.95,.98,-.6,.2,.12,.15)
    box(o,chrome,d*.94,.82,-.1,.03,.03,.16)
  }
  wheels(o,.79,1.36,.67,5);wipers(o,[.82,1.68,2.7,.12],[1.3,1.34,1.5,.22])
}
