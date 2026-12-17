import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {layout,site,covers,rammed,harm,reach,ramSpeed} from '../public/fuel.js'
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
  assert.deepEqual(site([0,0,0,2],blocked),[0,0,0,2])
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
test('bundled stations carry coordinates, axes and island counts but no names',()=>{
  const data=JSON.parse(readFileSync(new URL('../server/fuel.json',import.meta.url)))
  assert.match(data.credit,/OpenStreetMap/)
  assert.ok(data.stations.length>50)
  for(const [lon,lat,deg,n] of data.stations)assert.ok(lon>24.5&&lon<25&&lat>59.3&&lat<59.6&&Math.abs(deg)<=90&&n>=2&&n<=4)
  assert.doesNotMatch(JSON.stringify(data.stations),/[A-Za-z]/)
})
