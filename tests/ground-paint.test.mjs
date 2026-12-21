import test from 'node:test'
import assert from 'node:assert/strict'
import {groundPaint,coverAt,uvAt,gapOf,PAINT} from '../public/ground-paint-rules.js'
import {SIDE,LAWN,WOODLAND} from '../public/landcover-rules.js'
import {city} from '../public/city.js'
import {T} from '../public/art.js'

const N=PAINT.size
const at=(paint,i,j)=>[...paint.data.slice((j*N+i)*4,(j*N+i)*4+4)]
const rgb=hex=>[hex>>16&255,hex>>8&255,hex&255]
const near=(a,b,tol)=>a.every((v,k)=>Math.abs(v-b[k])<=tol)

test('B1714 the land cover paints broad masses that blend softly, not in 10 m squares',()=>{
  // West half woodland, east half lawn.
  const grid=Array.from({length:SIDE*SIDE},(_,n)=>n%SIDE<15?'1':'0').join('')
  const paint=groundPaint(grid,-150,-150,[])
  assert.equal(paint.data.length,N*N*4)
  const tone=1+PAINT.tone.amount
  assert.ok(near(at(paint,5,64).slice(0,3),rgb(WOODLAND),255*(tone-1)+2),'woodland deep in its mass')
  assert.ok(near(at(paint,124,64).slice(0,3),rgb(LAWN),255*(tone-1)+2),'lawn deep in its mass')
  // Along a row across the border the green climbs over several texels (2.34 m each), never in one step.
  const jump=Math.abs(rgb(LAWN)[1]-rgb(WOODLAND)[1])
  let worst=0
  for(let i=1;i<N;i++)worst=Math.max(worst,Math.abs(at(paint,i,40)[1]-at(paint,i-1,40)[1]))
  assert.ok(worst<=jump*.7,'soft border '+worst)
  // The border waves: it does not sit on one column all the way down.
  const middle=j=>{for(let i=0;i<N;i++)if(at(paint,i,j)[1]>(rgb(WOODLAND)[1]+rgb(LAWN)[1])/2)return i}
  const cols=new Set(Array.from({length:N},(_,j)=>middle(j)))
  assert.ok(cols.size>=3,'a wavy border '+[...cols])
})

test('B1714 the road distance in the alpha marks a verge a fixed width out from the carriageway',()=>{
  const paint=groundPaint(null,-150,-150,[{line:[[-200,0],[200,0]],half:4}])
  const step=300/(N-1),gap=j=>gapOf(at(paint,64,j)[3]/255)
  // Row j lies at z = -150 + j·step; the road's middle at z = 0 (row 64).
  assert.equal(gap(64),-PAINT.inside,'under the road')
  for(const j of [66,68,70]){const z=-150+j*step;assert.ok(Math.abs(gap(j)-(Math.abs(z)-4))<.06,`${j}: ${gap(j)}`)}
  assert.equal(gap(0),PAINT.reach,'far off')
  assert.ok(PAINT.verge.width<PAINT.reach-PAINT.inside)
})

test('B1714 two tiles paint the same ground on their seam',()=>{
  const roads=[{line:[[100,-300],[200,300]],half:5}]
  const a=groundPaint(null,-150,-150,roads),b=groundPaint(null,150,-150,roads)
  for(let j=0;j<N;j++){
    assert.deepEqual(at(a,N-1,j),at(b,0,j),'row '+j)
  }
  // The texel middles lie on the tile's edges.
  assert.deepEqual(uvAt(-150,-150,-150,-150),[.5/N,.5/N])
  assert.deepEqual(uvAt(-150,-150,150,150),[1-.5/N,1-.5/N])
  // The same colour from the same world point, as long as both tiles' cells agree.
  assert.deepEqual(coverAt(null,-150,-150,150,20),coverAt(null,150,-150,150,20))
})

test('B1714 a tile paints its ground from the cover, a map of its own freed with the visit',t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  const town=city(new T.Group(),[],()=>()=>true)
  t.after(()=>{for(const tile of town.tiles.values())tile.controller.abort()})
  const step=(x=60000)=>town.update(x,60000,1)
  step()
  const tile=town.current(60000,60000)
  tile.ready=tile.dirty=true
  for(let i=0;i<30&&!tile.ground?.map;i++)step()
  const map=tile.ground.map
  assert.ok(map?.isDataTexture)
  assert.equal(map.image.width,N)
  assert.ok(!tile.groundMesh.userData.sharedMap)
  assert.ok(!tile.ground.vertexColors)
  let freed=0
  map.addEventListener('dispose',()=>freed++)
  step(90000)
  assert.equal(freed,1)
})
