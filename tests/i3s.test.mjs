// B1534: the city model tiles: packing (clustering, pieces) and the bytes the browser reads.
import test from 'node:test'
import assert from 'node:assert/strict'
import {encodeTile,decodeTile} from '../public/i3s-rules.js'
import {cluster,pieces} from '../tools/pack-i3s.mjs'

const tri=(x,y,z)=>[x,y,z, x+1,y,z, x,y+1,z]
test('a tile of pieces comes back the same to a decimetre',()=>{
  const piece={verts:[[10,30,20,255,0,0],[12.34,35.67,21,0,255,0],[10,40,25.5,0,0,255]],tris:[0,1,2]}
  const far={verts:[[100,5,100,9,9,9],[101,5,100,9,9,9],[100,6,101,9,9,9]],tris:[0,2,1]}
  const buf=encodeTile(0,0,[piece,far]),[a,b]=decodeTile(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length))
  assert.equal(a.base,30);assert.deepEqual([...a.index],[0,1,2]);assert.deepEqual([...a.colors.slice(0,3)],[255,0,0])
  assert.ok(Math.abs(a.cx+a.positions[3]-12.34)<.06&&Math.abs(a.base+a.positions[4]-35.7)<.06)
  assert.deepEqual([...b.index],[0,2,1])
})
test('clustering joins vertices closer than the grid and drops collapsed triangles',()=>{
  const pos=new Float32Array([...tri(0,0,0),...tri(0,0,.05),...tri(0,0,0).map(v=>v*.01)]),col=new Uint8Array(27).fill(100)
  const {verts,tris}=cluster(pos,col,.4)
  assert.equal(tris.length,3) // the near copy is the same triangle, the tiny one falls to a point
  assert.ok(verts.length>=3)
})
test('pieces are the connected parts, each with its own vertices',()=>{
  const verts=[[0,0,0],[1,0,0],[0,1,0],[5,0,0],[6,0,0],[5,1,0]].map(v=>[...v,0,0,0])
  const list=pieces(verts,[0,1,2,3,4,5])
  assert.equal(list.length,2);assert.deepEqual(list.map(p=>p.verts.length),[3,3])
})
