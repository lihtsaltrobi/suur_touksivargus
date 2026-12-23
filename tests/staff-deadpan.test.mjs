// B1788: about one in five of the staff answers a greeting with a long blank stare and a flat word (staff-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {zoomer,deadpan,reaction,idOf} from '../public/staff-rules.js'

test('B1788: about one in five, and always the same person for the same room', () => {
  const ids=Array.from({length:2000},(_,i)=>'place-'+(1000+i*37))
  const share=ids.filter(zoomer).length/ids.length
  assert.ok(share>.15&&share<.25,String(share))
  for(const id of ids.slice(0,50))assert.equal(zoomer(id),zoomer(id))
  assert.equal(typeof zoomer('shop-kribu'),'boolean')
})

test('B1788: the greeting picks a stare, a sigh, the phone or a shrug, each with a short Estonian answer', () => {
  const seen=new Set()
  for(let n=0;n<60;n++){
    const r=reaction(idOf('place-42'),n)
    assert.ok(deadpan.kinds.includes(r.kind))
    assert.ok(deadpan.replies[r.kind].includes(r.text))
    assert.ok(r.text.length<=40,r.text)
    seen.add(r.kind)
  }
  assert.equal(seen.size,4)
  assert.deepEqual(reaction(5,3),reaction(5,3))
  assert.ok(deadpan.stare>=1.5&&deadpan.stare<=3.5) // a long pause, not a wait
  for(const list of [...Object.values(deadpan.replies),deadpan.lines])for(const s of list)assert.doesNotMatch(s,/[A-Za-z]{3,} (is|the|you)\b/)
})

test('B1788: the stare opens the usual talk afterwards, and the menu talk of a shop gets it too', () => {
  const src=readFileSync(new URL('../public/staff.js',import.meta.url),'utf8')
  assert.match(src,/talk\(role\.title,r\.text,role\.topics\)/)
  assert.match(src,/shown\?\.flat&&shown\.speak/)
  assert.match(src,/lids\.visible=false/)
})
