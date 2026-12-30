// B2038: the fund, bonds, subscriptions for new firms, shareholders' meetings and the investors' board (server/invest-more.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {firms,coming,every,firmOf,quarter} from '../public/firms.js'
import {books} from '../server/market-model.mjs'
import {own} from '../server/market-stories.mjs'
import {trade} from '../public/invest-rules.js'
import {news as limits} from '../public/news-rules.js'
import {rates,fundId,askCost,fundFor,interest,bondPay,bondLeft,portion,voteLeast} from '../public/invest-more-rules.js'
import {perDay,fill,none} from '../public/interest-rules.js'
import {investStore} from '../server/invest.mjs'
import {moneyStore} from '../server/money.mjs'
import {invest as msg} from '../server/msg/invest.mjs'

const M=60000,H=60*M,D=24*H,t0=Date.UTC(2026,11,29,12,3),still=()=>.75 // still: no bell, no story, no default, prices stand
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
let keys=0;const key=()=>'key-'+String(++keys).padStart(8,'0')
function open({path=':memory:',rand=still,now=t0,who=['me'],cash=100000,bank=0,env={},free=true}={}){
  let chance=rand;const money=moneyStore(path,env,free),b=investStore(money,{rand:()=>chance(),now}),m=b.market,x=b.more
  for(const w of who)if(!money.has(w)){
    money.open(w,'tab-'+w+'-00001',now);money.adjust(w,cash-250,now);if(bank){money.bank(w,'tab-'+w+'-00001',1,{choose:'kalev'},now);money.adjust(w,bank,now,'bank')}
  }
  const has=(w='me',t=now)=>{const s=money.state(w,t);return s.cash+s.bank.balance},view=(w='me',t=now)=>b.view(w,t,true),more=(w,t)=>view(w,t).more
  const fund=(side,n,{w='me',t=now,k=key(),from='cash',c=x.prices()[fundId]}={})=>x.fundTrade(w,side,n,c,from,k,t)
  return {money,b,m,x,has,view,more,fund,sql:s=>money.db.prepare(s),luck:fn=>{chance=fn}}
}
const ok=r=>{assert.ok(!r.error,r.error);return r}
const file=()=>{const dir=mkdtempSync(join(tmpdir(),'bourse-more-'));return {path:join(dir,'g.sqlite'),done:()=>rmSync(dir,{recursive:true})}}

test('the table: what waiting brings here stays under a safe deposit of the same money, and its risk is paid for',()=>{
  const day=[rates.fund.most*rates.fund.start/100*(rates.fund.yield-rates.fund.fee)],n=rates.bond.most
  for(const k of Object.values(rates.bond.kinds)){
    const b={rate:k.rate,back:rates.bond.back},mean=((k.odds-1)*bondPay(b,n)+bondLeft(b,n))/k.odds-n*rates.bond.unit;assert.ok(mean>0,k.name);day.push(mean/k.days)
    assert.ok(k.rate/k.days>rates.fund.yield,k.name+': more than the fund, for its risk')
  }
  assert.ok(day[3]>day[1],'the bold one pays more than the sure one');const held=rates.fund.most*rates.fund.start/100+n*rates.bond.unit,bank=perDay(fill(none(),held));for(const d of day)assert.ok(d<bank*.5,d+' of '+bank)
  const divi=coming.reduce((s,f)=>s+f.most*f.cents/100*f.rate/100,0);assert.ok(day[0]+Math.max(...day.slice(1))+divi<bank,'all together')
})
test('the firms to come: books, stories, limits, and no player\'s coin',()=>{
  assert.equal(firms.length,12);assert.equal(new Set(every.map(f=>f.id)).size,every.length)
  for(const f of coming){assert.equal(books[f.id].base,f.cents);assert.ok(f.id.length>5&&f.ask<=f.most&&f.ask*f.cents/100<=2500);for(const [a,c] of [...own[f.id].up,...own[f.id].down])assert.ok([...a].length<=limits.headline&&c)}
})
test('the fund goes by the average of the firms, without the players\' push',()=>{
  const e=open({who:['me','a','b','c'],cash:200000}),was=e.x.prices()[fundId];assert.equal(was,rates.fund.start)
  for(const w of ['a','b','c'])for(const f of firms.slice(0,4))ok(e.b.buyShare(w,f.id,f.most,t0,e.m.price(f.id),'cash'))
  e.x.tick(t0+1000);assert.equal(e.x.prices()[fundId],was,'buying shares does not lift it')
  e.m.story('KRINGEL',.12,t0+2000,'x','y');e.x.tick(t0+3000);assert.ok(Math.abs(e.x.prices()[fundId]-was*1.01)<=1,'a twelfth of it')
  const g=e.x.fundPage(t0+4000).graph;assert.equal(g[30].length,91);assert.ok(g[30].every(c=>c>300&&c<3000));assert.equal(g[1].at(-1),e.x.prices()[fundId])
})
test('fund: there and back loses the fees, a press sent twice counts once, the price of before a story does not trade',()=>{
  const e=open({bank:20000}),all=e.has();ok(e.fund('buy',500,{from:'bank'}));const {cost,gain}=trade(1000,500);assert.equal(e.has(),all-cost)
  const k=key();ok(e.fund('sell',200,{k}));const now=e.has();assert.equal(e.fund('sell',200,{k}).text,'');assert.equal(e.has(),now);assert.equal(e.more().fund.qty,300)
  ok(e.fund('sell',300));assert.ok(e.has()<=all-(cost-gain));assert.equal(e.more().fund.cost,0)
  const c=e.x.prices()[fundId];e.m.story('KRINGEL',.12,t0+1000,'x','y');assert.match(e.fund('buy',10,{c,t:t0+2000}).error,/muutunud/)
  for(const bad of [0,-1,1.5,NaN,1001,'5'])assert.ok(e.fund('buy',bad,{c:e.x.prices()[fundId]}).error,String(bad));assert.ok(e.fund('sell',1).error);assert.ok(e.fund('buy',1,{k:'x'}).error);assert.ok(e.fund('buy',1,{from:'sock'}).error)
  assert.equal(fundFor(1000,trade(1000,7).cost,1000),7)
})
test('a bond is paid back on its day with the interest, once, by two servers on one file, also to who is away',()=>{
  const f=file()
  try{
    let e=open({path:f.path,bank:9000});e.x.tick(t0);const sale=e.more().bonds.sale;assert.deepEqual(sale.map(s=>s.kind),Object.keys(rates.bond.kinds))
    const s=sale[1],all=e.has(),k=key();ok(e.x.buyBond('me',s.n,20,'cash',k,t0));assert.equal(e.x.buyBond('me',s.n,20,'cash',k,t0).text,'');assert.equal(e.has(),all-2000)
    assert.match(e.x.buyBond('me',s.n,31,'cash',key(),t0).error,/Kuni 50/);assert.match(e.x.buyBond('me',s.n,1,'cash',key(),s.close).error,/läbi/);assert.ok(e.x.buyBond('me',99,1,'cash',key(),t0).error);e.money.close()
    e=open({path:f.path,now:s.due-1000});const two=open({path:f.path,now:s.due-1000});e.x.tick(s.due-1000);assert.equal(e.more().bonds.held,20)
    const was=e.money.state('me',s.due+1000);e.x.tick(s.due+1000);two.x.tick(s.due+1000);e.x.tick(s.due+2000)
    const is=e.money.state('me',s.due+1000);assert.equal(is.bank.balance-was.bank.balance,2000+interest(s,20),'to the account');assert.equal(is.cash,was.cash)
    assert.match(e.view('me',s.due+2000).notes[0].text,/maksis võla tagasi · €2070/);assert.equal(e.more('me',s.due+2000).bonds.profit,70);e.money.close();two.money.close()
  }finally{f.done()}
})
test('a firm that cannot pay gives a part back, the same to everybody, and its share falls',()=>{
  const e=open({who:['me','two']});e.x.tick(t0);const s=e.more().bonds.sale[2];ok(e.x.buyBond('me',s.n,10,'cash',key(),t0));ok(e.x.buyBond('two',s.n,3,'cash',key(),t0))
  const was=e.has(),c=e.m.price(s.firm);e.luck(()=>.01);const news=e.x.tick(s.due);assert.ok(news.some(n=>/ei suutnud võlga maksta/.test(n.headline)))
  assert.equal(e.has()-was,300);assert.equal(e.has('two'),100000-300+90);assert.ok(e.m.price(s.firm)<c*.95);assert.equal(e.more().bonds.profit,-700)
})
test('interest is an earning under the hour\'s cap: what it holds back waits and comes',()=>{
  const e=open({env:{MONEY_EARN_BURST:'30',MONEY_EARN_PER_HOUR:'30'},free:false});e.x.tick(t0);const s=e.more().bonds.sale[1],all=e.has();ok(e.x.buyBond('me',s.n,20,'cash',key(),t0))
  e.x.tick(s.due);assert.equal(e.has(),all+30);assert.equal(e.more().bonds.waits,40);e.x.tick(s.due+H);assert.equal(e.has(),all+60);e.x.tick(s.due+2*H);assert.equal(e.has(),all+70);e.x.tick(s.due+9*H);assert.equal(e.has(),all+70)
})
test('a new firm: money aside, one part for all when too many ask, the rest back, and then a firm like the others',()=>{
  const e=open({who:['me','two','three'],bank:4000,cash:3000});e.x.tick(t0);const o=e.more().ipo,x=firmOf(o.firm);assert.equal(o.firm,coming[0].id);assert.equal(e.m.price(o.firm),undefined);assert.ok(!e.view().firms.some(f=>f.id===o.firm))
  assert.match(e.b.buyShare('me',o.firm,1,t0,800,'cash').error,/ei ole/);assert.ok(e.b.orders.place('me',o.firm,'buy',1,800,t0,'cash').error);assert.ok(e.b.orders.alert('me',o.firm,800,t0).error)
  const all=e.has();ok(e.x.ask('me',o.firm,300,'bank',key(),t0));assert.equal(e.has(),all-askCost(800,300).cost);ok(e.x.ask('me',o.firm,250,'cash',key(),t0));assert.equal(e.money.state('me',t0).bank.balance,4000);assert.equal(e.has(),all-askCost(800,250).cost)
  assert.match(e.x.ask('me',o.firm,301,'bank',key(),t0).error,/Kuni 300/);ok(e.x.ask('two',o.firm,100,'cash',key(),t0));ok(e.x.ask('three',o.firm,100,'cash',key(),t0));ok(e.x.ask('three',o.firm,0,'cash',key(),t0));assert.equal(e.has('three'),all)
  assert.ok(!JSON.stringify(e.more()).includes('asked'),'nobody is told how many ask')
  const news=e.x.tick(o.close);assert.ok(news.some(n=>/jõudis börsile/.test(n.headline)));const {asked}=e.sql('SELECT asked FROM invest_ipo').get(),got=portion(250,x.supply,asked)
  assert.ok(asked>x.supply&&got<250);const mine=e.view('me',o.close).firms.find(f=>f.id===o.firm);assert.equal(mine.qty,got);assert.equal(mine.book.qty,got);const cash=()=>e.money.state('me',o.close).cash;assert.equal(cash(),3000-askCost(800,got).cost)
  assert.equal(e.view('two',o.close).firms.at(-1).qty,portion(100,x.supply,asked));e.x.tick(o.close+1000);assert.equal(cash(),3000-askCost(800,got).cost)
  // Now it trades, waits and rings like any other.
  const t=o.close+2000;ok(e.b.buyShare('me',o.firm,10,t,e.m.price(o.firm),'cash'));const w=ok(e.b.orders.place('me',o.firm,'sell',5,e.m.price(o.firm)*2,t));assert.match(w.text,/ootel/)
  assert.equal(e.view('me',t).orders.length,1);ok(e.b.orders.place('me',o.firm,'buy',5,100,t,'cash'));ok(e.b.orders.cancel('me',e.view('me',t).orders[1].n,t));assert.ok(e.m.firm(o.firm,t).graph[1].every(c=>c>0));assert.ok(e.b.portfolio('me',1,t,true).list.some(l=>l.how==='ipo'))
  assert.equal(e.more('me',t).ipo,null);e.x.tick(t+7*D);assert.equal(e.more('me',t+7*D).ipo,null);e.x.tick(t+14*D);assert.equal(e.more('me',t+14*D).ipo.firm,coming[1].id)
})
test('several accounts get no more from a subscription than one',()=>{
  const r=dice(4);for(let i=0;i<20000;i++){const supply=1+Math.floor(r()*30000),asked=Math.floor(supply*(1+3*r())),n=1+Math.floor(r()*400),a=Math.floor(r()*(n+1));assert.ok(portion(a,supply,asked)+portion(n-a,supply,asked)<=portion(n,supply,asked))}
  for(let i=0;i<5000;i++){const c=100+Math.floor(r()*4000),n=1+Math.floor(r()*400),a=1+Math.floor(r()*n);assert.ok(a>=n||askCost(c,a).cost+askCost(c,n-a).cost>=askCost(c,n).cost);assert.ok(n<2||a>=n||interest({rate:.035},a)+interest({rate:.035},n-a)<=interest({rate:.035},n))}
})
test('the first price is above the asked one as often and as far as below it, whatever the players ask',()=>{
  const l=[],e=open({rand:dice(3)}),wipe=['invest_ipo','invest_firm'].map(t=>e.sql('DELETE FROM '+t+(t==='invest_firm'?" WHERE id='PITSADROON'":''))),add=e.sql("INSERT INTO invest_ipo(firm,cents,supply,open,close) VALUES ('PITSADROON',1200,15000,1,2)")
  for(let i=1;i<=400;i++){for(const q of wipe)q.run();add.run();e.x.tick(t0+i);l.push(e.m.price('PITSADROON')/1200-1)}
  const mean=l.reduce((a,b)=>a+b,0)/l.length,sd=Math.sqrt(l.reduce((a,b)=>a+(b-mean)**2,0)/l.length);assert.ok(Math.abs(mean)<4*sd/20,mean+' sd '+sd);assert.ok(sd>.05&&Math.max(...l)<=.251&&Math.min(...l)>=-.251)
})
// A meeting of KRAAN for the tests.
const meet=(e,firm='KRAAN')=>{e.sql('DELETE FROM invest_meeting').run();e.sql('INSERT INTO invest_meeting(firm,open,close) VALUES (?,?,?)').run(firm,t0,t0+D);return e.sql('SELECT n FROM invest_meeting').get().n}
test('a dividend takes off the price what it pays, to the cent, also for a firm that pays none otherwise, and the fund loses nothing',()=>{
  for(const id of ['KRAAN','TÕUKUR']){
    const f=firmOf(id),e=open({who:['me','two','three'],cash:300000});for(const w of ['me','two','three'])ok(e.b.buyShare(w,id,f.most,t0,e.m.price(id),'cash'));const n=meet(e,id);for(const w of ['me','two','three'])ok(e.x.vote(w,n,'dividend',t0))
    for(let t=t0+30000;t<t0+D;t+=H)e.m.tick(t);e.m.tick(t0+D-1000);e.x.tick(t0+D-1000);const v=()=>e.view('me',t0+D).firms.find(m=>m.id===id),a=v(),unit=e.x.prices()[fundId];const news=e.x.tick(t0+D);assert.ok(news.some(s=>/maksab omanikele/.test(s.headline)))
    const b=v();assert.ok(b.cents<a.cents);assert.ok(Math.abs((b.dueCents-a.dueCents)-(a.cents-b.cents)*f.most)<=2,id);assert.ok(Math.abs(e.x.prices()[fundId]-unit)<=1)
    const had=e.has('me',t0+3*D);ok(e.b.claim('me',t0+3*D));assert.ok(e.has('me',t0+3*D)-had>=Math.floor((a.cents-b.cents)*f.most/100),'it does not run out')
  }
})
test('growing moves the price up as often as down; a vote counts only for shares held to the end',()=>{
  let up=0;const l=[],three=['me','two','three'],g=open({who:three,cash:50000,rand:dice(5)});for(const w of three)ok(g.b.buyShare(w,'KRAAN',1000,t0,g.m.price('KRAAN'),'cash'))
  for(let i=0;i<300;i++){const n=meet(g);for(const w of three)ok(g.x.vote(w,n,'grow',t0));g.x.tick(t0+D+i);const r=g.more('me',t0+D).last;assert.equal(r.result,'grow');l.push(r.move);if(r.move>0)up++}
  const mean=l.reduce((a,b)=>a+b,0)/l.length;assert.ok(up>110&&up<190,String(up));assert.ok(Math.abs(mean)<.0125,String(mean))
  const e=open({who:['me','two']}),n=meet(e);assert.match(e.x.vote('me',n,'grow',t0).error,/alates 100/);ok(e.b.buyShare('me','KRAAN',99,t0,e.m.price('KRAAN'),'cash'));assert.ok(e.x.vote('me',n,'grow',t0).error);ok(e.b.buyShare('me','KRAAN',801,t0,e.m.price('KRAAN'),'cash'))
  ok(e.x.vote('me',n,'grow',t0));ok(e.x.vote('me',n,'dividend',t0));ok(e.x.vote('me',n,'grow',t0));assert.equal(e.sql('SELECT count(*) n FROM invest_vote').get().n,1);assert.ok(e.x.vote('me',n,'other',t0).error);assert.ok(e.x.vote('me',n+1,'grow',t0).error)
  ok(e.b.sellShare('me','KRAAN',900,t0,e.m.price('KRAAN')));e.luck(()=>.4);const part=()=>e.more('me',t0+D).last.part;e.luck(()=>.6);e.x.tick(t0+D);assert.equal(part(),58,'the sold shares have no say');assert.ok(e.x.vote('me',n,'grow',t0+D).error)
})
test('the board: only who joins, no sums, profit since then by the most invested',()=>{
  const e=open({who:['me','two','rich'],cash:50000});ok(e.b.buyShare('me','KRINGEL',500,t0,e.m.price('KRINGEL'),'cash'));assert.equal(e.more().board.of,0);assert.equal(e.more().board.on,false)
  ok(e.x.join('me','Mina',true,t0));ok(e.x.join('two','Teine',true,t0));const cost=e.view().firms.find(f=>f.id==='KRINGEL').book.cost;e.m.story('KRINGEL',.1,t0+1000,'x','y');e.x.tick(t0+11*M)
  const b=e.more('me',t0+11*M).board;assert.equal(b.place,1);assert.equal(b.of,2);assert.ok(Math.abs(b.part-500*80/cost)<.004,String(b.part));assert.deepEqual(Object.keys(b.top[0]).sort(),['me','name','part']);assert.equal(b.top.length,2)
  // A large short trade counts as money invested even between two looks.
  ok(e.b.buyShare('me','TOOMAS',300,t0+12*M,e.m.price('TOOMAS'),'cash'));ok(e.b.sellShare('me','TOOMAS',300,t0+12*M,e.m.price('TOOMAS')));e.x.tick(t0+22*M);assert.ok(e.more('me',t0+22*M).board.part<b.part/2)
  const next=(Math.floor(t0/quarter)+1)*quarter+M;e.x.tick(next);assert.equal(e.more('me',next).board.part,0,'a new quarter starts from nothing');ok(e.x.join('me','Mina',false,next));assert.equal(e.more('me',next).board.of,1)
})
test('a page from before gets twelve firms and trades it can show; a new one gets the rest',()=>{
  const e=open(),sent=[],s={},w={bourse:e.b,money:e.money,peers:new Map([[s,{uid:'me'}]]),send:(t,o)=>sent.push(o),all(){}},c={},p={uid:'me',name:'Mina'};let now=t0
  const say=o=>{sent.length=0;msg.invest({invest:o},{s,p,now:now+=300,c,w});return sent.at(-1)?.invest}
  e.x.tick(t0);const o=e.more().ipo;ok(e.x.ask('me',o.firm,100,'cash',key(),t0));e.x.tick(o.close);now=o.close;ok(e.b.orders.place('me',o.firm,'buy',5,100,now,'cash'));ok(e.fund('buy',5,{t:now}))
  const old=say({view:true,book:1});assert.equal(old.view.firms.length,12);assert.equal(old.view.more,undefined);assert.equal(old.view.orders.length,0);assert.equal(old.book.list.length,0);assert.ok(old.view.news.every(n=>firms.some(f=>f.id===n.id)))
  const is=say({view:true,book:1,more:true});assert.equal(is.view.firms.length,13);assert.equal(is.view.orders.length,1);assert.equal(is.book.list.length,2);assert.ok(JSON.stringify(is.view).length<11000)
  assert.equal(say({firm:fundId}).firm.graph[7].length,85);assert.ok(say({prices:true}).prices[fundId]);assert.match(say({fund:{side:'buy',n:3,cents:is.view.more.fund.cents,from:'cash',key:key()},more:true}).text,/^Ostsid 3/);assert.equal(say({board:true,more:true}).view.more.board.top[0].name,'Mina')
  for(const junk of [{fund:1},{fund:{}},{fund:{side:{},n:{},key:{}}},{bond:{n:{},qty:1,key:key()}},{bond:[]},{ask:{firm:{},n:1,from:'cash',key:key()}},{ask:{firm:'__proto__',n:1,from:'cash',key:key()}},{vote:{n:1,choice:'constructor'}},{vote:{n:'1',choice:{}}},{board:5}])assert.doesNotThrow(()=>say(junk),JSON.stringify(junk))
})
test('a write that fails takes back all of it and holds nothing else up',()=>{
  const e=open({who:['me','two']});e.x.tick(t0);const o=e.more().ipo,all=e.has();e.sql("CREATE TRIGGER broken BEFORE INSERT ON invest_ipo_ask BEGIN SELECT RAISE(ABORT,'disk'); END").run()
  assert.throws(()=>e.x.ask('me',o.firm,100,'cash',key(),t0));assert.equal(e.has(),all);e.sql('DROP TRIGGER broken').run();ok(e.x.ask('me',o.firm,100,'cash',key(),t0));const was=e.has()
  e.sql("CREATE TRIGGER broken BEFORE INSERT ON invest_hold WHEN new.asset='"+o.firm+"' BEGIN SELECT RAISE(ABORT,'disk'); END").run();const log=console.error;console.error=()=>{}
  try{e.x.tick(o.close)}finally{console.error=log}
  assert.equal(e.has('me',o.close),was);assert.equal(e.m.price(o.firm),undefined);assert.equal(e.more('me',t0).ipo.mine.qty,100);assert.equal(e.b.fill(o.close).length,0);assert.ok(e.more('me',o.close).bonds.sale.length===3);e.sql('DROP TRIGGER broken').run();e.x.tick(o.close+1000);assert.ok(e.view('me',o.close).firms.at(-1).qty>0)
})
test('half a year of everything at once: every euro is where it should be',()=>{
  const names=['a','b','c'],e=open({who:names,cash:40000,bank:20000,rand:dice(21)}),r=dice(8),pick=n=>Math.floor(r()*n);let t=t0
  // The trades that are no longer kept count too.
  e.money.db.exec('CREATE TABLE gone(who TEXT,sum INTEGER)');for(const k of ['invest_trade','invest_trade_more'])e.money.db.exec('CREATE TRIGGER gone_'+k+' AFTER DELETE ON '+k+' BEGIN INSERT INTO gone VALUES (old.who,old.sum); END')
  for(let i=0;i<5000;i++){
    const w=names[pick(3)],v=e.more(w,t),from=r()<.5?'bank':'cash',k=pick(9)
    if(k<2)e.fund(k?'buy':'sell',1+pick(400),{w,t,from});else if(k===2){const s=v.bonds.sale[pick(3)];if(s)e.x.buyBond(w,s.n,1+pick(20),from,key(),t)}else if(k===3&&v.ipo)e.x.ask(w,v.ipo.firm,pick(300),from,key(),t);else if(k===4&&v.meeting)e.x.vote(w,v.meeting.n,r()<.5?'grow':'dividend',t)
    else if(k===5){const f=e.m.listed();const id=f[pick(f.length)].id;(r()<.6?e.b.buyShare:e.b.sellShare)(w,id,1+pick(100),t,e.m.price(id),from)}else if(k===6)e.b.claim(w,t);else{t+=H*(1+pick(3));e.m.tick(t);e.x.tick(t);e.b.fill(t)}
  }
  assert.ok(t>t0+90*D);assert.ok(e.view('a',t).firms.length>14)
  for(const w of names){
    const st=e.money.state(w,t),trades=(e.sql('SELECT coalesce(sum(sum),0) s FROM invest_trade_all WHERE who=?').get(w).s+e.sql('SELECT coalesce(sum(sum),0) s FROM gone WHERE who=?').get(w).s)/100,aside=e.more(w,t).ipo?.mine?.held||0
    assert.ok(st.cash>=0&&st.bank.balance>=0);const over=st.cash+st.bank.balance+aside-60000-trades;assert.ok(over>=0&&over<=100*(t-t0)/H,'only the bank\'s interest is over: '+over)
    const v=e.view(w,t);for(const f of v.firms)assert.equal(f.book?.qty||0,f.qty)
  }
  const back=e.x.returnAll(t);assert.ok(back.length);assert.equal(names.reduce((n,w)=>n+e.more(w,t).bonds.held+e.more(w,t).fund.qty,0),0);assert.equal(e.x.returnAll(t).length,0)
})
test('after a long stop the days that passed are settled once',()=>{
  const e=open();e.x.tick(t0);const [s]=e.more().bonds.sale;ok(e.x.buyBond('me',s.n,10,'cash',key(),t0));const was=e.has(),t=t0+40*D;e.m.tick(t);e.x.tick(t);assert.equal(e.has('me',t),was+1000+interest(s,10));e.x.tick(t+1000);assert.equal(e.has('me',t),was+1000+interest(s,10));assert.equal(e.more('me',t).bonds.sale.length,3)
})
