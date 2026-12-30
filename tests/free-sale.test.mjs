// B2248: in the week before a lower dividend the shares held when it was told are sold without the fee (server/invest.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'
import {trade,dealPrice,howOf,quoteFor} from '../public/invest-rules.js'
import {firmOf,falls,every} from '../public/firms.js'

const H=3600e3,D=24*H,T=Date.UTC(2026,11,30,12),up=T+7*D
// A file as the release before left it: `held` bought before the notice, `later` in the week, then this release opens it.
function run(fn,{held={},later={},opened=T+H,before=()=>{}}={}){
  const dir=mkdtempSync(join(tmpdir(),'free-')),path=join(dir,'g.db')
  const open=now=>{const m=moneyStore(path,{TEST_CLOCK:'1'},false,{now});return {m,b:investStore(m,{rand:()=>.5,now})}}
  try{
    let {m,b}=open(T-D)
    // what the notice's own release had not: the table, its step and the mark
    m.db.exec("DROP TABLE invest_free;DELETE FROM money_notice;UPDATE schema_steps SET step=3 WHERE store='invest'")
    m.db.prepare("INSERT INTO money_notice(id,told,start) VALUES ('interest',?,?)").run(T,up)
    m.open('a','tab-a-0001',T-D);m.adjust('a',500000,T-D,'cash')
    for(const [list,t] of [[held,T-D],[later,T+60000]])for(const id in list)assert.ok(!b.buyShare('a',id,list[id],t,b.market.price(id),'cash').error)
    before(m,b);m.close()
    ;({m,b}=open(opened))
    fn({m,b,open,free:(id,t=opened)=>b.view('a',t,true).firms.find(f=>f.id===id).free,cash:()=>m.state('a',opened).cash,
      sell(id,n,t=opened){b.claim('a',t);const c=b.market.price(id),was=m.state('a',t).cash,r=b.sellShare('a',id,n,t,c);return {...r,got:m.state('a',t).cash-was,p:dealPrice(firmOf(id),'sell',c,n)}}});m.close()
  }finally{rmSync(dir,{recursive:true})}
}
test('the fee is counted on the shares that are not free',()=>{
  assert.deepEqual(trade(1290,100,100),{value:129000,fee:0,cost:1290,gain:1290});assert.deepEqual(trade(1290,100,500),trade(1290,100,100))
  assert.equal(trade(1290,100,1).fee,99*1290/200);assert.equal(trade(1290,10,9).fee,100);assert.deepEqual(trade(1290,100,0),trade(1290,100))
  assert.deepEqual(howOf('limit:40'),{way:'limit',free:40});assert.deepEqual(howOf('market'),{way:'market',free:0})
  assert.deepEqual(every.filter(f=>f.rate>0&&!falls(f)).map(f=>f.id),[]);assert.ok(!falls(firmOf('TUULEK')))
})
test('held when it was told: sold without the fee, once',()=>run(e=>{
  assert.equal(e.free('KRAAN'),100);assert.equal(e.free('TUULEK'),0)
  const one=e.sell('KRAAN',60);assert.match(one.text,/tasuta/);assert.equal(one.got,Math.floor(one.p*60/100));assert.equal(e.free('KRAAN'),40)
  const c=e.b.market.price('KRAAN');assert.ok(!e.b.buyShare('a','KRAAN',200,T+H,c,'cash').error);assert.equal(e.free('KRAAN'),40,'a buy adds nothing')
  const two=e.sell('KRAAN',100);assert.equal(two.got,trade(two.p,100,40).gain);assert.equal(e.free('KRAAN'),0)
  const three=e.sell('KRAAN',100);assert.equal(three.got,trade(three.p,100).gain);assert.ok(!/tasuta/.test(three.text))
  assert.deepEqual(e.b.book.trades('a').list.filter(t=>t.side==='sell').map(t=>t.how),['market','market:40','market:60'])
  const t=e.sell('TUULEK',50);assert.equal(t.got,trade(t.p,50).gain)
},{held:{KRAAN:100,TUULEK:50}}))
test('bought after it was told: with the fee, also when this release comes later',()=>run(e=>{
  assert.equal(e.free('KRAAN'),100);assert.equal(e.free('PRAAMI'),0)
},{held:{KRAAN:100},later:{KRAAN:300,PRAAMI:50},opened:T+D}))
test('it ends with the week, with the time a price holds to press the button',()=>run(e=>{
  assert.equal(e.free('KRAAN',up-1),100);assert.equal(e.free('KRAAN',up),0)
  const late=e.sell('KRAAN',10,up+quoteFor);assert.equal(late.got-trade(late.p,10).gain,0)
},{held:{KRAAN:100}}))
test('a waiting sale is free too, and a restart changes nothing',()=>run(e=>{
  const set=c=>e.m.db.prepare("UPDATE invest_order SET cents=? WHERE who='a'").run(c)
  assert.ok(!e.b.orders.place('a','KRAAN','sell',30,900000,T+H).error);set(1);e.b.orders.run(T+H,['KRAAN'])
  assert.equal(e.free('KRAAN'),70);assert.equal(e.b.book.trades('a').list[0].how,'limit:30')
  e.m.close();const {m,b}=e.open(T+2*H);assert.equal(b.view('a',T+2*H,true).firms[0].free,70)
  assert.equal(b.orders.notes('a').filter(n=>/ilma tasuta/.test(n.text)).length,1);m.close();e.m.close=()=>{}
},{held:{KRAAN:100}}))
test('one press twice cannot sell free shares twice, and a refused sale uses none',()=>run(e=>{
  assert.ok(e.sell('KRAAN',101).error);assert.equal(e.free('KRAAN'),100)
  e.sell('KRAAN',100);assert.ok(e.sell('KRAAN',100).error);assert.equal(e.free('KRAAN'),0)
},{held:{KRAAN:100}}))
test('after the week nothing is kept or said',()=>run(e=>{assert.equal(e.free('KRAAN'),0);assert.deepEqual(e.b.orders.notes('a'),[])},{held:{KRAAN:100},opened:up+D}))
