import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {graffiti} from '../server/graffiti.mjs'
import {solid,local} from '../public/city.js'
import {wallSpot} from '../public/graffiti.js'
import {dayMs} from '../public/clock.js'

const p={room:'city',x:0,z:2,y:0,a:0,name:'Andres',look:1}
const wall=solid(0,-1,8,2,6)
const tag={...wallSpot(p,[wall]),text:'Andres oli siin'}
test('spray meets the near wall, not furniture, windows behind corners or distant walls',()=>{
  assert.equal(tag.z,.024)
  assert.equal(Math.cos(tag.a),1)
  assert.equal(wallSpot({...p,z:4},[wall]),undefined)
  assert.equal(wallSpot({...p,a:Math.PI},[wall]),undefined)
  assert.equal(wallSpot({...p,x:3.9},[wall]),null)
  assert.equal(wallSpot(p,[wall,solid(0,1,.4,.2,4)]),null)
  assert.equal(wallSpot(p,[{...wall,key:'crate'}]),undefined)
  assert.equal(wallSpot(p,[{...wall,bare:true}]),null,'bars hold no paint')
  const footprint={line:[[-3,0],[3,0],[3,-3],[-3,-3],[-3,0]],minX:-3,maxX:3,minZ:-3,maxZ:0,h:10}
  assert.deepEqual(wallSpot(p,[footprint]),wallSpot(p,[wall]))
  const b={...local(6.9,9.9)}
  const window={...solid(b.x,b.z,.45,16.2,16,-Math.PI/4),trim:.27}
  const hit=wallSpot({...local(9,9.9),y:0,a:Math.PI/4},[window])
  assert.ok(Math.abs((hit.x+hit.z)/Math.SQRT2-7.395)<.001)
})
test('tag survives reopening and expires after seven city days',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-test-')),path=join(tmp,'marks.sqlite')
  let store=graffiti(path)
  try{
    assert.ok(store.spray({...p,room:'home'},tag,0))
    assert.match(store.spray({...p,x:p.x-122814,z:p.z+37984},{...tag,x:tag.x-122814,z:tag.z+37984},0),/nobody paints/,'B2378: not by the memorial')
    assert.ok(store.spray(p,{...tag,z:15},0))
    assert.ok(store.spray(p,{...tag,x:NaN},0))
    assert.ok(store.spray(p,{...tag,text:'   '},0))
    assert.equal(store.spray(p,{...tag,text:' Tere\u0000    Tallinn! ',color:3,expires:1},0),null)
    assert.ok(store.spray(p,tag,1))
    store.close()
    store=graffiti(path)
    const week=7*dayMs
    assert.equal(store.list(0,0,week-1)[0].text,'Tere Tallinn!')
    assert.equal(store.list(0,0,week-1)[0].color,3)
    assert.deepEqual(store.list(4,0,1),[])
    assert.deepEqual(store.list(0,0,week),[])
    assert.equal(store.prune(week).changes,1)
    assert.equal(store.spray(p,tag,week),null)
  }finally{
    store.close()
    unlinkSync(path)
    rmdirSync(tmp)
  }
})