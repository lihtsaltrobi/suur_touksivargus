// B1732: the lists rides.js and others keep between frames (shared-list.js) stay right when things are added, moved and removed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {sharedList,tileList,around} from '../public/shared-list.js'

test('the rides of the shared state: made anew with a new state only, right after each change',()=>{
  const rides=sharedList('ride:'),a={id:'a',x:1},b={id:'b',x:2},first={'ride:a':a,'door:1,2':{x:1},'ride:b':b,'ride:c':null}
  const list=rides(first)
  assert.deepEqual(list,[a,b]) // no doors, and none that was taken away
  assert.equal(rides(first),list)
  const moved={...a,x:9},c={id:'c',x:3}
  assert.deepEqual(rides({'ride:a':moved,'ride:b':b,'ride:c':c}),[moved,b,c])
  assert.deepEqual(rides({'ride:c':c}),[c])
  assert.deepEqual(rides({}),[])
  assert.deepEqual(list,[a,b]) // what was handed out stays as it was
  // Two callers do not disturb each other.
  const horses=sharedList('horse:'),state={'horse:1':a,'ride:b':b}
  assert.deepEqual([horses(state),rides(state)],[[a],[b]])
})

test('the walls of all the tiles: the same list until a tile comes, goes, grows or is made anew',()=>{
  const walls=tileList('solids'),one={solids:[1,2]},two={solids:[3]},none={}
  const tiles=new Map([['0,0',one],['1,0',two],['2,0',none]])
  const list=walls(tiles.values())
  assert.deepEqual(list,[1,2,3])
  assert.equal(walls(tiles.values()),list)
  one.solids.push(4)
  assert.deepEqual(walls(tiles.values()),[1,2,4,3])
  assert.deepEqual(list,[1,2,3])
  none.solids=[5]
  assert.deepEqual(walls(tiles.values()),[1,2,4,3,5])
  tiles.set('1,0',{solids:[6]}) // made anew, as long as before
  assert.deepEqual(walls(tiles.values()),[1,2,4,6,5])
  tiles.delete('0,0')
  assert.deepEqual(walls(tiles.values()),[6,5])
  tiles.clear()
  assert.deepEqual(walls(tiles.values()),[])
})

test('B1982: the rides near the player are found once and serve until something is another',()=>{
  const find=around(),list=[],shared=[{id:'s'},{id:'t3'}]
  for(let i=0;i<300;i++)list.push({id:'t'+i,x:i*5,z:0});list.push({id:'t2',x:1,z:1},{id:'ferry',x:9000,z:0,deck:{}})
  const near=(x,range=120,now=0)=>find(list,shared,x,0,range,now)
  const a=near(0),ids=a.map(v=>v.id)
  assert.ok(ids.includes('ferry')&&!ids.includes('t3')&&ids.filter(i=>i==='t2').length===1&&a.length<35)
  // Until it is looked at again nobody within the range is missing.
  for(const x of [0,4,9.9,-9.9])for(const v of list)if(v.id!=='t3'&&!v.deck&&Math.abs(v.x-x)<=120)assert.ok(near(x).some(q=>q.id===v.id),x+' '+v.id)
  assert.equal(near(5,120,.9),a,'the same list');assert.notEqual(near(5,120,1.1),a)
  const b=near(300,120,1.2);assert.ok(b.some(v=>v.x===400)&&!b.some(v=>v.x===0))
  assert.ok(near(300,240,1.2).some(v=>v.x===540),'a wider range');list.push({id:'new',x:301,z:0});assert.ok(near(300,240,1.2).some(v=>v.id==='new'))
  assert.ok(find(list,[{id:'new'}],300,0,240,1.2).every(v=>v.id!=='new'),'one in the shared state is where that says')
})
