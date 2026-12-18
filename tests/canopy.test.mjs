import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {crowns,roofHeight,heightFixes} from '../tools/canopy.mjs'
import {houseOf,alver,clears} from '../public/jogeva-rules.js'
import {data} from '../server/geo.mjs'

// A 5 m grid from rows of heights.
const grid=rows=>({w:rows[0].length,h:rows.length,at:(c,r)=>rows[r][c]})
const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]

test('B1549: a crown is one tree at its middle, sized by its height, never on a house',()=>{
  const g=grid([[0,0,0,0,0],[0,6,9,0,0],[0,6,12,0,0],[0,0,0,0,0]])
  const t=crowns(g,0,0,[])
  assert.equal(t.length,1)
  // Pulled from the tallest cell (10,10) towards the 9 and 6 m neighbours, 12 m tall: size 2.
  assert.ok(t[0][0]<10&&t[0][0]>7&&t[0][1]<10&&t[0][1]>7,String(t[0]))
  assert.equal(t[0][2],2)
  assert.deepEqual(crowns(g,0,0,[box(10,10,4)]),[])
  // Low hedges and masts are no trees.
  assert.deepEqual(crowns(grid([[3,40]]),0,0,[]),[])
})
test('B1549: a wood is filled with trees a spacing apart, not one per patch',()=>{
  const g=grid(Array.from({length:8},()=>Array(8).fill(10)))
  const t=crowns(g,0,0,[])
  assert.ok(t.length>=12,t.length)
  for(const [x,z] of t)for(const [u,v] of t)if(x!==u||z!==v)assert.ok(Math.hypot(x-u,z-v)>=6.5)
})
test('B1549: a house is as tall as the surface model over it, fixed where OSM is off',()=>{
  const g=grid(Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>r>0&&r<5&&c>0&&c<5?11:0)))
  const line=[[3,3],[22,3],[22,22],[3,22],[3,3]]
  assert.equal(roofHeight(g,0,0,line),11)
  assert.equal(roofHeight(g,0,0,box(100,100,5)),null)
  assert.deepEqual(heightFixes(g,0,0,[{line,h:17},{line,h:12}]),[[12.5,12.5,11]])
})
test('B1549: Jõgeva ships its measured trees: Betti Alveri park and the park by the police are wooded',async()=>{
  const c=JSON.parse(gunzipSync(readFileSync(new URL('../server/canopy.json.gz',import.meta.url))))
  assert.ok(c.towns['Jõgeva'].includes('324,249'))
  const t=await data('tile',324,249),u=await data('tile',324,250)
  const trees=[...t.details,...u.details].filter(d=>d[0]==='tree')
  const inside=(x0,z0,x1,z1)=>trees.filter(([,x,z])=>x>x0&&x<x1&&z>z0&&z<z1).length
  assert.ok(inside(97150,74730,97228,74805)>=20) // Betti Alveri park
  assert.ok(inside(97170,74820,97240,74880)>=15) // in front of the police building
  assert.ok(trees.some(d=>d[3]>1))
  // The memorial stands in the park, kept clear of trees; the municipal building is three storeys as measured.
  assert.ok(alver.x>97150&&alver.x<97228&&alver.z>74730&&alver.z<74805)
  assert.ok(clears.some(([x,z,r])=>Math.hypot(x-alver.x,z-alver.z)<1&&r>=3))
  assert.equal(houseOf('vald').top,11)
  assert.equal(houseOf('vald').storeys,3)
})
