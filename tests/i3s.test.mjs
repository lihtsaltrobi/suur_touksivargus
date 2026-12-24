// B1534: the city model tiles: packing (clustering, pieces) and the bytes the browser reads.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {bridgeFrame,decodeTile,fitSpan,matchSpan,spans,wanted} from '../public/i3s-rules.js'
import {encodeTile} from '../tools/i3s-encode.mjs'
import {cityModel} from '../server/citymodel.mjs'
import {attach,request} from '../public/citymodel.js'
import {Group} from '../public/vendor/three.module.min.js'
import {project} from '../public/projection.js'
import {prepare} from '../public/grades.js'
import {ribbons,stations} from '../public/deck-ribbon.js'
import {cluster,pieces} from '../tools/pack-i3s.mjs'
import {survey,error as fitError} from '../tools/fit-bridges.mjs'

const tri=(x,y,z)=>[x,y,z, x+1,y,z, x,y+1,z]
test('a tile of pieces comes back the same to a centimetre',()=>{
  const piece={verts:[[10,30,20,255,0,0],[12.34,35.67,21,0,255,0],[10,40,25.5,0,0,255]],tris:[0,1,2]}
  const far={verts:[[100,5,100,9,9,9],[101,5,100,9,9,9],[100,6,101,9,9,9]],tris:[0,2,1]}
  const buf=encodeTile(0,0,[piece,far]),[a,b]=decodeTile(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length))
  const delta=encodeTile(0,0,[piece,far],true)
  assert.deepEqual(decodeTile(delta.buffer.slice(delta.byteOffset,delta.byteOffset+delta.length)),[a,b])
  assert.equal(a.base,30);assert.deepEqual([...a.index],[0,1,2]);assert.deepEqual([...a.colors.slice(0,3)],[255,0,0])
  assert.ok(Math.abs(a.cx+a.positions[3]-12.34)<.006&&Math.abs(a.base+a.positions[4]-35.67)<.006)
  assert.deepEqual([...b.index],[0,2,1])
})

test('B1534: Pirita offsets are degrees east and north, height in metres, Z south',()=>{
  const origin=[24.83192183234,59.46582725399,1],p=project(origin)
  assert.deepEqual(p,[5502.09,-3112.2])
  const [s,h,u]=bridgeFrame(origin,-45)(origin,.0001,.00005,3)
  assert.ok(s>7.8&&s<8.1&&Math.abs(u)<.2)
  assert.equal(h,4)
})

test('B1534: skewed ends do not turn the survey axis, and height error keeps its sign',()=>{
  const rail=(s,u)=>[-10,0,10].map(d=>[(s+d)*.6-u*.8,14,(s+d)*.8+u*.6])
  const features=new Map([[1,rail(2,4)],[2,rail(-2,-4)],[3,[[0,13,0]]]])
  const q=survey({origin:[20,10],features},{rails:[[1],[2]],surface:3})
  const e=fitError(q,[[24.4,19.2],[12.4,3.2]],()=>12.5)
  assert.ok(Math.hypot(q.x-20,q.z-10)<1e-6)
  assert.ok(Math.abs(q.width-8)<1e-6&&Math.abs(q.length-20)<1e-6)
  assert.ok(Math.abs(e.d-2)<1e-6&&e.angle<1e-5)
  assert.equal(e.sign,-1)
  assert.equal(e.dh,.5)
})

test('B1534: match a reversed way, reject a parallel path and follow a rising, humped deck',()=>{
  const span=[1,1,7,9,7],w={line:[[7,9],[1,1]],width:7,bridge:true}
  assert.equal(matchSpan([{...w,line:[[2,1],[8,9]]},w],span),w)
  assert.equal(matchSpan([{...w,width:2},{...w,bridge:false}],span),undefined)
  const fit=fitSpan(span,(x,z)=>z+Math.min(x-1,7-x))
  assert.deepEqual(fit(0,1,5),[0,9,8])
  assert.deepEqual(fit(5,-1,0),[7,8,9])
  assert.equal(fitSpan(span,()=>null),null)
})

test('B1534: only fitted tiles at quality 0 or 1, each within the data and triangle caps',()=>{
  const model=cityModel('citymodel-bridges')
  assert.deepEqual(model.keys.sort(),Object.keys(spans).sort())
  assert.equal(wanted('0,0',0),false)
  assert.equal(model.tile(0,0),null)
  let total=0
  for(const key of model.keys){
    assert.deepEqual([0,1,2,3,4].map(q=>wanted(key,q)),[true,true,false,false,false])
    const tile=model.tile(...key.split(',').map(Number))
    total+=tile.length
    assert.ok(tile.length<=150000)
    const data=gunzipSync(tile),pieces=decodeTile(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
    assert.equal(pieces.length,spans[key].length)
    assert.ok(pieces.reduce((n,p)=>n+p.index.length/3,0)<35000)
    pieces.forEach(({cx,cz,base,positions,index},k)=>{
      const [x,z,u,v,width,kind,e0,e1]=spans[key][k]
      const length=Math.hypot(u-x,v-z)+(kind==='rail'?e0+e1:0)
      assert.ok(index.length>0&&index.length%3===0&&index.every(i=>i<positions.length/3))
      for(let j=0;j<positions.length;j+=3){
        assert.ok(Math.abs(cx+positions[j])<length/2+1)
        assert.ok(Math.abs(cz+positions[j+2])<width/2+3)
        assert.ok(Math.abs(base+positions[j+1])<(key==='13,2'?16:key==='20,6'?8:7))
      }
    })
  }
  assert.ok(total<=4_000_000)
})

function loaded(key,grades,ways=[]){
  const [i,j]=key.split(',').map(Number),data=gunzipSync(cityModel('citymodel-bridges').tile(i,j))
  const pieces=decodeTile(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
  return {x:i*300,z:j*300,ways,grades:prepare(grades,0),grid:new Float32Array(289).fill(15),g:new Group(),fittings:{key,pieces}}
}

test('B1534: the Endla pier fits on the median, a new lane through it cancels the entire replacement',()=>{
  const key='-2,4',[[x,z,u,v,width],[px,pz,,,,,id]]=spans[key]
  const rail={kind:'rail',id,width,blend:0,line:[[x,z,8],[u,v,8]],bridge:[[x,z],[u,v]]}
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const across=d=>[-35,35].map(s=>[px+dx*d-dz*s,pz+dz*d+dx*s])
  const grades=[rail,{kind:'road',width:26,blend:0,line:across(0).map(([x,z])=>[x,z,0])}]
  const lanes=[-7,7].map(d=>({width:8,line:across(d)}))
  const t=loaded(key,grades,lanes)
  assert.deepEqual(attach(t,0),new Set(rail.bridge))
  assert.equal(t.g.children.length,1)
  t.g.children[0].geometry.dispose()
  const blocked=loaded(key,grades,[...lanes,{width:3,line:across(0)}])
  assert.equal(attach(blocked,0),undefined)
  assert.equal(blocked.g.children.length,0)
})

test('B1534: a changed edge keeps the original railings on both sides of the road',()=>{
  const key='28,-2',[[x,z,u,v,width,id,first,,step]]=spans[key]
  const road=[{kind:'deck',id,width,blend:0,line:[[x,z,8],[u,v,8]]}]
  const t=loaded(key,road),at=stations(t,ribbons(t)[0],step),a=at[first]
  const replaced=attach(t,1)
  assert.ok(a.sides.every(s=>replaced.has(s)))
  assert.ok(t.g.children[0].geometry.attributes.position.array.every(Number.isFinite))
  t.g.children[0].geometry.dispose()
  t.g.clear()
  a.sides[1].cut=true
  assert.equal(attach(t,0),undefined)
  assert.equal(t.g.children.length,0)
})

test('B1534: no partial replacement, one finite Pirita mesh and no changes to the road lines',()=>{
  const key='18,-10',data=gunzipSync(cityModel('citymodel-bridges').tile(18,-10))
  const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.length)
  assert.throws(()=>decodeTile(buffer.slice(0,-10)))
  const ways=spans[key].map(([x,z,u,v,width])=>({line:[[x,z],[u,v]],width,bridge:true}))
  const t={x:5400,z:-3000,ways:ways.slice(0,3),grid:new Float32Array(289).fill(5),grades:[],
    g:new Group(),fittings:{key,pieces:decodeTile(buffer)}}
  assert.equal(attach(t,0),undefined)
  t.ways=ways
  assert.equal(attach(t,2),undefined)
  assert.equal(t.g.children.length,0)
  const before=structuredClone(ways)
  assert.deepEqual(attach(t,1),new Set(ways))
  assert.deepEqual(ways,before)
  assert.equal(t.g.children.length,1)
  const [mesh]=t.g.children
  assert.ok(mesh.userData.tileGeometry)
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  mesh.geometry.dispose()
})

test('B1534: no request outside fitted tiles or at low quality, no late rebuild after leaving',async t=>{
  const tile={controller:new AbortController(),ready:true}
  let calls=0
  t.mock.method(globalThis,'fetch',async(url,{signal})=>{
    calls++
    assert.equal(url,'/citymodel/23/-8')
    assert.equal(signal,tile.controller.signal)
    return new Response(gunzipSync(cityModel('citymodel-bridges').tile(23,-8)))
  })
  await request(tile,0,0,0)
  await request(tile,23,-8,2)
  assert.equal(calls,0)
  const pending=request(tile,23,-8,0)
  tile.controller.abort()
  await pending
  assert.equal(calls,1)
  assert.ok(!tile.dirty&&!tile.fittings)
  tile.controller=new AbortController()
  await request(tile,23,-8,0)
  assert.ok(tile.dirty&&tile.fittings)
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
