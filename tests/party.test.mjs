// B2011: the party ("brigaad"): invitations, places, leaving, the evening, and what is left after a restart.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,party} from './mission-world.mjs'
import {P} from '../public/party-rules.js'

const invite=(a,b)=>a.ask({party:{invite:b.p.id}},P.inviteGap+100),yes=(b,k='yes')=>b.ask({party:{[k]:b.asks[0]?.id}},300)
test('one to six, by invitation and answer, one party a person',()=>{
  const g=world(),l=Array.from({length:8},(_,i)=>g.join('M'+i)),[a,b,c]=l
  invite(a,b);assert.equal(b.asks.length,1);assert.equal(b.party,null);assert.equal(a.party.members.length,1)
  yes(b);assert.deepEqual(b.party.members.map(q=>[q.m,q.name,q.id]),[[1,'M0',1],[2,'M1',2]]);assert.equal(b.party.m,2);assert.equal(b.party.lead,1)
  assert.ok(!JSON.stringify(b.party).includes('u-M'),'no identity goes to a page')
  for(const q of l.slice(2,6)){invite(b,q);yes(q)} // any of them may ask
  assert.equal(a.party.members.length,6);invite(a,l[6]);assert.equal(a.errors.at(-1),'full')
  invite(l[6],c);assert.equal(l[6].errors.at(-1),'other')
  invite(a,a);assert.equal(a.errors.at(-1),'self');a.ask({party:{invite:999}},2000);assert.equal(a.errors.at(-1),'away')
  c.ask({party:{leave:true}},300);assert.equal(c.party,null);assert.equal(a.party.members.length,5)
  invite(a,l[7]);yes(l[7]);assert.equal(l[7].party.m,3,'the free number')
  g.done()
})
test('a no holds for a while, an invitation ends by itself, one answer counts',()=>{
  const g=world(),[a,b,c]=['a','b','c'].map(n=>g.join(n))
  invite(a,b);invite(a,b);assert.equal(a.errors.at(-1),'invited');const id=b.asks[0].id
  yes(b,'no');invite(a,b);assert.equal(a.errors.at(-1),'refused')
  g.now+=P.refused;invite(a,b);g.now+=P.invite;b.ask({party:{yes:id}},300);assert.equal(b.errors.at(-1),'gone')
  invite(a,b);yes(b);b.ask({party:{yes:id}},300);assert.equal(b.errors.at(-1),'gone')
  invite(c,b);assert.equal(c.errors.at(-1),'other')
  // Who only asked somebody themselves is still free to go to others.
  const d=g.join('d'),e=g.join('e');invite(d,e);invite(a,d);yes(d);assert.equal(d.party.members.length,3)
  yes(e);assert.equal(e.party,null);assert.equal(e.errors.at(-1),'gone')
  g.done()
})
test('only the first one throws out; when they go the next one leads; the last one ends it',()=>{
  const g=world(),[a,b,c]=party(g,3,null,{x:0,z:0})
  b.ask({party:{kick:3}},300);assert.equal(b.errors.at(-1),'lead');assert.equal(c.party.members.length,3)
  a.ask({party:{kick:3}},300);assert.equal(c.party,null);assert.equal(a.party.members.length,2)
  a.ask({party:{leave:true}},300);assert.equal(b.party.lead,2)
  b.ask({party:{leave:true}},300);assert.equal(g.w.parties.parties.size,0);assert.equal(g.book.find('u-M2',g.now),null)
  g.done()
})
test('a place is kept five minutes, also for a second device',()=>{
  const g=world(),[a,b]=party(g,2,null,{x:0,z:0})
  b.quit();assert.equal(a.party.members[1].id,0);g.run((P.held-60e3));assert.equal(a.party.members.length,2)
  const again=g.join('M2',{x:0,z:0},'phone');assert.equal(again.party.m,2);assert.equal(a.party.members[1].id,again.p.id)
  // The computer is still there for a moment when the phone takes over (link.mjs): one place, no more.
  const pc=g.join('M2');assert.equal(a.party.members.length,2);again.p.stale=1;again.quit();assert.equal(pc.party.members.length,2);g.run(1000);assert.ok(a.party.members[1].id)
  pc.quit();g.run(P.held+2000);assert.equal(a.party.members.length,1);assert.equal(g.join('M2').party,null)
  g.done()
})
test('the evening ends, a stopped server\'s party goes on for who comes back in time',()=>{
  const g=world(),[a]=party(g,3,null,{x:0,z:0});g.run(2000);g.w.parties.saveAll(g.now)
  const h=world({path:g.file,now:g.now+30e3}),x=h.join('M2')
  assert.equal(x.party.members.length,3);assert.equal(x.party.members[0].id,0);assert.equal(h.join('M1').party.lead,1);assert.equal(h.join('ghost').party,null)
  h.close()
  const late=world({path:g.file,now:g.now+30e3+P.fresh+1000});assert.equal(late.join('M2').party,null);late.close()
  g.now+=P.evening;g.run(1500);assert.equal(a.party,null);g.done()
})
