import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,surface,shape,bridges} from '../public/grades.js'
import {terrain,road,railHeight,datum} from '../public/streets.js'
import {gradeTiles,data} from '../server/geo.mjs'

// A flat tile far from the office at 8 m, a railway along x = 600 on a bed at 12.5 m with a
// bridge over z −20…20, and a road along z = 0 down at 6.3 m.
const grades=[
  {kind:'rail',width:20,blend:25,bridge:[[600,-20],[600,20]],line:[[600,-150,12.5],[600,150,12.5]]},
  {kind:'road',width:14,blend:20,line:[[450,0,6.3],[750,0,6.3]]}
]
const tile=(g=grades)=>({x:600,z:0,grid:Array(289).fill(8),grades:prepare(g,datum)})
const y=h=>h-datum,near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps

test('the road follows its measured surface under the rail bridge, the tracks stay on the bridge',()=>{
  const t=tile()
  assert.ok(near(road(t,600,0),y(6.3)),'road '+road(t,600,0))
  assert.ok(near(road(t,600,6),y(6.3)),'the road keeps its height across the corridor')
  assert.equal(road(t,600,20),null)
  assert.ok(near(road(t,600,11.49),terrain(t,600,11.49),.01),'the road meets the ground at the end of its shoulder')
  assert.ok(near(railHeight(t,600,0),y(12.5)),'the track bed spans the road')
  assert.ok(near(railHeight(t,600,-60),y(12.5)))
  assert.equal(railHeight(t,630,-60),null)
})

test('the ground is cut down to the road and raised under the rail bed',()=>{
  const t=tile()
  assert.ok(near(terrain(t,600,0),y(6.3)-.15),'cut just under the road below the bridge '+terrain(t,600,0))
  assert.ok(near(terrain(t,520,0),y(6.3)-.15),'cut along the road')
  assert.ok(near(terrain(t,600,-60),y(12.5)),'embankment')
  assert.ok(near(terrain(t,612.5,-59.375),y(12.5)-2.5,1e-5),'1:1 side slope 2.5 m past the bed edge')
  assert.ok(near(terrain(t,640,-60),y(8)),'beyond the slope the elevation model decides')
  // The cut stays level 4.5 m past the road corridor, then climbs 1:1 into the embankment.
  // (at ground mesh vertices, 3.125 m apart; between them the ground is the mesh's own triangles)
  assert.ok(near(terrain(t,600,9.375),y(6.3)-.15,1e-5),'cut shoulder '+terrain(t,600,9.375))
  assert.ok(near(terrain(t,600,15.625),y(6.3)-.15+4.125,1e-5),'cut slope '+terrain(t,600,15.625))
})

test('between mesh vertices the ground is the mesh triangle, so nothing laid on it sinks in',()=>{
  const t=tile(),s=300/96,[x,z]=[600+s*.3,11.5+s*.2] // a cell over the kink where the cut shoulder meets its slope
  const corner=(i,j)=>terrain(t,600+i*s,9.375+j*s)
  const a=.3,b=(z-9.375)/s
  assert.ok(near(terrain(t,x,z),a+b<=1?corner(0,0)*(1-a-b)+corner(1,0)*a+corner(0,1)*b:corner(1,1)*(a+b-1)+corner(1,0)*(1-b)+corner(0,1)*(1-a),1e-5))
  assert.ok(terrain(t,x,z)>shape(t.grades,x,z,y(8)),'the exact shape dips below the mesh here')
})

test('a line eases into the elevation model at its ends',()=>{
  const t=tile()
  assert.ok(near(road(t,450,0),y(8)),'road end '+road(t,450,0))
  assert.ok(near(road(t,460,0),y(8)+(6.3-8)*.5),'half way through the blend')
  assert.ok(near(railHeight(t,600,150),y(8)))
})

test('tiles without measured crossings keep the elevation model',()=>{
  const plain={x:600,z:0,grid:Array(289).fill(8)}
  assert.ok(near(terrain(plain,600,0),y(8)))
  assert.equal(road(plain,600,0),null)
  assert.equal(railHeight(plain,600,0),null)
  const none=tile([])
  assert.ok(near(terrain(none,600,0),y(8)))
  // No grid yet: nothing to ease into, so the lines wait.
  assert.equal(road({...tile(),grid:undefined},600,0),null)
})

test('overlapping road corridors blend, rail beds take the higher',()=>{
  const g=prepare([{kind:'road',width:14,line:[[0,0,6],[100,0,6]]},{kind:'road',width:14,line:[[0,4,7],[100,4,7]]},
    {kind:'rail',width:10,line:[[50,-50,12],[50,50,12]]},{kind:'rail',width:10,line:[[52,-50,13],[52,50,13]]}],0)
  assert.equal(surface(g,'road',50,2,8),6.5)
  assert.ok(near(surface(g,'road',50,-8,8,5.85),5.85+.15*(11.5-8)/4.5),'the shoulder eases into the ground')
  assert.equal(surface(g,'road',50,-12,8),null)
  assert.equal(surface(g,'rail',51,30,8),13)
  assert.equal(shape(g,50,2,8),6-.15)
})

test('a bridge deck spans its measured ends at the track bed height',()=>{
  const [b]=bridges(tile().grades)
  assert.deepEqual([b.from,b.to],[[600,-20],[600,20]])
  assert.ok(near(b.y,y(12.5)))
  assert.equal(b.width,20)
})

test('the server hands each tile only the lines within reach, in game coordinates',async()=>{
  const {E,N}=await import('../public/projection.js')
  const fix={id:'x',lines:[{kind:'road',width:10,line:[[E+10,N-10,5],[E+100,N-10,5]]}]}
  const tiles=gradeTiles([fix])
  assert.deepEqual([...tiles.keys()].sort(),['0,0'])
  const [g]=tiles.get('0,0')
  assert.deepEqual(g.line[0],[10,10,5])
  assert.equal(g.id,'x')
  assert.equal(gradeTiles([{id:'y',lines:[{...fix.lines[0],line:[[E+140,N,5],[E+160,N,5]]}]}]).size,2,'a corridor at a seam goes to both tiles')
})

test('the Endla rail bridge reaches the tiles around it and nothing else',async()=>{
  const file=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url)))
  for(const fix of file.fixes){
    assert.ok(fix.source&&fix.retrieved&&fix.reality,'each fix names its source, date and finding')
    for(const g of fix.lines)assert.ok(['road','rail'].includes(g.kind)&&g.width>0&&g.line.every(p=>p.length===3))
  }
  const tiles=gradeTiles(file.fixes)
  assert.deepEqual([...tiles.keys()].sort(),['-1,4','-2,3','-2,4'])
  const t=await data('tile',-2,4)
  assert.equal(t.grades.length,3)
  assert.equal((await data('tile',0,0)).grades,undefined)
})
