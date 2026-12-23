import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {SHOP_KINDS,kindOf,shopsOf,shopsIn,shopDoors,frontsOn} from '../public/shop-place-rules.js'
import {KINDS,kindOfPlace,planWall} from '../public/shop-sign-rules.js'
import {architecture} from '../public/facades.js'
import {within} from '../public/roadway.js'

const box=[[0,0],[40,0],[40,12],[0,12],[0,0]]
const walls=[0,1,2,3].map(i=>({i,a:box[i],b:box[i+1]}))

test('B1902: OSM shops become the kinds the signs know; a garage or an empty shop has no front',()=>{
  for(const k of SHOP_KINDS.slice(1))assert.ok(KINDS.includes(k),k)
  assert.equal(kindOf(['shop=supermarket']),'toit');assert.equal(kindOf(['amenity=pharmacy','shop=chemist']),'apteek')
  assert.equal(kindOf(['shop=bakery','amenity=cafe']),'pagar');assert.equal(kindOf(['amenity=bank']),'')
  for(const t of ['shop=car_repair','shop=gas','craft=hvac','shop=storage_rental'])assert.equal(kindOf([t]),null,t)
})

test('B1902: a house has a shop front only with a shop of the map in it or at its wall, whatever its number',()=>{
  const shops=[{x:10,z:4,sign:'kohvik'},{x:30,z:-2,sign:'toit'},{x:30,z:-9,sign:'toit'}]
  assert.deepEqual(shopsIn(shops,[box],within),shops.slice(0,2))
  assert.equal(shopsIn([],[box],within).length,0)
  // Till now every fifth untagged house over 8 m had one.
  for(let i=0;i<200;i++)assert.equal(architecture(box.map(([x,z])=>[x+i*7.3,z+i*3.1]),12,null).shop,false)
  assert.equal(architecture(box,12,[0,0,'','','commercial','']).shop,false)
  assert.equal(architecture(box,12,[0,0,'','','retail','']).shop,true)
  assert.equal(architecture(box,12,[0,0,'','','','',{kind:'',shops:[shops[0]]}]).shop,true)
  assert.equal(architecture(box,12,[0,0,'','','','',{kind:'teach',shops:[shops[0]]}]).shop,false)
})

test('B1902: the front stands on the nearest wall, one by the street first, and takes three bays of it',()=>{
  const at=[{x:20,z:5.5,sign:'kohvik'}]
  assert.equal(shopDoors(at,walls,box,within)[0].i,0)
  assert.equal(shopDoors(at,walls,box,within,(x,z)=>z>6?2:40)[0].i,2)
  // Only walls that stand free, and not a shop of another piece of the house.
  assert.equal(shopDoors(at,walls.slice(1),box,within)[0].i,2)
  assert.deepEqual(shopDoors([{x:90,z:5,sign:''}],walls,box,within),[])
  assert.deepEqual(frontsOn(40,12,[20]),[{from:5,to:8}])
  assert.deepEqual(frontsOn(40,12,[1]),[{from:0,to:3}]);assert.deepEqual(frontsOn(40,12,[39.5]),[{from:9,to:12}])
  assert.deepEqual(frontsOn(40,12,[5,18]),[{from:0,to:7}]);assert.deepEqual(frontsOn(40,12,[1,39]),[{from:0,to:3},{from:9,to:12}])
  assert.deepEqual(frontsOn(12,4,[2]),[{from:0,to:4}]);assert.deepEqual(frontsOn(40,12,[]),[])
})

test('B1902: signs hang only over the shop bays, of the mapped kind and with a made-up name',()=>{
  const base={len:40,bays:12,rise:3.4,floors:3,flat:true,top:11,rects:[],seed:77,tags:[],places:[{u:20,kind:'apteek',mapped:true}]}
  const plan=planWall({...base,runs:[{from:5,to:8}]},t=>.6*t.length)
  assert.ok(plan.length>=1)
  for(const s of plan)assert.ok(s.board.u>5*40/12&&s.board.u<8*40/12,'at '+s.board.u)
  assert.ok(plan.some(s=>s.kind==='apteek'))
  assert.equal(kindOfPlace({x:0,z:0,sign:'toit'}),'toit');assert.equal(kindOfPlace({x:0,z:0,sign:''}),null)
})

test('B1902: the packed shops: Viru street is full of them, and each lies by its tile',()=>{
  const {source,tiles}=JSON.parse(gunzipSync(readFileSync(new URL('../server/shop-fronts.json.gz',import.meta.url))))
  assert.match(source,/OpenStreetMap/)
  assert.ok(shopsOf(tiles['0,0'],0,0).length+shopsOf(tiles['1,0'],300,0).length>40)
  for(const rows of Object.values(tiles))for(let k=0;k<rows.length;k+=3){
    assert.ok(Math.abs(rows[k])<=2110&&Math.abs(rows[k+1])<=2110);assert.ok(rows[k+2]>=0&&rows[k+2]<SHOP_KINDS.length)
  }
})
