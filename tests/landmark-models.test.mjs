import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parse,replaces,snap,models} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {keep,landmarkSigns} from '../public/parody-names.js'
import {mesh,wallsOf,doorsOf} from '../public/landmark-models.js'
import {hangar} from '../public/landmark-models-rules.js'
import {patch} from '../tools/skyline-landmarks.mjs'
import {data,archiveBlocks,landmarkSource,landmarkShapes} from '../server/geo.mjs'

process.env.OFFLINE='1' // the bundled data alone
const list=parse(landmarkSource).filter(e=>e.model&&e.model!=='linnahall')
const by=Object.fromEntries(list.map(e=>[e.model,e]))
const atOf=e=>landmarkShapes[e.id]?.at||hangar.at

test('B2004: houses mapped as multipolygons are in the bundled tiles, with or without the Land Board',async()=>{
  for(const [m,i,j] of [['t1',12,5],['ulemiste',11,6],['estonia',3,1]]){
    const tile=await data('tile',i,j),e=by[m]
    assert.ok(tile.blocks.some(b=>replaces([e],b.line)),m)
    assert.ok(!(await archiveBlocks(i,j)).some(b=>replaces([e],b.line)),m+' was not in the archive itself')
  }
})
test('B2004: every model has its measured shape in the tile that draws it, and only there',async()=>{
  assert.deepEqual(list.map(e=>e.model).sort(),models.filter(m=>m!=='linnahall').sort())
  for(const e of list){
    if(e.model==='lennusadam')continue // counted, not measured
    const i=Math.round(e.middle[0]/300),j=Math.round(e.middle[1]/300)
    assert.ok((await data('tile',i,j)).shapes?.[e.id],e.model)
    assert.ok(!(await data('tile',i+1,j)).shapes?.[e.id],e.model)
  }
})
test('B2004: one mesh each, few triangles, no broken corner, built in steps',()=>{
  for(const e of list){
    const it=mesh(e,landmarkShapes[e.id],atOf(e));let s=it.next(),steps=1;while(!s.done){s=it.next();steps++}
    const g=s.value.geometry(),p=g.attributes.position
    assert.ok(p.count/3<6000,e.model+' '+p.count/3);assert.ok(p.array.every(Number.isFinite),e.model)
    if(p.count>9000)assert.ok(steps>4,e.model+' steps '+steps)
  }
})
test('B2004: the walls one sees are the walls one hits, and Gonsiori stays open through Viru keskus',()=>{
  for(const e of list){
    const walls=wallsOf(e,landmarkShapes[e.id],0,atOf(e)).solids,hit=(x,z)=>walls.some(w=>within(w.line,x,z)&&!(w.holes||[]).some(h=>within(h,x,z))&&!(w.base>2))
    assert.ok(walls.length,e.model)
    for(const d of doorsOf(e)){
      const s=snap(e.outline,d.at)
      assert.ok(!within(e.outline,s.x+s.nx,s.z+s.nz),`${e.model} door ${d.at} opens outside`)
      assert.ok(!hit(s.x+s.nx*3,s.z+s.nz*3),`${e.model} door ${d.at} is not walled up`)
    }
  }
  // Gonsiori runs under the house: a gap in the ground wall, the floors above it a solid with a base over the cars.
  const v=wallsOf(by.viru,landmarkShapes[by.viru.id],0,atOf(by.viru))
  assert.ok(v.solids.some(w=>w.gaps?.length===2));assert.ok(v.lids.length&&v.lids.every(l=>l.base>3.5))
})
test('B2004: signs carry made-up names or say what the house is',()=>{
  const src=readFileSync(new URL('../public/landmark-models.js',import.meta.url),'utf8')
  assert.ok(keep.includes('Viru keskus'))
  assert.deepEqual([...new Set([...src.matchAll(/text:'([^']+)'/g)].map(m=>m[1]))],['VIRU KESKUS'])
  for(const s of Object.values(landmarkSigns))assert.doesNotMatch(s,/^T1$|ülemiste|rocca|solaris|kumu|sokos|estonia/i)
})
test('B2004: the skyline has the models own steps and no block of the same house',()=>{
  const raw=new Uint8Array(gunzipSync(readFileSync(new URL('../public/skyline.bin',import.meta.url)))),r=patch(raw)
  assert.equal(r.gone,r.put);assert.deepEqual(Buffer.from(r.bytes),Buffer.from(raw))
})
