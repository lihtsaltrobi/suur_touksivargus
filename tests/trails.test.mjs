// B1812: cross-country and fitness trails from OpenStreetMap (tools/fetch-trails.mjs, public/trails.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {pack,simplify} from '../tools/fetch-trails.mjs'
import {trails,heads,onTrail,nearestHead,near,km} from '../public/trails.js'

const way=(id,tags,points)=>({type:'way',id,tags,geometry:points.map(([lon,lat])=>({lon,lat}))})
const line=(lon,lat,n,step=.0005)=>Array.from({length:n},(_,i)=>[lon+i*step,lat])

test('the packer names pieces by their route, joins touching pieces into one network and drops stubs',()=>{
  const json={elements:[
    {type:'relation',id:1,tags:{route:'piste',name:'Pirita terviserajad',lit:'yes'},members:[{type:'way',ref:10}]},
    way(10,{'piste:type':'nordic',name:'5 km'},line(24.8,59.46,12)),
    way(11,{'piste:type':'nordic'},line(24.8+11*.0005,59.46,10)), // starts where 10 ends: the same network
    way(12,{highway:'path',name:'Kadrina terviserada'},line(26.1,59.33,3,.00005)), // 6 m: too short
    way(13,{'piste:type':'nordic'},line(25.5,58.4,4,.0005)) // 85 m alone: a stub, no trailhead
  ]}
  const {trails,heads}=pack(json)
  assert.deepEqual(trails.map(t=>t.name),['Pirita terviserajad','Terviserada','Terviserada'])
  assert.equal(trails[0].lit,true)
  assert.equal(heads.length,1)
  assert.equal(heads[0].name,'Pirita terviserajad');assert.equal(heads[0].lit,true)
  assert.ok(heads[0].km>.5&&heads[0].km<.7)
  // A straight line keeps only its ends.
  assert.equal(simplify(line(24,59,20)).length,2)
})

test('the packed trails: real networks across Estonia, the test underfoot and the nearest trailhead',()=>{
  assert.ok(trails.length>300&&heads.length>50)
  assert.ok(heads.some(h=>/Pirita/.test(h.name)&&h.lit))
  const t=trails.find(t=>t.line.length>3),[x,z]=t.line[1]
  assert.ok(near(x,z).includes(t))
  assert.equal(onTrail(x,z),true)
  assert.equal(onTrail(x+40,z+40)&&near(x+40,z+40).every(q=>q!==t),false)
  const h=heads[0]
  assert.equal(nearestHead(h.x+2,h.z+1),h);assert.equal(nearestHead(h.x+50,h.z),null)
  assert.equal(km({km:5.3}),'5,3 km')
})
