import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {layout,site,covers,rammed,harm,reach,ramSpeed,station,show,overlaps,islandOf,bit as fuelBits,chainOf as chainOfLook} from '../public/fuel.js'
import {T,batch} from '../public/art.js'
import {SIGN,ROOM,LAMP,litAt,emitted,encode,decode,underRoof} from '../public/lit-rules.js'
import {daylightAt} from '../public/clock.js'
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

// B1542: the lit station. Layout rules for every bundled station, the move off a mapped shop, the batched islands.
test('every bundled station keeps its kiosk off the pump islands and its pumps under the canopy',async()=>{
  const {fuelStations}=await import('../server/geo.mjs')
  for(const raw of fuelStations){
    const row=site(raw,[]),{pumps,shop,width,depth}=layout(...row),[x,z,a]=row,c=Math.cos(a),s=Math.sin(a)
    if(shop)for(const q of pumps)assert.ok(!overlaps(shop,islandOf(q)),raw.slice(0,2).join(','))
    for(const q of pumps){
      // The pump, which is where the wash prompt and the blast start, stands under the roof that keeps the rain off.
      const dx=q.x-x,dz=q.z-z
      assert.ok(Math.abs(dx*c-dz*s)<width/2&&Math.abs(dx*s+dz*c)<depth/2,raw.slice(0,2).join(','))
      assert.ok(covers(row,q.x,q.z))
    }
  }
})
test('a forecourt on a mapped shop moves out in front of it, away from a street, or the shop is left out',()=>{
  const row=[0,0,0,3,false,{chain:'kolmnurk',flags:0,shop:{x:0,z:0,a:0,l:20,w:8}}]
  assert.ok(layout(...row).pumps.some(q=>overlaps(layout(...row).shop,islandOf(q))))
  const free=site(row,[]),moved=layout(...free)
  assert.ok(Math.abs(free[0])<1e-9&&free[1]>8&&!moved.pumps.some(q=>overlaps(moved.shop,islandOf(q))))
  // The glass front turns to the pumps, and the old place stays clear of mapped canopies and kiosks.
  assert.ok(Math.abs(Math.cos(moved.shop.a)-1)<1e-9&&covers(free,0,0)&&covers(free,0,free[1]))
  const street=z=>({line:[[-60,z],[60,z]],width:7,kind:'primary'})
  assert.ok(site(row,[street(free[1])])[1]<-8)
  const none=site(row,[street(free[1]),street(-free[1])])
  assert.equal(layout(...none).shop,null);assert.ok(covers(none,8,3))
  // A shop clear of the islands keeps its station where it is.
  const apart=[0,0,0,2,false,{flags:0,shop:{x:0,z:-14,a:0,l:12,w:8}}]
  assert.equal(site(apart,[]),apart)
})
test('the islands are batched with the tile, a burnt one takes its instances out, and lit parts glow by kind',()=>{
  const ctx=new Proxy({},{get:()=>()=>{},set:()=>true})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try{
    const look={chain:'kolmnurk',flags:fuelBits.allDay,canopy:[20,12],shop:{x:0,z:-16,a:0,l:14,w:8}}
    const t={height:()=>0,g:new T.Group(),dynamic:new T.Group(),solids:[],pumps:[],covers:[],forecourts:[]}
    station(t,[0,0,0,4,false,look],(...a)=>({a}),new Map([[layout(0,0,0,4,false,look).pumps[1].id,50]]),10)
    // One island burnt before the build waits unbatched in the dynamic group, the others go into the tile.
    assert.equal(t.pumps.length,4);assert.equal(t.pumps.filter(q=>q.burnt.visible).length,1)
    batch(t.g,100)
    const [fresh,burnt]=[t.pumps[0],t.pumps[1]]
    assert.ok(fresh.parts.length>10&&!burnt.parts.length)
    // The only meshes left to draw one by one are the signs and the burnt island.
    const single=[];t.g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.own)single.push(o)})
    assert.equal(single.length,0)
    const m=new T.Matrix4(),{mesh,i}=fresh.parts[0]
    show(fresh,true);mesh.getMatrixAt(i,m);assert.equal(m.elements[0],0)
    show(fresh,false);mesh.getMatrixAt(i,m);assert.notEqual(m.elements[0],0)
    // The lit boxes share one mesh whose colours carry their kind: fascias, downlights and the warm glass.
    const kinds=new Set(),color=new T.Color()
    t.g.traverse(o=>{if(o.isInstancedMesh&&o.material.customProgramCacheKey()==='b1542')for(let k=0;k<o.count;k++){o.getColorAt(k,color);kinds.add(decode(color.toArray()).kind)}})
    assert.deepEqual([...kinds].sort(),[SIGN,ROOM,LAMP].sort())
    // A pool of light on the forecourt and one at the shop's glass front.
    assert.equal(t.forecourts.length,2);assert.ok(t.forecourts[0].roof&&t.forecourts[0].l>20)
  }finally{delete globalThis.document}
})
test('the station lights come on with the street lamps and glow by kind only after dark',()=>{
  for(const m of [480,780,1100,1200])assert.equal(litAt(m),0,m)
  for(const m of [1260,1380,0,200])assert.equal(litAt(m),1,m)
  assert.ok(daylightAt(1260)>0&&litAt(1260)===1) // 21:00: the dusk sky, the lights already on
  assert.deepEqual(emitted(SIGN,[1,0,0],0),[0,0,0])
  // The glass gives the shop's warm light whatever its own colour; a downlight is brighter than a fascia.
  assert.deepEqual(emitted(ROOM,[.3,.5,.6],1),emitted(ROOM,[1,1,1],1))
  const [r,g,b]=emitted(ROOM,[.3,.5,.6],1);assert.ok(r>g&&g>b)
  assert.ok(emitted(LAMP,[1,1,1],1)[0]>emitted(SIGN,[1,1,1],1)[0])
  for(const kind of [SIGN,ROOM,LAMP])for(const rgb of [[0,0,0],[1,1,1],[.5,.25,.75]])assert.deepEqual(decode(encode(kind,rgb)),{kind,rgb})
  assert.ok(underRoof(3,-2,10,6)&&!underRoof(6,0,10,6))
})
