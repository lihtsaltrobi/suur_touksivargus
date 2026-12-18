// B1564: selling Lapitalu's produce: the price (base × season × policy × supply), the supply fading, the market's day
// cap, the farm stall's listing, the places, the purse transfer, the server store and the handler.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dayMs} from '../public/clock.js'
import {produce,items,seasonFx,policies,policyOf,supply,decay,supplyFx,unitPrice,quote,fit,dayCap,reviveHave,add,takeOut,
  reviveStall,put,off,askFor,stallMost,priceMost,stallAt,stallSpot,stallNear,stallWorld,market,euro} from '../public/farm-trade-rules.js'
import {sets,bedNear,postNear,world,middle,fieldX,crops} from '../public/farm-rules.js'
import {troughNear,stallSpot as zooSpot,paddock,kinds} from '../public/farm-animals-rules.js'
import {ingredients} from '../public/bake-rules.js'
import {goods} from '../public/cotton-rules.js'
import {covered} from '../public/balta.js'
import {gunStall,farmStall,hall} from '../public/market-front.js'
import {parties} from '../public/parody-names.js'
import {moneyStore,start} from '../server/money.mjs'
import {tradeStore} from '../server/farm-trade.mjs'
import {farmStore} from '../server/farm.mjs'
import {farm as handler} from '../server/msg/farm.mjs'

test('B1564 every farm product is sellable and kept where the farm puts it',()=>{
  for(const c of Object.values(crops))assert.ok(produce[c.crop],c.crop)
  for(const k of Object.values(kinds))assert.ok(produce[k.item],k.item)
  for(const k of items){
    const c=produce[k]
    assert.ok(c.store==='varud'?goods[k]:ingredients[k],k)
    assert.ok(c.base>0&&seasonFx.winter[c.kind]&&seasonFx.summer[c.kind],k)
  }
  for(const q of parties)assert.ok(policies[q.id],q.id)
  assert.equal(policyOf(null).f,1)
})

test('B1564 the price: base × season × policy × supply, never under 40 % for the glut',()=>{
  assert.equal(unitPrice('kartulid','summer',null,0),2.25)
  assert.equal(unitPrice('kartulid','winter',null,0),3.13)
  assert.equal(unitPrice('kartulid','summer','seapraad',0),2.81)
  assert.equal(unitPrice('kartulid','summer','tousk',0),2.03)
  assert.equal(unitPrice('kartulid','summer',null,100),1.13)
  assert.equal(unitPrice('kartulid','summer',null,1000),unitPrice('kartulid','summer',null,supply.scale*(1-supply.floor)))
  assert.equal(supplyFx(0),1);assert.equal(supplyFx(500),supply.floor)
  // Tomatoes from the glasshouse are dearest in winter.
  assert.ok(unitPrice('tomatid','winter',null,0)>unitPrice('tomatid','summer',null,0))
  // Each unit a little cheaper than the one before.
  const q=quote('vill',10,'summer',null,0)
  assert.ok(q.euros<10*unitPrice('vill','summer',null,0)&&q.euros>9*unitPrice('vill','summer',null,10))
  assert.equal(q.after,unitPrice('vill','summer',null,10))
  assert.equal(euro(2.5),'€2,50');assert.equal(euro(3),'€3')
})

test('B1564 the supply halves every game day; the day cap sells only what fits',()=>{
  assert.equal(decay({n:100,at:0},0),100)
  assert.equal(decay({n:100,at:0},supply.half),50)
  assert.equal(supply.half,dayMs)
  assert.equal(decay(null,5),0);assert.equal(decay({n:100,at:10},0),100)
  const all=quote('vill',20,'summer',null,0).euros
  assert.ok(all>40)
  const m=fit('vill',20,'summer',null,0,40)
  assert.ok(m>0&&m<20&&quote('vill',m,'summer',null,0).euros<=40&&quote('vill',m+1,'summer',null,0).euros>40)
  assert.equal(fit('vill',5,'summer',null,0,0),0)
})

test('B1564 the count of farm produce and a stall listing are checked',()=>{
  assert.deepEqual(reviveHave({kartulid:3,raha:9,piim:-1,munad:2.5,vill:5000}),{kartulid:3,vill:999})
  const h={};assert.ok(add(h,'piim',2));assert.ok(!add(h,'jahu',1));assert.ok(!add(h,'piim',0))
  assert.ok(!takeOut(h,'piim',3));assert.ok(takeOut(h,'piim',2));assert.deepEqual(h,{})
  const rows=[]
  assert.equal(put(rows,'kartulid',5,3),'');assert.equal(put(rows,'kartulid',2,4),'');assert.deepEqual(rows,[{k:'kartulid',n:7,price:4}])
  assert.ok(put(rows,'piim',1,0));assert.ok(put(rows,'piim',1,priceMost+1));assert.ok(put(rows,'piim',0,2));assert.ok(put(rows,'raha',1,2))
  assert.ok(put(rows,'kartulid',99,4),'a row holds at most 99')
  for(const k of ['piim','munad','vill'])assert.equal(put(rows,k,1,2),'')
  assert.equal(rows.length,stallMost);assert.ok(put(rows,'kurgid',1,2))
  assert.deepEqual(off(rows,'piim',1),{k:'piim',n:1,price:2});assert.equal(rows.length,stallMost-1)
  assert.equal(off(rows,'kartulid',8),null);assert.equal(off(rows,'kapsas',1),null)
  assert.deepEqual(reviveStall([{k:'piim',n:2,price:3},{k:'piim',n:1,price:3},{k:'x',n:1,price:1},{k:'vill',n:0,price:1},null,{k:'munad',n:1,price:2.5}]),[{k:'piim',n:2,price:3}])
  assert.equal(askFor('kartulid',2.25),3);assert.equal(askFor('kartulid',.3),1);assert.equal(askFor('vill',99),priceMost)
})

test('B1564 the farm stalls stand between the beds, clear of the posts, troughs and Loomaturg; the market stall is in the courtyard',()=>{
  for(let i=0;i<sets;i++){
    const s=stallSpot(i),a=stallAt(i)
    assert.equal(stallNear(s),i)
    assert.equal(bedNear(s),null,'no bed prompt at stall '+i)
    assert.equal(postNear(s),-1,'no post prompt at stall '+i)
    assert.equal(troughNear(s,sets),-1,'no trough prompt at stall '+i)
    assert.ok(Math.hypot(s.x-zooSpot.x,s.z-zooSpot.z)>2)
    assert.ok(a.z+a.d/2<paddock.z0,'in front of the paddock fence')
    assert.ok(a.x-a.w/2>fieldX(i)+1.6&&a.x+a.w/2<fieldX(i)+2.9,'between the beds')
    const q=stallWorld(i);assert.ok(Math.hypot(q.x-middle.x,q.z-middle.z)<30)
    assert.deepEqual(q,world(s.x,s.z))
  }
  assert.deepEqual(market,{...hall.world(farmStall.u,55.2),name:market.name})
  assert.ok(!covered(market.x,market.z),'outside the hall')
  assert.ok(Math.hypot(market.x-gunStall.counter.x,market.z-gunStall.counter.z)>6,'apart from Padrunipunker')
})

test('B1564 the purse transfer: both purses at once, the payee under the earning caps, even offline',()=>{
  const now=1e12,money=moneyStore(':memory:',{MONEY_CREDIT_MAX:'100'})
  money.open('a','tab-aaaaaaaa',now);money.open('b','tab-bbbbbbbb',now)
  assert.deepEqual(money.transfer('a','a',5,now),{error:'bad'})
  assert.deepEqual(money.transfer('a','b',start+1,now),{error:'short'})
  assert.deepEqual(money.transfer('a','b',101,now),{error:'earn'})
  assert.deepEqual(money.transfer('a','nobody',5,now),{error:'bad'})
  const r=money.transfer('a','b',30,now)
  assert.equal(r.from.cash,start-30);assert.equal(r.to.cash,start+30)
  assert.equal(money.state('a',now).cash,start-30);assert.equal(money.state('b',now).cash,start+30)
  money.close()
})

const ctx={season:'summer',party:null}
test('B1564 the store: the market sale takes from the count, pays, lowers the price and keeps the day cap',()=>{
  const now=1e12,money=moneyStore(':memory:',{}),t=tradeStore(':memory:',money)
  money.open('a','tab-aaaaaaaa',now)
  assert.equal(t.sell('a','kartulid',1,now,ctx).error,'Sul pole nii palju talukaupa')
  assert.ok(t.credit('a','kartulid',10,now));assert.ok(!t.credit('a','jahu',1,now))
  const before=t.prices(now,ctx).find(q=>q.k==='kartulid').price
  assert.equal(t.sell('a','kartulid',11,now,ctx).error,'Sul pole nii palju talukaupa')
  assert.equal(t.sell('a','kartulid',0,now,ctx).error,'?')
  const r=t.sell('a','kartulid',10,now,ctx)
  assert.equal(r.sold.n,10);assert.equal(r.sold.paid,quote('kartulid',10,'summer',null,0).euros);assert.equal(r.money.cash,start+r.sold.paid)
  assert.equal(r.sold.before,before)
  const after=t.prices(now,ctx).find(q=>q.k==='kartulid').price
  assert.ok(after<before);assert.equal(after,r.sold.after)
  assert.deepEqual(t.have('a'),{})
  assert.equal(t.soldAt('kartulid',now),10)
  assert.ok(Math.abs(t.soldAt('kartulid',now+dayMs)-5)<1e-9,'half a game day later')
  // The day cap: wool sells until €150 is paid today, then not; the rest stays in the count.
  t.credit('a','vill',99,now)
  const v=t.sell('a','vill',99,now,ctx)
  assert.ok(v.sold.n<99);assert.ok(r.sold.paid+v.sold.paid<=dayCap)
  assert.equal(t.have('a').vill,99-v.sold.n)
  assert.match(t.sell('a','vill',5,now,ctx).error,/€150 päevas|vähest/)
  assert.equal(t.view('a',now,ctx,['','','','']).left,dayCap-r.sold.paid-v.sold.paid)
  // A new game day: the market buys again.
  assert.ok(t.sell('a','vill',1,now+dayMs,ctx).sold)
  t.close();money.close()
})

test('B1564 the store: a stall sale moves the money buyer → holder and the goods holder → buyer, and persists',()=>{
  const dir=mkdtempSync(join(tmpdir(),'trade-'))
  try{
    const path=join(dir,'g.db'),now=1e12
    let money=moneyStore(path,{}),t=tradeStore(path,money)
    money.open('a','tab-aaaaaaaa',now);money.open('b','tab-bbbbbbbb',now)
    assert.equal(t.put('a','munad',3,4,now).error,'Sul pole nii palju talukaupa')
    t.credit('a','munad',5,now)
    assert.ok(t.put('a','munad',3,0,now).error,'no free eggs')
    assert.deepEqual(t.put('a','munad',3,4,now).rows,[{k:'munad',n:3,price:4}])
    assert.deepEqual(t.have('a'),{munad:2})
    assert.equal(t.buy('a','a','munad',1,now).error,'See on sinu enda lett')
    assert.equal(t.buy('b','a','munad',4,now).error,'Seda letil enam pole')
    assert.equal(t.buy('b','','munad',1,now).error,'Sel letil pole kedagi')
    const r=t.buy('b','a','munad',2,now)
    assert.deepEqual(r.bought,{k:'munad',n:2,paid:8,price:4})
    assert.equal(r.from.cash,start-8);assert.equal(r.to.cash,start+8)
    assert.deepEqual(t.have('b'),{munad:2})
    t.close();money.close()
    money=moneyStore(path,{});t=tradeStore(path,money)
    assert.deepEqual(t.stalls(['a','b']),[[{k:'munad',n:1,price:4}],[]])
    assert.equal(money.state('a',now).cash,start+8)
    // Too poor: nothing moves.
    t.credit('a','vill',1,now);t.put('a','vill',1,priceMost,now)
    money.transfer('b','a',start-8-10,now)
    assert.equal(t.buy('b','a','vill',1,now).error,'Raha ei jätku')
    assert.equal(t.stalls(['a'])[0].find(q=>q.k==='vill').n,1)
    assert.deepEqual(t.back('a','vill',now).back,{k:'vill',n:1});assert.equal(t.have('a').vill,1)
    assert.equal(t.back('a','vill',now).error,'Seda letil pole')
    t.close();money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('B1564 the handler: a harvest is counted, sold at the market, put on the stall and bought by another, offline too',()=>{
  const now=1e12,money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money),trade=tradeStore(':memory:',money),sent=[]
  const me={money:{tab:'tab-aaaaaaaa'}},other={money:{tab:'tab-bbbbbbbb'}}
  money.open('uid-a',me.money.tab,now);money.open('uid-b',other.money.tab,now)
  const pa={id:1,uid:'uid-a',name:'Mari',room:'city',...world(0,5)},pb={id:2,uid:'uid-b',name:'Jüri',room:'city',...world(0,5)}
  const peers=new Map([[me,pa],[other,pb]])
  const w={farm,money,trade,peers,send:(s,m)=>sent.push([s,m]),testClock:true}
  const ca={},cb={}
  const to=(s,f)=>sent.filter(([q,m])=>q===s&&(f==='money'?m.money:m.farm?.[f]!==undefined)).map(([,m])=>f==='money'?m.money:m.farm[f])
  let n=now
  const go=(s,p,c,o)=>{n+=300;handler.farm({farm:o},{s,p,now:n,c,w})}
  // A potato harvest: claim, dig, sow, skip the growing time, harvest.
  go(me,pa,ca,{claim:0});go(me,pa,ca,{till:0});go(me,pa,ca,{sow:0,crop:'kartul'});go(me,pa,ca,{skip:3*1440});go(me,pa,ca,{harvest:0})
  const got=to(me,'got').at(-1)
  assert.ok(got.n>0);assert.deepEqual(trade.have('uid-a'),{kartulid:got.n})
  // Not at the market: refused. At the market: sold, the purse told.
  go(me,pa,ca,{trade:{sell:'kartulid',n:1}})
  assert.match(to(me,'trade').at(-1).error,/Balti Jaama Turule/)
  Object.assign(pa,{x:market.x,z:market.z})
  go(me,pa,ca,{trade:{sell:'kartulid',n:1}})
  const sold=to(me,'trade').at(-1)
  assert.equal(sold.sold.n,1);assert.equal(to(me,'money').at(-1).cash,start+sold.sold.paid)
  assert.equal(sold.have.kartulid,got.n-1);assert.equal(sold.prices.length,items.length)
  assert.equal(sold.policy.f,1)
  // Too soon after: told to wait, nothing sold.
  handler.farm({farm:{trade:{sell:'kartulid',n:1}}},{s:me,p:pa,now:n+10,c:ca,w})
  assert.equal(to(me,'trade').at(-1).error,'Oota hetk');assert.equal(trade.have('uid-a').kartulid,got.n-1)
  trade.credit('uid-a','kartulid',4,n) // the next harvest
  // The stall: only at your own.
  go(me,pa,ca,{trade:{put:'kartulid',n:2,price:3}})
  assert.match(to(me,'trade').at(-1).error,/talu leti/)
  Object.assign(pa,stallWorld(0))
  go(me,pa,ca,{trade:{put:'kartulid',n:2,price:3}})
  assert.deepEqual(to(me,'trade').at(-1).put,{k:'kartulid',n:2,price:3})
  assert.deepEqual(to(other,'trade').at(-1).stalls[0],[{k:'kartulid',n:2,price:3}],'everyone sees the stall')
  go(other,pb,cb,{trade:{buy:'kartulid',slot:0}})
  assert.match(to(other,'trade').at(-1).error,/leti juurde/)
  // Mari goes offline; Jüri buys at her stall; her purse is paid all the same.
  peers.delete(me);sent.length=0
  Object.assign(pb,stallWorld(0))
  const cashA=money.state('uid-a',n).cash
  go(other,pb,cb,{trade:{buy:'kartulid',slot:0}})
  assert.deepEqual(to(other,'trade').at(-1).bought,{k:'kartulid',n:1,paid:3,price:3})
  assert.equal(to(other,'money').at(-1).cash,start-3)
  assert.equal(money.state('uid-a',n).cash,cashA+3)
  assert.deepEqual(trade.have('uid-b'),{kartulid:1})
  // Online again, she hears of the next sale.
  peers.set(me,pa)
  go(other,pb,cb,{trade:{buy:'kartulid',slot:0}})
  assert.deepEqual(to(me,'trade').find(m=>m.sale)?.sale,{k:'kartulid',n:1,paid:3,by:'Jüri'})
  assert.equal(to(me,'money').at(-1).cash,cashA+6)
  go(other,pb,cb,{trade:{buy:'kartulid',slot:0}})
  assert.equal(to(other,'trade').at(-1).error,'Seda letil enam pole')
  // A test server gives produce; a real one does not.
  go(me,pa,ca,{trade:{test:{k:'vill',n:3}}})
  assert.deepEqual(to(me,'trade').at(-1).gave,{k:'vill',n:3});assert.equal(trade.have('uid-a').vill,3)
  w.testClock=false
  go(me,pa,ca,{trade:{test:{k:'vill',n:3}}});assert.equal(trade.have('uid-a').vill,3)
})

test('B1564 the policy of the party in power reaches the price',()=>{
  const now=1e12,money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money),trade=tradeStore(':memory:',money),sent=[]
  const me={money:{tab:'tab-aaaaaaaa'}}
  money.open('uid-a',me.money.tab,now)
  const p={id:1,uid:'uid-a',name:'Mari',room:'city',x:market.x,z:market.z}
  const w={farm,money,trade,peers:new Map([[me,p]]),send:(s,m)=>sent.push(m),elect:{view:()=>({policy:'seapraad'})},electNow:()=>now}
  handler.farm({farm:{trade:{view:true}}},{s:me,p,now,c:{},w})
  const v=sent.at(-1).farm.trade
  assert.equal(v.policy.party,'seapraad');assert.equal(v.policy.f,1.25)
  assert.equal(v.prices.find(q=>q.k==='piim').price,unitPrice('piim',v.season,'seapraad',0))
})
