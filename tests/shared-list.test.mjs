// B1732: the lists rides.js and others keep between frames (shared-list.js) stay right when things are added, moved and removed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {sharedList,tileList} from '../public/shared-list.js'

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
