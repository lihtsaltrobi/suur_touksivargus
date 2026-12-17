import test from 'node:test'
import assert from 'node:assert/strict'
import {plants,regrow,fresh,revive,ripe,pick,canMake,make,label,rows,plantAt,plantNear,loom,near} from '../public/cotton-rules.js'

const with_=c=>{const s=fresh();if(c)s.have.puuvill=c;return s}
test('a ripe plant gives one boll and regrows',()=>{
  const s=fresh()
  assert.ok(ripe(s,0,0))
  assert.ok(pick(s,0,1000));assert.equal(s.have.puuvill,1)
  assert.ok(!pick(s,0,1000+regrow-1),'not again while it regrows')
  assert.ok(pick(s,0,1000+regrow));assert.equal(s.have.puuvill,2)
  assert.ok(!pick(s,-1,0)&&!pick(s,plants,0))
})
test('fabric needs exactly 5 cotton and takes it once',()=>{
  const s=with_(4)
  assert.equal(label(s,'kangas'),'Kangas: vaja 5 puuvilla (sul on 4)')
  assert.ok(!canMake(s,'kangas'));assert.ok(!make(s,'kangas'));assert.equal(s.have.puuvill,4)
  s.have.puuvill=7
  assert.ok(make(s,'kangas'));assert.deepEqual(s.have,{puuvill:2,kangas:1})
  assert.ok(!make(s,'kangas'),'second press without enough cotton does nothing');assert.deepEqual(s.have,{puuvill:2,kangas:1})
  s.have.puuvill=5;assert.ok(make(s,'kangas'));assert.deepEqual(s.have,{kangas:2})
  assert.deepEqual(rows(s,'kangas'),[{k:'puuvill',name:'puuvill',need:5,have:0,ok:false}])
  assert.ok(!make(s,'nope'))
})
test('saved stores come back clean',()=>{
  assert.deepEqual(revive(null),fresh())
  const s=revive({have:{puuvill:3,kangas:2,kuld:9,x:-1},ready:[5,'x',null,7]})
  assert.deepEqual(s.have,{puuvill:3,kangas:2})
  assert.equal(s.ready.length,plants);assert.deepEqual(s.ready.slice(0,4),[5,0,0,7])
  assert.equal(revive({have:{puuvill:1e6}}).have.puuvill,99)
})
test('plants and the shed are apart and found by position',()=>{
  for(let i=0;i<plants;i++)assert.equal(plantNear(plantAt(i)),i)
  assert.equal(plantNear(loom),-1)
  for(let i=0;i<plants;i++)assert.ok(!near(plantAt(i),loom,2.4+1.3))
})
