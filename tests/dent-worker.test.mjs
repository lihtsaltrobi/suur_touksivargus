// B1982: a car's dents are worked out in a tile worker (dent-shape-rules.js) while it shows what it had.
import test from 'node:test'
import assert from 'node:assert/strict'

const made=[]
globalThis.Worker=class{constructor(){this.sent=[];made.push(this)}postMessage(m){this.sent.push(structuredClone(m))}terminate(){}}
const {T,vehicle,dispose}=await import('../public/art.js'),{bending,atOnce,kept}=await import('../public/dents.js')
const {bentBody,buffersOf}=await import('../public/dent-shape-rules.js'),{finish}=await import('../public/build-steps.js')
const meshOf=o=>{let m=null;o.traverse(q=>{if(q.isMesh&&!m)m=q});return m}
const car=(crush,type='Estate')=>vehicle(new T.Group(),type,0x3344aa,2,0,type,crush)
// Never assert.equal() on two shapes: where it fails Node compares them line by line, with a copy of a big list for each step (24 GB).
const shows=(o,geo)=>meshOf(o).geometry===geo
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
const sent=()=>made.flatMap(w=>w.sent.filter(m=>m.dents).map(m=>[w,m]))
const answer=([w,m])=>{const data=finish(bentBody(m.dents));w.onmessage({data:{id:m.id,data:structuredClone(data,{transfer:buffersOf(data)})}})}

test('B1982 a worker bends the body, the page only asks once a picture and hangs up just the same shape',()=>{
  atOnce();const want=car([2,1,1,0]),shape=meshOf(want).geometry,plain=meshOf(want).userData.dent.base,copy=Object.fromEntries(Object.entries(shape.attributes).map(([k,a])=>[k,a.array.slice()])),pieces=shape.userData.pieces.map(q=>[q.from,q.count,...q.matrix.elements])
  dispose(want);kept().clear() // or a car hit a little harder shows this one meanwhile
  bending(0) // from now on in steps
  const a=car([2,1,1,1]),b=car([1,0,0,0]);assert.ok(shows(a,plain))
  assert.equal(sent().length,0)
  const t=performance.now();assert.equal(bending(50),2);assert.ok(performance.now()-t<45,'it does not wait for them in the picture')
  assert.equal(sent().length,2);assert.equal(bending(50),2);assert.equal(sent().length,2,'asked once')
  answer(sent()[1]);assert.equal(bending(50),1,'the second may be ready first')
  assert.ok(!shows(b,plain));assert.ok(shows(a,plain))
  answer(sent()[0]);assert.equal(bending(50),0);assert.ok(!shows(a,plain))
  // The one made at once and the one from the worker, corner by corner.
  atOnce();const c=car([1,0,0,2]);bending(0);const job=sent()[0][1].dents;atOnce()
  const again=finish(bentBody({...job,crush:[2,1,1,0]}));Object.keys(copy).forEach((k,i)=>assert.ok(same(again.arrays[i],copy[k]),k))
  assert.deepEqual(again.from,pieces.map(q=>q[0]))
  for(const o of [a,b,c])dispose(o)
})
test('B1982 the page bends it itself where the worker cannot, and a hit that moves nothing gives the body itself',()=>{
  bending(0);const o=car([0,2,0,0]),plain=meshOf(o).userData.dent.base;bending(50)
  const [w,m]=sent().reduce((a,b)=>b[1].id>a[1].id?b:a),warn=console.warn;console.warn=()=>{}
  try{w.onmessage({data:{id:m.id,error:'no'}});for(let i=0;i<500&&bending(50);i++);}finally{console.warn=warn}
  assert.ok(!shows(o,plain));assert.ok(meshOf(o).geometry.attributes.position.count>=plain.attributes.position.count)
  assert.deepEqual(finish(bentBody({...m.dents,crush:[0,0,0,0]})),{same:true})
  dispose(o);atOnce()
})
