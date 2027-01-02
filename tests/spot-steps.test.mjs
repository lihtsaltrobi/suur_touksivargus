// B2423: the places of the talking pairs come in short steps, and are the same as all at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spots,spotSteps} from '../public/chats-rules.js'
import {begin} from '../public/build-steps.js'
import {walkerWays,walkerWaysOf} from '../public/walker-ways-rules.js'

const street=(k,v)=>({name:'Tänav '+k+v,width:8,line:Array.from({length:80},(_,i)=>v?[k*22-145,i*3.7-148]:[i*3.7-148,k*22-145])})
const tile=()=>({x:0,z:0,ways:Array.from({length:28},(_,k)=>street(k%14,k>13))})
test('the same places in steps, and many of them',()=>{
  const edges=()=>12,whole=spots(tile(),edges,'summer',walkerWays(tile())),t=tile();let steps=0,rules,list
  for(const g of [walkerWaysOf(t),null]){
    const job=g||spotSteps(t,edges,'summer',rules)
    for(;;){begin();const until=performance.now()+1.2;while(performance.now()<until);const q=job.next();steps++;if(q.done){g?rules=q.value:list=q.value;break}}
  }
  assert.ok(whole.length>20,String(whole.length));assert.deepEqual(list,whole);assert.ok(steps>5,String(steps))
})
