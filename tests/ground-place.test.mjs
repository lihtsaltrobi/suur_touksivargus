// B2060: the elevation grid lies where the ground is. The Land Board's server, asked for pixels that are not the model's
// own, gives each the height of a place up to a street's width away: every embankment lay beside its road.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heights,raster} from '../server/land.mjs'
import {tiff} from './fixtures/tiff.mjs'

const E=542500.27,N=6589000.13
// The server: in the model's own pixels it is true, in others off by a pixel and more, as measured (18 m east, 8 m south).
const server=(ground,asked=[],px={'dtm-10':10,'dtm-25':25})=>async url=>{
  const q=new URL(url).searchParams,[w,s,e,n]=q.get('BBOX').split(',').map(Number),W=+q.get('WIDTH'),H=+q.get('HEIGHT'),own=px[q.get('COVERAGE')]
  asked.push(url)
  if(!own)throw Error('no such coverage')
  const step=(e-w)/W,off=step===own&&(n-s)/H===own&&w%own===0&&n%own===0?0:1
  return new Response(tiff(W,H,(i,j)=>ground(w+(i+.5)*step+off*18,n-(j+.5)*step-off*8)))
}
const box=(i,j)=>[E+i*300-150,N-j*300-150,E+i*300+150,N-j*300+150]
const node=(i,j,k)=>[E+i*300-150+k%17*18.75,N-j*300+150-Math.floor(k/17)*18.75]

test('B2060: every sample is the ground at its own place, on a slope and on an embankment',async()=>{
  const plane=(x,y)=>40+(x-E)*.02+(y-N)*.03,get=server(plane),grid=await heights(box(41,3),get)
  assert.equal(grid.length,289)
  grid.forEach((h,k)=>assert.ok(Math.abs(h-plane(...node(41,3,k)))<.06,k+': '+h))
  // A bank 70 m wide and 8 m high running north and south through the middle of a tile.
  const bank=(x)=>10+8*Math.max(0,Math.min(1,(45-Math.abs(x-E-60*300))/10)),g=await heights(box(60,3),server(bank))
  for(let r=0;r<17;r++){
    assert.equal(g[r*17+8],18,'its top under the road');assert.equal(g[r*17+7],18);assert.equal(g[r*17+9],18)
    assert.equal(g[r*17+5],10,'no bank beside it');assert.equal(g[r*17+11],10,'nor on the other side')
  }
})
test('B2060: neighbours share their seam, and tiles close by one request',async()=>{
  const asked=[],get=server((x,y)=>20+10*Math.sin(x/37)*Math.cos(y/23),asked),grids=new Map()
  await Promise.all([80,81,82].flatMap(i=>[7,8,9].map(async j=>grids.set(i+','+j,await heights(box(i,j),get)))))
  assert.ok(asked.length<=4,asked.length+' requests for 9 tiles')
  for(let k=0;k<17;k++){
    assert.equal(grids.get('80,8')[k*17+16],grids.get('81,8')[k*17]);assert.equal(grids.get('81,7')[16*17+k],grids.get('81,8')[k])
  }
})
test('B2060: without the fine model the coarse one, and a failed block is asked for again',async()=>{
  const plane=(x,y)=>50+(x-E)*.01,coarse=await heights(box(100,3),server(plane,[],{'dtm-25':25}))
  coarse.forEach((h,k)=>assert.ok(Math.abs(h-plane(...node(100,3,k)))<.06))
  await assert.rejects(heights(box(120,3),async()=>{throw Error('offline')}))
  assert.equal((await heights(box(120,3),server(()=>7)))[0],7)
  assert.equal(raster(tiff(3,2,(i,j)=>j*3+i)).read(2,1),5)
})
