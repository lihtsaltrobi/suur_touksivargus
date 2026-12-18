// B1576: the girls in the clubs: the first answer is always the boyfriend, then one to three funny no's, and now and then
// he turns up himself. Every line voiced, the girls with a woman's voice and him with a man's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {voiceId,voiceIds} from '../public/voice-rules.js'
import {spoken,collect} from '../tools/voice-lines.mjs'
import {kutt,tries,comes,voiced,talk,group,seedOf,say,near,spots,reach,names,fellows,buttons} from '../public/club-girls-rules.js'
import {plans} from '../public/staff-rules.js'

test('the first answer is always that she has a boyfriend', () => {
  for(const id of ['bar','place-156864','place-156625','place-156794'])for(let n=0;n<40;n++){
    const q=talk(seedOf(id),n)
    assert.ok(kutt.includes(q.first),q.first)
    assert.match(q.first,/kutt/i)
    assert.ok(q.who>=0&&q.who<3)
  }
  assert.ok(kutt.includes('Mul on kutt olemas.')&&kutt.includes('Mul on kutt olemas, ta on just WC-s.')&&kutt.includes('Kutt on olemas, aga sõbrannal ka.'))
})

test('then one to three different tries, each turned down', () => {
  const counts=new Set(),seen=new Set()
  for(let n=0;n<60;n++){
    const q=talk(seedOf('bar'),n)
    assert.ok(q.options.length>=1&&q.options.length<=3)
    assert.equal(new Set(q.options.map(o=>o[0])).size,q.options.length)
    counts.add(q.options.length);for(const o of q.options)seen.add(o[0])
    for(const [mine,no] of q.options){assert.ok(mine.length<=40,mine);assert.ok(no.length<=60,no)}
  }
  assert.deepEqual([...counts].sort(),[1,2,3])
  assert.equal(seen.size,tries.length,'every try comes up')
})

test('now and then the boyfriend comes with a line or two', () => {
  const s=seedOf('place-156864'),runs=Array.from({length:30},(_,n)=>talk(s,n))
  const come=runs.filter(q=>q.come)
  assert.ok(come.length>=8&&come.length<=12,'about one talk in three')
  for(const q of come)assert.ok(comes.includes(q.fellow)&&q.fellow.length>=1&&q.fellow.length<=2)
  for(const q of runs.filter(q=>!q.come))assert.equal(q.fellow,null)
})

test('three girls on a ring off the dance floor, clear of the club staff and customers', () => {
  for(const [id,kind] of [['bar','bar'],['place-156864','club'],['place-111438','club']]){
    const g=group(id,kind),c=spots[kind]
    assert.equal(g.girls.length,3)
    assert.equal(new Set(g.girls.map(q=>q.name)).size,3)
    for(const q of g.girls){
      assert.ok(names.includes(q.name))
      assert.ok(Math.abs(Math.hypot(q.x-c.x,q.z-c.z)-.62)<.01)
      // Facing the middle: a figure looks along -sin a, -cos a.
      const fx=-Math.sin(q.a),fz=-Math.cos(q.a),dx=c.x-q.x,dz=c.z-q.z,d=Math.hypot(dx,dz)
      assert.ok((fx*dx+fz*dz)/d>.99)
      assert.ok(q.seed>=0)
    }
    assert.ok(fellows.includes(g.fellow.name))
    assert.ok(near(g,{x:c.x+reach-.1,z:c.z})&&!near(g,{x:c.x+reach+.1,z:c.z}))
  }
  // The map club: off the 7 × 7 dance floor and the walls, away from where staff-rules.js puts customers.
  const c=spots.club
  assert.ok(c.x-.62>3.5&&c.x+.62<6.5&&Math.abs(c.z)+.62<6.5)
  for(const s of plans.club.spots)assert.ok(Math.hypot(s.x-c.x,s.z-c.z)>2.5)
  assert.ok(Math.hypot(plans.club.staff.x-c.x,plans.club.staff.z-c.z)>5)
  // Triinu baar: off the floor tiles (z ≤ -2.3) and the counter (x < -4.2), inside the 18 × 20 room.
  const b=spots.bar
  assert.ok(b.z-.62>-2.3&&b.x-1.4>-4.2&&b.x+.62<8.8)
})

test('the bar and the map clubs bring the girls in, the dancers, DJ and music stay', () => {
  const bar=readFileSync(new URL('../public/plugins/bar/index.js',import.meta.url),'utf8')
  assert.match(bar,/w\.clubGirls\?\.\(w,'bar','bar'\)/)
  assert.match(bar,/girls\?\.tick\(\)/);assert.match(bar,/girls\?\.exit\(\)/)
  for(const k of ['crowd.push','dj:person','setInterval(play,25)','dance(c.joints'])assert.ok(bar.includes(k),k)
  const src=readFileSync(new URL('../public/club-girls.js',import.meta.url),'utf8')
  assert.match(src,/place\.kind==='ooklubi'/)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/club-girls\.js'/)
})

test('every line is voiced: the girls a woman, the boyfriend a man; the player\'s buttons are not', () => {
  assert.equal(voiced.length,kutt.length+tries.length+comes.flat().length)
  for(const {text} of voiced)assert.ok(spoken(text),text)
  const rows=new Map(collect().map(r=>[r.id,r]))
  for(const {text,voice} of voiced){
    const r=rows.get(voiceId(text));assert.ok(r,text);assert.equal(r.voice,voice,text)
  }
  for(const t of [...kutt,...tries.map(t=>t[1])])assert.equal(rows.get(voiceId(t)).voice,'w')
  for(const t of comes.flat())assert.equal(rows.get(voiceId(t)).voice,'m')
  for(const t of [...tries.map(t=>t[0]),...Object.values(buttons)])assert.ok(!rows.has(voiceId(t)),t)
  // The dialog shows "Name: „line“"; the clip it asks for is the line's.
  assert.ok(voiceIds(say('Kertu',kutt[1])).includes(voiceId(kutt[1])))
  const ids=JSON.parse(readFileSync(new URL('../public/voice/ids.json',import.meta.url),'utf8'))
  for(const {text} of voiced)assert.ok(ids.includes(voiceId(text)),text)
})
