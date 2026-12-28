// B2039: paying by card where a terminal stands: the euros leave the bank account on the server, not the pocket.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore,start} from '../server/money.mjs'
import {makePurse,wallet} from '../public/purse.js'
import {pay,funds,paid,setPayWay,payWay} from '../public/pay-rules.js'
import {buy as marketBuy} from '../public/market-rules.js'

const T='tab-card0001',U='tab-card0002'
const here=b=>b.id==='kalev'
function account(m,who,t0,euros){
  m.open(who,T,t0)
  assert.equal(m.bank(who,T,1,{choose:'kalev'},t0,here).result.ok,true)
  assert.equal(m.bank(who,T,2,{deposit:euros},t0,here).result.ok,true)
}

test('the server takes a card payment from the account, with a statement line, and refuses what it does not cover',()=>{
  const t0=1e12,m=moneyStore(':memory:',{})
  account(m,'me',t0,200)
  const before=m.state('me',t0),cash=before.cash,balance=before.bank.balance
  let r=m.change('me',T,3,-30,t0,{why:'shop',card:true})
  assert.equal(r.result.ok,true)
  assert.equal(r.state.cash,cash,'the pocket stays')
  assert.equal(r.state.bank.balance,balance-30)
  assert.equal(r.state.bank.log.at(-1)?.k??r.state.bank.log[0].k,'card')
  // More than the account: refused, nothing moves.
  r=m.change('me',T,4,-(balance),t0,{why:'shop',card:true})
  assert.deepEqual([r.result.ok,r.result.why],[false,'card'])
  assert.equal(r.state.bank.balance,balance-30)
  // A card cannot pay in, and without an account it is refused.
  assert.equal(m.change('me',T,5,10,t0,{card:true}).result.ok,false)
  m.open('other',T,t0)
  assert.equal(m.change('other',T,1,-5,t0,{card:true}).result.why,'card')
  assert.equal(m.state('other',t0).cash,start)
})
test('two tabs paying by card at once cannot take the account below zero',()=>{
  const t0=1e12,m=moneyStore(':memory:',{})
  account(m,'me',t0,100)
  const b=m.state('me',t0).bank.balance
  m.open('me',U,t0)
  const a=m.change('me',T,3,-b,t0,{card:true}),c=m.change('me',U,1,-b,t0,{card:true})
  assert.deepEqual([a.result.ok,c.result.ok],[true,false])
  assert.equal(m.state('me',t0).bank.balance,0)
})
test('the browser pays by card from the account it was told, the pocket untouched, and a refusal comes back',async()=>{
  const sent=[],notes=[]
  const p=makePurse({tab:'tab-card0003'}),stats=wallet({},p)
  p.bind({send:o=>sent.push(o),online:()=>true},{notice:t=>notes.push(t)})
  setPayWay('card')
  // Before the server's word there is no account: cash.
  assert.equal(funds(stats),start)
  p.hello();sent.shift()
  p.receive({cash:0,rev:1,ack:0,hello:true,bank:{bank:'kalev',balance:80}})
  assert.equal(funds(stats),80)
  assert.equal(pay(stats,30,'shop'),'card')
  assert.deepEqual(sent.shift(),{money:{seq:1,d:-30,why:'shop',clamp:undefined,card:true}})
  assert.equal(stats.money,0,'cash 0 and still bought')
  assert.equal(stats.card.left(),50)
  assert.equal(pay(stats,60,'shop'),'','neither covers it')
  assert.equal(sent.length,0)
  // The server refuses (another tab paid first): the notice says the card.
  p.receive({cash:0,rev:2,ack:1,bank:{bank:'kalev',balance:10},result:{seq:1,ok:false,why:'card'}})
  assert.match(notes.at(-1),/Kaart/)
  assert.equal(stats.card.left(),10)
  // Cash chosen: the card is not used.
  setPayWay('cash')
  assert.equal(payWay(),'cash')
  assert.equal(stats.card.left(),0)
  assert.equal(pay(stats,5,'shop'),'')
  setPayWay('card')
})
test('without a card (tests, offline) the rules pay cash as before, and a market stall takes a card',()=>{
  const stats={money:20}
  assert.equal(pay(stats,5),'cash');assert.equal(stats.money,15)
  assert.equal(pay(stats,50),'');assert.equal(stats.money,15)
  assert.equal(paid('card'),' · 💳');assert.equal(paid('cash'),'')
  const cardStats={money:0,card:{left:()=>40,pays:n=>n<=40}}
  const r=marketBuy(cardStats,{name:'Piparkook',price:3,line:'krõmps'})
  assert.equal(r.ok,true);assert.match(r.text,/💳/)
})
test('a shop takes the card, Alma äri only cash',async()=>{
  const {shops,buy}=await import('../public/shop-rules.js')
  const list=Array.isArray(shops)?shops:Object.values(shops),kribu=list.find(s=>s.id==='kribu'),alma=list.find(s=>s.id==='alma')
  let took=0
  const stats={money:0,card:{left:()=>500-took,pays:n=>n<=500-took&&(took+=n,true)}}
  const r=buy(stats,kribu,'kilusai')
  assert.equal(r.ok,true,r.text);assert.match(r.text,/💳/);assert.equal(stats.money,0);assert.ok(took>0)
  const v=buy(stats,alma,'vest')
  assert.equal(v.ok,false,'no cash, and the card does not pay at Alma');assert.match(v.text,/sul on €0/)
})
