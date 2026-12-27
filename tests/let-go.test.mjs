// B1982: what was taken out of the city is not held by the tables of the walks (public/freeze.js, public/draw-list.js, public/nearcast.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {T} from '../public/art.js'
import {share} from '../public/game.js'
import {hold,layout,listed,spots,spotOf} from '../public/freeze.js'

setFlagsFromString('--expose-gc');const gc=runInNewContext('gc')
const collect=async()=>{for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,5))}}
const scene=listed(hold(new T.Scene()));share({scene,camera:new T.PerspectiveCamera()})
// A tile: a kept group, in it a holder that moves, and in that what it holds.
const tile=()=>{const g=hold(new T.Group()),holder=new T.Group(),part=new T.Mesh();holder.add(part);g.add(holder);return {g,holder,part}}

test('a tile that was taken down is not kept by the table of what each thing hung on',async()=>{
  const refs=[]
  ;(()=>{for(let i=0;i<10;i++){const {g,holder,part}=tile();scene.add(g);for(let k=0;k<4;k++)scene.updateMatrixWorld();assert.equal(spots.home[spotOf(holder)],spotOf(g));refs.push(new WeakRef(g),new WeakRef(holder),new WeakRef(part));g.removeFromParent()}})()
  for(let i=0;i<80;i++)scene.updateMatrixWorld()
  layout.added.length=0 // (draw-list.js empties it for each picture)
  await collect();assert.equal(refs.filter(r=>r.deref()).length,0)
})
test('and the table tells what a thing hangs on after it was hung elsewhere, also past its first size',()=>{
  const a=tile(),b=tile();scene.add(a.g,b.g);for(let k=0;k<20;k++)scene.updateMatrixWorld()
  const s=spotOf(a.holder);b.g.add(a.holder);scene.updateMatrixWorld();scene.updateMatrixWorld();assert.equal(spots.home[s],spotOf(b.g))
  const room=spots.is.length;while(spots.is.length===room)spotOf({});assert.equal(spots.home[s],spotOf(b.g));assert.equal(spots.home[spotOf({})],-1)
})
