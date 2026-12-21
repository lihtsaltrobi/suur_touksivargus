// B1730: the sums of dev/frame-cpu.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {byCaller,slowFrames} from '../dev/frame-cpu-rules.mjs'

test('a builtin is counted at the function that called it, a slow frame by what ran in it',()=>{
  const at=(functionName,url='',lineNumber=0)=>({functionName,url,lineNumber}),game=at('tick','http://x:1/road-art.js?v=2',9)
  const sums=byCaller({callFrame:at('(root)'),selfSize:0,children:[{callFrame:game,selfSize:10,children:[{callFrame:at('next'),selfSize:5,children:[{callFrame:at('push'),selfSize:2,children:[]}]}]},{callFrame:at('next'),selfSize:1,children:[]}]})
  assert.deepEqual([...sums],[['tick road-art.js:10',10],['next < tick road-art.js:10',5],['push < tick road-art.js:10',2],['next :1',1]])
  const nodes=[{id:1,callFrame:at('(root)'),children:[2,3,4]},{id:2,callFrame:at('window.__clockMark','http://x:1/')},{id:3,callFrame:game,children:[5]},{id:4,callFrame:at('(idle)')},{id:5,callFrame:at('rise','http://x:1/kerb-rules.js',3)}]
  // The mark is seen at 1000 µs, which is 50 ms on the page; then 10 ms idle, 20 ms in tick and rise, 5 ms in tick.
  const cpu={nodes,startTime:0,samples:[2,4,5,3,4],timeDeltas:[1000,0,10000,20000,5000]}
  const {count,slow}=slowFrames(cpu,50,[[59,26,85],[90,3,93]],15)
  assert.equal(count,1)
  assert.deepEqual([...slow].map(([k,v])=>[k,Math.round(v)]),[['rise kerb-rules.js:4',20],['tick road-art.js:10',25]])
})
