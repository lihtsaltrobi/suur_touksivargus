// B2035: the firms of the Börs: their prices, news and results (server/market.mjs, market-model.mjs), the dividend over a moving
// price, and what a database from before the firms keeps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {firms,firmOf,sectors,grand,percent,quarter,every} from '../public/firms.js'
import {perDay,fill,none} from '../public/interest-rules.js'
import {validSym,tradeCost,tradeGain,quoteFor} from '../public/invest-rules.js'
import {news as limits,write} from '../public/news-rules.js'
import {investStore} from '../server/invest.mjs'
import {moneyStore} from '../server/money.mjs'
import {books,temper,drift,jump,react,chance,results,expected,jumpMost,isNight} from '../server/market-model.mjs'
import {own,shared,causes,crimes,rest} from '../server/market-stories.mjs'
import {suddenly,sample,storiesKept,resultsKept} from '../server/market.mjs'
import {firstCents} from '../server/market-first.mjs'

const M=60000,H=60*M,D=24*H,t0=Date.UTC(2026,11,28,9,3)
// A repeatable stream for the tests; the server draws from the system.
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
function open({seed=1,cash=0,now=t0,money=moneyStore(':memory:',{},true)}={}){
  const b=investStore(money,{rand:dice(seed),now});money.open('me','tab-me-0001',now);if(cash)money.adjust('me',cash,now)
  return {money,b,m:b.market}
}
test('the firms: twelve, none can be a player\'s coin, every one has its books, stories and a limit',()=>{
  assert.equal(firms.length,12);assert.equal(new Set(firms.map(f=>f.id)).size,12);assert.equal(firms[0].id,'KRAAN');assert.equal(firms[0].rate,.3);assert.equal(firms[0].most,1000)
  for(const f of firms){
    assert.ok(f.id==='KRAAN'||!validSym(f.id),f.id);assert.ok(books[f.id]&&temper[f.temper]&&sectors[f.sector],f.id);assert.ok(f.most*books[f.id].base/100<=15000)
    for(const [title,line] of [...own[f.id].up,...own[f.id].down])assert.ok([...title].length<=limits.headline&&[...line].length<=140&&title&&line)
  }
  for(const e of shared)for(const id in e.to)assert.ok(firmOf(id),e.id)
  for(const c of Object.values(causes))assert.ok(shared.some(e=>e.cause===c),c)
  // B2247: at the full limit everywhere all the dividends together are a day's small change, at most what a safe deposit pays.
  const worth=f=>f.most*books[f.id].base/100,all=firms.filter(f=>f.rate)
  assert.ok(all.reduce((n,f)=>n+worth(f)*f.rate/100,0)<=perDay(fill(none(),all.reduce((n,f)=>n+worth(f),0))))
  for(const f of every){assert.equal(f.rate>0,f.was>0,f.id);if(f.rate)assert.ok(f.rate<=.3&&f.rate/100<=f.was*24,f.id)}
})
test('a year of prices is fair on average and keeps within sight',()=>{
  const rand=dice(7),paths=250,sum={},sq={}
  for(let p=0;p<paths;p++){
    const x=Object.fromEntries(firms.map(f=>[f.id,0]))
    for(let i=1;i<=365*4;i++){
      const d=drift(x,6,[3,9,15,21][i%4],rand)
      for(const f of firms){
        x[f.id]+=d[f.id];const k=temper[f.temper]
        if(chance(k.jumps,6,12,rand))x[f.id]+=Math.log(1+jump(k.jump,rand))
        if(i%56===0)x[f.id]+=Math.log(1+results(f,expected(f.id,x[f.id]),rand).move)
        assert.ok(x[f.id]>-1.6&&x[f.id]<1.8,f.id+' '+x[f.id])
      }
    }
    for(const f of firms){const r=Math.exp(x[f.id]);sum[f.id]=(sum[f.id]||0)+r;sq[f.id]=(sq[f.id]||0)+r*r}
  }
  for(const f of firms){const m=sum[f.id]/paths,se=Math.sqrt((sq[f.id]/paths-m*m)/paths);assert.ok(Math.abs(m-1)<4*se+.03,f.id+' '+m.toFixed(3)+' ±'+se.toFixed(3))}
})
test('a story moves a price either way with nothing left over on average, and never by much',()=>{
  const rand=dice(3),n=200000
  for(const move of [()=>jump(.055,rand),()=>react(1,.02,rand),()=>react(-1,.02,rand),()=>results(firms[3],{revenue:100,profit:5},rand).move]){
    let s=0,q=0;for(let i=0;i<n;i++){const v=move();s+=v;q+=v*v;assert.ok(Math.abs(v)<=jumpMost)}
    assert.ok(Math.abs(s/n)<4*Math.sqrt(q/n/n),String(s/n))
  }
})
test('the price moves every half minute, quieter at night, and is the same after a restart',()=>{
  const {b,m,money}=open(),was=m.prices();let t=t0,moved=0
  for(let i=0;i<120;i++){t+=30000;m.tick(t);const p=m.prices();if(JSON.stringify(p)!==JSON.stringify(was))moved++}
  assert.ok(moved>100)
  const again=investStore(money,{rand:dice(99),now:t});assert.deepEqual(again.market.prices(),m.prices());assert.deepEqual(again.market.list(t),m.list(t))
  assert.deepEqual(m.tick(t+5000),[]);assert.deepEqual(again.market.prices(),m.prices(),'one step for the whole file')
  assert.ok(isNight(23)&&isNight(6)&&!isNight(7)&&!isNight(22))
})
test('the news is told when the price has already moved, and the price before it no longer trades',()=>{
  const {b,m,money}=open({cash:50000,seed:5});let t=t0,seen=0
  for(let i=0;i<30000&&seen<12;i++){
    const before=m.prices();t+=30000;const list=m.tick(t),now=m.prices()
    for(const f of firms){
      if(now[f.id]===before[f.id])continue
      const part=Math.abs(now[f.id]/before[f.id]-1),r=b.buyShare('me',f.id,1,t+20000,before[f.id],'cash')
      if(part>suddenly){assert.match(r.error||'',/^Hind on vahepeal/,f.id);if(list.length)seen++}
      else{assert.ok(r.text,r.error);assert.ok(b.sellShare('me',f.id,1,t+20000,m.price(f.id)).text)}
      assert.match(b.buyShare('me',f.id,1,t+quoteFor+1,before[f.id],'cash').error||'',/^Hind on/)
    }
    if(money.state('me',t).cash<500)money.adjust('me',5000,t)
    for(const e of list){const s=write('bourse',e);assert.equal(s.section,'Börs');assert.ok(s.headline&&s.body&&/[+−]\d/.test(s.body),s.body)}
  }
  assert.ok(seen>=12)
})
test('the price before the last one gives less than a trade costs',()=>{
  for(let c=300;c<9000;c+=13)for(const n of [1,20,300,1000]){const low=Math.ceil(c*(1-suddenly)),high=Math.floor(c*(1+suddenly));assert.ok(tradeGain(high,n)<tradeCost(low,n),c+' '+n)}
})
test('results come on the day told ahead, with the news, and the next day is told',()=>{
  const {m}=open();const due=Object.fromEntries(m.list(t0).map(f=>[f.id,f.next]))
  assert.equal(new Set(Object.values(due)).size,12)
  for(const at of Object.values(due))assert.ok(at>t0&&at<=t0+quarter)
  const [id,at]=Object.entries(due).sort((a,b)=>a[1]-b[1])[0]
  let t=t0;while(t+H<at){t+=H;m.tick(t)}
  assert.equal(m.firm(id,t).next,at);const old=m.firm(id,t).results.length
  const news=m.tick(at+1000);assert.ok(news.some(e=>e.headline.startsWith(firmOf(id).name+': kvartali')))
  const f=m.firm(id,at+1000);assert.equal(f.next,at+quarter);assert.equal(f.results[0].at,at);assert.ok(f.results.length>=old);assert.match(f.news[0].title,/kvartali/)
})
test('what a page gets holds the past and the days of results, nothing of how the price is made',()=>{
  const {b,m}=open();m.tick(t0+30000);const v=b.view('me',t0+30000)
  assert.deepEqual(Object.keys(v.firms[0]).sort(),['at','book','cents','coming','day','due','dueCents','free','held','id','next','qty','watch']);assert.equal(v.firms[0].day.length,25);assert.equal(v.firms[0].day.at(-1),v.firms[0].cents)
  const f=m.firm('TÕUKUR',t0+30000);assert.deepEqual(Object.keys(f).sort(),['at','expect','graph','id','news','next','results'])
  for(const [k,n] of [[1,73],[7,85],[30,91],[0,91]]){assert.equal(f.graph[k].length,n);assert.ok(f.graph[k].every(c=>Number.isSafeInteger(c)&&c>0));assert.equal(f.graph[k].at(-1),m.price('TÕUKUR'))}
  assert.equal(m.firm('NOPE',t0),null);assert.ok(JSON.stringify(f).length<4000&&JSON.stringify(v).length<8000)
})
test('events of the game move the firms they are about, once in a while, with a story',()=>{
  const {m}=open(),was=m.prices(),e=m.event('climate',{title:'äike'},t0+1000)
  assert.match(e.text,/Praamipraam AS [+−]/);assert.notEqual(m.price('PRAAMI'),was.PRAAMI);assert.equal(m.price('KRINGEL'),was.KRINGEL)
  assert.equal(m.firm('PRAAMI',t0+2000).news[0].title,e.headline)
  assert.equal(m.event('climate',{title:'vihm'},t0+rest-1000),null);assert.ok(m.event('climate',{title:'vihm'},t0+rest+2000))
  assert.equal(m.event('kilekott',{},t0),null);assert.equal(m.event('bourse',{},t0),null)
  let last=null;for(let i=0;i<crimes;i++){assert.equal(last,null);last=m.event('rob',{by:'a',on:'b',n:5},t0+rest*3+i*M)}
  assert.ok(last)
})
test('the history is thinned: ten minutes for two days, hours for forty, then days',()=>{
  const {m,money}=open();for(let t=t0+H;t<t0+50*D;t+=2*H)m.tick(t)
  const {n}=money.db.prepare('SELECT count(*) n FROM invest_price').get();assert.ok(n<12*(300+41*24+60),String(n))
  assert.ok(m.firm('KRAAN',t0+50*D).graph[30].every(c=>c>0))
  assert.ok(money.db.prepare('SELECT max(n) n FROM (SELECT count(*) n FROM invest_story GROUP BY id)').get().n<=storiesKept)
  assert.ok(money.db.prepare('SELECT max(n) n FROM (SELECT count(*) n FROM invest_result GROUP BY id)').get().n<=resultsKept)
  assert.deepEqual(sample([{at:10,cents:1},{at:20,cents:2}],0,10,4),[1,1,2,2])
})
test('a long pause is walked through and tells no heap of news',()=>{
  const {m}=open(),list=m.tick(t0+20*D);assert.ok(list.length<16);for(const f of m.list(t0+20*D))assert.ok(f.next>t0+20*D)
})
test('the dividend follows the price while it moves, the same with many small trades as without',()=>{
  const {b,m,money}=open({cash:40000});money.open('two','tab-two-001',t0);money.adjust('two',40000,t0)
  const buy=(who,n,t)=>assert.ok(b.buyShare(who,'KRAAN',n,t,m.price('KRAAN'),'cash').text),sell=(who,n,t)=>b.sellShare(who,'KRAAN',n,t,m.price('KRAAN'))
  buy('me',500,t0);buy('two',500,t0);let paid=0,t=t0
  for(let i=0;i<600;i++){t+=30000;m.tick(t);const d=x=>+(x.text.match(/dividend €(\d+)/)?.[1]||0);if(i%3===0){paid+=d(sell('two',1,t));paid+=d(b.buyShare('two','KRAAN',1,t,m.price('KRAAN'),'cash'))}}
  const a=b.view('me',t).firms[0].dueCents,c=b.view('two',t).firms[0].dueCents+paid*100
  assert.ok(a>5000);assert.ok(Math.abs(a-c)<=60,a+' '+c)
  assert.equal(b.claim('me',t).paid,Math.floor(a/100));assert.equal(b.view('me',t).firms[0].due,0)
})
test('one claim pays every firm, and a firm without a dividend earns none',()=>{
  const {b,m}=open({cash:90000});for(const id of ['KRAAN','TOOMAS','TÕUKUR'])assert.ok(b.buyShare('me',id,300,t0,m.price(id),'cash').text)
  assert.match(b.buyShare('me','TOOMAS',1,t0,m.price('TOOMAS'),'cash').error,/^Kuni 300 aktsiat/);assert.match(b.buyShare('me','NOPE',1,t0,5,'cash').error,/ei ole/)
  const v=Object.fromEntries(b.view('me',t0+20*H).firms.map(f=>[f.id,f]));assert.ok(v.KRAAN.due>0&&v.TOOMAS.due>0);assert.equal(v.TÕUKUR.dueCents,0)
  assert.equal(b.claim('me',t0+20*H).paid,v.KRAAN.due+v.TOOMAS.due)
})
test('a database from before the firms keeps every share, the price and the dividend',()=>{
  const money=moneyStore(':memory:',{},true);money.open('me','tab-me-0001',t0)
  // As the release before left it: the holdings with their clock and what was owed.
  money.db.exec(`CREATE TABLE IF NOT EXISTS invest_hold(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, at INTEGER NOT NULL, owe REAL NOT NULL DEFAULT 0, PRIMARY KEY(who,asset))`)
  const put=money.db.prepare('INSERT INTO invest_hold(who,asset,qty,at,owe) VALUES (?,?,?,?,?)')
  const cases=[['a',1000,t0-5*H-7*M,.4],['b',37,t0-23*H,0],['c',1000,t0-9*D,2.5],['d',0,t0-D,.9]];for(const [who,n,at,owe] of cases)put.run(who,'KRAAN',n,at,owe)
  // What that release would have counted: 0.4% an hour of the value at the start of each hour, a day at most.
  const before=(n,from,owe)=>{let e=owe;for(let t=Math.max(from,t0-D);n&&t<t0;t+=H)e+=n*firstCents(t)/100*.004*Math.min(H,t0-t)/H;return e}
  const {b,m}=open({money})
  assert.equal(m.price('KRAAN'),firstCents(t0))
  for(const [who,n,at,owe] of cases){const v=b.view(who,t0).firms[0],want=before(n,at,owe);assert.equal(v.qty,n);assert.ok(Math.abs(v.dueCents/100-want)<=.02*want+.02,who+' '+v.dueCents/100+' '+want)}
  // Older code writes a holding's clock without the mark: the history fills in.
  assert.ok(b.buyShare('me','KRAAN',10,t0,m.price('KRAAN'),'cash').text);money.db.prepare("UPDATE invest_hold SET at=? WHERE who='me'").run(t0-2*H)
  assert.ok(Math.abs(b.view('me',t0).firms[0].dueCents-10*firstCents(t0-H)*.004*2)<8)
})
test('numbers in words',()=>{assert.equal(grand(640),'€640 tuhat');assert.equal(grand(1234),'€1,2 mln');assert.equal(grand(-35),'−€35 tuhat');assert.equal(percent(-.0213),'−2,1%');assert.equal(percent(.05),'+5,0%')})
