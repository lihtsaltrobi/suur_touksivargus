import test from 'node:test'
import assert from 'node:assert/strict'
import {groundPaint,coverAt,uvAt,gapOf,PAINT} from '../public/ground-paint-rules.js'
import {SIDE,LAWN,WOODLAND,DRY,BOG,HEATH} from '../public/landcover-rules.js'
import {BOG_PAINT,poolGap} from '../public/hike-paint-rules.js'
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
  // B1775: and its slow masses of lusher and drier grass.
  const slack=255*PAINT.tone.amount+2+PAINT.lush.amount*38+PAINT.dry.amount*41
  assert.ok(near(at(paint,5,64).slice(0,3),rgb(WOODLAND),slack),'woodland deep in its mass')
  assert.ok(near(at(paint,124,64).slice(0,3),rgb(LAWN),slack),'lawn deep in its mass')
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

test('B1775 an open lawn is calm but not flat: lusher and drier masses inside the palette, about its own mean',()=>{
  const sum=[0,0,0],light=[],lum=c=>.3*c[0]+.59*c[1]+.11*c[2],c=[0,0,0]
  let step=0,least=9,most=-9
  for(let x=0;x<3000;x+=25)for(let z=0;z<3000;z+=25){
    coverAt(null,x-150,z-150,x,z,c)
    c.forEach((v,k)=>sum[k]+=v);light.push(lum(c))
    least=Math.min(least,c[0]/c[1]);most=Math.max(most,c[0]/c[1])
    const l=lum(c);step=Math.max(step,Math.abs(lum(coverAt(null,x-150,z-150,x+2.34,z))-l))
  }
  const n=light.length,mean=light.reduce((a,b)=>a+b)/n,sd=Math.sqrt(light.reduce((a,b)=>a+(b-mean)**2,0)/n)
  // The far ground (skyline.js) keeps the plain colour, so the mean must stay near it.
  assert.ok(near(sum.map(v=>v/n),rgb(LAWN),4),'mean '+sum.map(v=>v/n))
  assert.ok(sd/mean>.015&&sd/mean<.05,'spread '+sd/mean)
  assert.ok(step/mean<.02,'no edge from texel to texel '+step/mean)
  assert.ok(most-least>.05&&most<rgb(DRY)[0]/rgb(DRY)[1],'greener to drier '+least+'..'+most)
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
  for(let i=0;i<500&&!freed;i++)step(90000) // B1982: a little a picture (prims-art.js clearing())
  assert.equal(freed,1)
})

test('B2321 the open bog by a trail: many greens with red and brown, black at the water, one picture over a seam',()=>{
  const grid=String(BOG).repeat(SIDE*SIDE),size=BOG_PAINT.size,px=(p,i,j)=>[...p.data.slice((j*size+i)*4,(j*size+i)*4+3)]
  // A pool of 20 by 10 m on the seam of two tiles, its edge cut 2 m past it as the server does.
  const pools=[[150,0,10,5,0]],from=Math.acos(-.2),turn=Array.from({length:25},(_,k)=>-from+k*from/12),right=turn.flatMap(a=>[150+Math.cos(a)*10,Math.sin(a)*5]),left=turn.flatMap(a=>[150-Math.cos(a)*10,Math.sin(a)*5])
  const a=groundPaint(grid,-150,-150,[],null,null,{pools,rings:[left]}),b=groundPaint(grid,150,-150,[],null,null,{pools,rings:[right]})
  assert.equal(a.data.length,size*size*4)
  for(let j=0;j<size;j++)assert.ok(near(px(a,size-1,j),px(b,0,j),14),j+': '+px(a,size-1,j)+' and '+px(b,0,j))
  const all=[];for(let j=0;j<size;j+=3)for(let i=0;i<size-40;i+=3)all.push(px(a,i,j))
  const green=all.filter(c=>c[1]>c[0]&&c[1]>c[2]).length/all.length,red=all.filter(c=>c[0]>c[1]*1.08).length/all.length
  assert.ok(green>.55,'mostly green '+green);assert.ok(red>.03&&red<.35,'some red and brown '+red)
  const mean=[0,1,2].map(k=>all.reduce((s,c)=>s+c[k],0)/all.length);assert.ok(near(mean,rgb(HEATH),9),'the far ground shows its mean '+mean.map(Math.round))
  const step=300/(size-1),dark=px(a,Math.round((300-10.4)/step),128),lum=c=>c[0]+c[1]+c[2]
  assert.ok(lum(dark)<lum(mean)*.65,'peat at the water '+dark+' / '+mean)
  let worst=0;for(let j=4;j<size;j+=9)for(let i=1;i<size-40;i++)worst=Math.max(worst,Math.abs(lum(px(a,i,j))-lum(px(a,i-1,j)))/3)
  assert.ok(worst<42,'soft from texel to texel '+worst)
  assert.ok(Math.abs(poolGap(pools,165,0)-5)<.01&&poolGap(pools,150,0)<0&&poolGap(pools,900,0)===BOG_PAINT.reach)
})
