// B1688: what stands on Raekoja plats while the Christmas market is open: the huts in loose rows with lanes between them
// round the big spruce, the stage, the carousel, the train, the poles with the light garlands, the round tables and the
// people in front of the counters. Pure: market.js draws it, market-rules.js sells from it, the tests check the ways.
//
// What keeps the middle of the square free, measured from the game's own map: two footpaths run south from (624.3, 85.6),
// one to (592.6, 149.4), one to (656, 155.4), a third along the front of the town hall; the tourist groups walk their
// loop (tourists-rules.js) round it all; between the ring of the first six stalls and the tree run the panicking shoppers
// (xmas-panic-rules.js). The start "Vanalinn" is at (637.7, 117.8).
export const square={x:623.5,z:126.6,r:10}
export const TAU=Math.PI*2
// The sizes a hut takes on the ground (w along the counter, d deep), by its model in models/market.glb: the long hut, the
// gabled one with the gable over its counter, and the small booth of striped canvas.
export const sizes={Long:{w:4.2,d:2.5},Gable:{w:3.6,d:2.8},Booth:{w:2.3,d:1.9}}
// A figure and a hut look along their own -z, so this is the way (a) of one at x,z that looks at u,v.
export const facing=(x,z,u,v)=>Math.atan2(x-u,z-v)
export const front=(h,out)=>({x:h.x-Math.sin(h.a)*out,z:h.z-Math.cos(h.a)*out})
// A spot in the frame of o (u to its right, v to its back) on the map.
export const local=(o,u,v)=>({x:o.x+u*Math.cos(o.a)+v*Math.sin(o.a),z:o.z-u*Math.sin(o.a)+v*Math.cos(o.a)})

// The other huts: model, wood (0 honey, 1 dark red, 2 green, 3 dark brown), where, which way (degrees; 0 looks north, 90
// west, 180 south, 270 east), and what is sold: a number is one of the six foods of market-rules.js, a name only shows.
const rows=[
  // North of the ring, either side of a lane from path to path.
  ['Gable',0,620.9,102.7,180,'sokid'],['Long',1,627.6,102.8,183,'ehted'],
  ['Long',0,617.6,110.1,2,1],['Gable',2,624,110.4,0,'kyynlad'],['Long',0,630.6,110,-3,0],
  // Between the ring and the two footpaths, looking at the paths.
  ['Booth',0,612.9,116.2,66,3],['Long',0,608.7,124.6,64,'puit'],['Gable',1,607.4,131.6,150,2],
  ['Booth',1,634.2,113.9,294,'mesi'],['Long',2,638.6,125.1,294,'kindad'],['Gable',0,638.9,132.4,205,4],
  // West: a lane of its own between the path and the houses.
  ['Long',0,603.8,116.6,64,'savi'],['Gable',0,600.6,124.2,62,'villased'],
  ['Long',1,597,113.4,246,5],['Booth',2,594.2,119.4,246,'sall'],
  // In the middle, behind the ring.
  ['Booth',2,623.4,115.9,0,3],
  // East, by the stage.
  ['Long',0,638.4,105,114,'manguasjad'],['Gable',1,647.8,119.6,68,1],['Booth',1,647.6,125.6,72,'maius'],
]
const rad=d=>d*Math.PI/180
// The first six, a ring that opens towards the tree. Their places and order are those of market-rules.js goods.
export const ring=Array.from({length:6},(_,i)=>{
  const a=(i+.5)*TAU/6
  return {kind:i%2?'Gable':'Long',wood:[0,1,0,2,0,3][i],x:square.x+Math.sin(a)*square.r,z:square.z+Math.cos(a)*square.r,a,good:i}
})
export const huts=[...ring,...rows.map(([kind,wood,x,z,deg,sells])=>({kind,wood,x,z,a:rad(deg),...typeof sells==='number'?{good:sells}:{show:sells}}))]
  .map((h,k)=>({k,...h,...sizes[h.kind]}))
// What the huts that only show have, by key: the sign, which goods lie on the counter (models/market.glb Goods_*), and
// what the seller says.
export const shows={
  sokid:{sign:'VILLASOKID',goods:'wool',line:'„Ema kootud, isa proovitud. Täna ainult vaatamiseks.“'},
  ehted:{sign:'JÕULUEHTED',goods:'baubles',line:'„Ettevaatust, klaas! Vaata silmadega.“'},
  kyynlad:{sign:'KÜÜNLAD',goods:'candles',line:'„Mesilasvaha. Nuusutada võib tasuta.“'},
  puit:{sign:'PUUTÖÖ',goods:'toys',line:'„Kadakast võinuga peab vastu kauem kui abielu.“'},
  mesi:{sign:'MESI',goods:'honey',line:'„Pärnaõiemesi. Maitselusikas on kuskil siin…“'},
  kindad:{sign:'KINDAD',goods:'wool',line:'„Muhu mustriga. Kaks paremat kätt on müüdud, vasakud alles.“'},
  savi:{sign:'SAVIKRUUSID',goods:'pottery',line:'„Iga kruus on eri nägu. Mõni päris viltu.“'},
  villased:{sign:'LAMBANAHAD',goods:'fleece',line:'„Pane käsi peale. Näed, juba soe.“'},
  sall:{sign:'SALLID',goods:'wool',line:'„Sall ümber, siis on nina ka soe.“'},
  maius:{sign:'PULGAKOMM',goods:'baubles',line:'„Need on klaasist. Pulgakommid jõuavad homme.“'},
  manguasjad:{sign:'MÄNGUASJAD',goods:'toys',line:'„Puuhobune ei vaja laadimist.“'},
}
// The goods on the counter of the six foods, in the order of market-rules.js goods.
export const foodGoods=['glogi','gingerbread','sausage','almonds','mandarins','apples']

export const stage={x:645.4,z:111.3,a:rad(62),w:7.4,d:5}
export const carousel={x:603.9,z:106.2,a:0,r:2.9,fence:3.9}
// The little blue train, standing north of the market: the engine and two carriages behind it, along the houses.
const trainAt={x:603.6,z:94.8,a:rad(80)}
export const train=[['Loco',0,3.6],['Coach',4.1,3.7],['Coach',8.2,3.7]].map(([kind,back,d])=>({kind,...local(trainAt,0,back),a:trainAt.a,w:1.7,d}))
// Poles for the garlands, a little spruce in a pot at the foot of each.
export const poles=[[613,103.6],[634.6,102.2],[611.2,121],[636.4,121.6],[600.8,128.2],[639.6,135.9],[613,133.2],[634.3,135.9],[620,114.2],[592.6,115.6],[599.2,110.6],[642.6,104.4],[645,123],[594.6,125.6]]
// Which poles a string of lamps hangs between; T is the tree, at two thirds of its height.
export const strings=[[0,1],[1,11],[0,2],[1,3],[2,4],[3,5],[4,6],[5,7],[8,0],[8,1],[8,2],[8,3],[9,10],[10,4],[9,13],[13,4],[9,2],[11,3],[2,10],[12,5],[3,12],[6,'T'],[7,'T'],[2,'T'],[3,'T'],[8,'T']]
// Whether x,z lies within r of anything that stands (a hut with its counter, the stage, the train, a pole, a table).
const within=(o,x,z,r,out=0)=>{const dx=x-o.x,dz=z-o.z,u=dx*Math.cos(o.a)-dz*Math.sin(o.a),v=dx*Math.sin(o.a)+dz*Math.cos(o.a);return Math.abs(u)<o.w/2+r&&v<o.d/2+r&&v>-o.d/2-out-r}
export const taken=(x,z,r)=>huts.some(h=>within(h,x,z,r,.36))||within(stage,x,z,r)||train.some(v=>within(v,x,z,r))||poles.some(([u,v])=>Math.hypot(u-x,v-z)<r+.4)||
  tables.some(([u,v])=>Math.hypot(u-x,v-z)<r+.4)||Math.hypot(carousel.x-x,carousel.z-z)<r+carousel.fence||Math.hypot(square.x-x,square.z-z)<r+1.4
// Round tables to stand at with a hot cup.
export const tables=[[624,106.3],[620.5,106.6],[631.3,106.4],[598.5,118.7],[643.6,120.3]]
