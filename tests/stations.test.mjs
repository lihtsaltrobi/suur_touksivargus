import test from 'node:test'
import assert from 'node:assert/strict'
import {area,centroid,compare,poiKind,unmatched,rings,platformLength,stationHouse,stationPlaces} from '../tools/stations.mjs'
import {reach} from '../public/rail.js'
import {inverse} from '../public/projection.js'

const square=(x,z,s)=>[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]]
const ll=([x,z])=>{const [lon,lat]=inverse(x,z);return {lon,lat}}

test('footprint area and centroid',()=>{
  assert.equal(area(square(0,0,10)),100)
  assert.deepEqual(centroid(square(10,20,4)).map(Math.round),[12,22])
})

test('compare counts missing and phantom footprints inside the radius',()=>{
  const osm=[{line:square(0,0,10)},{line:square(50,0,10)},{line:square(900,0,10)}]
  const game=[{line:square(.5,.5,10)},{line:square(100,100,8)}]
  const c=compare(game,osm,{x:0,z:0},500)
  assert.equal(c.osm,2);assert.equal(c.game,2)
  assert.equal(c.missing,1);assert.equal(c.phantom,1)
  assert.equal(c.coverage,50);assert.equal(c.missingArea,100);assert.equal(c.phantomArea,64)
  // A footprint just over the circle still matches its counterpart just inside it.
  assert.equal(compare([{line:square(494,0,14)}],[{line:square(490,0,10)}],{x:0,z:0},500).missing,0)
})

test('POI kinds and matching against game places',()=>{
  assert.equal(poiKind({shop:'supermarket'}),'pood')
  assert.equal(poiKind({amenity:'place_of_worship'}),'kirik')
  assert.equal(poiKind({amenity:'cafe'}),'toitlustus')
  assert.equal(poiKind({shop:'vacant'}),null)
  assert.equal(poiKind({amenity:'parking'}),null)
  const pois=[{x:0,z:0,kind:'pood',name:'Selver'},{x:100,z:0,kind:'toitlustus',name:'Kohvik'}]
  assert.deepEqual(unmatched(pois,[{x:10,z:0,kind:'toitlustus',name:'SELVER'},{x:300,z:0,kind:'toitlustus'}]).map(q=>q.name),['Kohvik'])
})

test('multipolygon outer ways are chained into rings',()=>{
  const [a,b,c,d]=[[0,0],[20,0],[20,20],[0,20]].map(ll)
  const rel={type:'relation',members:[{type:'way',role:'outer',geometry:[a,b,c]},{type:'way',role:'outer',geometry:[a,d,c]},{type:'way',role:'inner',geometry:[a,b]}]}
  const [ring]=rings(rel)
  assert.equal(ring.length,5)
  assert.ok(Math.abs(area(ring)-400)<1)
})

test('platform length, station house and places from an Overpass answer',()=>{
  const stop={x:0,z:0,a:0}
  const json={elements:[
    {type:'way',id:1,tags:{railway:'platform'},geometry:[[-60,-2],[60,-2]].map(ll)},
    {type:'way',id:2,tags:{railway:'platform'},geometry:[[-200,40],[200,40]].map(ll)},
    {type:'way',id:3,tags:{building:'yes',name:'Vana jaam'},geometry:square(-10,10,12).map(ll)},
    {type:'way',id:4,tags:{building:'yes'},geometry:square(30,10,12).map(ll)},
    {type:'node',id:5,tags:{railway:'station',name:'X'},...ll([35,15])},
    {type:'node',id:6,tags:{shop:'supermarket',name:'Selver','addr:street':'Aia','addr:housenumber':'2'},...ll([40,40])},
    {type:'way',id:7,tags:{shop:'supermarket',name:'Selver'},center:ll([45,42])},
    {type:'node',id:8,tags:{amenity:'cafe'},...ll([0,60])},
    {type:'node',id:9,tags:{amenity:'library',name:'Raamatukogu'},...ll([0,90])}
  ]}
  assert.equal(platformLength(json,stop),120)
  assert.equal(stationHouse(json,stop).id,'way/4')
  json.elements.splice(4,1)
  assert.equal(stationHouse(json,stop).id,'way/3')
  const places=stationPlaces(json,[{x:2,z:90,kind:'raamatukogu',name:'Linna raamatukogu'}])
  assert.deepEqual(places.map(p=>[p.id,p.kind,p.address]),[[-25,'pood','Aia 2']])
  assert.equal(places[0].credit,'© OpenStreetMap contributors')
})

test('platform reach stops where the track bends away',()=>{
  const stop={x:0,z:0,a:0},tz=-3.6
  assert.equal(reach([[[-100,tz],[100,tz]]],stop,80),80)
  assert.equal(reach([[[-100,tz],[100,tz]]],stop,500),120)
  // The track turns 20 m east of the stop.
  const bent=reach([[[-100,tz],[20,tz],[60,tz+8]]],stop,100)
  assert.ok(bent>=44&&bent<=48,bent)
  assert.equal(reach([],stop,80),16)
})
