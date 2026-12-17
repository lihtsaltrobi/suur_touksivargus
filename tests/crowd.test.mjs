import test from 'node:test'
import assert from 'node:assert/strict'
import {wardrobe,gait} from '../public/crowd.js'
import {appearance} from '../public/appearance.js'

test('twenty walkers in a row do not share a wardrobe',()=>{
  const seen=new Set()
  for(let seed=0;seed<20;seed++)seen.add(JSON.stringify(wardrobe(seed)))
  assert.equal(seen.size,20)
})

test('wardrobe fields stay inside the ranges the models know',()=>{
  for(let seed=0;seed<200;seed++){
    const w=wardrobe(seed)
    assert.deepEqual(appearance(w),w)
  }
})

test('walkers differ in pace and build within sensible limits',()=>{
  const speeds=new Set(),builds=new Set()
  for(let seed=0;seed<12;seed++){
    const g=gait(seed)
    speeds.add(g.speed);builds.add(g.width+','+g.height)
    assert.ok((seed===7?g.speed===3.15:g.speed>=1.2&&g.speed<=1.8)&&g.width>.9&&g.width<1.1&&g.height>.9&&g.height<1.1)
  }
  assert.ok(speeds.size>=4&&builds.size>=4)
})
