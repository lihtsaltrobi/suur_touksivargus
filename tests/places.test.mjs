import test from 'node:test'
import assert from 'node:assert/strict'
import {data,venues} from '../server/geo.mjs'
import {inside} from '../public/city.js'
import {frontageFor,visit} from '../public/places.js'

test('Rapla listing has provenance, an exterior door and a unique shared room',async()=>{
  const {places,blocks}=await data('tile',13,161)
  const club=places.find(o=>o.id===156864)
  assert.equal(club,venues.get(visit(club).id))
  assert.match(club.name,/Madhouse/)
  assert.match(club.address,/Kauba tn 2/)
  assert.equal(club.date,'28.03.2019')
  assert.equal(club.source,'PuhkaEestis.ee')
  assert.match(club.site,/clubmadhouse/)
  const door=frontageFor(club,blocks,inside)
  assert.ok(door&&!blocks.some(b=>inside(b,door.x,door.z,.6)))
  assert.equal(frontageFor(club,[],inside),undefined)
  assert.notEqual(visit(club).id,visit(places.find(o=>o.kind==='kino')).id)
})

test('public venue cards only carry selected public fields and web links',()=>{
  assert.ok(venues.size>4000)
  for(const place of venues.values()){
    assert.ok(place.name&&Number.isSafeInteger(place.id))
    for(const url of [place.site,place.url])if(url)assert.match(url,/^https?:\/\//)
    assert.ok(!('telefon' in place||'email' in place))
  }
})