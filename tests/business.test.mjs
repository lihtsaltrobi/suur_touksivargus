// B2086: a business of one's own: the rules, a year of it, the store and its messages, and the hall and scooters on the map.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rates,places,placeKeys,fresh,settle,acts,fleet,permitOf,worth,firmName,dayView,boardAt,hall,spotOf,todo,rateAt,dayOf,H,DAY,whereIs,meetAt,chancePlace,turnUp,hallAt,ridesOf} from '../public/business-rules.js'
import {spots} from '../public/business-spots.js'
import {year,keep,choices,weigh,somebody} from '../dev/business-year.mjs'
import * as Staff from '../public/business-staff.js'
import {kits,surprise,careOf} from '../public/business-parts.js'
import {surprises,voiced,names} from '../public/business-lines.js'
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

// ---- B2087: staff, equipment, surprises.
const noon=Date.UTC(2027,2,1,10) // 12 in Tallinn
const hired=(good,bad,more={},b=fresh(noon,noon))=>{b.till=100000;const n=somebody(b.seed,good,bad,b.people.map(q=>q.n));b.people.push({n,wage:rates.wage,less:false,mood:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0,...more});return b}
const booked=()=>{const k={};return [k,(kind,c,n)=>{const l=k[kind]??={cents:0,n:0};l.cents+=c;l.n+=n}]}
test('who hires nobody goes on exactly as before, also a firm kept from before the staff',()=>{
  // The year of B2086, to the euro.
  if(rates.price===2400)assert.deepEqual(['good','middling','careless','phone'].map(k=>year(k,{seed:1}).net),[78311,2727,-16308,23746])
  const {money,firms}=open();rich(money);firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',T0);firms.act('mari',here,'go',{place:'rotermann'},'key-go-01',T0)
  const old=JSON.parse(money.db.prepare('SELECT state FROM business').get().state);for(const k of ['seed','people','gone','left','fame','kit','idle','chance','lastChance','gap','ended'])delete old[k];delete old.out.each
  const seen=firms.view('mari',T0+3*H);money.db.prepare('UPDATE business SET state=?').run(JSON.stringify(old));const v=firms.view('mari',T0+3*H)
  assert.deepEqual([v.till,v.rides,v.out],[seen.till,seen.rides,{...seen.out,each:undefined}].map(q=>JSON.parse(JSON.stringify(q))));assert.deepEqual(v.people,[]);assert.equal(v.fame,rates.fame);money.close()
})
test('no choice is always right: each has conditions in which the other is better',()=>{
  for(const c of choices){const {question,one,other,values:[a,b,d,e]}=weigh(c);assert.ok(a>b,question+' '+one+' '+a+' / '+other+' '+b);assert.ok(d<e,question+' '+one+' '+d+' / '+other+' '+e)}
})
test('managing pays better than letting others do it, and people never bring more than one\'s own work',()=>{
  const at=[7,9,11,13,15,17,19,21,23],self=keep({at,self:true}).day
  for(const staff of [[],[['quick','rain']],[['quick','rain'],['neat','rain']]])for(const kit of [[],['big','corner'],['big','bench'],['cart','corner']]){const d=keep({at,staff,kit}).day;assert.ok(d<self*.75,staff.length+' '+kit+' '+d+' / '+self)}
  for(const o of [keep({at,self:true,kit:['big','bench'],events:'cash'}),keep({at,staff:[['quick','rain'],['neat','rain']],kit:['big','corner']})])assert.ok(o.day<rates.most*rates.permit*rates.ride/100)
})
test('candidates: three who differ, grown up, the same for everybody who asks; one leaves the list when hired or gone',()=>{
  const b=fresh(noon),l=Staff.candidates(b,noon);assert.equal(l.length,3);assert.equal(new Set(l.map(q=>q.good)).size,3);assert.deepEqual(l,Staff.candidates(fresh(noon),noon));assert.notDeepEqual(l.map(q=>q.n),Staff.candidates(b,noon+2*DAY).map(q=>q.n))
  for(let n=0;n<400;n++){const q=Staff.personOf(77,n);assert.ok(names[q.model].includes(q.first));assert.ok(q.wage>rates.wage*.75&&q.wage<rates.wage*1.2);assert.ok(q.profile.hair<8&&q.profile.skin<4)}
  b.till=rates.hire-1;assert.match(acts.hire(b,{n:l[0].n},noon,half).error,/Kassas/);b.till=50000;assert.ok(acts.hire(b,{n:1},noon,half).error);assert.ok(acts.hire(b,{n:'__proto__'},noon,half).error)
  assert.ok(acts.hire(b,{n:l[0].n},noon,half).ok);assert.ok(acts.hire(b,{n:l[0].n},noon,half).error,'not twice');assert.ok(acts.hire(b,{n:l[1].n},noon,half).ok);assert.match(acts.hire(b,{n:l[2].n},noon,half).error,/2 inimesele/)
  assert.ok(acts.fire(b,{n:l[0].n}).ok);assert.ok(acts.hire(b,{n:l[0].n},noon,half).error,'whoever was let go does not come back');assert.ok(acts.fire(b,{n:l[0].n}).error)
  // A lower offer: some say no, and always the same ones; it costs nothing then.
  let no=0;for(let s=0;s<200;s++){const c={...fresh(noon),seed:s,till:50000,people:[],gone:[]},q=Staff.candidates(c,noon)[0],r=acts.hire(c,{n:q.n,less:true},noon,half);assert.ok(r.ok);if(r.no){no++;assert.equal(c.till,50000);assert.ok(c.gone.includes(q.n))}else assert.ok(c.people[0].wage<q.wage)}
  assert.ok(no>50&&no<110,String(no))
})
test('the staff bring the empty ones home; the wage falls due with the first job of a day, from the till and no further than its floor',()=>{
  const b=hired('quick','grump'),[k,note]=booked();acts.go(b,{place:'vanalinn'},noon,half,note);settle(b,noon+1.1*H,()=>0,note);assert.ok(b.out.flat);assert.equal(k.wage?.n>0,b.out.got.length>0||b.people[0].paid!=='')
  const at=whereIs(b,b.people[0],noon+1.1*H);assert.equal(at.at,'street');assert.ok(!b.out.got.includes(at.i));assert.ok(meetAt(b,b.people[0],noon+1.1*H).x);assert.equal(todo(b,noon+1.1*H).k,'staff')
  settle(b,noon+4*H,()=>0,note);assert.equal(b.out,null);assert.equal(b.ended,'staff');assert.equal(k.wage.cents,-rates.wage);assert.equal(k.work.n,rates.start);assert.equal(b.good+b.broken+b.tape,rates.start);assert.equal(whereIs(b,b.people[0],noon+4*H).at,'hall')
  // A day with nothing to do costs nothing.
  const idle=hired('quick','grump'),[none,to]=booked();settle(idle,noon+30*H,()=>0,to);assert.equal(none.wage,undefined)
  // An empty till: it owes no more than the floor, and they are not amused.
  const poor=hired('quick','grump');acts.go(poor,{place:'vanalinn'},noon,half);poor.till=-rates.floor;poor.out.done=poor.out.cap;settle(poor,noon+2*H);assert.ok(poor.till>=-rates.floor);assert.ok(poor.people[0].mood<45);assert.ok(poor.people[0].short)
  // At night only an owl works; one who sleeps in comes at eleven; a day off is a day off.
  const night=Date.UTC(2027,2,1,1);for(const [g,w,yes] of [['night','rain',true],['quick','rain',false]]){const c=hired(g,w,{},fresh(night,night));assert.equal(!!whereIs(c,c.people[0],night),yes)}
  const late=hired('quick','late');assert.equal(whereIs(late,late.people[0],Date.UTC(2027,2,1,7)),null);assert.ok(whereIs(late,late.people[0],noon))
  assert.ok(acts.free(late,{n:late.people[0].n}).ok);assert.equal(whereIs(late,late.people[0],noon),null)
})
test('what one is good and bad at is seen in the work',()=>{
  const round=(g,w,rain=0,kit=[],luck=.15)=>{const b=hired(g,w);b.kit=kit;b.orders=2;b.good=16;acts.go(b,{place:'vanalinn'},noon,()=>luck);b.out.done=b.out.cap;const broken=b.out.badGood;let at=0;for(let t=noon;t<noon+9*H;t+=5*60e3){settle(b,t,()=>rain);if(!at&&(!b.out||lyingOf(b)<=1&&w==='forgets'))at=t-noon}return {b,at,broken}},lyingOf=b=>b.out?b.out.good+b.out.tape-b.out.got.length:0
  const quick=round('quick','grump'),slow=round('hands','grump');assert.ok(quick.at<slow.at*.75);assert.ok(round('neat','grump').broken<slow.broken);assert.ok(round('quick','rain',1).at>quick.at*1.5);assert.ok(round('hands','grump',0,['cart']).at<slow.at*.7)
  assert.equal(lyingOf(round('quick','forgets').b),1);assert.ok(slow.b.broken<quick.b.broken/2,'mended by themselves');assert.ok(round('quick','clumsy',0,[],.9).b.broken===2&&round('quick','grump',0,[],.9).b.broken===0)
})
test('who is worked too hard says so, waits a day and goes; a good word, a day off or a bonus keeps them; nobody goes while the hall rests',()=>{
  const b=hired('quick','grump',{mood:20});settle(b,noon+60e3);const q=b.people[0];assert.equal(q.warn,1);settle(b,noon+DAY);assert.equal(b.people.length,1,'not before the owner has heard')
  q.mood=20;q.warn=1;q.told=noon+DAY;const kept=structuredClone(b);settle(b,noon+DAY+12*H);assert.equal(b.people.length,1);b.people[0].mood=20;b.seen=noon+DAY;settle(b,noon+2*DAY+60e3);assert.equal(b.people.length,0);assert.equal(b.left.n,q.n);assert.ok(b.fame<rates.fame)
  const fame=kept.fame;for(const [op,o] of [['bonus'],['praise']])assert.ok(acts[op](kept,{n:q.n,...o},noon+DAY,half).ok);assert.ok(kept.people[0].mood>=rates.calm&&!kept.people[0].warn);settle(kept,noon+2*DAY);assert.equal(kept.people.length,1);assert.equal(kept.fame,fame)
  assert.ok(acts.bonus(kept,{n:q.n},noon,half).ok);assert.ok(acts.bonus(kept,{n:q.n},noon,half).error,'one a day');const m=kept.people[0].mood;acts.praise(kept,{n:q.n});acts.praise(kept,{n:q.n});assert.ok(kept.people[0].mood<=m+rates.praise)
  const c=hired('quick','grump',{mood:10,warn:1,told:noon});c.seen=noon-47*H;settle(c,noon+20*DAY);assert.equal(c.rest,true);assert.equal(c.people.length,1);assert.ok(acts.wake(c,{},noon+20*DAY).ok);settle(c,noon+20*DAY+H);assert.equal(c.people.length,1,'the day begins anew')
})
test('equipment: room for two, less back than paid, and what it does',()=>{
  const b=fresh(noon);b.till=1e6;assert.ok(acts.kit(b,{id:'__proto__'},noon,half).error);assert.ok(acts.kit(b,{id:'big'},noon,half).ok);assert.equal(b.till,1e6-rates.big.price);acts.kit(b,{id:'big'},noon,half);assert.equal(b.till,1e6-rates.big.price,'once')
  assert.ok(acts.kit(b,{id:'cart'},noon,half).ok);assert.match(acts.kit(b,{id:'bench'},noon,half).error,/ruumi/i);assert.equal(ridesOf(b),rates.big.rides);acts.go(b,{place:'vanalinn'},noon,half);b.out.flat=noon
  assert.ok(acts.pick(b,{i:0},noon).ok);assert.equal(b.out.got.length,2);while(b.out)acts.pick(b,{i:b.out.got.length?[...Array(8).keys()].find(i=>!b.out.got.includes(i)):0},noon);assert.equal(b.good,rates.start)
  const w=worth(b),till=b.till;assert.ok(acts.sell(b,{id:'big'},noon,half).ok);assert.equal(b.till-till,Math.floor(rates.big.price*rates.back));assert.ok(worth(b)<w);assert.ok(acts.sell(b,{id:'big'},noon,half).error);for(const k in kits)assert.ok(rates[k].price>0)
})
test('surprises: not on the first day, one at a time, better on the spot, and nothing lost by not answering',()=>{
  const b=fresh(noon);assert.equal(turnUp(b,noon+H,half),null);const t=noon+2*DAY,c=turnUp(b,t,half);assert.ok(c);assert.equal(turnUp(b,t+H,half),null);assert.ok(b.gap>=t+rates.gap);assert.ok(chancePlace(b).x)
  const before=[b.till,b.fame,fleet(b)];settle(b,t+7*H);assert.match(acts.meet(b,{id:c.id,way:0},t+7*H,half).error,/läks/);assert.equal(fleet(b),before[2]);assert.equal(b.fame,rates.fame)
  for(const [id,s] of Object.entries(surprises)){
    const at=()=>{const q=hired('quick','rain');q.broken=3;q.good=5;q.chance={id,until:t+H,n:q.people[0].n,place:'rotermann'};return q},gain=(q,x)=>(q.till-x.till)/100+(q.fame-x.fame)*.6+(x.broken-q.broken)*4+(q.people[0].mood-x.people[0].mood)
    const far=at(),x=at();assert.ok(acts.meet(far,{id,way:'far'},t,half).ok);const near=s.near.map((_,i)=>{const q=at();assert.ok(acts.meet(q,{id,way:i},t,half).ok);assert.equal(q.chance,null);assert.ok(acts.meet(q,{id,way:i},t,half).error,'once');return gain(q,x)})
    assert.ok(Math.max(...near)>gain(far,x),id);for(const way of [9,-1,'x',null,1.5])assert.ok(acts.meet(at(),{id,way},t,half).error);assert.ok(s.near.every(n=>(n[1].till||0)<=20))
  }
  const seen=new Set(),luck=(()=>{let i=0;return ()=>(i=(i*7+3)%101)/101})(),d=hired('quick','rain',{all:30});for(let i=0;i<60;i++){d.chance=null;const c=surprise(d,noon+3*i*DAY,luck);if(c)seen.add(c.id)}assert.equal(seen.size,Object.keys(surprises).length);d.fame=100;assert.ok(careOf(d)<1);assert.ok(rates.gap>=12*H)
})
test('the store: hired and paid from the till only, praised beside them, told once; what others see is no more than the street shows',()=>{
  const {money,firms}=open(':memory:',noon);rich(money,9000);firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',noon);let k=0;const act=(op,o={},p=here,now=noon)=>firms.act('mari',p,op,o,'key-staff-'+k++,now),cash=()=>money.state('mari',noon).cash
  act('put',{n:900});const had=cash(),b=firms.view('mari',noon),q=Staff.candidates(b,noon)[0];assert.ok(firms.act('mari',here,'hire',{n:q.n},'key-hire-1',noon).ok);assert.ok(firms.act('mari',here,'hire',{n:q.n},'key-hire-1',noon).again);assert.equal(firms.view('mari',noon).till,b.till-rates.hire)
  assert.match(act('praise',{n:q.n},{room:'city',x:0,z:0}).error,/juurde/);assert.ok(act('praise',{n:q.n}).ok)
  act('go',{place:'vanalinn'});for(let t=noon;t<noon+3*DAY;t+=6*H)act('wake',{},here,t);assert.equal(cash(),had,'the purse is never touched')
  const v=firms.view('mari',noon+3*DAY),sum=v.book.reduce((s,l)=>s+l.cents,0);assert.equal(v.till,rates.cash+sum,'the book adds up')
  money.db.prepare("UPDATE business SET state=json_set(state,'$.people[0].mood',10,'$.people[0].warn',1)").run()
  const now=noon+3*DAY;assert.equal(firms.news('mari',now),'warn');assert.equal(firms.news('mari',now),'');money.db.prepare("UPDATE business SET state=json_set(state,'$.people[0].mood',5)").run()
  let news='';for(let t=now;t<now+27*H&&news!=='left';t+=H){news=firms.news('mari',t);money.db.prepare("UPDATE business SET state=json_set(state,'$.people[0].mood',5) WHERE json_array_length(state,'$.people')>0").run()}assert.equal(news,'left');assert.equal(firms.news('mari',now+28*H),'')
  const f=firms.front(['nobody','mari'],noon+H);assert.equal(f.name,look.name);for(const w of ['till','book','fame','wage','seen','owed'])assert.ok(!JSON.stringify(f).includes('"'+w+'"'),w);assert.equal(firms.front(['nobody'],noon),null);money.close()
})
test('a guest is answered on the spot only beside them, and comes only when the server\'s time has come',()=>{
  const {money,firms}=open(':memory:',noon);rich(money,9000);firms.buy('mari',here,{...look,price:rates.price},'key-buy-1',noon);assert.equal(firms.ready('mari',noon+H),false);assert.equal(firms.ready('nobody',noon),false);const t=noon+30*H
  assert.equal(firms.ready('mari',t),true);assert.equal(firms.ready('mari',t),false);const v=firms.view('mari',t),q=chancePlace(v),id=v.chance.id
  assert.match(firms.act('mari',{room:'city',x:0,z:0},'meet',{id,way:0},'key-meet-1',t).error,/juurde/);assert.ok(firms.act('mari',{room:'city',...q},'meet',{id,way:0},'key-meet-2',t).ok);assert.ok(firms.act('mari',{room:'city',...q},'meet',{id,way:0},'key-meet-2',t).again);assert.ok(firms.act('mari',{room:'city',...q},'meet',{id,way:0},'key-meet-3',t).error);money.close()
})
test('the words: every line once, without numbers, and the day says why it went as it did',()=>{
  const l=voiced();assert.equal(new Set(l.map(q=>q.text)).size,l.length);for(const q of l){assert.ok(!/\d|\{/.test(q.text),q.text);assert.ok(['m','w'].includes(q.voice)&&q.text.length<120)}
  const day=o=>dayView(Object.entries(o).map(([kind,[cents,n]])=>({kind,cents,n})))
  assert.match(day({rides:[8000,80],fine:[-2000,40],rent:[-3000,30]}).down,/linna/);assert.match(day({rides:[8000,80],rent:[-3000,30],idle:[0,11]}).down,/11 tundi/);assert.match(day({rides:[8000,80],wage:[-8500,1],work:[0,6],rent:[-3000,30]}).down,/tööd vähe/)
  assert.match(day({rides:[24000,240],rent:[-3000,30]}).up,/ise ära/);assert.match(day({rides:[24000,240],wage:[-8500,1],work:[0,24],rent:[-3000,30]}).up,/24 tööd/);assert.equal(day({rides:[24000,240],rent:[-3000,30]}).word,'Hea päev');assert.equal(day({rent:[-3000,30]}).word,'Halb päev')
})
