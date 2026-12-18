// B1410: front-end developers in cat ears and knee socks about the IT hubs, nobody else changed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {hubs,hubAt,isDev,dev,ears,earInside,socks} from '../public/devs-rules.js'
import {wardrobe} from '../public/crowd.js'
import {hats} from '../public/appearance.js'
import {T} from '../public/art.js'
import {person} from '../public/person-art.js'

test('about every other walker near a hub is a developer, and nobody elsewhere', () => {
  for(const h of hubs){
    const n=Array.from({length:200},(_,s)=>isDev(s,h.x+h.r*.6,h.z)).filter(Boolean).length
    assert.ok(n>70&&n<130,h.name+' '+n)
    assert.equal(hubAt(h.x+h.r+1,h.z),null)
  }
  // Raekoja plats and the Balti jaam market are well away from all of them.
  for(const [x,z] of [[623,121],[-150,-260]])assert.ok(Array.from({length:200},(_,s)=>isDev(s,x,z)).every(d=>!d))
})

test('a developer shows bare calves, knee socks, trainers and ears no hat hides; the rest is the walker\'s own', () => {
  for(let s=0;s<200;s++){
    const w=wardrobe(s),d=dev(w,s)
    assert.ok([2,3].includes(d.fit[2]),'shorts or a skirt')
    assert.equal(d.fit[4],0)
    assert.ok([0,1].includes(d.fit[0]))
    assert.ok(!hats.includes(d.gear))
    assert.ok(d.ears>=0&&d.ears<ears.length&&d.socks>=0&&d.socks<socks.length)
    for(const k of ['model','skin','hairColor','bag','jewel'])assert.equal(d[k],w[k])
    // Black ears never on black or brown hair, white never on silver or blond.
    if([0,1].includes(w.hairColor))assert.notEqual(d.ears,0)
    if([4,6].includes(w.hairColor))assert.notEqual(d.ears,1)
  }
})

const count=(o,color)=>{let n=0;o.traverse(m=>{if(m.material?.color?.getHex()===color)n++});return n}
test('the figure gets two ears with pink insides and a sock with two stripes on each leg', () => {
  for(const s of [0,1,3,10]){
    const d=dev(wardrobe(s),s),o=person(new T.Group(),s%4,d)
    assert.equal(count(o,earInside),2)
    assert.ok(count(o,socks[d.socks][0])>=2)
    assert.ok(count(o,socks[d.socks][1])>=4)
  }
  // An ordinary walker gets neither; nor do socks show under trousers.
  assert.equal(count(person(new T.Group(),0,wardrobe(4)),earInside),0)
  const covered={...dev(wardrobe(1),1),fit:[1,0,0,1,0,6]}
  assert.equal(count(person(new T.Group(),1,covered),socks[covered.socks][0])-count(person(new T.Group(),1,{...covered,socks:undefined}),socks[covered.socks][0]),0)
})
