// B1042: Treener Välk sells a minute of one superpower in Otepää and on Elva street in Tartu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coach,spots,kinds,power,on,left,height,safe} from '../public/powers-rules.js'
import {places as starts} from '../public/start-rules.js'

test('B1042 a power lasts a minute and then wears off; only one kind is on',()=>{
  const p=power('jump',1000)
  assert.equal(p.until,1000+coach.seconds*1000);assert.ok(on(p,'jump',1001));assert.ok(!on(p,'speed',1001));assert.ok(!on(p,'jump',p.until))
  assert.equal(left(p,1000),coach.seconds);assert.equal(left(p,p.until+5),0);assert.equal(power('fly',0),null);assert.ok(!on(null,'jump',0))
})

test('B1042 the super jump goes over twice as high and still lands without harm; the others are bounded',()=>{
  assert.ok(height(kinds.jump.jump)>2*height(1));assert.ok(safe(kinds.jump.jump),'no fall damage from its own jump')
  assert.ok(kinds.speed.pace>1&&kinds.speed.pace<2);assert.ok(kinds.shield.take>0&&kinds.shield.take<1)
  for(const k of Object.values(kinds))assert.ok(k.name&&k.text)
})

test('B1042 the coach stands in Otepää by Lipuväljak and on Elva street in Tartu',()=>{
  const ote=starts.find(s=>s.id==='otepaa'),at=spots.find(s=>s.id==='otepaa')
  assert.ok(Math.hypot(at.x-ote.x,at.z-ote.z)<10,'by the Otepää start on Lipuväljak')
  const elva=spots.find(s=>s.id==='elva'),tartu=starts.find(s=>s.id==='tartu')
  const d=Math.hypot(elva.x-tartu.x,elva.z-tartu.z);assert.ok(d>1000&&d<3000,'a couple of km from Raekoja plats')
})

test('B1042 the game wires the coach, the jump, the pace and the tougher skin',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.ok(src('features.js').includes("import './powers.js' // B1042"))
  // B1627: the vest and the skin through the rule the server shares (health-rules.js taken).
  assert.ok(src('wounds.js').includes('taken(amount,stats.armour,G.toughness)'))
  assert.ok(src('powers.js').includes("purse.change(-coach.price,'power-'+kind)"),'paid with its reason, so the server knows the skin is on')
  const m=src('powers.js');assert.ok(m.includes('G.vy+=lift*(kinds.jump.jump-1)'));assert.ok(m.includes('G.pace=(G.pace??1)*kinds.speed.pace'));assert.ok(m.includes('onFrame(224,'))
  assert.ok(src('uphill.js').includes('onFrame(223,'),'the pace is multiplied after uphill.js sets it')
})
