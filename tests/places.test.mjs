import test from 'node:test'
import assert from 'node:assert/strict'
import {data,venues} from '../server/geo.mjs'
import {inside} from '../public/city.js'
import {readFileSync} from 'node:fs'
import {frontageFor,visit,doorway} from '../public/places.js'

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
test('B1453: E at a door goes straight in, with no Huvipunkt card and no Sisene button',()=>{
  const kino={id:155666,name:'Apollo Kino Kristiine'},other={id:73832,name:'5D Cinema'}
  assert.equal(doorway({x:0,z:0,places:[kino]}),'enter')
  assert.equal(doorway({x:0,z:0,places:[kino,other]}),'choose')
  assert.equal(doorway({x:0,z:0,places:[kino],info:true}),'info')
  const src=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
  // The card is for an information post only: no enter callback, no button to press.
  assert.match(src('hud.js'),/place\(places\)\{/)
  assert.doesNotMatch(src('hud.js'),/'Sisene'/)
  const prompt=src('prompts.js').match(/onPrompt\(170,[\s\S]*?\n\}\)\)/)[0]
  assert.match(prompt,/if\(kind==='enter'\)return go\(door\.places\[0\]\)/)
  assert.match(prompt,/ui\.place\(door\.places\)/)
  assert.doesNotMatch(src('prompts.js'),/Vali, kuhu siseneda/) // B1969: name plates beside the door, no window
  // The attribution the card carried stays in the map footer.
  assert.match(src('map-view.js'),/\$\('sources'\)\.textContent=.*Maa- ja Ruumiamet/)
})
