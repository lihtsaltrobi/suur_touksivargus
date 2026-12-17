import test from 'node:test'
import assert from 'node:assert/strict'
import {houses,houseOf,square,paths,benches,lamps,trees,replaced,owner,onSquare} from '../public/jogeva-rules.js'
import {within} from '../public/busstation-rules.js'
import {stops} from '../public/rail.js'
import {storeys} from '../public/storeys.js'
import {stationHouse,heightFixes} from '../tools/stations.mjs'
import {data,fixHeights,inverse} from '../server/geo.mjs'

const stop=stops.find(s=>s.name==='Jõgeva')
const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]

test('B1431: the station house, the supermarket and the centre stand on their OSM outlines by the stop',()=>{
  const d=id=>Math.hypot(houseOf(id).middle[0]-stop.x,houseOf(id).middle[1]-stop.z)
  assert.ok(d('jaam')<70&&d('pood')<150&&d('kultuur')<200&&d('hall')<280&&d('vald')<280)
  // Each sign hangs outside its house on the wall towards its point, the chain under its made-up name only.
  for(const h of houses)for(const s of h.signs){
    assert.ok(!within(h.line,s.x+s.nx,s.z+s.nz)&&within(h.line,s.x-s.nx,s.z-s.nz),h.id)
    assert.ok((s.to[0]-s.x)*s.nx+(s.to[1]-s.z)*s.nz>0,h.id)
    assert.ok(s.w<=s.len-1)
  }
  assert.equal(houseOf('pood').name,'Pelver')
  assert.ok(houses.every(h=>h.signs.every(s=>!/selver/i.test(s.text))))
  assert.deepEqual(houseOf('kultuur').signs[0].text,'JÕGEVA KULTUURIKESKUS')
  // The station's board faces the tracks, west of the house.
  assert.ok(houseOf('jaam').signs[0].nx<-.8)
})
test('B1431: the generic blocks on these lots give way, the neighbours stay',()=>{
  for(const h of houses)assert.ok(replaced(h.line),h.id)
  // Jõgeva Kaubanduskeskus, built onto the supermarket's west wall, and Aia 2 across Kesk stay generic.
  assert.ok(!replaced([[97098.9,74593.6],[97074,74602.3],[97082.5,74625.1],[97097.1,74653.1],[97117,74644.8],[97098.9,74593.6]]))
  assert.ok(!replaced(box(97165,74712,8)))
  assert.ok(!replaced(box(0,0,6)))
})
test('B1431: the square: benches, lamps and trees on it, the paths kept clear, its tile draws it',()=>{
  for(const [x,z] of [...benches,...lamps,...trees])assert.ok(onSquare(x,z),x+','+z)
  assert.ok(benches.length>=4&&lamps.length>=4&&trees.length>=4)
  const gap=(line,x,z)=>Math.min(...line.slice(1).map(([u,v],k)=>{const [a,b]=line[k],dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));return Math.hypot(a+f*dx-x,b+f*dz-z)}))
  for(const [x,z] of [...benches,...lamps])assert.ok(gap(paths[0],x,z)>1.5||gap(paths[1],x,z)>1.5)
  for(const [x,z] of trees)assert.ok(paths.every(p=>gap(p,x,z)>4))
  // Between Kaubahall, the cultural centre and the municipal building, walkable from the platform.
  const [x,z]=[square.reduce((s,p)=>s+p[0],0)/square.length,square.reduce((s,p)=>s+p[1],0)/square.length]
  assert.ok(x>houseOf('hall').middle[0]&&z>houseOf('kultuur').middle[1]&&z<houseOf('vald').middle[1])
  assert.ok(Math.hypot(x-stop.x,z-stop.z)<200)
  assert.deepEqual(owner([97091,74805]),[97200,74700])
})
test('B1431: a shed is not 25 m tall because OSM says height=25 for one storey',()=>{
  assert.equal(storeys({building:'shed',height:'25','building:levels':'1'}),3.2)
  assert.equal(storeys({building:'greenhouse'}),3)
  assert.equal(storeys({building:'retail',height:'11','building:levels':'1'}),11)
  assert.equal(storeys({building:'yes','building:levels':'5'}),16)
  assert.equal(storeys({building:'garage',height:'2.6'}),2.6)
  // The pack finds the bundled block by its corners and the server sets its height.
  const shed=[[97121.6,74653.6],[97128.5,74650.9],[97129.6,74653.6],[97122.5,74656.3],[97121.6,74653.6]]
  const ll=([x,z])=>{const [lon,lat]=inverse(x,z);return {lon,lat}}
  const fixes=heightFixes([{line:shed,h:25},{line:box(0,0,5),h:25}],[{line:shed,tags:{building:'shed',height:'25','building:levels':'1'}}],{x:97234,z:74698})
  assert.deepEqual(fixes.map(f=>f[2]),[3.2])
  assert.deepEqual(fixHeights([{line:shed,h:25},{line:box(0,0,5),h:25}],fixes).map(b=>b.h),[3.2,25])
  // An old station house that only keeps its name in old_addr:housename is the station house.
  const json={elements:[{type:'way',id:211545275,tags:{building:'commercial','old_addr:housename':'Jõgeva raudteejaam'},geometry:houseOf('jaam').line.map(ll)}]}
  assert.equal(stationHouse(json,stop)?.id,'way/211545275')
})
test('B1431: the shipped Jõgeva tile has no 25 m shed and knows its station house',async()=>{
  const t=await data('tile',324,249)
  assert.ok(t.station.house&&replaced(t.station.house.line))
  const tall=t.blocks.filter(b=>b.h>=20)
  assert.deepEqual(tall,[])
})
