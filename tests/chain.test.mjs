// B1161 (M093): a blow pressed a moment early waits and goes as soon as it may.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {early,keep,queueable,kept,stale} from '../public/chain-rules.js'
import {moves} from '../public/fists.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1161 a punch or a kick pressed at most a quarter second early, or during a dodge, is kept', () => {
  assert.equal(kept('punch',200,false),true);assert.equal(kept('punch',early*1000+1,false),false);assert.equal(kept('kick',0,false),false,'not late')
  assert.equal(kept('kick',600,true),true,'during a dodge');assert.equal(kept('spin',100,false),false);assert.equal(kept('upper',100,true),false)
  assert.ok(queueable('punch')&&!queueable('spin'))
  assert.ok(moves.punch.cooldown-120<=early*1000,'a second punch a beat after the first is kept')
})

test('B1161 a kept press goes stale', () => {
  assert.equal(stale({at:1000},1000+keep*1000),false);assert.equal(stale({at:1000},1000+keep*1000+1),true)
})

test('B1161 melee.js keeps the early press and throws it in fight() the moment it may', () => {
  const m=read('melee.js')
  for(const s of ["if(kept(kind,m.cooldown-(now-lastStrike),evading(p.act,now)))queued={kind,at:now}",
    "else if(!pending&&n-lastStrike>=moves[queued.kind].cooldown&&!evading(p.act,n)){const k=queued.kind;queued=null;chained++;blow(k)}",
    "if(stale(queued,n)||w.game||p.ride||p.seat)queued=null"])assert.ok(m.includes(s),s)
})
