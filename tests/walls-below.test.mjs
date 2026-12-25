import test from 'node:test'
import assert from 'node:assert/strict'
import {above} from '../public/shared-list.js'

test('B1674: the walls below a height are the ones a plain look finds, at any height and after a change',()=>{
  const get=above();let list=[{h:3},{h:9,base:4},{h:9,base:7.5},{h:2,base:0},{h:5,base:-1}]
  const plain=h=>list.filter(b=>!b.base||h>b.base)
  for(const h of [1.9,1.95,4,4.01,7.5,8,-2,-1,2,NaN,6])assert.deepEqual(get(list,h),plain(h),'height '+h)
  const at=get(list,2);assert.equal(get(list,3),at,'the same list while no foot is passed')
  list.push({h:1});assert.deepEqual(get(list,3),plain(3));list=[{h:1,base:2}];assert.deepEqual(get(list,3),plain(3))
})
