// B2252: the ledger of the economy (server/economy.mjs) and its weekly page (server/economy-page.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {moneyStore} from '../server/money.mjs'
import {reasons,kindOf,pageReason,dayOf,mondayOf,plus,jump} from '../server/economy.mjs'
import {safe,rounded,write,publish,compare,priceList,midnight,shown,rules} from '../server/economy-page.mjs'
import {caps} from '../public/earn-rules.js'
import {chipStore} from '../server/casino-chips.mjs'
import {terms} from '../public/bank-rules.js'

const root=fileURLToPath(new URL('../',import.meta.url)).replaceAll('\\','/')
const files=(d,ext)=>readdirSync(root+d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?f.name==='vendor'||f.name==='ws'?[]:files(d+'/'+f.name,ext):f.name.endsWith(ext)?[d+'/'+f.name]:[])
const T0=Date.parse('2026-12-02T10:00:00Z'),MIN=6e4,DAY=864e5

test('every reason that the code uses has a kind',()=>{
  for(const [k,q] of Object.entries(reasons)){
    assert.match(k,/^[a-z-]{1,24}$/);assert.ok(['in','out','move'].includes(q.kind),k)
    assert.ok(q.kind==='move'||!q.store,k)
  }
  const missing=[],used=new Set()
  for(const f of [...files('server','.mjs'),'server.mjs']){
    const src=readFileSync(root+f,'utf8')
    if(f.endsWith('/economy.mjs'))continue
    for(const m of src.matchAll(/money\??\.(?:earn|adjust|fee|fine|once|transfer|shift|unheld)\(/g)){
      let depth=1,i=m.index+m[0].length;while(depth&&i<src.length){depth+=src[i]==='('?1:src[i]===')'?-1:0;i++} // the whole call
      const call=src.slice(m.index+m[0].length,i-1),line=src.slice(0,m.index).split('\n').length
      const words=[...call.matchAll(/'([a-z][a-z-]*)'/g)].map(q=>q[1]).filter(k=>k!=='bank'&&k!=='card'&&k!=='cash')
      const named=words.filter(k=>kindOf(k));named.forEach(k=>used.add(k))
      if(/adjust\($/.test(m[0])&&!named.length&&!/\bwhy\b/.test(call))missing.push(f+':'+line+' '+call)
      for(const k of words)if(!kindOf(k)&&/^(earn|fee|fine|transfer|shift|unheld)/.test(m[0].replace(/^money\??\./,'')))missing.push(f+':'+line+' '+k)
    }
  }
  for(const k of Object.keys(caps))if(!kindOf(k))missing.push('earn-rules '+k)
  for(const f of files('public','.js'))for(const m of readFileSync(root+f,'utf8').matchAll(/\bearn\([^\n']{1,60},'([a-z-]+)'/g))if(kindOf(m[1])!=='in'&&m[1]!=='rob')missing.push(f+' '+m[1])
  assert.deepEqual(missing,[],'give each a kind in server/economy.mjs')
  for(const k of ['shares','car-buy','guest','home-buy','rob'])if(k!=='rob')assert.ok(used.has(k),k)
})

test('a page may name only what it can: the rest is a plain earning or spending',()=>{
  assert.equal(pageReason('taxi',20),'taxi');assert.equal(pageReason('taxi',-20),'spent')
  assert.equal(pageReason('ferry',-6),'ferry');assert.equal(pageReason('power-plus',-5),'power')
  assert.equal(pageReason('food-refund',9),'food-order')
  for(const k of ['start','__proto__','rob','shares','nonsense']){assert.equal(kindOf(pageReason(k,-5)),'out');assert.equal(kindOf(pageReason(k,5)),'in')}
})

// The ledger against the purses, whatever happens: 3000 random steps of everything that moves money, some of them sent twice,
// refused, or cut off by a restart; the clock runs on over weeks, so interest, terms, loans and the debt collector take part.
test('all the money there is = the start and what the books say',()=>{
  const dir=mkdtempSync(tmpdir()+'/touks-economy-'),file=dir+'/m.db'
  const tab='tab-1234abcd';let seed=11;const rnd=()=>{let t=seed=seed+0x6d2b79f5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296},int=n=>Math.floor(rnd()*n),of=l=>l[int(l.length)]
  try{
    let luck=5;const draw=()=>(luck=luck*48271%2147483647)/2147483647
    let m=moneyStore(file,{},true,{now:T0,draw}),now=T0,done=0
    const who=['a','b','c','d','e'],seq={},claims={a:0,b:0}
    let chips=chipStore(m,{host:'h1'});chips.beat(now)
    who.forEach((w,i)=>m.open(w,'t',now,i<2?{cash:700*i+300,balance:i*100,bank:'kalev',cheat:false}:null));m.till('crew:x',now)
    const count=()=>{ // the money there is, counted by hand and not by the ledger's own code
      const db=m.db;let n=0
      for(const r of db.prepare('SELECT cash,account FROM money').all()){const a=JSON.parse(r.account);n+=r.cash+a.balance+(a.terms||[]).reduce((s,t)=>s+t.n,0)-(a.loan?a.loan.owed:0)}
      for(const t of ['chips_held','casino_accounts','casino_held'])n+=db.prepare('SELECT COALESCE(SUM(chips),0) AS n FROM '+t).get().n
      return n
    }
    const fast=()=>m.db.exec('PRAGMA synchronous=OFF');fast()
    const net=()=>{let n=0;for(const r of m.books.rows('0000','9999'))if(reasons[r.why].store!=='table')n+=r.up-r.down;return n}
    assert.equal(count(),net(),'the first records are in the books: the start, and what an old page brought along')
    const send=(w,fn)=>{const s=seq[w]=(seq[w]||0)+1;const r=fn(s);if(rnd()<.2){const b=count(),n=net();fn(s);assert.equal(count()-b,net()-n,'sent twice')}return r}
    const outs=Object.keys(reasons).filter(k=>kindOf(k)==='out'),ins=Object.keys(caps).filter(k=>kindOf(k)==='in')
    let op=0
    const bet={} // what lies on the casino's table, by player
    const table=(w,d,lies)=>{const c={...bet,[w]:lies};if(chips.step({place:'r',claims:new Map(Object.entries(c)),moves:d?[{who:w,d,kind:'x'}]:[]},now).ok)bet[w]=lies}
    const twice=fn=>{const id='op-'+(1e6+op++);const a=fn(id);if(rnd()<.2){const b=count(),k=net();assert.ok(!a.ok||fn(id).again);assert.equal(count()-b,net()-k,'the cashier asked twice')}}
    const ops=[
      w=>twice(id=>chips.buy(w,id,1+int(150),of(['cash','bank']),now)),w=>twice(id=>chips.sell(w,id,1+int(150),of(['cash','bank']),now)),
      w=>{const n=1+int(40);table(w,-n,(bet[w]||0)+n)},w=>{if(bet[w])table(w,of([0,bet[w]*2,bet[w]]),0)},
      w=>send(w,s=>m.change(w,tab,s,1+int(60),now,{why:of(ins)})),
      w=>send(w,s=>m.change(w,tab,s,-(1+int(90)),now,{why:of([...outs,'game']),clamp:rnd()<.3})),
      w=>send(w,s=>{const n=1+int(500);return m.bank(w,tab,s,of([{choose:of(['kalev','toomas','veski'])},{deposit:n},{deposit:n},{withdraw:n},{withdraw:n,via:'toomas'},{term:{n,hours:of(terms).hours}},{term:{n,hours:of(terms).hours}},{risk:{n,id:of(['tasane','julge'])}},{risk:{n,id:'julge'}},{unlock:int(2)},{borrow:n},{repay:n}]),now,()=>true,()=>true)}),
      w=>m.adjust(w,int(400)-200,now,of(['cash','bank']),'bourse',of(['shares','order','car-buy','till-put'])),
      w=>m.fee(w,1+int(50),now,'furniture-buy'),w=>m.fine(w,1+int(80),now,'arrest'),
      w=>m.earn(w,1+int(80),now,of(ins),of(['cash','bank'])),
      w=>m.once(w,'k'+int(30),1+int(50),now,'mission'),
      (w,v)=>m.transfer(w,v,1+int(40),now,'farm-stall'),
      w=>m.shift(w,'crew:x',1+int(60),now,'crew-put'),w=>m.shift('crew:x',w,1+int(60),now,'crew-take'),
      (w,v)=>m.rob(w,v,now),
      w=>send(w,s=>m.respawn(w,tab,s,now)),
      ()=>{const w=of(['a','b']),n=1+int(80);if(!m.held('poker','h',new Map(Object.entries({...claims,[w]:claims[w]+n})),[{who:w,d:-n,why:'poker-in'}],now).error)claims[w]+=n},
      ()=>{const d=int(60)-30;claims.a=Math.max(0,claims.a+d);m.held('poker','h',new Map(Object.entries(claims)),[],now)},
      ()=>{const w=of(['a','b']);if(claims[w]&&!m.held('poker','h',new Map(Object.entries({...claims,[w]:0})),[{who:w,d:claims[w],why:'poker-out',earn:rnd()<.3}],now).error)claims[w]=0},
      w=>m.dun(w,now,'caught')
    ]
    let last=net()
    for(let i=0;i<3000;i++){
      now+=rnd()<.02?int(3*DAY):int(20*MIN)
      const w=of(who),v=of(who.filter(q=>q!==w))
      of(ops)(w,v)
      if(i%10===0||i>2900)assert.equal(count(),net(),'step '+i)
      if(net()!==last){done++;last=net()}
      if(i%700===699){ // the server goes down with chips on the table and comes back
        m.close();m=moneyStore(file,{},true,{now,draw});fast();assert.equal(m.books.audit().off,0)
        chips=chipStore(m,{host:'h'+i});chips.beat(now+60e3);chips.recover(now+60e3);for(const w in bet)delete bet[w];m.unheld('poker',now+1,now,'poker-out');claims.a=claims.b=0;assert.equal(count(),net(),'chips given back')
      }
    }
    assert.ok(done>200,'money did move: '+done)

    const used=m.books.rows('0000','9999').map(r=>r.why)
    for(const k of ['start','carried','interest','bank-fee','loan-cost','respawn','rob','shares','poker','chips','casino','casino-won','casino-lost','risk-won','risk-lost'])assert.ok(used.includes(k),k)
    assert.ok(!used.includes('unsorted')&&!used.includes('unseen'),used.join())
    const t=m.books.totals('0000','9999');assert.equal(t.between,m.books.rows('0000','9999').filter(r=>kindOf(r.why)==='move'&&!reasons[r.why].store).reduce((n,r)=>n+r.down,0))
    for(const r of m.books.rows('0000','9999'))if(kindOf(r.why)==='move'&&!reasons[r.why].store)assert.equal(r.up,r.down,r.why+' only changes hands')
    // No sum that is kept says whose it is.
    const db=new DatabaseSync(file);assert.deepEqual(db.prepare('PRAGMA table_info(money_day)').all().map(c=>c.name),['day','why','up','down','n']);db.close()
    m.close()
  }finally{rmSync(dir,{recursive:true})}
})

test('a file from before: the books begin at what is there; what a server without them wrote is seen',()=>{
  const dir=mkdtempSync(tmpdir()+'/touks-economy-'),file=dir+'/m.db'
  try{
    let m=moneyStore(file);m.open('a','t',T0);m.close()
    const db=new DatabaseSync(file);db.exec("DROP TABLE money_day;DROP TABLE money_part;DROP TABLE money_base;DROP TABLE money_page;DELETE FROM schema_steps WHERE store='economy'")
    m=moneyStore(file);assert.deepEqual([m.books.audit().booked,m.books.audit().off],[250,0]);m.close()
    db.prepare('UPDATE money SET cash=cash+75').run()
    m=moneyStore(file);assert.equal(m.books.audit().off,75);m.prune(T0);assert.equal(m.books.audit().off,0)
    assert.equal(m.books.rows(dayOf(T0))[0].why,'unseen');m.close();db.close()
  }finally{rmSync(dir,{recursive:true})}
})

test('days and weeks are Tallinn\'s',()=>{
  assert.equal(dayOf(Date.parse('2026-12-29T21:59:59Z')),'2026-12-29');assert.equal(dayOf(Date.parse('2026-12-29T22:00:00Z')),'2026-12-30')
  assert.equal(dayOf(Date.parse('2026-06-29T21:00:00Z')),'2026-06-30')
  assert.equal(mondayOf('2027-01-03'),'2026-12-28');assert.equal(mondayOf('2026-12-28'),'2026-12-28')
  for(const d of ['2026-12-28','2026-03-29','2026-03-30','2026-10-25','2026-10-26','2026-07-01']){const t=midnight(d);assert.equal(dayOf(t),d);assert.equal(dayOf(t-1),plus(d,-1))}
})

test('the makers are warned once when a source grows suddenly',()=>{
  const m=moneyStore();m.open('a','t',T0)
  for(let i=0;i<8;i++)m.books.book('taxi',3000,T0+i*DAY,'a')
  const now=T0+8*DAY;m.books.book('taxi',8999,now,'a');assert.deepEqual(m.books.watch(now),[])
  m.books.book('taxi',1,now,'a');assert.deepEqual(m.books.watch(now),[{why:'taxi',today:9000,usual:3000,times:2}]);assert.deepEqual(m.books.watch(now),[],'once a day')
  m.books.book('desk',jump.fresh-1,now,'a');assert.deepEqual(m.books.watch(now),[]);m.books.book('desk',1,now,'a');assert.equal(m.books.watch(now)[0].why,'desk','a new source')
  m.close()
})

test('Majandusleht: no sum from which a purse could be told',()=>{
  assert.ok(!safe([]));assert.ok(!safe([500]));assert.ok(!safe([500,400]));assert.ok(!safe([9,9,9,9]))
  assert.ok(safe([100,100,100,100,100]));assert.ok(!safe([100000,100,100,100,100]),'one large part')
  assert.ok(!safe([100000,100000,1,1,1]),'the second could work out the first');assert.ok(!safe([100,100,100,100,100],5000),'money that is nobody\'s')
  assert.deepEqual([0,7,14,149,151,98765].map(rounded),[0,7,10,100,200,100000])
  const people=n=>Array.from({length:n},(_,i)=>({who:'p'+i,up:1000+i,down:800+i})),week='2026-12-21',sum=l=>({up:l.reduce((s,q)=>s+q.up,0),down:l.reduce((s,q)=>s+q.down,0)})
  const five=write({week,parts:people(5),sums:sum(people(5))});assert.equal(five.flow.came,'5000 €');assert.equal(five.flow.went,'4000 €')
  // With one, two or four people the page is the same page whoever they are and whatever they have.
  const quiet=write({week,parts:[],sums:{up:0,down:0}})
  for(const n of [1,2,4])for(const k of [1,1000]){
    const l=people(n).map(q=>({...q,up:q.up*k,down:q.down*k})),done={fishing:{people:n,times:900},taxi:{people:n,times:3}}
    assert.deepEqual(write({week,parts:l,sums:sum(l),done}),quiet)
  }
  // Four accounts made that very week for one other player's sake do not open the sum.
  assert.deepEqual(write({week,parts:people(5),fresh:new Set(['p1','p2','p3','p4']),sums:sum(people(5))}),quiet)
  assert.ok(!JSON.stringify(five).includes('p1'))
})

test('Majandusleht: work without pay or order, prices without what one player sold',()=>{
  const done={fishing:{people:9,times:40},taxi:{people:5,times:900},race:{people:6,times:70},desk:{people:7,times:60},thief:{people:4,times:9999}}
  const q=write({week:'2026-12-21',parts:[],sums:{up:0,down:0},done})
  assert.deepEqual(q.much,['autovõidusõit','kontoripiletid','taksosõit']);assert.equal(q.little.length,rules.named);assert.ok(!q.little.includes('taksosõit'))
  assert.ok(!/\d/.test(JSON.stringify([q.much,q.little])))
  const a=priceList({season:'autumn',party:'tousk',cents:{KRAAN:1000,TUULEK:500,PRAAMI:500}}),b=priceList({season:'winter',party:'seapraad',cents:{KRAAN:2000,TUULEK:900,PRAAMI:800}})
  const d=compare(a,b);assert.ok(d.up.length&&d.down.length);assert.ok(d.up.length<=rules.most&&d.up.filter(x=>/aktsia/.test(x.name)).length<=rules.alike)
  assert.ok(d.down.some(x=>/kiluvõileib/.test(x.name)));assert.deepEqual(compare(a,a),{up:[],down:[]});assert.deepEqual(compare({},b),{up:[],down:[]})
  for(const [n,e] of Object.values(a)){assert.equal(typeof n,'string');assert.ok(e>0,n)}
})

test('the page is written once a week and what told people apart goes with it',()=>{
  const m=moneyStore(),week='2026-12-14',at=midnight(week)
  for(let i=0;i<6;i++)m.open('p'+i,'t',at-DAY)
  for(let i=0;i<6;i++)for(let k=0;k<3;k++){m.earn('p'+i,90,at+DAY+k*36e5,'parcel');m.fee('p'+i,40,at+DAY+k*36e5,'gear')}
  const later=midnight(plus(week,7))+5*MIN
  assert.equal(m.books.parts(week).length,6)
  const p=publish(m.books,later,()=>priceList({season:'winter'}))
  assert.equal(p.week,week);assert.equal(p.flow.came,'2000 €');assert.equal(p.flow.went,'700 €');assert.deepEqual(p.much,['kulleritöö']);assert.equal(p.prices,null)
  assert.equal(m.books.parts(week).length,0);assert.equal(publish(m.books,later,()=>({})),null)
  const next=publish(m.books,later+7*DAY,()=>priceList({season:'summer'}));assert.equal(next.flow,null);assert.ok(next.prices.down.length)
  assert.deepEqual(m.books.pages(9).map(q=>q.week),[plus(week,7),week]);assert.ok(!('list' in shown(m.books.pages(1)[0])))
  m.close()
})
