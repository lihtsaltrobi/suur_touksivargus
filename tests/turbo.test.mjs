// B1273: the Turbo 62 bays by Tallinn's car workshops (turbo-rules.js), and the game wired to them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bays,pad,reach,label,nearest,at,owns,world} from '../public/turbo-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('three bays, on Laki, in Kopli and in Kristiine, each a few steps from a car service building', () => {
  assert.deepEqual(bays.map(b=>b.name),['Laki','Kopli','Kristiine'])
  for(const b of bays){
    const d=Math.hypot(b.x-b.near.x,b.z-b.near.z)
    assert.ok(d<30,b.name+' is '+d.toFixed(1)+' m from the workshop')
    assert.ok(Math.hypot(b.x,b.z)>1000,b.name+' is away from the office')
    assert.ok(Math.abs(Math.hypot(...b.A)-1)<1e-9)
  }
  assert.equal(label(bays[1]),'Turbo 62 · Kopli')
})

test('a car stopped in a bay is in it; anywhere else it is not', () => {
  for(const b of bays){
    assert.equal(at(b.x,b.z),b);const q=world(b,0,pad.d/2-1);assert.equal(at(q.x,q.z),b)
    assert.equal(at(b.x+reach+.5,b.z),null)
    assert.equal(nearest(b.x+1,b.z).bay,b)
  }
  assert.equal(at(31,-3),null,'not by the office any more')
})

test('the bay frame turns with its heading: along is dir, across is square to it', () => {
  for(const b of bays){
    const f=world(b,0,1),s=world(b,1,0)
    assert.ok(Math.abs(f.x-b.x-b.A[0])<1e-9&&Math.abs(f.z-b.z-b.A[1])<1e-9)
    assert.ok(Math.abs((s.x-b.x)*b.A[0]+(s.z-b.z)*b.A[1])<1e-9)
    // three.js turns a group's +z to (sin a, cos a).
    assert.ok(Math.abs(Math.sin(b.a)-b.A[0])<1e-9&&Math.abs(Math.cos(b.a)-b.A[1])<1e-9)
    assert.ok(owns({x:Math.round(b.x/300)*300,z:Math.round(b.z/300)*300},b))
  }
})

test('the purchase, the map and the bays use the new places; the office has no bay', () => {
  assert.ok(read('rides.js').includes('turboBay(p.x,p.z)')&&!read('rides.js').includes('distance(workshop)'))
  assert.ok(read('spots.js').includes("turbo.map(b=>({kind:'shop',name:turboLabel(b),x:b.x,z:b.z}))"))
  assert.ok(!read('office-lot.js').includes('TURBO 62')&&!read('jobs.js').includes('export const workshop'))
  assert.match(read('features.js'),/import '\.\/turbo-art\.js' \/\/ B1273\r?\n/)
})
