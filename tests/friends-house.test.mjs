// B2248: a friend in the Riigikogu thanks when the bill ends his way: the house, its count, the thanks once, the terms from before.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rules,houseOf,countOf,passed,thanks,cashOf,billOf,gameDay} from '../public/friends-rules.js'
import {dayMs,cityEpoch} from '../public/clock.js'
import {friendStore} from '../server/friends.mjs'
import {friendTick} from '../server/msg/friends.mjs'
import {moneyStore} from '../server/money.mjs'

const T=cityEpoch+gameDay(Date.UTC(2027,0,12,10))*dayMs+1000
const dice=(n=1)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const who=uid=>({uid,name:uid,room:'city'})
const setup=(o={})=>{const paid=[],s=friendStore(':memory:',{earn:(u,d)=>o.full?.()?null:(paid.push([u,d]),{cash:d}),...o});s.force(who('aaaaaaaaaaaa'),'mp');s.force(who('bbbbbbbbbbbb'),'minister');return {s,paid}}

test('the house: always so many, no side sure at the start, the count adds up and a tie does not pass',()=>{
  const r=dice();let yes=0,sure=0
  for(let i=0;i<3000;i++){
    const h=houseOf(r);assert.equal(h.yes+h.no+rules.open,rules.house);assert.ok(Math.min(h.yes,h.no)>=rules.least)
    const calls=[{yes:true,seats:3},{yes:false,seats:5},{yes:true,seats:rules.house}],c=countOf(h,calls,r);assert.equal(c.yes+c.no,rules.house);assert.equal(c.open,0);assert.equal(countOf(h,calls).open,0,'nobody votes for more than are open')
    const end=countOf(h,[],r);yes+=passed(end);sure+=passed(end)===h.yes>h.no
  }
  assert.ok(yes>1300&&yes<1700);assert.ok(sure>2100&&sure<2950,'the larger side mostly wins, not always: '+sure);assert.ok(!passed({yes:50,no:50}))
})
test('whoever votes with their head or not, a day of all the bills stays small',()=>{
  const r=dice(5),n=6000;let best=0,blind=0
  for(let i=0;i<n;i++)for(const clever of [0,1]){
    const h=houseOf(r),win=yes=>{let k=0;for(let j=0;j<40;j++)k+=passed(countOf(h,[{yes,seats:5}],r))===yes;return k/40*thanks(countOf(h),yes)}
    if(clever)best+=Math.max(win(true),win(false));else blind+=win(r()<.5)
  }
  const bills=864e5/dayMs;assert.ok(blind/n>3);assert.ok(best/n<rules.behind);assert.ok(best/n*bills+rules.cash<=500,'every bill, day and night: '+best/n*bills)
})
test('thanks come when the game day is over, once, only to the side that won; before that the vote pays nothing',()=>{
  const {s,paid}=setup({rand:dice(9)}),a=who('aaaaaaaaaaaa'),b=who('bbbbbbbbbbbb');let won=0,lost=0
  for(let d=0;d<30;d++){
    const now=T+d*dayMs,v=s.view(a,now),bill=billOf(now);assert.equal(v.house.yes+v.house.no+v.house.open,101);assert.equal(v.seats,3)
    const x=s.vote(a,true,now),y=s.vote(b,false,now);assert.equal(x.paid,0);assert.ok([rules.bonus,rules.behind].includes(x.waits));assert.equal(s.vote(a,true,now),'Already voted')
    const k=paid.length;assert.deepEqual(s.tick(now+dayMs-2000),[]);assert.equal(paid.length,k)
    const out=s.tick(now+dayMs);assert.equal(out.length,2);assert.equal(paid.length,k+1,'one side has won');assert.deepEqual(s.tick(now+dayMs),[]);assert.equal(paid.length,k+1)
    const [p,q]=out.map(o=>o.last);assert.equal(p.bill,bill.id);assert.equal(p.up+p.down,101);assert.equal(p.up,q.up);assert.equal(p.up>p.down,p.paid>0)
    assert.equal(paid.at(-1)[1],p.paid>0?x.waits:y.waits);assert.deepEqual(s.view(a,now+dayMs).last,p);p.paid>0?won++:lost++
  }
  assert.ok(won&&lost)
})
test('a full purse gets its thanks later, and a player who left gets them too',()=>{
  let full=true;const {s,paid}=setup({rand:dice(2),full:()=>full}),a=who('aaaaaaaaaaaa'),b=who('bbbbbbbbbbbb')
  s.vote(a,true,T);s.vote(b,false,T);assert.equal(s.tick(T+dayMs).length,1,'the side that lost is told');full=false;const out=s.tick(T+dayMs+9);assert.equal(out.length,1);assert.equal(paid.length,1);assert.equal(out[0].last.paid,paid[0][1])
})
test('before the new terms begin a vote is thanked at once as before, with nothing to wait for',()=>{
  const {s,paid}=setup({from:T+dayMs}),a=who('aaaaaaaaaaaa'),v=s.vote(a,true,T);assert.equal(v.paid,rules.was.bonus);assert.equal(v.waits,undefined);assert.equal(s.view(a,T).house,undefined)
  assert.deepEqual(s.tick(T+3*dayMs),[]);assert.deepEqual(paid.map(p=>p[1]),[50]);assert.equal(cashOf(T,T+1),150);assert.equal(cashOf(T+1,T+1),60)
  assert.equal(s.perk(a,'kevin',T),'No perk')
})
test('on a file: a restart between the vote and the count, two servers, books that agree, and the news to the voter alone',()=>{
  const dir=mkdtempSync(join(tmpdir(),'house-')),path=join(dir,'g.db'),a=who('aaaaaaaaaaaa')
  const open=now=>{const m=moneyStore(path,{TEST_CLOCK:'1',BANK_NOTICE_DAYS:'0'},false,{now}),s=friendStore(path,{money:m,rand:()=>.4,earn:(u,d,t)=>m.earn(u,d,t,'friends')});s.force(a,'mp');return {m,s}}
  try{
    let {m,s}=open(T);m.open(a.uid,'tab-aaaa-0001',T);const had=m.state(a.uid,T).cash;s.vote(a,true,T);const waits=s.view(a,T);assert.ok(waits.house);m.close()
    ;({m,s}=open(T+dayMs));const two=open(T+dayMs),sent=[],w={pals:s,money:m,peers:new Map([[1,a],[2,who('bbbbbbbbbbbb')]]),send:(k,o)=>sent.push([k,o])}
    friendTick(w,T+dayMs);assert.deepEqual(two.s.tick(T+dayMs),[],'the other server finds it done');friendTick(w,T+dayMs)
    const last=s.view(a,T+dayMs).last;assert.equal(two.m.state(a.uid,T).cash-had,last.paid);assert.equal(m.books.audit().off,0)
    const news=sent.filter(q=>q[1].friends?.count);assert.equal(news.length,1);assert.equal(news[0][0],1);two.m.close();m.close()
  }finally{rmSync(dir,{recursive:true})}
})
