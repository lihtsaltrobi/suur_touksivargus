import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {layout,site,covers,rammed,harm,reach,ramSpeed,station,bit as fuelBits,chainOf as chainOfLook} from '../public/fuel.js'
import {T} from '../public/art.js'
import {fuelChains} from '../public/parody-names.js'
import {chainOf,flagsOf,bit,rect,inPolygon} from '../tools/pack-fuel.mjs'
import {crimes,escalate} from '../public/chase.js'
import {boomLevel} from '../public/sound.js'

test('a station lines up two to four pump islands under its canopy',()=>{
  for(const [islands,n] of [[1,2],[3,3],[9,4]])assert.equal(layout(0,0,0,islands).pumps.length,n)
  const {pumps,shop}=layout(100,50,Math.PI/2,2)
  // Turned a quarter, the row of islands runs north-south and the shop sits to the west.
  assert.ok(Math.abs(pumps[0].x-100)<1e-9&&Math.abs(pumps[0].z-pumps[1].z)>4)
  assert.ok(shop.x<95&&Math.abs(shop.z-50)<1e-9)
  assert.notEqual(pumps[0].id,pumps[1].id)
})
test('the forecourt and shop plot replace mapped canopies, not the neighbours',()=>{
  const row=[0,0,.4,3]
  assert.ok(covers(row,0,0)&&covers(row,...Object.values(layout(...row).shop)))
  assert.ok(!covers(row,30,0)&&!covers(row,0,25))
})
test('Järvekalda shop clears Paldiski mnt without moving pumps or blocking the service lane',async()=>{
  const {data}=await import('../server/geo.mjs')
  const {fuel,ways}=await data('tile',-21,12)
  const row=fuel.find(([x,z])=>Math.hypot(x+6436,z-3542)<2)
  const before=layout(...row),placed=site(row,ways),after=layout(...placed)
  assert.ok(after.shop.z>row[1]&&before.shop.z<row[1])
  assert.deepEqual(after.pumps,before.pumps)
  assert.deepEqual(after.pylon,before.pylon)
  assert.ok(covers(placed,after.shop.x,after.shop.z)&&!covers(placed,before.shop.x,before.shop.z))
  assert.equal(site(row,[]),row)
  const blocked=[-10,10].map(z=>({line:[[-20,z],[20,z]],width:7}))
  // B1547: a street on both sides leaves the shop out instead of putting it on the road.
  const both=site([0,0,0,2],blocked)
  assert.equal(layout(...both).shop,null)
  assert.deepEqual(layout(...both).pumps,layout(0,0,0,2).pumps)
  // A mapped shop on a carriageway is left out too; one beside it stays.
  const mapped=(z)=>[0,0,0,2,false,{shop:{x:0,z,a:0,l:12,w:8}}]
  assert.equal(layout(...site(mapped(10),blocked)).shop,null)
  assert.ok(layout(...site(mapped(-25),blocked)).shop)
})
test('only a fast vehicle hitting a fresh island sets it off',()=>{
  const pumps=layout(0,0,0,2).pumps,[left]=pumps
  const car={ride:'Car',x:left.x,z:left.z+4.4}
  assert.equal(rammed(car,pumps,ramSpeed+1),left)
  assert.equal(rammed(car,pumps,ramSpeed-1),null)
  assert.equal(rammed({...car,ride:''},pumps,20),null)
  assert.equal(rammed({...car,z:20},pumps,20),null)
  assert.equal(rammed(car,pumps,20,new Map([[left.id,100]]),50),null)
  assert.equal(rammed(car,pumps,20,new Map([[left.id,100]]),101),left)
})
test('the blast hurts most up close and no one beyond its reach',()=>{
  assert.ok(harm(0)>harm(4)&&harm(4)>harm(7.9)&&harm(7.9)>0)
  assert.equal(harm(reach),0);assert.equal(harm(NaN),0)
  assert.ok(boomLevel(5)>boomLevel(100)&&boomLevel(300)===0)
  assert.equal(escalate(0,crimes.arson,''),10)
})
test('bundled stations carry coordinates, axes, outlines and made-up chain keys but no names',()=>{
  const data=JSON.parse(readFileSync(new URL('../server/fuel.json',import.meta.url)))
  assert.match(data.credit,/OpenStreetMap/)
  assert.ok(data.stations.length>100)
  for(const [lon,lat,deg,n,chain,flags,canopy,shop] of data.stations){
    assert.ok(lon>21.6&&lon<28.25&&lat>57.5&&lat<59.75&&Math.abs(deg)<=90&&n>=1&&n<=6&&flags>=0&&flags<128)
    assert.ok(chain in fuelChains,chain)
    if(canopy)assert.ok(canopy[0]>=canopy[1]&&canopy[1]>2&&canopy[0]<80)
    if(shop)assert.ok(Math.hypot(shop[0],shop[1])<80&&shop[2]>=shop[3]&&shop[3]>1)
  }
  // Most forecourts have a mapped canopy and shop, and most stations belong to a chain.
  assert.ok(data.stations.filter(s=>s[6]).length>60&&data.stations.filter(s=>s[7]).length>60&&data.stations.filter(s=>s[4]).length>100)
})
// B1405: the real chain names stay in tools/pack-fuel.mjs.
const real=/neste|circle\s?k|alexela|olerex|krooning|terminal|jetoil|premium\s?7|elenger|eesti gaas/i
test('real brands map to made-up chains and never reach the client',async()=>{
  for(const [tags,key] of [[{brand:'Neste'},'nastik'],[{brand:'Circle K'},'kolmnurk'],[{name:'Kristiine Circle K tankla'},'kolmnurk'],
    [{brand:'Alexela Oil',name:'LPG'},'alekseela'],[{brand:'Olerex'},'olirex'],[{name:'Olerex Kivila tankla',operator:'Olerex'},'olirex'],
    [{brand:'Krooning'},'troonik'],[{brand:'Terminal Oil'},'termos'],[{brand:'Jetoil'},'lennuoli'],[{brand:'Premium 7'},'preemia'],
    [{brand:'Elenger'},'gaasikoll'],[{name:'Paljassaare Tankla'},''],[{},'']])assert.equal(chainOf(tags),key)
  for(const {name} of Object.values(fuelChains))assert.doesNotMatch(name,real)
  assert.doesNotMatch(readFileSync(new URL('../server/fuel.json',import.meta.url),'utf8').replace(/"(source|credit|area|note)":"[^"]*"/g,''),real)
  const {fuelStations}=await import('../server/geo.mjs')
  assert.doesNotMatch(JSON.stringify(fuelStations),real)
  // B1379: every text a station paints (fascia, pylon, shop, wash, badges, the unstaffed pillar) for every
  // chain and an unknown one, read from the canvas calls rather than from fuel.js's source.
  const drawn=[],ctx=new Proxy({},{get:(o,k)=>k==='fillText'?t=>drawn.push(t):()=>{},set:()=>true})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{
    const [x,z,a,n,f,look]=fuelStations.find(r=>r[5]?.shop&&r[5]?.canopy)
    for(const chain of [...Object.keys(fuelChains),'tundmatu'])for(const [shop,flags] of [[look.shop,127^fuelBits.noShop],[undefined,127]]){
      const t={height:()=>0,g:new T.Group(),dynamic:new T.Group(),solids:[],pumps:[]}
      station(t,[x,z,a,n,f,{...look,chain,flags,shop,canopy:[look.canopy[0],12]}],()=>({}),new Map(),0)
    }
  }finally{delete globalThis.document}
  for(const name of ['VEOKID','AUTOMAAT','AUTOPESU','24/7',chainOfLook({chain:''}).name])assert.ok(drawn.includes(name),name)
  for(const text of drawn)assert.doesNotMatch(text,real)
})
test('flags read the OSM tags, and an automaat has no shop',()=>{
  const f=flagsOf({compressed_air:'yes',car_wash:'no','fuel:lpg':'yes',opening_hours:'24/7',name:'X automaat'})
  assert.equal(f,bit.air|bit.lpg|bit.allDay|bit.noShop)
  assert.equal(flagsOf({opening_hours:'Mo-Su 07:00-23:00'},[{tags:{amenity:'car_wash'}}]),bit.wash)
  assert.deepEqual(bit,fuelBits)
})
test('a canopy outline gives the station its size, angle and islands; the shop front faces the pumps',()=>{
  // A 20 x 10 m roof turned 30 degrees.
  const c=Math.cos(Math.PI/6),s=Math.sin(Math.PI/6),ring=[[-10,-5],[10,-5],[10,5],[-10,5],[-10,-5]].map(([u,v])=>[100+u*c-v*s,50+u*s+v*c])
  const r=rect(ring)
  assert.ok(Math.abs(r.x-100)<1e-6&&Math.abs(r.z-50)<1e-6&&Math.abs(r.L-20)<1e-6&&Math.abs(r.W-10)<1e-6&&Math.abs(r.deg-30)<1e-6)
  assert.ok(inPolygon(ring,100,50)&&!inPolygon(ring,120,50))
  const look={chain:'nastik',flags:0,canopy:[20,10],shop:{x:0,z:-20,a:0,l:14,w:8}}
  const {pumps,width,depth,shop,pylon}=layout(0,0,0,4,0,look)
  assert.equal(width,20);assert.equal(depth,10);assert.equal(pumps.length,4)
  for(const q of pumps)assert.ok(Math.abs(q.x)<width/2)
  // The long side faces the canopy at +z, so it is the front; a shop end-on to the pumps shows its short side.
  assert.ok(Math.abs(shop.l-14)<1e-9&&Math.abs(Math.cos(shop.a)-1)<1e-9)
  const turned=layout(0,0,0,4,0,{...look,shop:{...look.shop,a:Math.PI/2}}).shop
  assert.ok(Math.abs(turned.l-8)<1e-9&&Math.abs(Math.cos(turned.a)-1)<1e-9)
  assert.ok(covers([0,0,0,4,0,look],0,-20)&&covers([0,0,0,4,0,look],9,4)&&!covers([0,0,0,4,0,look],0,-35))
  assert.ok(pylon.x>width/2)
  assert.equal(site([0,0,0,4,0,look],[{line:[[-20,-20],[20,-20]],width:7}])[4],0)
  assert.equal(layout(0,0,0,2,0,{flags:fuelBits.noShop}).shop,null)
  assert.equal(chainOfLook({chain:'nope'}).name,'TANKLA')
})
