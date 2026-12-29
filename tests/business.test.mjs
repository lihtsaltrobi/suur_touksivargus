// B2086: a business of one's own: the rules, a year of it, the store and its messages, and the hall and scooters on the map.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rates,places,placeKeys,fresh,settle,acts,fleet,permitOf,worth,firmName,dayView,boardAt,hall,spotOf,todo,rateAt,dayOf,H,DAY} from '../public/business-rules.js'
import {spots} from '../public/business-spots.js'
import {year} from '../dev/business-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,businessTick} from '../server/msg/business.mjs'
import {moneyStore} from '../server/money.mjs'

const T0=Date.UTC(2027,2,1,8),half=()=>.5,here={room:'city',x:hall.x,z:hall.z},look={name:'Kiire Kilu',colour:1,sign:'kilu'}
const total=(b,o={now:T0})=>{let s=0;settle(b,o.now,()=>0,(k,c)=>{s+=c});return s}

test('a year with a good, a middling and a careless owner, one who never sleeps and one who looks for holes',()=>{
  const all=Object.fromEntries(['good','middling','careless','phone','holes'].map(k=>[k,[1,2,3].map(seed=>year(k,{seed}))]))
  for(const s of [0,1,2]){
    const {good,middling,careless,phone,holes}=Object.fromEntries(Object.entries(all).map(([k,l])=>[k,l[s]]))
    assert.ok(good.running>phone.running*1.5,'managing brings more than pressing buttons: '+good.running+' / '+phone.running)
    assert.ok(phone.running>middling.running&&middling.running>0,'middling '+middling.running)
    assert.ok(careless.running<0&&careless.net<0,'careless '+careless.running)
    assert.ok(holes.net<0,'holes '+holes.net)
    assert.ok(good.running/good.minutes<14*rates.price/2400,'a minute of a good owner: '+good.running/good.minutes)
    for(const o of [good,middling,careless,phone,holes]){
      assert.ok(o.rides<=rates.most*rates.permit,o.kind+' rides '+o.rides);assert.ok(o.low>=-rates.floor/100,o.kind+' owes '+o.low)
      assert.ok(o.running<=rates.most*rates.permit*rates.ride/100)
    }
  }
})
test('neglect: fines, towing, the hall shuts, and after that nothing costs; a month away is not caught up',()=>{
  const b=fresh(T0);b.till=50000;acts.go(b,{place:'vanalinn'},T0,half)
  const kinds={};settle(b,T0+30*DAY,()=>0,(k,c)=>{kinds[k]=(kinds[k]||0)+c})
  assert.equal(b.rest,true);assert.equal(b.out,null)
  assert.equal(kinds.rides,rates.start*rates.rides*rates.ride,'one set of batteries, no more')
  assert.ok(Math.abs(kinds.rent+2*rates.rent)<=100,'two days of rent: '+kinds.rent);assert.ok(kinds.fine<0&&kinds.tow<0)
  const till=b.till;settle(b,T0+300*DAY);assert.equal(b.till,till)
  // An empty till owes no more than the floor, and the firm is still there.
  const c=fresh(T0);c.till=0;c.orders=2;settle(c,T0+2*DAY);assert.ok(c.till>=-rates.floor);const low=fresh(T0);low.till=-rates.floor;settle(low,T0+DAY);assert.equal(low.till,-rates.floor)
  assert.equal(todo(c,T0+2*DAY).k,'debt');assert.match(acts.wake(c,{},T0).error,/võlgu/);c.till=0;assert.ok(acts.wake(c,{},T0+2*DAY).ok);assert.equal(fleet(c),rates.start)
})
test('how often one looks changes nothing, and a day has its permit',()=>{
  const a=fresh(T0),b=fresh(T0);for(const q of [a,b])acts.go(q,{place:'telliskivi'},T0,half)
  settle(a,T0+3*H);for(let t=T0;t<=T0+3*H;t+=1000*61)settle(b,t);settle(b,T0+3*H)
  assert.ok(Math.abs(a.till-b.till)<=rates.ride+1,a.till+' '+b.till);assert.ok(Math.abs(a.out.done-b.out.done)<=1)
  const c=fresh(T0);c.rides=permitOf(c)-5;acts.go(c,{place:'vanalinn'},T0,half);settle(c,T0+6*H);assert.equal(c.rides,permitOf(c));assert.equal(c.out.flat,0,'they wait for tomorrow')
  settle(c,T0+16*H);assert.ok(c.rides>0&&c.day===dayOf(T0+16*H))
})
test('acts refuse what cannot be, and tell why',()=>{
  const b=fresh(T0);assert.ok(acts.pick(b,{i:0}).error);assert.ok(acts.van(b,{},T0).error);assert.ok(acts.go(b,{place:'__proto__'},T0,half).error);assert.ok(acts.fix(b,{how:'x'},T0).error)
  acts.go(b,{place:'rotermann'},T0,()=>0);assert.ok(acts.go(b,{place:'vanalinn'},T0,half).error);assert.match(acts.pick(b,{i:0}).error,/sõidab veel/)
  settle(b,T0+4*H);assert.ok(b.out.flat);assert.equal(b.out.done,rates.start*rates.rides/2,'broken ones rode half')
  for(const i of [0,0,-1,99,1.5,'1'])acts.pick(b,{i});assert.deepEqual(b.out.got,[0])
  for(let i=1;i<rates.start;i++)assert.ok(acts.pick(b,{i}).ok);assert.equal(b.broken,rates.start);assert.equal(b.out,null)
  b.till=0;assert.match(acts.fix(b,{how:'tape'},T0).error,/Kassas ei jätku/);assert.equal(b.broken,rates.start)
  b.till=1e6;assert.ok(acts.fix(b,{how:'tape'},T0,half).ok);assert.equal(b.tape,rates.start);while(acts.more(b,{},T0).ok);assert.equal(fleet(b),rates.most)
})
test('the board, the words of a day and names',()=>{
  const seen=new Set();for(let i=0;i<60;i++){const o=boardAt(T0+i*rates.board);seen.add(o.text);assert.ok(places[o.place]);assert.ok(o.until>T0+i*rates.board)}assert.ok(seen.size>=8,seen.size+' lines')
  assert.ok(rateAt('noblessner',T0,1)<rateAt('noblessner',T0,0))
  assert.match(dayView([{kind:'rent',cents:-3000}]).why,/Ükski/);assert.equal(dayView([{kind:'rides',cents:500},{kind:'more',cents:-60000},{kind:'put',cents:9}]).profit,500)
  assert.equal(firmName('  Mari\u0007   Rattad '),'Mari Rattad');for(const s of ['ab','<b>x</b>','....',5,null,'a\u202Eb<'])assert.equal(firmName(s),'')
})

const open=(path=':memory:',now=T0,free=true)=>{const money=moneyStore(path,{},free);money.open('mari','tab-aaaaaaaa',now);return {money,firms:businessStore(money,{luck:half})}}
const rich=(money,n=5000,who='mari')=>money.adjust(who,n,T0)
test('bought at the hall for the price shown, once, and still there after a restart',()=>{
  const dir=mkdtempSync(join(tmpdir(),'firm-')),path=join(dir,'g.db')
  try{
    let {money,firms}=open(path);const buy=(o={},key='key-buy-1',p=here)=>firms.buy('mari',p,{...look,price:rates.price,...o},key,T0)
    assert.match(buy().error,/Raha ei jätku/);assert.equal(firms.view('mari',T0),null);rich(money);const had=money.state('mari',T0).cash
    assert.match(buy({},'key-buy-1',{room:'city',x:0,z:0}).error,/ukse juures/);assert.match(buy({price:1}).error,/Hind/);assert.match(buy({name:'<>'}).error,/Nimi/);assert.ok(buy({colour:99}).error);assert.ok(buy({},'x').error)
    assert.ok(buy().ok);assert.ok(buy().again);assert.match(buy({},'key-buy-2').error,/juba sinu/);assert.equal(money.state('mari',T0).cash,had-rates.price)
    assert.ok(firms.act('mari',here,'go',{place:'telliskivi'},'key-go-01',T0).ok);assert.ok(firms.act('mari',here,'go',{place:'telliskivi'},'key-go-01',T0).again)
    const seen=JSON.stringify(firms.view('mari',T0+H));assert.ok(!/bad/.test(seen));money.close()
    ;({money,firms}=open(path));assert.equal(JSON.stringify(firms.view('mari',T0+H)),seen,'the same after a restart');assert.ok(firms.act('mari',here,'go',{place:'telliskivi'},'key-go-01',T0).again)
    assert.equal(firms.news('mari',T0+H),'');assert.equal(firms.news('mari',T0+5*H),'flat');assert.equal(firms.news('mari',T0+5*H),'','told once')
    const v=firms.view('mari',T0+5*H);assert.equal(v.till,rates.cash+v.book.reduce((s,l)=>s+l.cents,0),'the book adds up to the till')
    money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('the till: own euros in and out, profit under the caps, never more than there is; closing always loses',()=>{
  const {money,firms}=open(':memory:',T0,false);rich(money,9000);const start=money.state('mari',T0).cash;let k=0
  const act=(op,o,now=T0)=>firms.act('mari',here,op,o,'key-till-'+k++,now),cash=()=>money.state('mari',T0).cash
  assert.ok(act('put',{n:5}).error,'no firm yet');firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',T0)
  for(const n of [0,-5,1.5,NaN,'5',1e9,rates.put+1])assert.ok(act('put',{n}).error,String(n));for(const n of [-5,.5,1e9,51])assert.ok(act('take',{n}).error,String(n))
  assert.ok(act('put',{n:200}).ok);assert.ok(act('take',{n:200}).ok);assert.equal(cash(),start-rates.price)
  // What was in the till from the start or earned is an earning: the hour's cap holds.
  money.db.prepare('UPDATE business SET till=200000').run();assert.match(act('take',{n:900}).error,/€500/);assert.ok(act('take',{n:500}).ok);assert.ok(act('take',{n:10}).error)
  assert.equal(cash(),start-rates.price+500);assert.equal(firms.view('mari',T0).till,150000,'a refused one leaves the till alone')
  money.db.prepare('UPDATE business SET till=0,own=0').run();const before=cash();act('go',{place:'vanalinn'})
  const back=worth({...fresh(T0),till:0});assert.ok(back<rates.price/2);assert.match(act('close',{least:back+1}).error,/€/);assert.ok(act('close',{least:back}).ok);assert.equal(cash(),before+back);assert.equal(firms.view('mari',T0),null)
  assert.ok(firms.buy('mari',here,{...look,price:rates.price},'key-buy-2',T0).ok);assert.ok(cash()<before);money.close()
})
test('the day\'s rides stay used when one closes and buys again; a debt is taken off',()=>{
  const {money,firms}=open();rich(money,9000);firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',T0)
  firms.act('mari',here,'go',{place:'vanalinn'},'key-a-001',T0);firms.act('mari',here,'van',{},'key-a-002',T0+2*H)
  const rides=firms.view('mari',T0+2*H).rides;assert.ok(rides>50);assert.ok(firms.act('mari',here,'close',{least:0},'key-a-003',T0+2*H).ok)
  firms.buy('mari',here,{...look,price:rates.price},'key-buy-2',T0+2*H);assert.equal(firms.view('mari',T0+2*H).rides,rides)
  assert.equal(worth({...fresh(T0),till:-10000}),worth({...fresh(T0),till:0})-100);money.close()
})
test('fetched only beside the scooter, mended oneself only in the hall',()=>{
  const {money,firms}=open();rich(money,9000);firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',T0);firms.act('mari',here,'go',{place:'vanalinn'},'key-b-001',T0)
  const t=T0+2*H,q=spotOf('vanalinn',0);assert.match(firms.act('mari',here,'pick',{i:0},'key-b-002',t).error,/juurde/);assert.match(firms.act('mari',{...q,room:'home'},'pick',{i:0},'key-b-003',t).error,/juurde/)
  assert.equal(firms.act('mari',{...q,room:'city'},'pick',{i:0},'key-b-004',t).left,rates.start-1);assert.match(firms.act('mari',{room:'city',x:0,z:0},'fix',{how:'handy'},'key-b-005',t).error,/Tõuksihallis/);money.close()
})
test('the messages: the sender answered, the other tabs told, strangers not, rubbish ignored',()=>{
  const {money,firms}=open();rich(money,9000);const sent=[],a={money:{tab:'tab-aaaaaaaa'}},a2={money:{tab:'tab-cccccccc'}},s={},p={uid:'mari',...here},peers=new Map([[a,p],[a2,{uid:'mari'}],[s,{uid:'teine'}]])
  const w={firms,money,peers,send:(t,m)=>sent.push([t,m])},say=(o,now=T0,c={})=>handler.firm({firm:o},{s:a,p,now,c,w})
  say({view:true});assert.equal(sent.pop()[1].firm.view,null)
  say({op:'buy',key:'key-buy-1',price:rates.price,...look});assert.ok(sent.some(([t,m])=>t===a&&m.firm?.did==='buy'));assert.ok(sent.some(([t,m])=>t===a2&&m.firm?.view?.name==='Kiire Kilu'));assert.ok(!sent.some(([t])=>t===s));sent.length=0
  for(const o of [null,5,'x',{},{op:5},{hurry:1e9}])say(o);assert.equal(sent.length,0,'no word, and no clock moved outside a test server')
  for(const op of ['__proto__','constructor','x']){say({op,key:'key-c-0001'});assert.ok(sent.pop()[1].firm.error)}
  say({op:'go',place:'vanalinn',key:'key-c-0002'});sent.length=0;businessTick(w,T0+3*H);assert.deepEqual(sent.map(([t,m])=>[t,m.firm.news]),[[a,'flat'],[a2,'flat']]);money.close()
})

test('the hall is on the wall of a real house with the street before it, clear of shops; the scooters stand outdoors',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside}=await import('../public/shapes.js'),{bound}=await import('../public/plugins/maakler/rules.js'),{gunzipSync}=await import('node:zlib'),{readFileSync}=await import('node:fs'),{shopsOf}=await import('../public/shop-place-rules.js')
  const got=new Map(),near=async(x,z)=>{const out=[];for(const i of new Set([Math.round((x-90)/300),Math.round((x+90)/300)]))for(const j of new Set([Math.round((z-90)/300),Math.round((z+90)/300)])){const k=i+','+j;if(!got.has(k))got.set(k,(await data('tile',i,j)).blocks.filter(b=>b.line).map(bound));out.push(...got.get(k))}return out}
  const c=Math.cos(hall.a),s=Math.sin(hall.a),at=(u,v)=>[hall.x+u*c+v*s,hall.z-u*s+v*c],houses=await near(hall.x,hall.z)
  for(let u=-11;u<=19;u+=2){assert.ok(houses.some(b=>inside(b,...at(u,-1.45),0)),'wall at '+u);for(const v of [-.6,2,5])assert.ok(!houses.some(b=>inside(b,...at(u,v),0)),'street at '+u+', '+v)}
  const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))))
  for(const q of read('shops.json.gz').shops)assert.ok(Math.hypot(q.door[0]-hall.x,q.door[1]-hall.z)>25)
  for(const q of shopsOf(read('shop-fronts.json.gz').tiles['2,-2']||[],600,-600))assert.ok(Math.hypot(q.x-hall.x,q.z-hall.z)>25)
  for(const k of placeKeys){
    assert.ok(spots[k].length>=rates.most,k)
    for(const [i,[x,z]] of spots[k].entries()){
      assert.ok(Math.hypot(x-places[k].x,z-places[k].z)<200,k+' '+i);assert.ok(!(await near(x,z)).some(b=>inside(b,x,z,0)),'in a house: '+k+' '+i)
      for(let j=0;j<i;j++)assert.ok(Math.hypot(x-spots[k][j][0],z-spots[k][j][1])>25,k+' '+i+' '+j)
    }
  }
})
