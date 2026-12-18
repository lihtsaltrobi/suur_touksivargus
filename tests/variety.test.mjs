// B1335: no sound effect twice the same (variety-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spreads,variants,jitter,dealer,random} from '../public/variety-rules.js'

test('every variant comes round before one comes again, never the same twice in a row', () => {
  for(const seed of [1,2,3,99,12345]){
    const next=dealer(random(seed))
    let last=-1
    for(let round=0;round<40;round++){
      const seen=new Set()
      for(let i=0;i<variants;i++){const v=next('thud');assert.notEqual(v.n,last,'seed '+seed);last=v.n;seen.add(v.n)}
      assert.equal(seen.size,variants)
    }
  }
})

test('each kind keeps its own bag', () => {
  const next=dealer(random(7)),a=[],b=[]
  for(let i=0;i<variants;i++){a.push(next('shot').n);b.push(next('bark').n)}
  assert.equal(new Set(a).size,variants);assert.equal(new Set(b).size,variants)
})

test('variants stay within their spread, differ from each other and the jitter never closes the gap', () => {
  const next=dealer(random(5))
  for(const [kind,s] of Object.entries(spreads)){
    const seen=[]
    for(let i=0;i<200;i++){
      const v=next(kind)
      for(const axis of ['pitch','level','bright']){
        const most=s[axis]*(1+jitter/(variants-1)*2)+1e-9
        assert.ok(Math.abs(v[axis]-1)<=most,kind+' '+axis+' '+v[axis])
        assert.ok(v[axis]>0)
      }
      seen.push(v)
    }
    // Two different variants are told apart on at least one axis by more than the jitter.
    const by=new Map();for(const v of seen)if(!by.has(v.n))by.set(v.n,v)
    const list=[...by.values()]
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const far=['pitch','level','bright'].some(axis=>s[axis]&&Math.abs(list[i][axis]-list[j][axis])>s[axis]*.25)
      assert.ok(far,kind+' '+list[i].n+' vs '+list[j].n)
    }
  }
})

test('the phone chime and the speech blip are not varied', () => {
  const next=dealer(random(1))
  for(const kind of ['ping','blip'])assert.deepEqual(next(kind),{n:0,pitch:1,level:1,bright:1})
  assert.ok(!spreads.ping&&!spreads.blip)
})
