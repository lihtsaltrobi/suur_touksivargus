import test from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../public/kutse-rules.js'

const S=n=>n*1000
test('a letter arrives only after a while, by chance, and a no costs nothing',()=>{
  const s=K.fresh()
  assert.equal(K.deliver(s,0,K.letter.after-1,0),false,'not right after joining')
  assert.equal(K.deliver(s,0,K.letter.after,K.letter.odds),false,'the roll missed')
  assert.equal(K.deliver(s,0,K.letter.after,0),true);assert.equal(K.stepOf(s),'letter')
  assert.equal(K.deliver(s,0,K.letter.after,0),false,'one letter at a time')
  const stats={money:10}
  assert.ok(K.decline(s,100));assert.equal(K.stepOf(s),'idle');assert.equal(stats.money,10)
  assert.equal(K.decline(s,100),false)
  assert.equal(K.deliver(s,100+K.letter.rest-1,K.letter.after,0),false,'rests after a no')
  assert.equal(K.deliver(s,100+K.letter.rest,K.letter.after,0),true)
})

test('the camp goes sticks → fire → tent → water → compass in order and pays once',()=>{
  const s=K.fresh(),stats={money:0}
  s.letter=true;assert.ok(K.accept(s));assert.equal(s.letter,false);assert.ok(!K.accept(s))
  assert.equal(K.stepOf(s),'sticks')
  assert.equal(K.light(s),false,'no fire without sticks');assert.equal(K.start(s,0),false)
  assert.equal(K.stickNear(s,K.sticks[2]),2)
  assert.ok(K.pick(s,2));assert.ok(!K.pick(s,2),'a stick is picked once');assert.ok(!K.pick(s,9))
  assert.equal(K.stickNear(s,K.sticks[2]),-1)
  assert.match(K.text(s,0),/1\/5.*1\/5/)
  for(let i=0;i<K.sticks.length;i++)K.pick(s,i)
  assert.equal(K.stepOf(s),'fire');assert.equal(K.pitch(s),false)
  assert.ok(K.light(s));assert.ok(K.pitch(s));assert.equal(K.finish(s,stats),0);assert.ok(K.drink(s))
  assert.equal(K.stepOf(s),'compass')
  assert.equal(K.check(s,K.checkpoint,0),'','no leg before the post')
  assert.ok(K.start(s,0));assert.equal(K.stepOf(s),'run')
  assert.equal(K.check(s,K.post,S(10)),'')
  assert.equal(K.check(s,K.checkpoint,S(K.leg.seconds)+1),'late');assert.equal(K.stepOf(s),'compass','try again')
  K.start(s,S(200))
  assert.equal(K.check(s,K.checkpoint,S(260)),'done')
  assert.equal(K.finish(s,stats),K.pay);assert.equal(stats.money,K.pay);assert.ok(s.badge);assert.equal(s.done,1)
  assert.equal(K.finish(s,stats),0,'paid once');assert.equal(stats.money,K.pay);assert.equal(K.stepOf(s),'idle')
})

test('a saved state comes back clean, mid-mission included',()=>{
  const s=K.fresh();K.accept(s);for(let i=0;i<K.sticks.length;i++)K.pick(s,i);K.light(s)
  const r=K.revive(JSON.parse(JSON.stringify(s)),0)
  assert.deepEqual(r,s)
  assert.deepEqual(K.revive(null,0),K.fresh())
  const bad=K.revive({on:true,sticks:[0,0,7,'x'],fire:true,tent:true,water:true,run:{until:1e15},done:-3,badge:'yes',next:1e15},0)
  assert.deepEqual(bad.sticks,[0]);assert.equal(bad.fire,false,'no fire without all sticks');assert.equal(bad.tent,false)
  assert.equal(bad.run,null);assert.equal(bad.done,0);assert.equal(bad.badge,false);assert.equal(bad.next,K.letter.rest)
  const run=K.fresh();K.accept(run);for(let i=0;i<5;i++)K.pick(run,i);K.light(run);K.pitch(run);K.drink(run);run.run={until:1e15}
  assert.equal(K.revive(run,0).run.until,S(K.leg.seconds),'a leg never ends later than one full leg')
  assert.ok(K.quit(run,0));assert.equal(K.stepOf(run),'idle')
})

test('the terrace sits on the Patarei shore, the pier runs out to sea, the compass points right',()=>{
  // The fortress (OSM relation 5192770) is within ~60 m inland of the terrace middle.
  assert.ok(Math.hypot(K.terrace.x-404,K.terrace.z+1386)<60)
  const end=K.terrace.world(0,K.pier.to),root=K.terrace.world(0,0)
  assert.ok(end.z<root.z-15,'out to the north')
  assert.ok(K.onPier(end.x,end.z)&&K.onPier(root.x,root.z)&&!K.onPier(end.x+10,end.z))
  for(const q of [K.scope,K.mailbox,K.stop,...K.bench])assert.ok(K.onPier(q.x,q.z,1.5),JSON.stringify(q))
  const l=K.terrace.local(K.scope.x,K.scope.z);assert.ok(Math.abs(l.u)<.02&&Math.abs(l.v-(K.pier.to-1.2))<.02)
  assert.equal(Math.round(K.bearing(K.camp,{x:K.camp.x,z:K.camp.z-5})),0);assert.equal(Math.round(K.bearing(K.camp,{x:K.camp.x+5,z:K.camp.z})),90)
  assert.ok(Math.abs(K.bearing(K.fire,K.checkpoint)-K.leg.bearing)<.5);assert.equal(K.point(230),'edel')
  assert.ok(Math.abs(Math.hypot(K.checkpoint.x-K.camp.x,K.checkpoint.z-K.camp.z)-K.leg.metres)<1)
  // Camp props stay apart, the camp is far outside Tallinn.
  const props=[K.fire,K.tent,K.spring,K.post,K.campStop,...K.sticks]
  for(const a of props)for(const b of props)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>4)
  assert.ok(K.camp.x>30000)
  // The telescope looks roughly north, towards Aegna.
  assert.ok(Math.abs(K.aim({x:K.scope.x,z:K.scope.z-100}))<1e-9)
})
