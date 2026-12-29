// B2074: Katlamaja: a brick boiler house in Kopli made a home. The shell is left as it was: a hall nine metres high under a glass
// lantern, great round-headed windows, the boiler in the middle and its flue out through the wall to the chimney. What a home needs is
// hung into it in steel: two boxes for sleeping and working, a bridge between them. The bath is the coal store beside the hall, under
// saw-tooth glass; the cars stand in the ash yard's shed, and one steps out onto its roof from the bridge. Pure (luxury-rules.js).
import {kit} from './luxury-kit.js'
const row=(xs,half,...how)=>xs.map(x=>[x-half,x+half,...how])
export function boilerhouse(){
  const k=kit('katlamaja')
  k.storey(0,'Alumine korrus');k.storey(4.4,'Sillakorrus')
  k.on(0)
  k.slab('screed',-9.3,-10.3,9.3,6.3,0,.3)
  for(const [x0,z0,x1,z1] of [[-18.8,-9.8,-16.6,5.8],[-12.2,-9.8,-9.3,5.8],[-16.6,-9.8,-12.2,-8.4],[-16.6,1.8,-12.2,5.8]])k.slab('tile',x0,z0,x1,z1,0,.3)
  for(const [x0,z0,x1,z1] of [[-19.35,-10.35,-18.8,6.35],[-18.8,5.8,-9.3,6.35],[-18.8,-10.3,-9.3,-9.8]])k.slab('screed',x0,z0,x1,z1,0,.3)
  k.slab('concrete',9.3,-.3,19.3,14.3,0,.3);k.slab('deck',-19.3,-17.3,19.3,-10.3,0,.3);k.slab('deck',9.3,-10.3,19.3,-.3,0,.3)
  k.part('brick',-19.3,-10.3,-19.05,6.3,-2,-.3);k.part('screed',-20.7,-10.4,-19.3,6.4,-.6,-.32) // the cellar's wall, and gravel along its foot
  k.pool(-16.6,-8.4,-12.2,1.8,-.12,1.6)
  // The hall's brick shell, up to the bridge.
  k.wall('brick',-9.3,6.05,9.3,6.05,{y1:4.39,t:.5,gaps:[[-1,1,2.8]],windows:row([-7.2,-3.6,3.6,7.2],.9,.9,3.7,true)});k.block('irondoor',-1,5.95,1,6.15,0,2.8)
  k.wall('brick',-9.3,-10.05,9.3,-10.05,{y1:4.39,t:.5,gaps:[[-.9,.9,4.39]],windows:[[-8.2,-3.8,.25,4.4],[-2.2,-.9,0,4.4],[.9,2.2,0,4.4],[3.8,8.2,.25,4.4]]})
  k.wall('pane',-.9,-10.05,.9,-10.05,{y0:2.5,y1:4.39,glass:true,t:.1,face:false})
  k.wall('brick',-9.05,-9.8,-9.05,5.8,{y1:4.39,t:.5,gaps:[[-1.2,1.2,2.9]],windows:[[-8.4,-4.4,.9,3.9,true]]})
  k.wall('brick',9.05,-9.8,9.05,5.8,{y1:4.39,t:.5,gaps:[[1.2,2.4,2.3]]})
  // The coal store that is the bath, and the sauna in its corner.
  k.wall('brick',-19.05,-10.3,-19.05,6.3,{y1:5,t:.5,windows:row([-7.6,-3.4,.8],1.1,.6,4,true)})
  k.wall('brick',-18.8,6.05,-9.3,6.05,{y1:5,t:.5});k.wall('brick',-18.8,-10.05,-9.3,-10.05,{y1:5,t:.5,gaps:[[-13.4,-11.8,4.2]],windows:[[-17.6,-13.4,0,4.2],[-11.8,-10.4,0,4.2]]})
  k.wall('pane',-13.4,-10.05,-11.8,-10.05,{y0:2.5,y1:4.2,glass:true,t:.1,face:false})
  k.wall('sauna',-18.8,2.8,-15.6,2.8,{y1:2.6,t:.14});k.wall('sauna',-15.6,2.8,-15.6,5.8,{y1:2.6,t:.14,gaps:[[4.3,5.4,2.1]]});k.roof('sauna',-18.8,2.8,-15.5,5.8,2.6,.12)
  // The cars' shed.
  k.wall('brick',19.05,-.3,19.05,14.3,{y1:4.05,t:.5,windows:row([3,7,11],.9,1.2,3.2,true)});k.wall('brick',9.3,-.05,18.8,-.05,{y1:4.05,t:.5,gaps:[[12,13.4,2.4]]})
  k.wall('brick',9.55,6.3,9.55,14.3,{y1:4.05,t:.5});k.wall('brick',9.3,14.05,19.3,14.05,{y0:3.2,y1:4.05,t:.5,face:false});k.leaves(9.8,18.8,14.05,3.2,3)
  for(const x of [11.3,14.3,17.3])k.bay(x,9.7,Math.PI)
  // The chimney on its own foot in the yard behind the shed, and the wall round the terrace.
  k.block('brick',12.9,-8,16.1,-4.8,0,3.2);k.block('stack',13.5,-7.4,15.5,-5.4,3.2,27)
  k.block('brick',-19.3,-17.3,-18.95,-10.3,0,1.6);k.block('brick',18.95,-17.3,19.3,-.3,0,1.6);k.rail(-18.95,-17.2,18.95,-17.2)
  for(const [x,d,z] of [[-19.1,7,-13.8],[19.1,17,-8.8]])k.h.floors[0].walls.push({x,z,w:.35,d,glass:true})
  // The boiler on its brick bed, its flue to the chimney: only seen, drawn in luxury-details.js.
  k.block('brick',3,-8.6,8.2,-5.8,0,.7);k.block('boiler',3,-8.5,8.2,-5.9,.7,3.3);k.keep(1.6,-9,8.8,-5)
  k.zone('saun','Leiliruum',-18.8,2.8,-15.6,5.8,2.6);k.zone('vannituba','Basseinisaal',-18.8,-9.8,-9.3,5.8,5,{ceil:false,hang:4.1})
  k.zone('esik','Esik',-2.4,2.4,2.4,5.8,4.1);k.zone('köök','Köök',2.4,-.6,8.8,5.8,4.1);k.zone('koridor','Lugemisnurk',-8.8,2.4,-2.4,5.8,4.1)
  k.zone('köök','Söögituba',-8.8,-9.8,-1,-2,4.1);k.zone('elutuba','Katlasaal',-1,-9.8,8.8,-.6,9.4,{ceil:false,hang:6.2})
  k.zone('garaaž','Garaaž',9.8,.2,18.8,13.8,3.95,{fixed:'concrete'});k.zone('terrass','Terrass',-18.9,-17.1,18.9,-10.4,99);k.zone('terrass','Korstnaõu',9.4,-10.3,18.9,-.4,99)
  k.stair('ironstep',-7,.9,-.2,2.3,0,4.4,'x',-1)
  // ---- What hangs in the hall.
  k.on(1)
  k.slab('grate',-8.8,3.4,9.32,5.8,4.4,.18);k.slab('grate',-8.8,-2,-7,3.4,4.4,.18);k.slab('oak',-8.8,-9.8,-1,-2,4.4,.3);k.slab('oak',3.4,-.6,8.8,3.4,4.4,.3)
  k.lid(-8.8,3.4,8.8,5.8,4.12);k.lid(-8.8,-2,-7,3.4,4.12);k.lid(-8.8,-9.8,-1,-2,4.1);k.lid(3.4,-.6,8.8,3.4,4.1)
  k.wall('brick',-9.3,6.05,9.3,6.05,{y1:9.4,t:.5,windows:row([-7.2,-3.6,0,3.6,7.2],.9,.9,4.1,true)})
  k.wall('brick',-9.3,-10.05,9.3,-10.05,{y1:9.4,t:.5,windows:row([-6,0,6],2.2,0,4.3,true)})
  k.wall('brick',-9.05,-9.8,-9.05,5.8,{y1:9.4,t:.5,windows:row([-4.2],1.1,1.4,4.1,true)});k.wall('brick',9.05,-9.8,9.05,5.8,{y1:9.4,t:.5,gaps:[[4.2,5.4,2.3]],windows:row([-1.6],1.1,1.4,4.1,true)})
  k.wall('corten',-8.8,-2,-.9,-2,{y1:7.5,t:.14,gaps:[[-8.5,-7.4,2.2]]});k.wall('corten',-.97,-9.8,-.97,-6,{y1:7.5,t:.14});k.wall('pane',-.97,-6,-.97,-2,{y1:7.5,glass:true,t:.1});k.roof('corten',-8.8,-9.8,-.8,-1.9,7.5,.16)
  k.wall('plaster',-8.8,-6,-4.9,-6,{y1:7.5,t:.14,gaps:[[-6.4,-5.3,2.2]]});k.wall('plaster',-4.9,-9.8,-4.9,-5.93,{y1:7.5,t:.14})
  k.wall('pane',3.45,-.6,3.45,3.4,{y1:7.2,glass:true,t:.1});k.wall('pane',3.4,-.55,8.8,-.55,{y1:7.2,glass:true,t:.1});k.wall('petrol',3.4,3.4,8.8,3.4,{y1:7.2,t:.14,gaps:[[4.4,5.6,2.2]]});k.roof('petrol',3.3,-.7,8.8,3.5,7.2,.16)
  k.rail(-7,3.42,3.4,3.42,{m:'iron'});k.rail(-7.02,-1.93,-7.02,.9,{m:'iron'});k.rail(-7.02,2.3,-7.02,3.42,{m:'iron'})
  k.slab('deck',9.3,-.3,19.3,14.3,4.35,.25);k.lid(9.3,-.3,19.3,14.3,3.95)
  k.rail(9.3,14.2,19.2,14.2,{m:'iron'});k.rail(19.2,-.2,19.2,14.2,{m:'iron'});k.rail(9.3,-.2,19.2,-.2,{m:'iron'});k.rail(9.4,6.3,9.4,14.2,{m:'iron'})
  k.zone('vannituba','Vannituba',-8.8,-9.8,-4.9,-6,3.1);k.zone('magamistuba','Magamiskast',-8.8,-6,-1,-2,3.1);k.zone('magamistuba','Voodinurk',-4.9,-9.8,-1,-6,3.1)
  k.zone('töötuba','Töökast',3.4,-.6,8.8,3.4,2.8);k.zone('galerii','Sild',-8.8,3.4,8.8,5.8,5,{ceil:false,hang:4.4});k.zone('terrass','Katuseterrass',9.5,0,19.1,14,99)
  // The roof and its lantern; the bath's saw-teeth (their slopes are luxury-details.js).
  k.roof('slate',-9.3,-10.3,9.3,-5.2,9.4,.4);k.roof('slate',-9.3,1.2,9.3,6.3,9.4,.4);k.roof('slate',-9.7,-5.8,9.7,1.8,11.2,.25)
  for(const z of [-5.2,1.2])k.wall('pane',-9.3,z,9.3,z,{y0:9.4,y1:11.2,glass:true,t:.1,face:false})
  for(const x of [-9.2,9.2])k.wall('brick',x,-5.2,x,1.2,{y0:9.4,y1:11.2,t:.3,face:false})
  for(let i=0;i<3;i++){const z=-10.3+i*5.53;k.wall('pane',-18.8,z+.3,-9.3,z+.3,{y0:5,y1:7,glass:true,t:.1,face:false})}
  k.lid(-19.3,-10.3,-9.3,6.3,5.1)
  k.on(0)
  for(let z=-7.4;z<1.5;z+=2.9)for(const x of [-15.7,-13.1])k.lamp(x,-.4,z,3.4,.55,'aqua')
  k.lamp(5.6,.6,-5.4,4.6,.8,'fire');k.lamp(1.8,1,-7,3,.45,'fire')
  for(const x of [-14,-5,5,14])k.lamp(x,.5,-16.4,4,.4,'soft');k.lamp(14.5,.4,-8.6,3.4,.6,'warm');k.lamp(0,2.9,7,4.6,.6,'warm');k.lamp(14.3,2.9,15.2,5,.5,'warm')
  k.on(1);for(const x of [11.5,17])for(const z of [2,12])k.lamp(x,5,z,3.8,.4,'soft')
  return {...k.h,title:'Katlamaja',half:{w:19.4,d:17.4},door:{x:0,z:6,f:0,a:Math.PI},spawn:{x:0,z:3.7,f:0},street:{x:0,z:7.5,a:0},
    gate:{x:14.3,z:18.4,a:Math.PI},inGarage:{x:10.8,z:2.2,f:0},plan:[0xa8a29a,0x33363b,0x8f4f38],mood:{k:.74,c:'warm',r:5.2},tests:{hall:[.8,-2.4],up:[0,4.6],edge:[-11.8,-3],water:[-14.4,-3],look:0},
    earth:{cut:[[-18.8,-10.4,-9.4,4.2,-1.95]],level:[-19.4,-17.4,19.4,14.4,-.42]},
    plot:{clear:[[-22,-19.5,22,20],[8,0,21,34]],
      bands:[['cobble',-18.9,6.4,9.2,17.9,1.44,'line'],['drive',9.6,16.4,19,24,2.4,'joint'],['drive',11,24,17.6,31.4,1.9]],ramp:[9.6,14.4,19,16.4],steps:{x:0,z:6.75,w:3.4,n:1},
      walls:[[-19.3,6.3,-18.95,18.2],[-18.95,17.9,-2.6,18.25],[2.6,17.9,9.3,18.25]],wall:'brick',posts:[[-2.6,18.08],[2.6,18.08],[9.3,18.08]],
      hedges:[[-18.6,16.6,-3.4,17.4,1]],beds:[[-18,-9.6,7.2],[3,8.6,7.2]],birches:[[-15.6,11.4,1],[-12.4,14.2,.85],[-16.4,14.6,.7],[6.6,14.4,.9]],lights:[[9.3,20],[19.4,20],[9.3,23],[19.4,23]],wagon:[-7.6,12.2]}}
}
