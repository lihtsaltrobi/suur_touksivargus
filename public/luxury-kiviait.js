// B2074: Kiviait: a merchant's stone store cut into the slope under the old town's wall: narrow, five floors, a stepped gable to the
// street. The hoist's shaft goes through all of it, and light falls down it from the ridge to the cellar. Cars stand behind the three
// arches where the wagons stood, a pool lies under the vault, the hall has windows six metres high, the kitchen opens on a garden at the
// top of the slope, and under the ridge is a winter garden of glass. Pure (luxury-rules.js).
import {kit} from './luxury-kit.js'
export const RIDGE=22.15,PITCH=1.35
export const roofAt=x=>RIDGE-PITCH*Math.abs(x)
export function storehouse(){
  const k=kit('kiviait'),S=6.7,shaft=[-1.4,-3.4,1.4,-.2],well=[-6.4,-3.9,-5,-.3],L='limewall'
  for(const [y,n] of [[0,'Väravakorrus'],[4,'Kaupmehe saal'],[7.6,'Aidakorrus'],[11.2,'Katusekorrus'],[14.9,'Talveaed']])k.storey(y,n)
  const flight=(f,y,to)=>{k.on(f);k.stair('limestep',-6.4,-3.9,-5,1.6,y,to,'z',-1)}
  const rails=(a,b,c,d)=>{k.rail(a,b,c,b,{m:'iron'});k.rail(a,d,c,d,{m:'iron'});k.rail(a,b,a,d,{m:'iron'});k.rail(c,b,c,d,{m:'iron'})}
  // ---- Behind the arches: cars, the foot of the shaft, the vault.
  k.on(0)
  for(const [x0,z0,x1,z1] of [[-7,-12,-3,10],[5.6,-12,7,10],[-3,-12,5.6,-10.4],[-3,-5.8,5.6,10]])k.slab('stonefloor',x0,z0,x1,z1,0,.3)
  k.pool(-3,-10.4,5.6,-5.8,-.12,1.6)
  for(const s of [-1,1])k.wall(L,s*S,-12,s*S,10,{y1:3.69,t:.6});k.wall(L,-6.4,-11.7,6.4,-11.7,{y1:3.69,t:.6})
  k.wall(L,-6.4,9.7,-2.6,9.7,{y1:3.69,t:.6,gaps:[[-5.7,-3.9,2.6]]});k.block('door',-5.7,9.6,-3.9,9.8,0,2.6)
  k.leaves(-2.6,6.2,9.7,2.9,3);k.block(L,6.2,9.4,6.4,10,0,3.69);k.block(L,-2.6,9.4,6.2,10,2.9,3.69)
  for(let i=0;i<3;i++){const a=-2.6+i*8.8/3;k.part(L,a+.02,9.76,a+8.8/3-.02,10.04,1.45,2.92,{arch:true,along:'x'})}
  k.wall(L,-2.8,2.3,-2.8,9.4,{y1:3.69,t:.24,gaps:[[3.2,4.4,2.3]]});k.wall(L,-2.9,2.3,6.4,2.3,{y1:3.69,t:.24});k.wall(L,-6.4,-4.2,6.4,-4.2,{y1:3.69,t:.4,gaps:[[-1.5,1.5,2.7]]});k.wall('sauna',2.5,-4,2.5,2.2,{y1:3.69,t:.16,gaps:[[.6,1.7,2.1]]})
  for(const x of [-1.1,1.8,4.7])k.bay(x,6.4,Math.PI)
  k.zone('garaaž','Garaaž',-2.6,2.5,6.3,9.4,3.6,{fixed:'concrete'});k.zone('esik','Esik',-6.35,2.5,-3,9.4,3.6);k.zone('koridor','Vintsi jalam',-6.35,-3.9,2.4,2.4,3.6,{holes:[shaft,well]});k.zone('saun','Leiliruum',2.6,-3.9,6.35,2.1,2.9);k.zone('vannituba','Võlvkelder',-6.35,-11.3,6.35,-4.5,3.65,{ceil:false,hang:2.9})
  flight(0,0,4)
  // ---- The merchant's hall; behind it, in the hill, wine and pictures.
  k.on(1);k.floor('oak',-7,-12,7,10,4,[shaft,well]);rails(...shaft);k.rail(-4.96,-3.3,-4.96,1.2,{m:'iron'})
  const tall=(a,b,s=.7,t=5.9)=>[a,b,s,t,true]
  for(const s of [-1,1]){k.wall(L,s*S,2.9,s*S,10,{y1:11.19,t:.6,windows:[tall(3.6,5.2),tall(7,8.6)]});k.wall(L,s*S,-12,s*S,2.9,{y1:7.59,t:.6})}
  k.wall(L,-6.4,9.7,6.4,9.7,{y1:11.19,t:.6,windows:[tall(-4.9,-3.1),tall(-1.2,1.2,.4,6.3),tall(3.1,4.9)]});k.wall(L,-6.4,-11.7,6.4,-11.7,{y1:7.59,t:.6})
  k.wall(L,-6.4,-5.6,6.4,-5.6,{y1:7.29,t:.3,gaps:[[-4.4,-2.8,2.4],[2.8,4.4,2.4]]});k.wall(L,-.1,-11.4,-.1,-5.7,{y1:7.29,t:.3})
  k.zone('elutuba','Kaupmehe saal',-6.35,3,6.35,9.4,7);k.zone('elutuba','Vintsisaal',-4.9,-5.4,6.35,2.9,3.2,{holes:[shaft]});k.zone('elutuba','Kino',-6.35,-11.3,-.3,-5.8,3.2);k.zone('koridor','Veinikelder',.1,-11.3,6.35,-5.8,3.2)
  flight(1,4,7.6)
  // ---- The kitchen on the garden, the dining gallery over the hall.
  k.on(2);k.floor('oak',-6.94,-11.94,6.94,2.9,7.6,[shaft,well]);k.slab('stonefloor',-7,-17.2,7,-12,7.6,.5);rails(...shaft);k.rail(-4.96,-3.3,-4.96,1.2,{m:'iron'});k.rail(-6.4,2.86,6.4,2.86,{m:'iron'})
  for(const s of [-1,1])k.wall(L,s*S,-12,s*S,2.9,{y1:11.19,t:.6,windows:s<0?[[-10,-7,.8,2.6,false]]:[[-10,-7,.8,2.6,false],tall(-3,-1.4,.8,2.8),tall(.2,1.8,.8,2.8)]})
  k.wall(L,-6.4,-11.7,6.4,-11.7,{y1:11.19,t:.6,gaps:[[-1.1,1.1,2.6]],windows:[[-5.4,-2.2,.2,2.6],[2.2,5.4,.2,2.6]]})
  k.wall(L,-6.4,-5.6,6.4,-5.6,{y1:10.89,t:.3,gaps:[[-4.4,-1.4,2.6],[1.4,4.4,2.6]]})
  k.rail(-6.9,-17.1,6.9,-17.1,{m:'iron'});for(const x of [-6.9,6.9])k.rail(x,-17.1,x,-12,{m:'iron'})
  k.zone('köök','Köök',-6.35,-11.3,6.35,-5.8,3.2);k.zone('galerii','Söögirõdu',-4.9,-5.4,6.35,2.7,3.2,{holes:[shaft]});k.zone('terrass','Müüriaed',-6.8,-17,6.8,-12.1,99)
  flight(2,7.6,11.2)
  // ---- Under the roof: beams, beds, a bath.
  k.on(3);k.floor('oak',-6.94,-11.94,6.94,9.94,11.2,[shaft,well]);rails(...shaft);k.rail(-4.96,-3.3,-4.96,1.2,{m:'iron'})
  for(const s of [-1,1])k.block(L,s*6.4,-12,s*7,10,11.2,12.75)
  for(const z of [-11.7,9.7]){k.wall(L,-6.4,z,6.4,z,{y1:14.2,t:.6,windows:[tall(-4.4,-2.8,.7,2.7),tall(-.9,.9,.4,2.8),tall(2.8,4.4,.7,2.7)]});for(const s of [-1,1])k.block(L,s*6.4,z-.3,s*7.2,z+.3,11.2,14.2)}
  const across=(z,gaps)=>{k.wall('plaster',-5.4,z,5.4,z,{y1:14.59,t:.18,gaps});for(const s of [-1,1])k.block('plaster',s*5.4,z-.09,s*6.4,z+.09,11.2,13.3)}
  across(2.8,[[-3.4,-2.2,2.3]]);across(-5.6,[[-3.4,-2.2,2.3],[2.2,3.4,2.3]]);k.wall('plaster',-.1,-11.4,-.1,-5.7,{y1:14.59,t:.18})
  k.stair('oakstep',1.9,-3.6,3.2,2.3,11.2,14.9,'z',-1)
  k.zone('magamistuba','Magamistuba',-6.2,3,6.2,9.4,3.38,{ceil:false});k.zone('koridor','Vintsikoda',-4.8,-5.4,6.2,2.6,3.38,{ceil:false});k.zone('vannituba','Vannituba',-6.2,-11.3,-.3,-5.8,3.38,{ceil:false});k.zone('külalistuba','Külalistuba',.1,-11.3,6.2,-5.8,3.38,{ceil:false})
  // ---- The winter garden: glass from the stairs to the gable.
  k.on(4);k.floor('oak',-5.2,-12,5.2,10,14.9,[shaft,[1.9,-3.6,3.2,.2]]);rails(...shaft);k.rail(1.86,-3.4,1.86,.2,{m:'iron'});k.rail(3.24,-3.6,3.24,.2,{m:'iron'});k.rail(1.86,.24,3.24,.24,{m:'iron'})
  for(const s of [-1,1]){k.block('oakbox',s*3.6,-11.4,s*4.25,9.4,14.9,15.5);k.block('stack',s*4.25,-11.4,s*5.2,9.4,14.9,17)}
  // The gables' steps; between them, before and behind, an arched window.
  let y0=14.2;for(const [y1,w] of [[15.9,6.25],[17.6,5],[19.3,3.75]]){for(const z of [-11.7,9.7])for(const s of [-1,1])k.block(L,s*1.6,z-.3,s*w,z+.3,y0,y1);y0=y1}
  for(const z of [-11.7,9.7]){k.block(L,-1.6,z-.3,1.6,z+.3,14.2,15.3);k.block('pane',-1.6,z-.05,1.6,z+.05,15.3,19.3,{glass:true,win:true,along:'x'});k.part(L,-1.6,z-.3,1.6,z+.3,17.7,19.3,{arch:true,along:'x'});k.block(L,-2.5,z-.3,2.5,z+.3,19.3,21);k.block(L,-1.25,z-.3,1.25,z+.3,21,22.9)}
  for(const s of [-1,1])for(let z=-3.6;z<9;z+=2.6)k.slope([s*4.9,roofAt(4.9),z],[s*4.9,roofAt(4.9),z+2.6],[s*.3,roofAt(.3),z+2.6],[s*.3,roofAt(.3),z])
  k.zone('galerii','Talveaed',-3.5,-11.3,3.5,9.3,5,{ceil:false,hang:2.9})
  k.under(roofAt,-7.4,-11.4,7.4,9.4,'x',18)
  // The banks at both sides hold the slope.
  k.on(0);for(const s of [-1,1])for(const [z0,z1,y] of [[-17.2,-9,7.3],[-9,-3,6.2],[-3,3,4.3],[3,7,2.6],[7,10,1.2]])k.block('bank',s*7.02,z0,s*10.4,z1,-.4,y);k.block('bank',-7,-17.2,7,-12.05,-.4,7.05)
  for(const x of [-1.6,1.4,4.4])for(const z of [-9.4,-6.8])k.lamp(x,-.4,z,3.4,.6,'aqua');k.lamp(0,.5,-1.8,4,.7,'warm');k.lamp(-4.8,2.6,10.9,4.2,.7,'warm');for(const x of [-1.1,1.8,4.7])k.lamp(x,3,10.9,3.6,.45,'warm')
  k.on(2);for(const x of [-5,5])k.lamp(x,8.2,-14.6,4.2,.45,'warm')
  return {...k.h,title:'Kiviait',half:{w:10.8,d:17.4},door:{x:-4.8,z:9.7,f:0,a:Math.PI},spawn:{x:-4.8,z:7.2,f:0},street:{x:-4.8,z:11.2,a:0},gate:{x:1.8,z:14.2,a:Math.PI},inGarage:{x:-2,z:3.4,f:0},plan:[0xd8cfbc,0xa9502f,0x5b3b28],mood:{k:.72,c:'warm',r:5},
    tests:{hall:[0,4],hallFloor:1,chair:[0,4,1],up:[0,1.6],edge:[0,-5.1],water:[1.4,-8],look:Math.PI},
    earth:{cut:[[-9.9,-16.9,9.9,10.2,-.5],[-5,-12,7,-4,-2.2]],level:[-10.4,10.2,10.4,15,-.12],hill:true},
    plot:{clear:[[-13,-21,13,17],[-8,14,9,24]],bands:[['cobble',-7,10.6,7,15,1.1,'line'],['drive',-3.2,15,6.8,20.5,1.1]],ramp:[-2.8,10,6.4,10.6],walls:[[-10.4,10,-7,10.4],[7,10,10.4,10.4]],wall:'limewall',posts:[[-7.4,14.6],[7.4,14.6]],hedges:[],beds:[],pines:[],birches:[],lights:[[-6.6,12.4],[7,12.6]]}}
}
