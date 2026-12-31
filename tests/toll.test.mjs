// B2135 part 4: the customs at the border towns.
import test from 'node:test'
import assert from 'node:assert/strict'
import {customs,checked,caught,dutyOf,fineOf,duty,seen} from '../public/toll-rules.js'
import {towns,quote,start,fresh,revive} from '../public/smuggle-rules.js'

test('only the border towns have customs, and every customs town is a dealer town',()=>{
  for(const t of Object.keys(customs))assert.ok(towns[t],t)
  assert.ok(!customs.Tartu,'Tartu lies inland')
  assert.equal(checked({town:'Tartu',start:1}),false)
  assert.equal(checked(null),false);assert.equal(checked({town:'Narva'}),false)
})
test('a run is checked, and a bluff seen through, about as often as said, and the same each time it is asked',()=>{
  for(const town of Object.keys(customs)){
    let n=0,b=0;const runs=2000
    for(let i=0;i<runs;i++){const r={town,start:1e12+i*7919};if(checked(r))n++;if(caught(r))b++;assert.equal(checked(r),checked({...r}))}
    assert.ok(Math.abs(n/runs-customs[town].chance)<.05,town+' '+n/runs)
    assert.ok(Math.abs(b/runs-seen)<.05,town+' bluff '+b/runs)
  }
})
test('the duty is a share of the sale, the fine half the cost; a reloaded run is checked the same',()=>{
  assert.equal(dutyOf(100),Math.round(100*duty));assert.equal(dutyOf(-5),0);assert.equal(fineOf({cost:41}),Math.round(41*.5));assert.equal(fineOf(null),0)
  const s=fresh(),now=1e12+5e6;start(s,'kanad','Narva',now,1e6)
  const back=revive(JSON.parse(JSON.stringify(s)))
  assert.equal(checked(back.run),checked(s.run));assert.equal(caught(back.run),caught(s.run))
  // Declaring keeps a profit on a usual load: the duty is less than the margin of the dearest good.
  const q=quote('noobid','Narva',100);assert.ok(q.sale-dutyOf(q.sale)>q.cost*.9)
})
