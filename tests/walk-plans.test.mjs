// B2325: the walkers' ways are planned in short steps, one after another, beside the pictures.
import test from 'node:test'
import assert from 'node:assert/strict'
import {plansOf,WAITING} from '../public/walk-plans.js'
import {walkerPath,walkerPathOf} from '../public/traffic.js'
import {trim} from '../public/walker-ways-rules.js'

const steps=function*(n,way,log=[]){for(let i=0;i<n;i++){log.push(way);yield}return way}
test('the plans go one after another, and no picture has more than its share',()=>{
  let ms=0;const plans=plansOf(()=>ms++),log=[],a=plans.add(steps(5,'a',log)),b=plans.add(steps(2,'b',log)) // each look at the clock takes 1 ms
  let left=plans.next(3);assert.ok(log.length>0&&log.length<=3);assert.equal(a.done,false);assert.equal(left,WAITING-2)
  for(let i=0;i<9&&!b.done;i++)left=plans.next(3)
  assert.equal(a.way,'a');assert.equal(b.way,'b');assert.equal(left,WAITING);assert.equal(log.join(''),'aaaaabb')
})
test('one that fails has no way, and the next is planned all the same',()=>{
  const plans=plansOf(),warn=console.warn;console.warn=()=>{}
  try{
    const bad=plans.add((function*(){throw new Error('x')})()),good=plans.add(steps(1,'g'))
    plans.next(1e3);assert.ok(bad.done);assert.equal(bad.way,null);assert.equal(good.way,'g')
  }finally{console.warn=warn}
})
test('two plans made by turns are what each is by itself',()=>{
  const leg=(z,len)=>({from:[0,z],to:[len,z],len,width:8}),wall=(x,z)=>x>40&&x<44&&z<0
  const jobs=[walkerPathOf([leg(0,80)],0,wall),walkerPathOf([leg(50,120)],0,wall)],out=[null,null]
  for(let on=2;on;)for(let i=0;i<2;i++)if(!out[i]){const r=jobs[i].next();if(r.done){out[i]=r;on--}}
  assert.deepEqual(out[0].value,walkerPath([leg(0,80)],0,wall));assert.deepEqual(out[1].value,walkerPath([leg(50,120)],0,wall))
  const line=[[0,0],[60,0]],bad=x=>x>20&&x<25
  assert.deepEqual(trim(line,bad,()=>false),trim(line,bad,()=>false))
})
