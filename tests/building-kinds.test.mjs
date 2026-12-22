// B1786, B1793: what a building is when it is no home, and the looks of a shop box and a school.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pickKind,kindIn,codeOf,decodeKind,isHome,KINDS,TRADES} from '../public/building-kind-rules.js'
import {classify,look,plan,seedOf,publicKind,TYPES} from '../public/housing-rules.js'
import {houses,withUse} from '../public/housing.js'
import {architecture,homeStyles,facades,boxFront,STRIPS} from '../public/facades.js'
import {signNames} from '../public/parody-names.js'
import {branded} from '../public/shop-sign-rules.js'
import {within} from '../public/roadway.js'
import {data} from '../server/geo.mjs'

const rect=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const kind=b=>pickKind(b).kind

test('B1793 the building comes first, then a place in its plan, then the area round it',()=>{
  assert.equal(kind({building:'university',m2:900}),'teach')
  assert.equal(kind({building:'yes',own:['amenity=library'],area:'amenity=university',m2:1995,h:23}),'teach')
  assert.equal(kind({building:'yes',area:'amenity=school',m2:600}),'teach')
  assert.equal(kind({building:'yes',area:'landuse=industrial',m2:600}),'works')
  assert.equal(kind({building:'yes',area:'landuse=residential',m2:600}),'')
  // A shed on a campus and its stadium are no teaching buildings.
  assert.equal(kind({building:'yes',area:'amenity=university',m2:60}),'')
  assert.equal(kind({building:'yes',own:['leisure=stadium'],area:'amenity=university',m2:9543}),'')
})
test('B1786 a big low shop is a shop box with its own trade',()=>{
  assert.deepEqual(pickKind({building:'retail',inside:['shop=kiosk','shop=doityourself'],m2:12048,levels:2}),{kind:'store',trade:'raud'})
  assert.equal(pickKind({building:'supermarket',m2:1500,h:7}).trade,'toit')
  assert.deepEqual(pickKind({building:'yes',own:['shop=furniture'],m2:2000,h:9}),{kind:'store',trade:'sisustus'})
  assert.equal(kind({building:'retail',m2:200,h:5}),'','a small shop keeps its shop front')
  assert.notEqual(kind({building:'retail',m2:3000,h:25}),'store','a tower is no box')
})
test('B1793 homes stay homes: dormitories and flats on a campus, flats with a shop or a nursery downstairs',()=>{
  for(const building of ['apartments','dormitory','house','residential'])
    assert.equal(kind({building,area:'amenity=university',inside:['shop=supermarket'],m2:1500,levels:5}),'',building)
  assert.equal(kind({building:'yes',inside:['shop=supermarket'],m2:1200,levels:9,h:28}),'')
  assert.equal(kind({building:'yes',inside:['amenity=kindergarten'],m2:900,levels:5,h:15}),'')
  assert.ok(isHome('dormitory')&&!isHome('university'))
  // At run time an address that says flats wins over the packed kind.
  const line=rect(60,12),facts={h:15,...plan(line),labels:['','Tallinn','Mustamäe linnaosa','Mustamäe asum']}
  assert.equal(classify({...facts,kind:'apartments',use:{kind:'teach'}}),'khrushchovka')
  assert.equal(classify({...facts,kind:'apartments',use:{kind:'office'}}),'khrushchovka')
})
test('B1793 the codes hold the kind and the trade',()=>{
  for(const k of KINDS.slice(1))for(const t of TRADES)assert.deepEqual(decodeKind(codeOf(k,t)),{kind:k,trade:t})
  const rows=[50,50,codeOf('store','raud'),150,50,codeOf('store','raud'),190,50,codeOf('works')]
  assert.deepEqual(kindIn(rows,300,0,[rect(30,10,300,0)],within),{kind:'store',trade:'raud'})
  // A house in two pieces is asked with both.
  assert.equal(kindIn(rows,300,0,[rect(2,2,300,0),rect(4,10,317,0)],within).kind,'works')
  assert.equal(kindIn(rows,300,0,[rect(30,10,0,0)],within),null)
  assert.equal(kindIn(undefined,0,0,[rect(9,9)],within),null)
})
test('B1793 the types: a school, a shop box, and what keeps the general look',()=>{
  const facts={h:18,...plan(rect(60,15)),labels:['','Tallinn','Mustamäe linnaosa','Mustamäe asum']},teach={kind:'teach'}
  assert.equal(classify({...facts,kind:'university',use:teach}),'teach')
  assert.equal(classify({...facts,kind:'yes',use:teach}),'teach')
  assert.equal(classify({...facts,kind:'school',use:teach,year:1908}),'')
  assert.equal(classify({...facts,kind:'school',use:teach,material:'wood'}),'')
  assert.equal(classify({...facts,kind:'school',use:teach,eaves:9}),'')
  assert.equal(classify({...facts,h:9,eaves:7.5,kind:'retail',use:{kind:'store'}}),'bigshop')
  assert.equal(classify({...facts,h:25,kind:'retail',use:{kind:'store'}}),'')
  const villa={h:8,...plan(rect(12,10)),labels:['','Tartu','','Supilinna asum']}
  assert.equal(classify({...villa,use:teach}),'woodhouse');assert.equal(classify({...villa,kind:'kindergarten',use:teach}),'teach')
  // The softer kinds take only the flats' looks off.
  assert.equal(classify({...facts,h:15,length:60,width:12}),'khrushchovka')
  assert.equal(classify({...facts,h:15,length:60,width:12,kind:'yes',use:{kind:'office'}}),'')
  assert.equal(classify({...facts,h:18,year:2015,kind:'yes',use:{kind:'office'}}),'newbuild')
})
test('B1793 the general look: no balconies or flower boxes on a public building, homes as before',()=>{
  let homes=0
  for(let k=0;k<200;k++)for(const h of [6,12,19,34]){
    const line=rect(30,15,5000+k*7.3,k*11.9),row=(tag,use)=>[0,0,'','',tag,'',...use?[use]:[]]
    for(const tag of ['university','retail','commercial','industrial','garages','civic'])assert.ok(!homeStyles.has(architecture(line,h,row(tag)).style),tag)
    for(const u of ['office','works','teach'])assert.ok(!homeStyles.has(architecture(line,h,row('yes',{kind:u})).style),u)
    for(const tag of ['apartments','house','hotel','dormitory'])assert.deepEqual(architecture(line,h,row(tag,{kind:'works'})),architecture(line,h,row(tag)),tag)
    if(homeStyles.has(architecture(line,h,row('apartments')).style))homes++
  }
  assert.ok(homes>50)
  assert.ok(publicKind('yes',{kind:'works'})&&publicKind('school')&&!publicKind('yes')&&!publicKind('apartments',{kind:'works'}))
})
// The faces of one house: its geometry's triangles, top and lowest point.
function draw(line,h,house){
  const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const f=facades();f.add(line,0,h,undefined,[],undefined,undefined,house)
  let geo
  f.finish({add:m=>{geo=m.geometry}})
  const p=geo.attributes.position;let top=-Infinity
  for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(p.getY(i)));top=Math.max(top,p.getY(i))}
  return {tris:geo.index.count/3,top}
}
test('B1786 a shop box is one storey of cladding with a glass front, cheaper than a block of its size',()=>{
  const line=rect(80,60),typed=(type,more)=>({...look(type,seedOf(line[0])),...plan(line),...more})
  const box=draw(line,9,typed('bigshop',{trade:'raud'})),block=draw(line,9,typed('khrushchovka')),school=draw(rect(60,12),15,typed('teach')),flats=draw(rect(60,12),15,typed('khrushchovka',plan(rect(60,12))))
  assert.ok(box.tris<block.tris&&school.tris<flats.tris,[box.tris,block.tris,school.tris,flats.tris].join())
  assert.ok(Math.abs(box.top-9-TYPES.bigshop.parapet)<.2)
  for(const bays of [3,5,9,24]){const g=boxFront(bays,bays*3.3,8);assert.ok(g.from>=0&&g.to<=bays&&g.high<=4.2)}
  assert.equal(STRIPS,29)
})
test('B1786 every trade has a made-up name for its sign',()=>{
  for(const t of TRADES){assert.ok(signNames[t]?.length,t);for(const n of signNames[t])assert.ok(!branded(n),n)}
})
test('B1786, B1793 the tiles carry the kinds: the Tondi stores and the campus in Mustamäe',async()=>{
  const at=async(i,j,address,test)=>{
    const tile=await data('tile',i,j),t={x:i*300,z:j*300,areas:tile.areas,housing:tile.housing,kinds:tile.kinds,sources:{}}
    assert.ok(tile.kinds?.length&&tile.kinds.length%3===0)
    const b=tile.blocks.find(test),row=withUse(t,address,[b.line])
    return houses(t)(b,row)
  }
  const store=await at(-4,14,[0,0,'','','retail',''],b=>b.line.some(([x,z])=>Math.hypot(x+1258,z-4079)<3))
  assert.equal(store?.type,'bigshop');assert.equal(store.eaves,undefined)
  // The DIY store next to it is missing in the archives: its measured plan comes from LoD2, in the tile of its corner.
  const next=await data('tile',-3,14)
  assert.deepEqual(kindIn(next.kinds,-900,4200,[rect(174,135,-1203,4081)],within),{kind:'store',trade:'raud'})
  const campus=await data('tile',-12,16)
  assert.ok(campus.kinds.filter((c,k)=>k%3===2&&decodeKind(c).kind==='teach').length>30)
})
