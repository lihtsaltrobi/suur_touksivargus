// phys.test.mjs: the compiled physics (tuum-phys/) as the game's scripts see it (public/phys.js).
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fromWasm,fromNative,kinds} from '../public/phys.js'
import {fingerprint} from '../tuum-phys/build.mjs'

const at=p=>new URL('../'+p,import.meta.url)
const parts=[await fromWasm(readFileSync(at('public/tuum/phys.wasm')))]
if(existsSync(at('tuum-phys/target/phys-here.node')))parts.push(fromNative(createRequire(import.meta.url)(at('tuum-phys/target/phys-here.node').pathname.replace(/^\/(?=[A-Z]:)/,''))))

test('the built physics is as new as its source (node tuum-phys/build.mjs)',()=>assert.equal(JSON.parse(readFileSync(at('public/tuum/phys.json'),'utf8')).source,fingerprint()))

// A heap of unlike things thrown on wavy ground between walls, 60 steps a second for ten seconds.
function heap(p,X,Z){
  const w=p.world(),h=new Float64Array(33*33).map((_,i)=>5+(i*7%5)*.02),end=[]
  w.ground(X-16,Z-16,1,32,32,h)
  w.stand([kinds.box,8,2,.3],[X,6,Z+6])
  const s=[w.shape([kinds.box,.25,.2,.2]),w.shape([kinds.cylinder,.45,.27]),w.shape([kinds.ball,.2])]
  for(let i=0;i<24;i++)w.body({shape:s[i%3],kg:5+i,at:[X+(i%5)*.7-1.4,7+(i/10|0)*.9,Z+(i%4)*.7],v:[(i%3)-1,1,3],tells:true,holds:50,roll:.1})
  let blows=0
  for(let i=0;i<600;i++){w.step(1,(id,...o)=>{end[id]=o});w.hits(()=>blows++)}
  const out={end,blows,moving:w.moving}
  w.free()
  return out
}
test('the same start gives the same end, bit for bit, in the browser and as machine code',()=>{
  const all=parts.map(p=>createHash('sha1').update(JSON.stringify(heap(p,2400,-1800))).digest('hex'))
  assert.equal(new Set([...all,createHash('sha1').update(JSON.stringify(heap(parts[0],2400,-1800))).digest('hex')]).size,1)
})
test('nothing falls through the ground or a wall, the blows are told, and what lies still costs no step',()=>{
  const {end,blows}=heap(parts[0],-9000,40000)
  assert.ok(blows>10)
  for(const o of end.filter(Boolean)){assert.ok(o[1]>4.9,'height '+o[1]);assert.ok(o[2]<40005.8,'before the wall '+o[2])}
  const w=parts[0].world();w.ground(-8,-8,1,16,16,new Float64Array(17*17))
  w.body({shape:w.shape([kinds.box,.3,.3,.3]),kg:20,at:[0,1,0]})
  let rests=false;for(let i=0;i<300;i++)w.step(1,(...o)=>{rests=o.at(-1)})
  assert.equal(rests,true);assert.equal(w.moving,0);assert.equal(w.step(60,()=>assert.fail('told of again')),0)
  w.free()
})
test('B2357: in the water too, and what floats at rest costs no step',()=>{
  const swim=p=>{
    const w=p.world(),end=[];w.ground(-16,-16,1,32,32,new Float64Array(33*33).fill(-4))
    const s=[w.shape([kinds.box,.25,.45,.25]),w.shape([kinds.hull,5,-.2,-.2,-.2,.2,-.2,-.2,-.2,-.2,.2,.2,-.2,.2,0,.5,0]),w.shape([kinds.box,.9,.7,2.2])]
    for(let i=0;i<9;i++){const kg=[30,4,1300][i%3],id=w.body({shape:s[i%3],kg,at:[(i%3)*3+(i/3|0)*12-12,1,(i%4)-1],v:[1,0,(i%3)-1],calm:.4});w.water(id,0,kg/[300,600,1900][i%3],.1,0)}
    let n=0;for(;n<2400&&w.step(1,(id,...o)=>{end[id]=o});n++);
    const idle=w.step(60,()=>assert.fail('told of again'));w.free();return {end,n,idle}
  }
  const all=parts.map(swim);for(const o of all)assert.equal(JSON.stringify(o.end),JSON.stringify(all[0].end))
  assert.ok(all[0].n<2400,'it comes to rest');assert.equal(all[0].idle,0)
  for(const [i,o] of all[0].end.entries())assert.ok(i%3===2?o[1]<-3:o[1]>-.6,i+' at '+o[1])
})
