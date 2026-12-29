// B2074: Klindimaja: three floors set into the limestone cliff at Maarjamäe like steps. One drives in at the foot, into the rock, and
// goes up: first a low hall of cut stone, then the stairs in a slit of light, then the great hall, where the whole west side is glass:
// the pool on the edge, the park, the bay and the old town's towers behind it. What lies deep in the hill needs no daylight and is there
// for it: a bath in a cave, a cinema, the wine. The roof is meadow and the cliff goes on above it. Pure (luxury-rules.js).
import {kit} from './luxury-kit.js'
export function cliffhouse(){
  const k=kit('klindimaja'),S=15.5
  k.storey(0,'Kaljukorrus');k.storey(4.5,'Saalikorrus');k.storey(8.4,'Ülemine korrus')
  // ---- In the rock: arrival, cars, the cave.
  k.on(0)
  for(const [x0,z0,x1,z1] of [[-15.7,-6.3,-13.4,14.3],[-7,-6.3,15.7,14.3],[-13.4,-6.3,-7,-5],[-13.4,-1.2,-7,14.3]])k.slab('stonefloor',x0,z0,x1,z1,0,.3)
  k.pool(-13.4,-5,-7,-1.2,-.12,1.6)
  k.wall('rock',-S,-6,-S,14,{y1:4.49,t:.5});k.wall('rock',-S,-6,-4.6,-6,{y1:4.49,t:.5});k.wall('rock',S,1,S,14,{y1:4.49,t:.5})
  k.wall('rock',-4.5,-6,-4.5,1,{y1:4.49,t:.5});k.wall('limewall',-4.5,1,-4.5,8.9,{y1:4.49,t:.3,gaps:[[2,3.4,2.4]]});k.wall('limewall',-4.5,8.9,-4.5,13.9,{y1:2.72,t:.3,gaps:[[9.2,10.4,2.4]]})
  k.wall('rock',-4.4,1,5.1,1,{y1:4.2,t:.5});k.wall('limewall',5.1,1,5.1,8.9,{y1:4.49,t:.3});k.wall('limewall',5.1,8.9,5.1,13.9,{y1:2.72,t:.3,gaps:[[10,11.2,2.4]]});k.wall('limewall',5.2,1,S,1,{y1:4.49,t:.3})
  k.wall('limewall',-15.4,5,-4.6,5,{y1:4.49,t:.24,gaps:[[-9,-7.8,2.4]]})
  k.wall('sauna',-15.2,1.6,-12,1.6,{y1:2.6,t:.14});k.wall('sauna',-12,1.6,-12,4.9,{y1:2.6,t:.14,gaps:[[3.4,4.5,2.1]]});k.roof('sauna',-15.3,1.6,-11.9,4.9,2.6,.12)
  k.block('limewall',-4.35,8.95,4.95,9.15,2.72,4.2) // where the low hall ends, under the pool's edge
  // The front: a band of stone over dark glass and bronze doors.
  k.block('limewall',-15.75,13.9,15.75,14.3,2.7,4.45)
  k.wall('pane',-15.3,14.05,-4.6,14.05,{y1:2.7,glass:true,t:.1});k.wall('limewall',-4.6,14.05,5.2,14.05,{y1:2.7,t:.36,gaps:[[-1,1,2.7]],windows:[[-3.8,-1.7,.1,2.6],[1.7,3.8,.1,2.6]]});k.block('door',-1,13.95,1,14.15,0,2.7)
  k.leaves(5.4,15.3,14.05,2.7,3)
  for(const x of [7.05,10.35,13.65])k.bay(x,10.4,Math.PI)
  k.zone('saun','Leiliruum',-15.2,1.6,-12,4.9,2.6);k.zone('vannituba','Koobasbassein',-15.2,-5.7,-4.7,4.9,4.1);k.zone('töötuba','Mängutuba',-15.2,5.1,-4.7,13.9,2.7)
  k.zone('esik','Esik',-4.3,8.9,4.9,13.9,2.7);k.zone('koridor','Trepihall',-4.3,1.3,2.6,8.9,4.1);k.zone('garaaž','Garaaž',5.3,1.2,15.2,13.9,2.7,{fixed:'concrete'})
  k.stair('limestep',2.9,1.2,4.7,9,0,4.5,'z',-1)
  // ---- The great hall, the kitchen with the wine behind it, the library with the cinema; before them the terrace and the pool.
  k.on(1)
  for(const [x0,z0,x1,z1] of [[-15.7,-12.3,2.9,6.3],[4.7,-12.3,15.7,6.3],[2.9,-12.3,4.7,1.2],[2.9,5.6,4.7,6.3]])k.slab('stonefloor',x0,z0,x1,z1,4.5,.35)
  for(const [x0,z0,x1,z1] of [[-15.7,6.3,15.7,9.4],[-15.7,9.4,-13.2,14.3],[4.6,9.4,15.7,14.3]])k.slab('deck',x0,z0,x1,z1,4.5,.3)
  k.pool(-13.2,9.4,4.6,13.9,4.4,1.5)
  for(const [x0,z0,x1,z1] of [[-15.7,-12.3,2.9,9.1],[4.7,-12.3,15.7,9.1],[2.9,-12.3,4.7,1.2],[2.9,5.6,4.7,9.1]])k.lid(x0,z0,x1,z1,4.1)
  k.lid(-15.7,9.1,15.7,14.3,2.7)
  k.wall('rock',-S,-12,-S,1,{y1:8.39,t:.5});k.wall('rock',S,-12,S,1,{y1:8.39,t:.5});k.wall('limewall',-S,1,-S,6,{y1:8.39,t:.4});k.wall('limewall',S,1,S,6,{y1:8.39,t:.4})
  k.wall('rock',-S,-12,S,-12,{y1:8.39,t:.5})
  k.wall('pane',-5,6,5,6,{y1:11.6,glass:true,t:.12,gaps:[[-1.5,1.5,2.7]]});k.wall('pane',-15.3,6,-5,6,{y1:8.05,glass:true,t:.1,gaps:[[-11.4,-9.4,2.7]]});k.wall('pane',5,6,15.3,6,{y1:8.05,glass:true,t:.1,gaps:[[9.4,11.4,2.7]]})
  k.wall('limewall',-5,-11.8,-5,5.9,{y1:8.39,t:.3,gaps:[[1.2,2.6,2.6],[-10.2,-9,2.4]]});k.wall('limewall',5,-11.8,5,5.9,{y1:8.39,t:.3,gaps:[[-3.4,.4,2.9]]})
  k.wall('walnut',-15.3,-5,-5.1,-5,{y1:8.05,t:.2,gaps:[[-14.2,-13,2.3]]});k.wall('walnut',5.1,-5,15.3,-5,{y1:8.05,t:.2,gaps:[[8.4,9.8,2.3]]})
  k.rail(2.86,1.2,2.86,5.6);k.rail(2.86,5.6,4.85,5.6)
  k.rail(-15.6,14.2,15.6,14.2);k.rail(-15.6,6.1,-15.6,14.2);k.rail(15.6,6.1,15.6,14.2)
  k.stair('oakstep',-4.85,-7,-3.25,0,4.5,8.4,'z',-1)
  k.zone('elutuba','Suur saal',-4.85,-7,4.85,5.9,7.1);k.zone('elutuba','Kaminanurk',-4.85,-11.7,4.85,-7,3.5)
  k.zone('köök','Köök ja söögituba',5.2,-4.9,15.3,5.9,3.5);k.zone('koridor','Veinikelder',5.2,-11.7,15.3,-5.1,3.5);k.zone('töötuba','Raamatukogu',-15.3,-4.9,-5.2,5.9,3.5);k.zone('elutuba','Kino',-15.3,-11.7,-5.2,-5.1,3.5)
  k.zone('terrass','Basseiniterrass',-15.5,6.2,15.5,14.1,99)
  // ---- The bedrooms, drawn back, each with a terrace on the roof below it.
  k.on(2)
  k.slab('oak',-15.7,-12.3,-5,.3,8.4,.35);k.slab('oak',5,-12.3,15.7,.3,8.4,.35);k.slab('oak',-5,-12.3,5,-7,8.4,.35);k.slab('deck',-15.7,.3,-4.85,6.4,8.35,.3);k.slab('deck',4.85,.3,15.7,6.4,8.35,.3)
  for(const [x0,z0,x1,z1] of [[-15.7,-12.3,-4.85,6.4],[4.85,-12.3,15.7,6.4],[-4.85,-12.3,4.85,-7]])k.lid(x0,z0,x1,z1,8)
  k.wall('rock',-S,-12,S,-12,{y1:11.6,t:.5});k.wall('rock',-S,-12,-S,0,{y1:11.6,t:.5});k.wall('rock',S,-12,S,0,{y1:11.6,t:.5})
  k.wall('pane',-15.3,0,-5,0,{y1:11.6,glass:true,t:.1,gaps:[[-11.4,-9.4,2.7]]});k.wall('pane',5,0,15.3,0,{y1:11.6,glass:true,t:.1,gaps:[[9.4,11.4,2.7]]})
  k.wall('limewall',-5,-11.8,-5,5.9,{y1:11.58,t:.3,gaps:[[-9.8,-8.4,2.4]]});k.wall('limewall',5,-11.8,5,5.9,{y1:11.58,t:.3,gaps:[[-9.8,-8.4,2.4]]})
  k.wall('plaster',-15.3,-6.5,-5.1,-6.5,{y1:11.6,t:.16,gaps:[[-7.6,-6.3,2.3]]});k.wall('plaster',-10.2,-11.8,-10.2,-6.5,{y1:11.6,t:.16,gaps:[[-9.6,-8.5,2.3]]});k.wall('plaster',5.1,-6.5,15.3,-6.5,{y1:11.6,t:.16,gaps:[[6.3,7.6,2.3]]})
  k.rail(-3.25,-7,4.85,-7);for(const [a,b] of [[-15.6,-5],[5,15.6]])k.rail(a,6.3,b,6.3);k.rail(-15.6,.1,-15.6,6.3);k.rail(15.6,.1,15.6,6.3)
  k.zone('galerii','Galerii',-4.85,-11.7,4.85,-7,3.1);k.zone('vannituba','Vannituba',-15.3,-11.7,-10.3,-6.6,3.1);k.zone('koridor','Riietusruum',-10.1,-11.7,-5.2,-6.6,3.1);k.zone('magamistuba','Magamistuba',-15.3,-6.4,-5.2,-.1,3.1)
  k.zone('töötuba','Töötuba',5.2,-11.7,15.3,-6.6,3.1);k.zone('külalistuba','Külalistuba',5.2,-6.4,15.3,-.1,3.1);k.zone('terrass','Terrass',-15.5,.2,-5,6.2,99);k.zone('terrass','Terrass',5,.2,15.5,6.2,99)
  k.roof('sod',-16.4,-17.2,16.4,1.9,11.6,.5);k.roof('sod',-5.7,1.9,5.7,7.9,11.6,.5)
  // The hill the house is let into: shoulders of rock that step down with the slope, and the cliff over the roof.
  for(const [z0,z1,y] of [[-17.3,-12,19.2],[-12,-6,14.6],[-6,0,11.2],[0,6,7.8],[6,14.3,4.9]])for(const s of [-1,1])k.block('crag',s*15.75,z0,s*19.35,z1,-.3,y)
  k.block('crag',-15.75,-17.3,15.75,-12.3,-.3,11.6);k.block('crag',-16.4,-17.35,16.4,-16.2,12.1,21)
  k.on(0);for(const x of [-12,-8.4])for(const z of [-4.2,-2])k.lamp(x,-.4,z,3.6,.7,'aqua');k.lamp(-10.2,.4,-.6,3.4,.5,'warm');k.lamp(0,2.6,15.2,4.8,.7,'warm');for(const x of [7,13.6])k.lamp(x,2.6,15.4,4.6,.5,'warm')
  k.on(1);for(let x=-11.6;x<4.5;x+=3.1)for(const z of [10.3,13])k.lamp(x,4.1,z,3.4,.5,'aqua');for(const x of [-14.4,-6,6,14.4])k.lamp(x,5,7,4,.45,'soft');k.lamp(3.8,6.6,3.6,3.6,.5,'warm')
  k.on(2);for(const x of [-13,-8,8,13])k.lamp(x,8.9,5.6,3.8,.4,'soft')
  return {...k.h,title:'Klindimaja',half:{w:19.4,d:17.4},door:{x:0,z:14,f:0,a:Math.PI},spawn:{x:0,z:11.6,f:0},street:{x:0,z:15.4,a:0},
    gate:{x:10.35,z:18.4,a:Math.PI},inGarage:{x:6.4,z:3.2,f:0},mood:{k:.68,c:'soft',r:5.2},tests:{hall:[0,3.6],hallFloor:1,up:[0,-8],edge:[-4,8.4],water:[-4,11.6],look:0},
    earth:{cut:[[-19,-16.2,19,1,-2.3],[-19,1,19,17.6,-.45]],level:[-19.4,14.3,19.4,23,-.12],hill:true},
    plot:{clear:[[-23,-19,23,24],[14,15,30,27]],
      bands:[['paving',-15.8,14.9,4.6,20.6,1.5,'line'],['drive',5.2,14.9,16,21.4,1.6,'joint'],['drive',16,17.4,26,22.4,1.7]],ramp:[5.2,14.3,16,14.9],
      walls:[[-19.3,14.3,-15.9,14.7],[-15.9,20.6,-3,20.95],[16,14.3,19.3,14.7]],wall:'limewall',posts:[[-3,20.78],[3.4,20.78]],
      hedges:[[-15.2,19.6,-3.6,20.3,.8]],beds:[[-15.4,-4.4,15.1]],birches:[[-13.4,17.8,.8],[-8,18.2,.9]],lights:[[4.9,16],[4.9,19.6],[16.4,16.6]]}}
}
