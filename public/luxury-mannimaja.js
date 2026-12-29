// B2074: Männimaja: log houses in a ring round one old pine. From the road one sees moss on low roofs and a glass nest up among the
// crowns; inside every way goes round the court, and the tall hall looks through the tree on one side and into the wood on the other.
// The sauna has its feet in a dark pond. Pure (luxury-rules.js).
import {kit} from './luxury-kit.js'
export function pinehouse(){
  const k=kit('mannimaja')
  k.storey(0,'Metsakorrus');k.storey(4,'Võrakorrus');k.storey(7.7,'Võrapesa')
  // ---- The ring.
  k.on(0)
  for(const [x0,z0,x1,z1] of [[-17.2,6,17.2,13.2],[6,-3,17.2,6],[-6,-11.2,17.2,-3],[-17.2,-3,-6,6]])k.slab('stonefloor',x0,z0,x1,z1,0,.3)
  k.slab('moss',-6,-3,6,6,0,.3)
  for(const [x0,z0,x1,z1] of [[-17.4,-14.6,17.4,-11.2],[-17.4,-11.2,-16.2,-3],[-7.4,-11.2,-6,-3],[-16.2,-6.2,-7.4,-3]])k.slab('deck',x0,z0,x1,z1,0,.3)
  k.pool(-16.2,-11.2,-7.4,-6.2,-.12,1.6)
  // Outside: logs, a gate of glass before the court, the garage's doors.
  k.wall('log',-17,-3,-17,13,{y1:3.69,t:.34,windows:[[2.2,4.8,1.2,2.4],[8.9,12,.8,2.6]]});k.wall('log',-17,13,-4,13,{y1:3.69,t:.34,windows:[[-15.6,-11,.8,2.6],[-7.8,-5.6,1.4,2.4]]})
  k.wall('log',-4,13,6,13,{y1:3.4,t:.34,gaps:[[0,2,2.7]],windows:[[-3.4,-.6,.1,2.7],[2.6,5.4,.1,2.7]]});k.block('door',0,12.9,2,13.1,0,2.7)
  k.leaves(6.4,16.6,13,2.7,3);k.block('log',6.05,12.83,16.95,13.17,2.7,3.4)
  k.wall('log',17,-11,17,13,{y1:3.4,t:.34,windows:[[-10,-4,.3,2.9],[-1.8,5,.8,2.9]]})
  k.wall('pane',8,-11,16.85,-11,{y1:3.4,glass:true,t:.1,gaps:[[11.4,13.4,2.6]]});k.wall('pane',-6,-11,8,-11,{y1:7.35,glass:true,t:.12,gaps:[[-2,2,2.7]]});k.wall('pane',-6,-11,-6,-5.6,{y1:7.35,glass:true,t:.12,gaps:[[-9.2,-7.6,2.6]]});k.wall('log',-6,-5.6,-6,-3,{y1:3.69,t:.3})
  k.wall('pane',-16.85,-3,-6.15,-3,{y1:3.69,glass:true,t:.1,gaps:[[-9.2,-7.8,2.5]]})
  // Round the court.
  k.wall('pane',-6,-3,6,-3,{y1:7.35,glass:true,t:.12,gaps:[[-5,-3.2,2.6]]});k.wall('pane',-6,6,6,6,{y1:3.4,glass:true,t:.1,gaps:[[2.4,4,2.5]]});k.wall('pane',6,-3,6,6,{y1:3.4,glass:true,t:.1,gaps:[[.6,2.2,2.5]]});k.wall('log',-6,-3,-6,6,{y1:3.69,t:.3,windows:[[-1.6,4.6,.8,2.8]]})
  // Within.
  k.wall('log',6,6.1,6,12.8,{y1:3.4,t:.24,gaps:[[7.2,8.4,2.3]]});k.wall('plaster',6,6,16.85,6,{y1:3.4,t:.24})
  k.wall('plaster',-4,6.1,-4,12.8,{y1:3.4,t:.2,gaps:[[6.5,8.2,2.4]]});k.wall('plaster',-16.85,8.6,-4.1,8.6,{y1:3.69,t:.2,gaps:[[-12.4,-11.2,2.3],[-7.4,-6.2,2.3]]});k.wall('plaster',-9.5,8.7,-9.5,12.8,{y1:3.69,t:.2})
  k.wall('plaster',-16.85,6,-6,6,{y1:3.69,t:.2,gaps:[[-9.8,-8.6,2.3]]});k.wall('sauna',-12.8,-2.9,-12.8,5.9,{y1:3.69,t:.16,gaps:[[-.9,.2,2.1],[3.2,4.4,2.2]]});k.wall('sauna',-16.85,1.4,-12.9,1.4,{y1:3.69,t:.16})
  k.wall('log',6,-3,8,-3,{y1:7.35,t:.3});k.block('log',7.9,-11,8.1,-3,3.4,7.35);k.wall('log',8,-4.9,8,-3,{y1:3.4,t:.24});k.wall('log',8,-11,8,-7.4,{y1:3.4,t:.24})
  k.block('fieldstone',7.3,-10.4,8.6,-7.6,0,9.6)
  k.block('stack',-1.4,1.2,-.6,2,0,9) // the pine's trunk
  k.rail(-17.3,-14.5,17.3,-14.5);k.rail(-17.3,-14.5,-17.3,-3.2);k.rail(17.3,-14.5,17.3,-11.2)
  for(const x of [8.1,11.5,14.9])k.bay(x,9.8,Math.PI)
  k.stair('oakstep',0,-4.8,6.6,-3.2,0,4,'x',-1)
  k.zone('esik','Esik',-3.9,6.1,5.85,12.8,3.3);k.zone('garaaž','Garaaž',6.15,6.15,16.8,12.8,3.3,{fixed:'concrete'});k.zone('koridor','Metsakoridor',-16.8,6.1,-4.1,8.5,3.3);k.zone('külalistuba','Külalistuba',-16.8,8.7,-9.6,12.8,3.3);k.zone('vannituba','Pesuruum',-9.4,8.7,-4.1,12.8,3.3)
  k.zone('saun','Leiliruum',-16.8,-2.9,-12.9,1.3,3);k.zone('vannituba','Aurubaar',-16.8,1.5,-12.9,5.9,3.3);k.zone('spaa','Saunaesik',-12.7,-2.9,-6.2,5.9,3.3)
  k.zone('köök','Köök',6.1,-2.8,16.8,5.85,3.3);k.zone('elutuba','Söögisaal',8.65,-10.9,16.8,-3,3.3);k.zone('elutuba','Suur saal',-5.85,-10.9,7.85,-3.1,7.3);k.zone('terrass','Männiõu',-5.85,-2.85,5.85,5.85,99);k.zone('terrass','Metsaterrass',-17.2,-14.4,17.2,-11.2,99);k.zone('terrass','Tiigiterrass',-17.2,-11.1,-6.2,-3.1,99)
  for(const [x0,z0,x1,z1] of [[-6,6,17.7,13.7],[5.8,-3,17.7,6],[8.1,-11.7,17.7,-3]])k.roof('sod',x0,z0,x1,z1,3.4,.5)
  // ---- Up in the crowns: the bedroom over the pond, the bath, the study; a gallery into the hall.
  k.on(1)
  k.floor('oak',-17.2,-5.6,-6,13.2,4);k.floor('oak',-6,-5.6,0,-3.1,4)
  k.wall('log',-17,-5.5,-17,13,{y1:7.35,t:.34,windows:[[-4,2.6,.4,2.9],[5,7,1.3,2.5],[9,12,.8,2.8]]});k.wall('log',-17,13,-6,13,{y1:7.35,t:.34,windows:[[-15.4,-7.6,.8,2.8]]});k.wall('pane',-16.85,-5.5,-6.15,-5.5,{y1:7.35,glass:true,t:.12})
  k.wall('log',-6,-5.6,-6,13,{y1:7.35,t:.3,gaps:[[-4.8,-3.6,2.3]],windows:[[-2,3,.4,2.9],[9.4,12,.8,2.8]]})
  k.wall('plaster',-16.85,4,-6.15,4,{y1:7.35,t:.2,gaps:[[-7.6,-6.4,2.3]]});k.wall('plaster',-16.85,8.2,-6.15,8.2,{y1:7.35,t:.2,gaps:[[-7.6,-6.4,2.3]]});k.wall('plaster',-8.2,4.1,-8.2,8.1,{y1:7.35,t:.16,gaps:[[5.4,6.6,2.3]]})
  k.rail(-5.85,-5.55,-.03,-5.55);k.rail(-.03,-5.55,-.03,-4.95)
  k.stair('oakstep',-15.2,11.3,-9.4,12.7,4,7.7,'x',-1)
  k.zone('galerii','Galerii',-5.85,-5.5,-.1,-3.15,3.2);k.zone('magamistuba','Magamistuba',-16.8,-5.4,-6.2,3.9,3.2);k.zone('vannituba','Männivann',-16.8,4.1,-8.3,8.1,3.2);k.zone('koridor','Riietusnišš',-8.1,4.1,-6.2,8.1,3.2);k.zone('töötuba','Töötuba',-16.8,8.3,-6.2,12.8,3.2,{holes:[[-15.2,11.3,-11.4,12.7]]})
  k.roof('highroof',-17.8,-6.4,-5.4,4.4,7.36,.35);k.roof('highroof',-8.3,4.4,-5.4,13.8,7.36,.35);k.roof('highroof',-6.6,-11.9,8.7,-2.4,7.36,.35)
  // ---- The nest.
  k.on(2)
  k.floor('oak',-17.2,4.4,-8.3,13.2,7.7,[[-15.2,11.3,-11.4,12.7]])
  k.wall('pane',-17,4.6,-17,13,{y1:10.9,glass:true,t:.1});k.wall('pane',-8.5,4.6,-8.5,13,{y1:10.9,glass:true,t:.1});k.wall('pane',-17,4.6,-8.5,4.6,{y1:10.9,glass:true,t:.1});k.wall('pane',-17,13,-8.5,13,{y1:10.9,glass:true,t:.1})
  k.rail(-15.2,11.26,-11.4,11.26);k.rail(-11.36,11.26,-11.36,12.8)
  k.zone('töötuba','Võrapesa',-16.85,4.75,-8.65,12.85,3.15);k.roof('highroof',-18.2,3.4,-7.3,14.2,10.9,.35)
  k.on(0);for(const x of [-14.4,-9.2])for(const z of [-10,-7.4])k.lamp(x,-.4,z,3.6,.42,'warm');k.lamp(-1,.4,1.6,4.8,.8,'warm');for(const [x,z] of [[-4.4,4.4],[4.4,-1.4]])k.lamp(x,.5,z,3.4,.4,'soft');k.lamp(6.6,.6,-9,4,.7,'fire');for(const x of [-12,-3,4,12])k.lamp(x,.5,-13.4,4,.4,'soft');k.lamp(1,2.7,14.2,4.6,.7,'warm');for(const x of [8,15])k.lamp(x,2.7,14.4,4.4,.5,'warm')
  return {...k.h,title:'Männimaja',half:{w:19.4,d:17.4},door:{x:1,z:12.95,f:0,a:Math.PI},spawn:{x:1,z:10.6,f:0},street:{x:1,z:14.4,a:0},gate:{x:11.5,z:17.4,a:Math.PI},inGarage:{x:6.8,z:7.6,f:0},plan:[0xb98650,0x6f8f4a,0x3a322b],mood:{k:.7,c:'warm',r:5.2},
    tests:{hall:[1,-8],up:[-12.4,8.2],edge:[-12,-12.4],water:[-12,-9],look:0},
    earth:{cut:[[-17.6,-14.8,17.6,13.4,-.5],[-18,-13,-5.6,-4.4,-2.1]],level:[-19.4,-17.4,19.4,20,-.12]},
    plot:{clear:[[-20,-17.4,20,20],[5.6,16,17.4,24],[8,24,15,42]],bands:[['paving',-3.6,13.5,5.6,17.6,1.2,'line'],['drive',6.2,14.6,16.8,22,1.8,'joint'],['drive',8.9,22,14.1,36,2]],ramp:[6.2,13.2,16.8,14.6],
      walls:[],wall:'fieldstone',posts:[[-4.2,18],[5.8,18.4]],hedges:[],beds:[[-16.4,-5,14]],pines:[],lights:[[-3.9,15],[5.9,15.2],[8.4,24],[14.6,28],[8.4,32],[14.6,35]]}}
}
