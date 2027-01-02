import test from 'node:test'
import assert from 'node:assert/strict'
import {coverGrid,fill,refresh,topAt,bridgesOver} from '../public/roof-rules.js'
import {walled as enclosed} from '../public/shelter-rules.js'
import {inside,solid} from '../public/city.js'

// B1465: a house, a turned petrol-station canopy, an L-shaped block with a courtyard and the street between.
const house=solid(-10,0,8,12,9)
const canopy=solid(10,0,14,9,5.76,.5)
const ring=[[0,20],[16,20],[16,36],[0,36]],yard=[[5,25],[11,25],[11,31],[5,31]]
const block={line:ring,holes:[yard],h:15,minX:0,maxX:16,minZ:20,maxZ:36}
const grid=coverGrid();fill(grid,[[house,block],[canopy]],0,10)
const under=(x,y,z)=>y<topAt(grid,x,z)

test('drops stop under a building and a canopy but fall just past the edge (B1465)',()=>{
  assert.ok(under(-10,3,0),'inside the house')
  assert.ok(!under(-10,9.5,0),'above its roof')
  assert.ok(under(10,2,0),'under the canopy')
  // The canopy turned by .5 rad: 0.4 m past its long edge along its own axis.
  const out=(v)=>({x:10+v*Math.sin(.5),z:v*Math.cos(.5)})
  assert.ok(under(out(4.2).x,2,out(4.2).z),'just inside the edge')
  assert.ok(!under(out(4.9).x,2,out(4.9).z),'just outside the edge')
  assert.ok(!under(-5.6,2,0),'0.6 m beside the house')
  assert.ok(!under(0,1,5),'open street')
  assert.ok(under(2,10,22),'inside the block')
  assert.ok(!under(8,2,28),'its courtyard is open')
  assert.equal(topAt(grid,100,0),-Infinity,'outside the grid')
})
test('an office floor: drops stop on every storey of the footprint, the camera there is not enclosed',()=>{
  const box=[{...solid(0,0,14,36,8),base:4},{...solid(0,0,14,36,30),base:11}]
  const g=coverGrid();fill(g,[box],0,0)
  assert.ok(9<topAt(g,0,0)&&topAt(g,0,0)===30)
  assert.ok(!enclosed(box,0,9.6,0,inside),'between the slabs')
  assert.ok(enclosed([house],-10,2,0,inside),'inside a plain building volume')
})
test('the grid is refilled after a few metres or a second and a half',()=>{
  const g=coverGrid();refresh(g,[[house]],0,0,0)
  const at=g.at;refresh(g,[[house]],2,0,1);assert.equal(g.at,at)
  refresh(g,[[house]],4,0,1.2);assert.equal(g.at,1.2)
  refresh(g,[[house]],4,0,3);assert.equal(g.at,3)
})

test('B2432: no rain under a road bridge or a railway bridge, and it rains past their edges',()=>{
  const line=[[0,0,2,0],[30,40,8,50],[60,80,8,100],[90,120,2,150]]
  const tiles=[{grades:[{kind:'deck',half:5,width:10,blend:[20,0],length:150,box:[0,0,90,120],line},{kind:'rail',bridge:[[20,90],[40,90]],width:6,line:[[0,90,9,0],[20,90,9,20],[40,90,9,40]]},{kind:'ground',line}]},{}]
  const at=(s,d)=>[s*.6+d*.8,s*.8-d*.6]
  for(const [s,d,over] of [[75,0,true],[75,4.5,true],[75,-4.5,true],[75,7,false],[75,-7,false],[10,0,false]]){
    const [x,z]=at(s,d),g=coverGrid();let asked=0
    refresh(g,[[]],x+2,z,1,(a,b)=>{asked++;return bridgesOver(tiles,a,b)});refresh(g,[[]],x+2,z,1.2,()=>asked++)
    assert.equal(asked,1);assert.equal(topAt(g,x,z)>4,over,s+' m along, '+d+' m off')
  }
  const g=coverGrid();fill(g,[bridgesOver(tiles,30,90)],30,90);assert.equal(topAt(g,30,92),9);assert.equal(topAt(g,30,94),-Infinity)
  assert.equal(bridgesOver(tiles,900,900).length,0)
})
