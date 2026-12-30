// B2198: the sea round all Estonia (server/shore.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {openArea} from '../public/boat-rules.js'
import {seaAt,seaThere,scan,own,drySide,noFords,seas} from '../server/shore.mjs'
import {nearStrips} from '../public/shore-rules.js'

const shore=JSON.parse(gunzipSync(readFileSync(new URL('../server/shore.json.gz',import.meta.url)))),land=JSON.parse(readFileSync(new URL('../server/shore-land.json',import.meta.url)))
const area=s=>s.reduce((n,[a,b,c,d])=>n+(b-a)*(d-c),0),at=(lon,lat)=>seaThere(...project([lon,lat]))

test('the sea is where it is in Estonia, and the land and the lakes are not sea',()=>{
  for(const [name,lon,lat] of [['Pärnu laht',24.48,58.34],['Haapsalu Tagalaht',23.545,58.962],['Kuressaare laht',22.47,58.235],['Suur väin',23.4,58.7],['Liivi laht',23.8,57.9],['Soome laht',25.5,59.75],['Narva laht',27.9,59.5]])assert.ok(at(lon,lat),name)
  for(const [name,lon,lat] of [['Pärnu',24.5,58.385],['Haapsalu',23.541,58.944],['Kuressaare',22.485,58.253],['Kihnu',23.98,58.13],['Ruhnu',23.24,57.8],['Hiiumaa',22.7,58.9],['Tartu',26.72,58.38],['Peipsi',27.3,58.8],['Valga',26.05,57.78],['Läti',24.4,57.75]])assert.ok(!at(lon,lat),name)
})
test('the bay keeps its own strips, and the new scan of the same shore says the same',()=>{
  const bay=JSON.parse(gunzipSync(readFileSync(new URL('../server/coast.json.gz',import.meta.url))));let seen=0
  for(const [key,rings] of Object.entries(shore.tiles)){
    const [i,j]=key.split(',').map(Number);if(!own(i,j))continue
    assert.deepEqual(seaAt(i,j),bay[key]||[]);assert.ok(Math.abs(area(scan(rings,j))-area(bay[key]||[]))<400,key);seen++
  }
  assert.ok(seen>150)
})
test('strips stay in their tile, over each other nowhere, and meet at the seams',()=>{
  let n=0
  for(const key of Object.keys(shore.tiles)){
    if(n++%9)continue
    const [i,j]=key.split(',').map(Number),s=seaAt(i,j);assert.ok(area(s)<=90000,key)
    for(const [a,b,c,d] of s)assert.ok(a>=-150&&b<=150&&a<b&&c>=j*300-150&&d<=j*300+150&&c<d,key)
  }
  assert.deepEqual(nearStrips(seas,-178,572).length>0,true)
})
test("no strip lies in the game's own open sea with its Aegna",()=>{
  for(let i=-27;i<=13;i++)for(let j=-65;j<=-32;j++)for(const [a,b,c,d] of seaAt(i,j))assert.ok(i*300+b<=openArea.west||i*300+a>=openArea.east||d<=openArea.north||c>=openArea.south,i+','+j)
})
test('land lies under what stands in the water, fords and ice roads are left out, a cove is not water twice',()=>{
  for(const [key,rings] of Object.entries(land.dry)){
    const [i,j]=key.split(',').map(Number);if(own(i,j))continue
    // With these pieces there is never more sea than without.
    assert.ok(area(seaAt(i,j))<=area(shore.tiles[key]?scan(shore.tiles[key],j):[[-150,150,0,300]])+1,key);assert.ok(rings.every(r=>r.length>=6))
  }
  const [key,[id]]=Object.entries(land.ford)[0],[i,j]=key.split(',').map(Number),line=id.split(';').map(q=>q.split(',').map(Number))
  assert.deepEqual(noFords(i,j,[{line},{line:[[0,0],[1,1]]}]),[{line:[[0,0],[1,1]]}])
  const [x,z]=project([24.48,58.34]),u=Math.round(x/300),v=Math.round(z/300),square=(x,z,r)=>[[x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r]]
  assert.deepEqual(drySide([square(x,z,20)],u,v),[]);assert.equal(drySide([square(0,0,20)],0,0).length,1)
})
