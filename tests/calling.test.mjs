// B2444: whoever wants something is seen by what they do, not by a mark over the head (calling.js), and every kind of trouble has its words.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as F from '../public/favours-rules.js'
import * as C from '../public/care-rules.js'
test('B2444: every favour and every need has something to call, short enough for a bubble',()=>{
  for(const [calls,names] of [[F.callsOf,Object.keys(F.kinds)],[C.callsOf,C.needs.map(n=>n.kind)]]){
    assert.deepEqual(Object.keys(calls).sort(),names.slice().sort())
    for(const list of Object.values(calls)){assert.ok(list.length>1);for(const t of list)assert.ok(t.length<=40,t)}
  }
})
