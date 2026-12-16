import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {inside,distance,solid} from '../public/city.js'
import {halls,meetingPoint} from '../public/mayors.js'
import {opinion,salonReactions} from '../public/reactions.js'
import {facadeAt} from '../public/cracks.js'

test('each rail city has an accessible host near the municipal office',async()=>{
  assert.equal(new Set(halls.map(h=>h.name)).size,15)
  for(const h of halls){
    assert.equal(h.station.name,h.name)
    const buildings=[],ways=[]
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const t=await data('tile',Math.round(h.x/300)+i,Math.round(h.z/300)+j)
      ways.push(...t.ways)
      buildings.push(...t.blocks||[])
    }
    const p=meetingPoint(h,buildings,ways,inside,distance)
    assert.ok(p&&Math.hypot(p.x-h.x,p.z-h.z)<56,h.name)
    assert.ok(!buildings.some(b=>inside(b,p.x,p.z,1)),h.name)
  }
})

test('salon feedback responds to style, ignores skin and model, and waits for a change',()=>{
  const p={hair:1,hairColor:3}
  assert.equal(opinion(p,10),opinion({...p,model:1,skin:3},10))
  const messages=new Set(Array.from({length:10},(_,i)=>opinion({...p,hairColor:i},10)))
  assert.equal(messages.size,2)
  const reactions=salonReactions()
  reactions.tick(0,{p})
  reactions.changed(2)
  reactions.tick(3,{p,game:true})
  reactions.tick(123,{p})
})

test('cracks attach to the face of a structure, never the air or a movable crate',()=>{
  const block=solid(0,0,4,8,7)
  const s=facadeAt(1.9,1,1,6,0,[block])
  assert.equal(s.wall,block);assert.equal(s.angle,Math.PI/2)
  assert.ok(s.x>2&&s.x<2.1)
  assert.equal(facadeAt(2,8,1,6,0,[block]),undefined)
  assert.equal(facadeAt(2,1,1,6,0,[{...block,key:'crate1'}]),undefined)
  assert.equal(facadeAt(4,1,1,6,0,[block]),undefined)
  const line=[[0,0],[4,0],[2,4],[0,0]]
  assert.ok(facadeAt(2,2,.1,2,-1,[{line,h:3}]).z<0)
})