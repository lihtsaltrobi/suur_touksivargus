// B1181 (M113): passers-by remember a player who hit or frightened them, and shy away when they meet again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {remember,recall,shies,line,lines,kinds,near,again,cool} from '../public/grudge-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1181 a hit is remembered ten minutes, a fright five; a fright does not wipe out a hit', () => {
  const b=new Map()
  remember(b,'1,2,3','hit',0);assert.equal(recall(b,'1,2,3',599).what,'hit');assert.equal(recall(b,'1,2,3',601),null)
  remember(b,'a','scared',0);assert.ok(recall(b,'a',kinds.scared.for-1));assert.equal(recall(b,'a',kinds.scared.for+1),null)
  remember(b,'b','hit',0);remember(b,'b','scared',10);assert.equal(recall(b,'b',20).what,'hit')
  remember(b,'c','scared',0);remember(b,'c','hit',10);assert.equal(recall(b,'c',20).what,'hit')
  remember(b,'d','kissed',0);assert.equal(b.has('d'),false)
})

test('B1181 met close by, one shies once, again only after the player was further off and a while has passed', () => {
  const b=new Map();remember(b,'w','hit',0);const e=recall(b,'w',1)
  assert.equal(shies(e,near+1,1),false);assert.equal(shies(e,near-1,1),true)
  e.armed=false;e.met=1
  assert.equal(shies(e,near-1,2),false,'not again while still near')
  assert.equal(shies(e,again+1,30),false);assert.equal(shies(e,near-1,1+cool-1),false,'armed, but too soon')
  assert.equal(shies(e,near-1,1+cool),true)
  assert.equal(shies(null,1,1),false)
})

test('B1181 what they say fits what happened, the same for the same walker and moment', () => {
  assert.ok(lines.hit.includes(line('hit','x',5))&&lines.scared.includes(line('scared','x',5)))
  assert.equal(line('hit','-3000,2700,1',42.3),line('hit','-3000,2700,1',42.9))
})

test('B1181 hits by fist or car and frights by one\'s own shot or blast are kept; grudge.js runs them off', () => {
  assert.ok(read('melee.js').includes("remember(walker.id,'hit')"))
  assert.ok(read('rides.js').includes("if(typeof id==='string')remember(id,hit.strength>=3?'hit':'scared')"))
  const s=read('startle.js'),wp=read('weapons-play.js'),g=read('grudge.js')
  assert.ok(s.includes("if(mine&&act==='run'&&kind!=='fight')remember(o.id,'scared')"))
  assert.ok(wp.includes('trace(rays,g.tone,true)')&&wp.includes("startle(x,z,'blast',by===net.id)")&&wp.includes("startle(rays[0][0],rays[0][2],'shot',mine)"))
  assert.ok(g.includes('if(!o.fright)o.fright={x:p.x,z:p.z}')&&g.includes('bubble(o.actor,line(e.what,o.id,G.elapsed))'))
  assert.match(read('features.js'),/import '\.\/grudge\.js' \/\/ B1181\r?\n/)
})
