// B2074: Paadimaja: a ship's hull turned upside down on posts, half over the sand and half over the bay at Pirita, the way fishermen
// made their net sheds. One comes in from the land side and looks through glass into the boathouse, where a varnished boat hangs over
// the open water; the stairs go up into the hull itself, a hall with ribs, open to the sea before it and to the pines behind it, with a
// captain's bridge across. The pool lies in the deck over the waves. Pure (luxury-rules.js).
import {kit} from './luxury-kit.js'
// The hull's inside over the house's depth; it runs on beyond both ends and draws together there (luxury-details.js).
export const hullAt=z=>7.2+5*Math.sqrt(Math.max(0,1-((z+2.75)/10)**2))
export function boatshed(){
  const k=kit('paadimaja'),S=14
  k.storey(0,'Vee korrus');k.storey(3.5,'Suur saal');k.storey(6.9,'Kaptenisild')
  // ---- On the shore: the hall, the cars, a cabin for guests; over the water: the boat, the sauna, the pool.
  k.on(0)
  k.slab('stonefloor',-14.2,-1.5,14.2,12.2,0,.3);k.slab('stonefloor',-14.2,-8,-4,-1.5,0,.3)
  for(const [x0,z0,x1,z1] of [[-4,-13.6,1,-1.5],[7,-13.6,14.2,-1.5],[1,-3.5,7,-1.5],[-18.8,-17.2,-17,-8],[-6.5,-17.2,-4,-8],[-17,-11.8,-6.5,-8],[-17,-17.2,-6.5,-16.6]])k.slab('deck',x0,z0,x1,z1,0,.3)
  k.pool(-17,-16.6,-6.5,-11.8,-.12,1.5)
  k.wall('weather',-S,-8,-S,12,{y1:3.19,t:.3,windows:[[6,10,.8,2.6]]});k.wall('weather',S,-13.5,S,12,{y1:3.19,t:.3,windows:[[-11.5,-4.5,.8,2.6]]})
  k.wall('weather',-S,12,-4,12,{y1:3.19,t:.3,windows:[[-11.6,-6.4,.8,2.6]]});k.wall('whiteboard',-4,12,4,12,{y1:3.19,t:.3,gaps:[[-1,1,2.7]],windows:[[-3.6,-1.5,.1,2.7],[1.5,3.6,.1,2.7]]});k.block('door',-1,11.9,1,12.1,0,2.7)
  k.leaves(4.4,13.8,12,2.7,3);k.block('weather',4.1,11.85,13.85,12.15,2.7,3.19)
  k.wall('whiteboard',4,-1.4,4,11.85,{y1:3.19,t:.2,gaps:[[7,8.2,2.3]]});k.wall('whiteboard',-4,-1.4,-4,11.85,{y1:3.19,t:.2,gaps:[[1,2.2,2.3],[8.6,9.8,2.3]]});k.wall('plaster',-13.85,4,-4.1,4,{y1:3.19,t:.2})
  k.wall('pane',-3.9,-1.5,3.9,-1.5,{y1:3.19,glass:true,t:.1,gaps:[[-3.2,-1.8,2.5]]});k.wall('weather',4,-1.5,13.85,-1.5,{y1:3.19,t:.2,gaps:[[11.5,12.9,2.3]]})
  k.wall('weather',-13.85,-1.5,-4,-1.5,{y1:3.19,t:.2,gaps:[[-6.8,-5.6,2.3]]});k.wall('weather',-4,-13.6,-4,-1.6,{y1:3.19,t:.24,gaps:[[-10.8,-9.2,2.4]]})
  k.wall('weather',-13.85,-8,-9.6,-8,{y1:3.19,t:.24,windows:[[-12.9,-10.4,.95,2]]});k.wall('pane',-9.6,-8,-4.12,-8,{y1:3.19,glass:true,t:.1,gaps:[[-7.4,-6,2.5]]})
  k.wall('sauna',-9.6,-7.9,-9.6,-1.6,{y1:3.19,t:.16,gaps:[[-4,-2.9,2.1]]})
  k.rail(1,-13.55,1,-3.5,{m:'iron'});k.rail(7,-13.55,7,-3.5,{m:'iron'});k.rail(1,-3.5,7,-3.5,{m:'iron'});k.rail(-4,-13.55,1,-13.55,{m:'iron'});k.rail(7,-13.55,13.9,-13.55,{m:'iron'})
  k.rail(-18.7,-17.1,-4.06,-17.1);k.rail(-18.7,-17.1,-18.7,-8);k.rail(-18.7,-8.05,-14.1,-8.05);k.rail(-4.06,-17.1,-4.06,-13.6)
  for(const x of [5.9,9.1,12.3])k.bay(x,8.8,Math.PI)
  k.zone('esik','Esik',-3.9,-1.4,3.9,11.8,3.1,{holes:[[2.3,-1,3.9,4.2]]});k.zone('garaaž','Garaaž',4.1,-1.4,13.8,11.8,3.1,{fixed:'concrete'});k.zone('külalistuba','Kajut',-13.8,4.1,-4.1,11.8,3.1);k.zone('vannituba','Vannituba',-13.8,-1.4,-4.1,3.9,3.1)
  k.zone('saun','Leiliruum',-13.8,-7.8,-9.7,-1.6,3.1);k.zone('spaa','Saunaesik',-9.5,-7.8,-4.2,-1.6,3.1);k.zone('töötuba','Paadihall',-3.8,-13.4,13.8,-1.6,3.1);k.zone('terrass','Basseiniterrass',-18.6,-17,-4.2,-8.1,99)
  k.stair('oakstep',2.3,-1,3.9,5.5,0,3.5,'z',-1)
  // ---- In the hull: the great hall from shore to shore, the galley, the bedroom.
  k.on(1)
  k.floor('oak',-14.2,-12.1,14.2,6.6,3.5,[[2.3,-1,3.9,4.2]]);k.slab('deck',-4.5,-16.6,14.6,-12.1,3.45,.3).lid(-4.5,-16.6,14.6,-12.1,3.1);k.slab('deck',-14.2,6.6,14.2,12.2,3.45,.26).lid(-14.2,6.6,14.2,12.2,3.12)
  k.wall('pane',-5.5,-12,5.5,-12,{y1:8.95,glass:true,t:.12,gaps:[[-1.5,1.5,2.7]]});k.wall('pane',-13.9,-12,-5.5,-12,{y1:6.59,glass:true,t:.1});k.wall('pane',5.5,-12,13.9,-12,{y1:6.59,glass:true,t:.1,gaps:[[9,11,2.7]]})
  k.wall('pane',-5.5,6.5,5.5,6.5,{y1:8.95,glass:true,t:.12,gaps:[[-1.2,1.2,2.7]]});k.wall('whiteboard',-13.9,6.5,-5.5,6.5,{y1:6.59,t:.24,windows:[[-12.6,-10.4,.8,2.6],[-8.9,-6.7,.8,2.6]]});k.wall('pane',5.5,6.5,13.9,6.5,{y1:6.59,glass:true,t:.1,gaps:[[9,10.6,2.7]]})
  k.wall('pane',-S,-12,-S,-2.9,{y1:6.59,glass:true,t:.1});k.wall('whiteboard',-S,-2.9,-S,6.5,{y1:6.59,t:.24,windows:[[-1.4,1.2,1,2.6]]});k.wall('pane',S,-12,S,6.5,{y1:6.59,glass:true,t:.1})
  k.wall('whiteboard',-5.5,-11.9,-5.5,6.4,{y1:6.59,t:.2,gaps:[[-7.2,-6,2.3],[3.8,5,2.3]]});k.wall('whiteboard',5.5,-11.9,5.5,6.4,{y1:6.59,t:.2,gaps:[[-9,-2,2.75]]})
  k.wall('whiteboard',-13.85,-2.8,-5.6,-2.8,{y1:6.59,t:.16,gaps:[[-7.8,-6.6,2.3]]});k.wall('whiteboard',-13.85,2.6,-5.6,2.6,{y1:6.59,t:.16,gaps:[[-7.8,-6.6,2.3]]})
  k.rail(2.26,-1,2.26,4.2);k.rail(3.94,-1,3.94,4.2);k.rail(2.26,4.24,3.94,4.24)
  k.rail(-4.44,-16.5,14.5,-16.5);k.rail(-4.44,-16.5,-4.44,-12.1);k.rail(14.5,-16.5,14.5,-12.1);k.rail(-14.1,12.1,14.1,12.1);k.rail(-14.1,6.6,-14.1,12.1);k.rail(14.1,6.6,14.1,12.1)
  k.stair('oakstep',-5.3,-4,-3.7,2.3,3.5,6.9,'z',1)
  k.zone('elutuba','Suur saal',-5.35,-11.9,5.35,2.2,7.3,{ceil:false,hang:4.4});k.zone('elutuba','Sillaalune',-5.35,2.4,5.35,6.4,3.1);k.zone('köök','Kambüüs',5.65,-11.9,13.85,6.4,3.1);k.zone('magamistuba','Magamistuba',-13.85,-11.9,-5.65,-2.9,3.1)
  k.zone('vannituba','Merevann',-13.85,-2.7,-5.65,2.5,3.1);k.zone('koridor','Riietusruum',-13.85,2.7,-5.65,6.4,3.1);k.zone('terrass','Mereterrass',-4.3,-16.4,14.4,-12.2,99);k.zone('terrass','Männiterrass',-14,6.7,14,12,99)
  // ---- Under the keel: two lofts and the bridge between them.
  k.on(2)
  k.floor('oak',-14.2,-12.1,-5.4,6.6,6.9);k.floor('oak',5.4,-12.1,14.2,6.6,6.9);k.floor('oak',-5.4,2.3,5.4,6.6,6.9)
  for(const z of [-12,6.5])for(const s of [-1,1])k.wall('pane',s*5.5,z,s*13.9,z,{y1:8.95,glass:true,t:.1})
  for(const s of [-1,1])for(let i=0;i<8;i++){const a=-11.95+i*2.3,b=a+2.3;k.wall('pane',s*S,a,s*S,b,{y1:Math.min(hullAt(a),hullAt(b))-.1,glass:true,t:.1})}
  k.rail(-5.42,-11.9,-5.42,2.3);k.rail(5.42,-11.9,5.42,2.3);k.rail(-3.7,2.32,5.42,2.32)
  k.zone('töötuba','Kaptenisild',5.6,-11.6,13.8,6.2,3.8,{ceil:false,hang:2.6});k.zone('galerii','Raamatukogu',-13.8,-11.6,-5.6,6.2,3.8,{ceil:false,hang:2.6});k.zone('koridor','Sild',-5.3,2.5,5.3,6.2,3.6,{ceil:false,hang:2.6})
  k.under(hullAt,-14.2,-12.7,14.2,7.2,'z',12)
  // Lamps: under the pool's rim, over the boat, along the decks.
  k.on(0);for(const x of [-15,-11.8,-8.6])for(const z of [-15.4,-13])k.lamp(x,-.4,z,3.6,.6,'aqua');for(const z of [-11,-6])k.lamp(4,.3,z,3.8,.5,'aqua');k.lamp(0,2.6,13.2,4.8,.7,'warm');for(const x of [6,12])k.lamp(x,2.6,13.4,4.4,.5,'warm');k.lamp(-10,.5,-9,4,.4,'soft')
  k.on(1);for(const x of [-2,4,10])k.lamp(x,4,-14.4,4.2,.42,'soft');for(const x of [-10,0,10])k.lamp(x,4,9.4,4.4,.4,'soft')
  return {...k.h,title:'Paadimaja',half:{w:19.4,d:17.4},door:{x:0,z:11.95,f:0,a:Math.PI},spawn:{x:0,z:9.6,f:0},street:{x:0,z:13.4,a:0},gate:{x:9.1,z:17,a:Math.PI},inGarage:{x:5.4,z:2,f:0},plan:[0x7089a0,0x2b2a2c,0xefece2],mood:{k:.72,c:'warm',r:5.2},
    tests:{hall:[0,-8],hallFloor:1,up:[0,4.4],edge:[-10,-10.4],water:[-10,-14],look:0},
    earth:{cut:[[-14.6,-1.6,14.6,12.6,-.5],[-17.6,-17.2,-6,-11.2,-1.95]],level:[-15,12.6,15,19,-.12]},
    plot:{clear:[[-21,-19.5,21,20],[4,18,15,46]],bands:[['paving',-3.4,12.5,3.4,19,1.3,'line'],['drive',4.2,13.4,14.2,20,1.65,'joint'],['drive',6,20,12.4,33,2.1]],ramp:[4.2,12.2,14.2,13.4],
      walls:[],wall:'fieldstone',hedges:[],beds:[[-13.6,-4.4,12.9]],pines:[[-16.6,14.6,1,.16],[-12.4,17.8,.8,.12],[17,15.6,.9,.14],[-6.6,18.6,.6,.1]],lights:[[-3.7,14],[-3.7,18],[3.8,18],[14.6,20],[5.6,24],[12.8,28]]}}
}
