// B2074: the luxury homes above the broker's old top class (docs/luxury-homes.md: ideas, plans, prices and the homes still to come).
// Each stands at its real place in the city and is the same house from the street and from inside: one goes in through its door and
// the city goes on round it, so the sea and the towers in the windows are the real ones. Pure: the page, the server and the tests read it.
import {kit} from './luxury-kit.js'
import {boilerhouse} from './luxury-katlamaja.js'
import {cliffhouse} from './luxury-klindimaja.js'
import {boatshed} from './luxury-paadimaja.js'
import {pinehouse} from './luxury-mannimaja.js'
import {storehouse} from './luxury-kiviait.js'

// ---- The prices, all in one place (docs/luxury-homes.md says why these).
export const prices={mannimaja:20000,katlamaja:22000,kiviait:24000,tormilind:26000,paadimaja:28000,klindimaja:30000,pilvepiir:34000}

// ---- Villa Tormilind: a long house between the shore road of Paljassaare and the bay. Two dark timber boxes lie across a low stone
// base with a high glass hall between them. One arrives in a stone court, comes in under the gallery, where it is low, and two steps
// on the hall opens to its whole height, with the pool, the bay and the city's towers in one line behind the glass.
function villa(){
  const k=kit('tormilind')
  k.storey(0,'Alumine korrus');k.storey(3.5,'Ülemine korrus')
  // The base: the terrace round the pool, the floors, the garage, the court.
  k.on(0)
  for(const [x0,z0,x1,z1] of [[-18.3,-11,19.3,-4],[-18.3,-15.5,-14,-11],[4,-15.5,19.3,-11],[-18.3,-17.3,19.3,-15.5]])k.slab('deck',x0,z0,x1,z1,0,.35)
  k.slab('stonefloor',-18.3,-4,19.3,6.2,0,.35);k.slab('concrete',5.9,6.2,19.3,16.2,0,.35)
  k.pool(-14,-15.5,4,-11,-.12,1.7)
  k.wall('stone',-18.12,-4,-18.12,6.1,{y1:3.15,t:.36})
  k.wall('stone',19.12,-1,19.12,16.1,{y1:3.15,t:.36});k.wall('pane',19.12,-4,19.12,-1,{y1:3.15,glass:true,t:.1})
  k.wall('stone',-18,6.1,-8,6.1,{y1:3.15,t:.36});k.wall('stone',-8,6.1,6,6.1,{y1:3.15,t:.36,gaps:[[-6.6,-4.4,2.6],[-2,0,2.6],[2.4,4.6,2.6]]})
  k.block('door',-2,6,0,6.2,0,2.6)
  for(const x of [-5.5,3.5])k.wall('pane',x-1.1,6.1,x+1.1,6.1,{y1:2.6,glass:true,t:.1})
  k.wall('plaster',6.2,6.1,18.95,6.1,{y1:3.15,t:.24,gaps:[[8,9.3]]})
  k.wall('stone',6,6.1,6,16.1,{y1:3.15,t:.36})
  k.leaves(6.2,18.95,16.05,3.15,4)
  // The sea front: glass from floor to ceiling with three doors pushed open.
  k.wall('pane',-18,-4,-8,-4,{y1:3.15,glass:true,t:.1,gaps:[[-12.2,-10.2,3.15]]})
  k.wall('pane',-8,-4,6,-4,{y1:7,glass:true,t:.12,gaps:[[-2.6,1,2.7]]})
  k.wall('pane',6,-4,19,-4,{y1:3.15,glass:true,t:.1,gaps:[[9.8,12.2,3.15]]})
  k.wall('plaster',-8,-3.95,-8,5.95,{y1:3.15,gaps:[[4,5.4]]})
  k.wall('chimney',6,-1.2,6,1.2,{y1:7,t:.7});k.keep(5.5,-3.9,6.5,-1.2);k.keep(5.5,1.2,6.5,5.9)
  k.wall('sauna',-18,2.2,-15,2.2,{y1:3.15,t:.14});k.wall('sauna',-15,2.2,-15,5.95,{y1:3.15,t:.14,gaps:[[4.3,5.4,2.1]]});k.keep(-18,2.2,-15,6)
  k.zone('saun','Leiliruum',-18,2.2,-15,6,3.15)
  k.zone('vannituba','Spaa',-18,-4,-8,6,3.15);k.zone('esik','Esik',-8,3.4,6,6,3.15);k.zone('elutuba','Suur saal',-8,-4,6,3.4,7);k.zone('köök','Köök ja söögituba',6,-4,19,6,3.15)
  k.zone('garaaž','Garaaž',6,6.2,19,16,3.15,{fixed:'concrete'});k.zone('terrass','Terrass',-18,-17,19,-4,99)
  k.rail(-18.2,-17.2,19.2,-17.2);k.block('stone',-18.35,-17.3,-18,-4,0,1.7);k.block('stone',19,-17.3,19.35,-4,0,1.7)
  for(const [x0,z0,x1,z1] of [[-18.35,-17.3,-18,-4],[19,-17.3,19.35,-4]])k.h.floors[0].walls.push({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,glass:true})
  for(const x of [7.9,11,14.1,17.2])k.bay(x,11.4,Math.PI)
  k.stair('oakstep',-7.75,-2,-6.25,3.4,0,3.5,'z',1)
  // The upper floor: the two boxes, the gallery between them, balconies to the sea and a garden on the garage's roof.
  k.on(1)
  k.slab('oak',-18.3,-5.6,-8,6.2,3.5,.35);k.slab('oak',6,-5.6,19.3,6.2,3.5,.35);k.slab('oak',-8,3.4,6,6.2,3.5,.3)
  k.slab('deck',-18.3,-8.2,-8,-5.6,3.45,.25);k.slab('deck',6,-8.2,19.3,-5.6,3.45,.25);k.slab('deck',5.9,6.2,19.3,16.2,3.45,.3)
  for(const [x0,z0,x1,z1] of [[-18.3,-8.2,-8,6.2],[6,-8.2,19.3,16.2],[-8,3.4,6,6.2]])k.h.lids.push({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,y:3.15})
  k.wall('timber',-18.15,-5.5,-18.15,6.1,{y1:6.3,t:.3});k.wall('timber',19.15,-5.5,19.15,6.1,{y1:6.3,t:.3})
  k.wall('timber',-18,6.1,-8,6.1,{y1:6.3,t:.3,gaps:[[-11.6,-9.4,2.8]]});k.wall('pane',-11.6,6.1,-9.4,6.1,{y1:6.3,glass:true,t:.1})
  k.wall('timber',6,6.1,19,6.1,{y1:6.3,t:.3,gaps:[[11,13,2.4]]})
  k.wall('pane',-8,6.1,6,6.1,{y1:7,glass:true,t:.12})
  k.wall('pane',-18,-5.5,-8,-5.5,{y1:6.3,glass:true,t:.1,gaps:[[-14,-12,2.8]]});k.wall('pane',6,-5.5,19,-5.5,{y1:6.3,glass:true,t:.1,gaps:[[8,9.6,2.8],[15,16.6,2.8]]})
  k.wall('timber',-8,-5.4,-8,5.95,{y1:6.98,t:.26,gaps:[[4,5.4]]});k.wall('timber',6,-5.4,6,5.95,{y1:6.98,t:.26,gaps:[[4.5,5.8]]})
  k.wall('plaster',-18,2.2,-13.4,2.2,{y1:6.3,t:.16,gaps:[[-15.2,-14.1]]});k.wall('plaster',-13.4,2.2,-13.4,5.95,{y1:6.3,t:.16})
  k.wall('plaster',6.1,4.3,19,4.3,{y1:6.3,t:.16,gaps:[[10.8,12],[12.9,14.05]]});k.wall('plaster',12.5,-5.4,12.5,4.3,{y1:6.3,t:.16})
  k.rail(-6.25,3.42,5.85,3.42);k.rail(-18.2,-8.1,-8.05,-8.1);k.rail(6.05,-8.1,19.2,-8.1);for(const x of [-18.2,-8.1,6.1,19.2])k.rail(x,-8.1,x,-5.6)
  k.rail(6,16.1,19.2,16.1);k.rail(6,6.3,6,16.1);k.rail(19.2,6.3,19.2,16.1)
  k.zone('vannituba','Vannituba',-18,2.2,-13.4,6,2.8);k.zone('magamistuba','Magamistuba',-18,-5.5,-8,6,2.8);k.zone('galerii','Galerii',-8,3.4,6,6,3.5)
  k.zone('koridor','Koridor',6,4.3,19,6,2.8);k.zone('töötuba','Töötuba',6,-5.5,12.5,4.3,2.8);k.zone('külalistuba','Külalistuba',12.5,-5.5,19,4.3,2.8)
  k.zone('terrass','Rõdu',-18,-8,-8.1,-5.6,99);k.zone('terrass','Rõdu',6.1,-8,19,-5.6,99);k.zone('terrass','Katuseaed',6.1,6.3,19,16,99)
  k.roof('roof',-18.6,-8.4,-7.7,6.5,6.3,.4);k.roof('roof',5.7,-8.4,19.6,6.5,6.3,.4);k.roof('highroof',-8.9,-7,6.9,7,7,.3)
  k.on(0)
  for(let x=-15.8;x<4;x+=3.2)for(const z of [-15.2,-11.3])k.lamp(x,-.4,z,3.6,.5,'aqua')
  for(const x of [-16.5,-5.5,7,17])k.lamp(x,.5,-16.6,4,.4,'soft')
  for(const x of [-14,9.5,16])k.lamp(x,3.1,-5.6,4.5,.45,'warm')
  k.lamp(-1,2.9,7,5,.6,'warm');k.lamp(9.4,2.9,17,5,.5,'warm');k.lamp(15.6,2.9,17,5,.5,'warm')
  return {...k.h,half:{w:19.4,d:17.4},door:{x:-1,z:6.1,f:0,a:Math.PI},spawn:{x:-1,z:3.3,f:0},street:{x:-1,z:7.4,a:0},
    gate:{x:12.5,z:20.4,a:Math.PI,label:{x:12.5,z:16.15,y:2.6}},inGarage:{x:9.4,z:7.6,f:0},
    front:'dark',
    title:'Villa Tormilind',mood:{k:.62,c:'soft',r:5.4},tests:{hall:[-3,3],up:[-1,4.3],edge:[-5,-10.4],water:[-5,-13.2],look:0},
    // What belongs to the plot and is only in the city: the court, the drive, trees and beds (luxury-plot.js says each word).
    plot:{clear:[[-22,-19.5,22,19.5],[5,0,20,34]],
      bands:[['paving',-18.3,7.8,5.9,18.2,1.5,'line'],['drive',6.4,19.8,18.6,22.6,2.4,'joint'],['drive',8,25.4,17,29.2,1.9]],
      ramp:[6.4,16.2,18.6,19.8],steps:{x:-1,z:6.9,w:4.6,n:3},
      walls:[[-18.35,6.2,-18,18.2],[-18.35,18,-3.4,18.35],[1.4,18,5.9,18.35]],posts:[[-3.4,18.18],[1.4,18.18],[5.9,18.18]],
      hedges:[[-17.8,7.4,-17,17.6],[-16.4,17.1,-3.9,17.8],[2,17.1,5.4,17.8],[-19.7,-17,-18.7,17,1.7],[19.7,-17,20.7,15.6,1.7]],
      beds:[[-17,-3.4,7],[1.6,5.4,7]],pines:[[-12.5,12.6,1,.12],[-7.4,14.6,.8,.16],[-14.6,15.2,.66,.1]],lights:[[6.05,19.6],[18.95,19.6],[6.05,22.4],[18.95,22.4]]}}
}
// ---- Pilvepiir: two glass floors set on the roof of a tower in the centre, a hand's breadth clear of it, so that at night it is a
// lit bar over the city. The pool runs along the west edge, towards the old town and the evening sun. The lift opens on a car: the
// garage is up here too, two bays behind glass, to which the car lift comes from the street.
function penthouse(){
  const k=kit('pilvepiir')
  k.storey(0,'Alumine korrus');k.storey(3.6,'Ülemine korrus')
  k.on(0)
  for(const [x0,z0,x1,z1] of [[-12.4,-6.8,-7,6.8],[-16.3,-6.8,-12.4,-5.2],[-16.3,5.2,-12.4,6.8]])k.slab('deck',x0,z0,x1,z1,0,.5)
  k.slab('marble',-7,-6.8,16.3,6.8,0,.5)
  k.pool(-15.9,-5.2,-12.4,5.2,-.1,1.6)
  k.wall('pane',-7,-6.5,16,-6.5,{y1:3.25,glass:true,t:.1});k.wall('pane',16.05,-6.5,16.05,6.5,{y1:3.25,glass:true,t:.1})
  k.wall('pane',-7,-6.45,-7,6.45,{y1:6.6,glass:true,t:.12,gaps:[[-2,2,2.7]]})
  k.wall('midnight',-7,6.5,16,6.5,{y1:3.25,t:.3,gaps:[[-3.6,2.2,2.9]]});k.wall('pane',-3.6,6.5,2.2,6.5,{y1:2.9,glass:true,t:.1})
  k.wall('walnut',4,.1,4,6.35,{y1:3.25,t:.3,gaps:[[1,3.4,2.7]]});k.wall('walnut',4,0,7.7,0,{y1:3.25,t:.2,gaps:[[4.5,7.2,2.7]]})
  k.wall('walnut',7.7,0,7.7,6.35,{y1:3.25,t:.24,gaps:[[1,2.2]]});k.wall('pane',7.8,0,16,0,{y1:3.25,glass:true,t:.1})
  k.zone('esik','Liftihall',4,0,7.7,6.5,3.25);k.zone('garaaž','Autogalerii',7.7,0,16,6.5,3.25,{fixed:'gloss'})
  k.zone('köök','Köök ja söögituba',4,-6.5,16,0,3.25);k.zone('elutuba','Baar',-.6,-6.5,4,6.5,3.25);k.zone('elutuba','Suur saal',-7,-6.5,-.6,6.5,6.6)
  k.zone('terrass','Basseiniterrass',-16.2,-6.7,-7,6.7,99)
  k.rail(-16.25,-6.75,-16.25,6.75);k.rail(-16.2,-6.75,-7,-6.75);k.rail(-16.2,6.75,-7,6.75)
  for(const z of [1.9,4.8])k.bay(12.2,z,Math.PI/2)
  k.stair('brassstep',-6,4.95,-.6,6.25,0,3.6,'x',1)
  k.on(1)
  k.slab('walnutfloor',-.6,-6.8,16.3,6.8,3.6,.35);k.h.lids.push({x:7.85,z:0,w:16.9,d:13.6,y:3.25})
  k.wall('pane',-7,-6.5,16,-6.5,{y0:3.25,y1:6.6,glass:true,t:.1});k.wall('pane',16.05,-6.5,16.05,0,{y1:6.6,glass:true,t:.1})
  k.wall('midnight',-7,6.5,10.5,6.5,{y0:3.25,y1:6.6,t:.3})
  k.wall('pane',10.5,0,16,0,{y1:6.6,glass:true,t:.1,gaps:[[12.2,14.2,2.7]]});k.wall('midnight',10.5,0,10.5,6.4,{y1:6.6,t:.24})
  k.wall('walnut',5,-6.4,5,6.35,{y1:6.6,t:.18,gaps:[[-3.6,-2.2,2.4],[1,2.2]]});k.wall('plaster',5.1,0,10.5,0,{y1:6.6,t:.18,gaps:[[8.6,9.8]]})
  k.wall('sauna',5.1,3.4,8.1,3.4,{y1:6.6,t:.14});k.wall('sauna',8.1,3.4,8.1,6.35,{y1:6.6,t:.14,gaps:[[4.2,5.3,2.1]]});k.keep(5,3.4,8.1,6.5)
  k.rail(-.62,-6.4,-.62,4.68);k.rail(16.25,.05,16.25,6.75);k.rail(10.6,6.75,16.2,6.75)
  k.zone('saun','Leiliruum',5,3.4,8.1,6.5,3);k.zone('vannituba','Vannituba',5,0,10.5,6.5,3);k.zone('magamistuba','Magamistuba',5,-6.5,16,0,3)
  k.zone('galerii','Galerii',-.6,-6.5,5,6.5,3);k.zone('terrass','Tähetorn',10.6,.1,16.2,6.7,99)
  k.roof('goldroof',-8.6,-7.4,10.9,7.2,6.6,.35);k.roof('goldroof',10.9,-7.4,16.9,.2,6.6,.35)
  k.on(0)
  for(let z=-4.4;z<5;z+=2.9)for(const x of [-15.6,-12.7])k.lamp(x,-.4,z,3.4,.5,'aqua')
  for(const z of [-6,6])for(const x of [-14.5,-10])k.lamp(x,.4,z,3.6,.4,'soft')
  k.on(1);k.lamp(13.4,4.1,6.3,3.6,.4,'soft');k.lamp(15.8,4.1,3,3.4,.35,'soft')
  return {...k.h,half:{w:16.9,d:7.4},door:{x:5.8,z:6.35,f:0,a:Math.PI,lift:true},spawn:{x:5.8,z:3.4,f:0},inGarage:{x:9.2,z:1.7,f:0},
    title:'Penthouse Pilvepiir',plan:[0x5a4a40,0xc79c4a,0x3a4358],mood:{k:.5,c:'gold',r:5},tests:{hall:[5.8,-.2],up:[1.2,0],edge:[-11.4,0],water:[-14.2,0],look:Math.PI/2}}
}
// ---- Where they stand: at: the home's middle in the world, how high its ground floor is and the turn of its frame. streetDoor, streetGate: where one goes in
// and drives in when that is not at the home itself (a: the way out).
export const homes={
  tormilind:{...villa(),at:{x:-902,z:-3562,y:-11.25,a:Math.PI+.7175},ground:true},
  pilvepiir:{...penthouse(),at:{x:1373.7,z:406.9,y:71.6,a:.067},ground:false,
    streetDoor:{x:1363.4,z:390.24,a:2.905},streetGate:{x:1400.4,z:405.6,a:-.835,wall:{x:1398.25,z:410.12,a:2.931}}},
  // At Kopli the floor lies a hand over a level field, at Maarjamäe on the street at the cliff's foot. earth: how the ground is cut for
  // it, metres from its floor in the house's frame (dev/house-ground.mjs writes server/house-ground.json from it).
  katlamaja:{...boilerhouse(),at:{x:-1923,z:-2504,y:-10.2,a:-.557},ground:true},
  klindimaja:{...cliffhouse(),at:{x:4426,z:-1448,y:.5,a:-Math.PI/2},ground:true},
  // On the shoreline at Pirita, its back over the water; in the slope under the old town's wall; in the pines by Kose tee.
  paadimaja:{...boatshed(),at:{x:4827.6,z:-2911.7,y:-13.05,a:.895},ground:true},
  kiviait:{...storehouse(),at:{x:718,z:-464,y:2.8,a:.537},ground:true},
  mannimaja:{...pinehouse(),at:{x:5770,z:-2330,y:-2.85,a:3.48},ground:true}
}
// Square metres under a roof, the garage and the terraces left out.
export const areaOf=h=>Math.round(h.floors.reduce((s,f)=>s+f.zones.reduce((n,q)=>n+(q.high<20&&q.kind!=='garaaž'?q.w*q.d:0),0),0))
export const houseOf=id=>Object.hasOwn(homes,id)?homes[id]:null
// Between the home's frame and the world.
export const toWorld=(h,x,z,out={})=>{const c=Math.cos(h.at.a),s=Math.sin(h.at.a);out.x=h.at.x+x*c+z*s;out.z=h.at.z-x*s+z*c;return out}
export const toHome=(h,x,z,out={})=>{const c=Math.cos(h.at.a),s=Math.sin(h.at.a),u=x-h.at.x,v=z-h.at.z;out.x=u*c-v*s;out.z=u*s+v*c;return out}
