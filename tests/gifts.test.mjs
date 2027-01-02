// B1483: Christmas gifts wait on the server for their receiver and open once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {giftStore} from '../server/gifts.mjs'
import {gifts,validGift,perDay,waiting,note} from '../public/gift-rules.js'
import {dayMs} from '../server/messages.mjs'
import {foodOf} from '../public/foods.js'

const anu={id:'aaaaaaaaaaaa',name:'Anu'},mari='bbbbbbbbbbbb',now=1_800_000_000_000

test('every gift has a price above what it gives and a treat or money inside',()=>{
  for(const [id,g] of Object.entries(gifts)){
    assert.ok(validGift(id));assert.ok(g.price>0&&g.line)
    if(!g.card)assert.ok(g.money?g.money<g.price:foodOf(g.food),id) // B2421: a postcard is only words
  }
  assert.equal(validGift('toString'),false)
  assert.match(note('Anu','ymbrik'),/Anu saatis sulle kingi: Rahaümbrik/)
})
test('a gift waits for its receiver and opens once',()=>{
  const s=giftStore()
  const r=s.send(anu,mari,'piparkoogid',now)
  assert.equal(r.gift.from,'Anu')
  assert.deepEqual(s.pending(mari,now+1000).map(g=>g.item),['piparkoogid'])
  assert.deepEqual(s.pending(anu.id,now),[])
  assert.equal(s.open(anu.id,r.gift.n),null,'only the receiver opens it')
  assert.deepEqual(s.open(mari,r.gift.n),{n:r.gift.n,from:'Anu',item:'piparkoogid'})
  assert.equal(s.open(mari,r.gift.n),null,'a second device finds it gone')
  assert.deepEqual(s.pending(mari,now),[])
})
test('bad gifts, gifts to yourself and too many are refused',()=>{
  const s=giftStore()
  assert.ok(s.send(anu,mari,'kuld',now).error)
  assert.ok(s.send(anu,anu.id,'glogi',now).error)
  assert.ok(s.send(anu,'x','glogi',now).error)
  for(let i=0;i<perDay;i++)assert.ok(s.send(anu,mari,'glogi',now+i).gift)
  assert.match(s.send(anu,mari,'glogi',now+10).error,/Täna/)
  assert.ok(s.send(anu,mari,'glogi',now+dayMs+10).gift,'a new day')
  const t=giftStore()
  for(let i=0;i<waiting;i++)assert.ok(t.send({id:String(i).padStart(12,'c'),name:'X'},mari,'glogi',now).gift)
  assert.match(t.send(anu,mari,'glogi',now).error,/ootel/)
})
test('old gifts and old counts are pruned',()=>{
  const s=giftStore()
  s.send(anu,mari,'glogi',now)
  s.prune(now+31*dayMs)
  assert.deepEqual(s.pending(mari,now+31*dayMs),[])
})
