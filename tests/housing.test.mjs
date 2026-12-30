import test from 'node:test'
import assert from 'node:assert/strict'
import {TYPES,typeNames,STRIP,classify,look,plan,factsIn,invalid,seedOf,stairGable} from '../public/housing-rules.js'
import {houses} from '../public/housing.js'
import {within} from '../public/roadway.js'
import {eaves} from '../server/land.mjs'
import {data} from '../server/geo.mjs'
import {tidy} from '../server/lod2.mjs'
import {facades} from '../public/facades.js'

const rect=(w,d,a=0,x=0,z=0)=>{
  const c=Math.cos(a),s=Math.sin(a)
  return [[0,0],[w,0],[w,d],[0,d],[0,0]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c])
}
const at=(district,quarter,city='Tallinn')=>['Harju maakond',city,district,quarter]
const house=(line,h,more={})=>classify({h,...plan(line),...more})
const lasnamae=at('Lasnamäe linnaosa','Laagna asum'),mustamae=at('Mustamäe linnaosa','Mustamäe asum'),kalamaja=at('Põhja-Tallinna linnaosa','Kalamaja asum')
const nomme=at('Nõmme linnaosa','Nõmme asum'),centre=at('Kesklinna linnaosa','Tatari asum'),rotermann=at('Kesklinna linnaosa','Sadama asum')

test('B1444 every housing type has valid parameters and its own walls',()=>{
  assert.deepEqual(typeNames.filter(id=>!TYPES[id].country).sort(),['bigshop','eramu','farmbuilding','functionalist','khrushchovka','kivimaja','kuur','newbuild','panel9','tallinnamaja','talumaja','teach','woodhouse'])
  for(const [id,t] of Object.entries(TYPES))assert.equal(invalid(t),'',id)
  const city=typeNames.filter(id=>!TYPES[id].country&&!['eramu','kivimaja','kuur','talumaja'].includes(id));assert.equal(new Set(city.map(id=>TYPES[id].wall)).size,city.length) // B2031: the countryside borrows them
  assert.match(invalid({...TYPES.panel9,storey:6}),/storey/)
  assert.match(invalid({...TYPES.tallinnamaja,tower:{...TYPES.tallinnamaja.tower,strip:3}}),/tower/)
  assert.match(invalid({...TYPES.khrushchovka,balconies:{every:2,depth:.9,width:9,rail:1}}),/balconies/)
  // The strips stay inside the 32-strip atlas.
  for(const s of Object.values(STRIP))assert.ok(s>=17&&s<32)
})
test('B1444 the plan: area, length and width of a turned box',()=>{
  const p=plan(rect(60,12,.7,100,-40))
  assert.ok(Math.abs(p.area-720)<.01&&Math.abs(p.length-60)<.01&&Math.abs(p.width-12)<.01)
})
test('B1444 Soviet blocks by storeys, length and district',()=>{
  const slab=rect(90,12,.3)
  assert.equal(house(slab,28,{labels:lasnamae}),'panel9')
  assert.equal(house(slab,15,{labels:mustamae}),'khrushchovka')
  assert.equal(house(rect(60,11),14.5,{labels:mustamae}),'khrushchovka')
  // OSM storeys win over the height: a 15 m block mapped with nine floors is a nine-storey one.
  assert.equal(house(slab,15,{labels:lasnamae,levels:9}),'panel9')
  // A point block is no slab; a pitched roof is no Soviet block.
  assert.equal(house(rect(14,14),15,{labels:mustamae}),'')
  assert.equal(house(slab,16,{labels:mustamae,eaves:13,measured:true}),'')
  // Built in 2018: a new development even in Lasnamäe.
  assert.equal(house(slab,28,{labels:lasnamae,year:2018}),'newbuild')
})
test('B1444 Tallinna maja in Kalamaja, small wooden houses in Nõmme and Supilinn',()=>{
  assert.equal(house(rect(22,11),11,{labels:kalamaja,eaves:7.5,measured:true}),'tallinnamaja')
  assert.equal(house(rect(22,11),11,{labels:kalamaja}),'tallinnamaja')
  // Not in Nõmme, and not a brick one.
  assert.equal(house(rect(18,11),10,{labels:nomme,eaves:5.5,measured:true}),'woodhouse')
  assert.equal(house(rect(22,11),11,{labels:kalamaja,eaves:7.5,measured:true,material:'brick'}),'')
  assert.equal(house(rect(12,9),8,{labels:nomme,eaves:4.5,measured:true}),'woodhouse')
  assert.equal(house(rect(12,9),9.5,{labels:at('','Supilinna asum','Tartu')}),'woodhouse')
  assert.equal(house(rect(12,9),7,{labels:at('Pirita linnaosa',''),material:'wood'}),'woodhouse')
  // A small house elsewhere keeps the general look.
  assert.equal(house(rect(12,9),7,{labels:at('Kristiine linnaosa','Tondi asum')}),'')
})
test('B1444 functionalist blocks in the centre, new developments by year, glass and quarter',()=>{
  assert.equal(house(rect(25,14),13.5,{labels:centre,measured:true}),'functionalist')
  assert.equal(house(rect(25,14),13.5,{labels:at('Kristiine linnaosa','Tondi asum'),year:1936}),'functionalist')
  assert.equal(house(rect(25,14),13.5,{labels:centre,year:2012}),'newbuild')
  assert.equal(house(rect(40,25),20,{labels:rotermann,measured:true}),'newbuild')
  assert.equal(house(rect(40,30),18,{labels:kalamaja,measured:true}),'newbuild')
  assert.equal(house(rect(20,14),12,{labels:at('Haabersti linnaosa','Õismäe asum'),material:'glass'}),'newbuild')
  // Not a home: a church, a shop, an office keep their own look.
  for(const kind of ['church','retail','office','industrial'])assert.equal(house(rect(40,25),20,{labels:rotermann,kind}),'')
})
test('B1444 one look per house: its tint and roof from the type, the same in every game',()=>{
  const seed=seedOf([12.3,-45.6]),a=look('tallinnamaja',seed)
  assert.deepEqual(a,look('tallinnamaja',seed))
  assert.ok(TYPES.tallinnamaja.tints.includes(a.tint)&&TYPES.tallinnamaja.groundTints.includes(a.groundTint)&&TYPES.tallinnamaja.roofs.includes(a.roofStrip))
  assert.equal(look('nothing',seed),null)
  const tints=new Set([...Array(40)].map((_,k)=>look('woodhouse',seedOf([k*7.3,k*3.1])).tint))
  assert.ok(tints.size>=4)
})
test('B1444 the mapped facts of the house whose point stands in the plan',()=>{
  const rows=[105,-30,5,1,1962,3, 900,900,2,2,0,1]
  const f=factsIn(rows,300,0,rect(20,10,0,305,-10),within)
  assert.deepEqual(f,{levels:5,roof:'flat',year:1962,material:'concrete'})
  assert.equal(factsIn(rows,300,0,rect(5,5,0,0,0),within),null)
  assert.equal(factsIn(undefined,0,0,rect(5,5),within),null)
})
test('B1444 a tile classifies each house once, steps share the whole house',()=>{
  const t={x:0,z:0,areas:[[['Harju maakond','Tallinn','Lasnamäe linnaosa','Laagna asum'],[-500,-500,-500,500,500,-500,500,500]]],housing:[],sources:{houses:[]}}
  const of=houses(t),slab={line:rect(90,12,0,-45,-6),h:28}
  const a=of(slab,undefined)
  assert.equal(a.type,'panel9');assert.equal(of(slab),a)
  const whole={line:slab.line,h:28},step={line:rect(30,12,0,-45,-6),h:6}
  assert.equal(of(step,undefined,whole).type,'panel9')
  // Church kinds come with the address: [x,z,street,number,kind,material].
  assert.equal(houses(t)({line:slab.line,h:28},[0,0,'Pikk','1','church','']),null)
})
test('B1444 the eaves of a LoD2 roof: under a gable, none on a flat roof',()=>{
  const gable=[{a:-60,lo:6,hi:9.5},{a:-60,lo:6,hi:9.5},{a:-4,lo:9.5,hi:9.5}]
  assert.equal(eaves(gable,0,9.5),6)
  assert.equal(eaves([{a:-200,lo:14,hi:14.1},{a:-10,lo:14,hi:16}],0,14.1),undefined)
  // A spire on a flat hall is no pitched house.
  assert.equal(eaves([{a:-30,lo:5,hi:40},{a:-25,lo:5,hi:40}],0,40),undefined)
})
test('B1444 the tile carries the mapped facts of Kalamaja',async()=>{
  const tile=await data('tile',0,-2)
  assert.ok(tile.housing?.length>=60&&tile.housing.length%6===0)
  for(let k=0;k<tile.housing.length;k+=6)assert.ok(Math.abs(tile.housing[k])<=1600&&Math.abs(tile.housing[k+1])<=1600)
})
// The faces of one house drawn by facades.js: its triangles, the top of its roof and the roof height at a point.
function draw(line,h,house){
  const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const f=facades(),roofAt=f.add(line,0,h,undefined,[],undefined,undefined,house)
  let geo
  f.finish({add:m=>{geo=m.geometry}})
  const pos=geo.attributes.position
  let top=-Infinity
  for(let i=0;i<pos.count;i++)top=Math.max(top,pos.getY(i))
  return {tris:geo.index.count/3,top,roofAt}
}
const typed=(type,line,h,more={})=>({...look(type,seedOf(line[0])),...plan(line),...more})
test('B1444 the types are drawn in their own shapes: balconies, lift rooms, a stair tower, roofs, a setback',()=>{
  const slab=rect(60,12),plain=draw(slab,15).tris
  // Balconies in columns and lift rooms on the roof add faces to the same one mesh.
  assert.ok(draw(slab,15,typed('khrushchovka',slab,15)).tris>plain+60)
  const nine=draw(rect(90,12),28,typed('panel9',rect(90,12),28))
  assert.ok(nine.top>28.5&&nine.top<31.5,'lift rooms stand on the roof')
  // A Tallinna maja: its stair tower rises over the eaves and stands as a solid; the LoD2 eaves carry the roof.
  const maja=typed('tallinnamaja',rect(22,11),11,{eaves:7.5})
  const m=draw(rect(22,11),11,maja)
  assert.equal(maja.solids?.length,1)
  assert.ok(Math.abs(m.roofAt(11,5.5)-11)<.05&&Math.abs(m.roofAt(11,.01)-7.5)<.1,'gable from the eaves to the ridge')
  // An L-shaped wooden house gets a hipped roof over its eaves.
  const ell=[[0,0],[12,0],[12,6],[6,6],[6,12],[0,12],[0,0]],w=draw(ell,8,typed('woodhouse',ell,8,{eaves:4.5}))
  assert.ok(w.roofAt&&w.roofAt(3,3)>4.6&&w.roofAt(3,3)<=8.01&&Math.abs(w.roofAt(.05,.05)-4.5)<.2)
  // A new block's top floor stands back: the terrace is a storey lower than the top.
  const n=draw(rect(40,20),19,typed('newbuild',rect(40,20),19))
  assert.ok(n.roofAt(20,10)>n.roofAt(.5,10)+2.5)
})
test('B1659: a gable or steep type drawn flat (no pitched roof fits its plan) gets the general parapet, never NaN heights',()=>{
  const ell=[[0,0],[12,0],[12,6],[6,6],[6,12],[0,12],[0,0]]
  for(const type of typeNames.filter(k=>TYPES[k].parapet===undefined)){
    const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
    globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
    const f=facades();f.add(ell,0,3,undefined,[],undefined,undefined,typed(type,ell,3))
    let geo;f.finish({add:m=>{geo=m.geometry}})
    const bad=geo.attributes.position.array.filter(v=>!Number.isFinite(v)).length
    assert.equal(bad,0,type)
  }
})
test('B1964: a stairwell ends at the eaves under a low gable that runs back into the roof',()=>{
  const roof=d=>5+d*.8,q=stairGable({gable:.95},5,9,roof)
  assert.equal(q.rise,.95);assert.ok(Math.abs(roof(q.back)-5.95)<.01)
  assert.ok(stairGable({gable:.95},5,5.8,roof).rise<.7) // never over a low roof's ridge
  assert.equal(stairGable({gable:.95},5,5.2,roof),null);assert.equal(stairGable({gable:.95},5,9,()=>5),null) // a flat roof
  assert.ok(TYPES.tallinnamaja.tower.gable<1.2&&!TYPES.tallinnamaja.tower.lift)
})
test('B2031 outside Tallinn a house with measured eaves is a farmhouse, a family house, a shed or a stone house, never a block of flats',()=>{
  const koguva=['Saare maakond','Koguva küla','',''],town=['Saare maakond','Kuressaare','','']
  const kinds=new Set();for(let k=0;k<60;k++){const t=house(rect(9+k%7,7+k%3),5.6,{labels:koguva,eaves:2.5,measured:true});kinds.add(t)}
  assert.deepEqual([...kinds].sort(),['eramu','talumaja'])
  assert.equal(house(rect(5,4),2.9,{labels:koguva,measured:true}),'kuur');assert.equal(house(rect(6,5),4.8,{labels:town,eaves:2.4,measured:true}),'kuur')
  assert.equal(house(rect(40,12),7,{labels:koguva,eaves:3,measured:true}),'kuur');assert.equal(house(rect(24,13),12,{labels:town,eaves:7,measured:true}),'kivimaja')
  assert.equal(house(rect(12,9),7,{labels:at('Kristiine linnaosa','Tondi asum'),eaves:4,measured:true}),'')
  assert.equal(house(rect(20,12),7,{labels:koguva,eaves:4,measured:true,kind:'church'}),'')
})
test('B2031 an outline from the building model loses its doubled corners and the points along straight walls',()=>{
  const l=[[0,0],[0,0],[5,0],[10,.01],[10,7],[0,7],[0,0],[0,0]],b=tidy({line:l,h:5,eaves:2.5})
  assert.deepEqual(b.line,[[0,0],[10,.01],[10,7],[0,7],[0,0]]);assert.equal(b.eaves,2.5)
  const steps={line:l,h:5,cover:[0,1,9],step:1};assert.equal(tidy(steps),steps)
  const bent=[[0,0],[5,0],[10,.4],[10,7],[0,7],[0,0]];assert.equal(tidy({line:bent,h:5}).line,bent)
})
