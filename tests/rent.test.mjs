// B2089: homes let out, repaired and sold: the rules, a year with every sort of owner, the store with its money and deeds, attempts to cheat,
// the messages, an older release on the same database, and where people stand in every home.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {R,H,DAY,axes,fresh,settle,acts,applicants,fair,fixCost,condition,worth,netOf,personOf,rentOk,seen,roomsOf,slotOf} from '../public/rent-rules.js'
import {names,surnames,jobs,says,events,voiced} from '../public/rent-lines.js'
import {listings,byId,starter,roomOf} from '../public/plugins/maakler/rules.js'
import {catalog,canPlace} from '../public/plugins/home/layout.js'
import {spots,lived} from '../public/rent-room-rules.js'
import {play,owners,sets,choices} from '../dev/rent-year.mjs'
import {capOf} from '../public/earn-rules.js'
import {moneyStore} from '../server/money.mjs'
import {estateStore} from '../server/estate.mjs'
import {piecesStore,placeOf} from '../server/pieces.mjs'
import {rentStore,sofa} from '../server/rent.mjs'
import {rentField,rentTick} from '../server/msg/rent.mjs'
import {estate as estateField} from '../server/msg/estate.mjs'

const T0=Date.UTC(2027,2,1,8),dirs=[],home='ehitajate',spare='paide',l=byId[home]
after(()=>{for(const d of dirs)try{rmSync(d,{recursive:true})}catch{/* Windows holds an open database's file */}})
let marks=0
const key=()=>'rent-test-'+String(++marks).padStart(4,'0')
// A player 'mari' with money and homes; act throws nothing: it gives what the page would get.
function world(ids=[spare,home],now=T0,free=true){
  const dir=mkdtempSync(join(existsSync('/dev/shm')?'/dev/shm':tmpdir(),'touks-rent-')),file=join(dir,'g.db');dirs.push(dir)
  const money=moneyStore(file,{},free),pieces=piecesStore(file,money),homes=estateStore(file,money,pieces),rents=rentStore(money,homes,pieces,{luck:()=>.37})
  money.open('mari','tab-aaaaaaa1',now);money.adjust('mari',30000,now)
  ids.forEach((id,i)=>assert.ok(!homes.buy('mari',id,now+i).error,id))
  const cash=()=>money.state('mari',T0).cash??money.state('mari',T0).money
  return {file,money,pieces,homes,rents,cash,act:(op,o={},at=now+1000,ctx={})=>rents.act('mari',op,o,o.key||key(),at,ctx),view:(at=now+1000)=>rents.view('mari',at),of:(id,at)=>rents.view('mari',at??now+1000).homes.find(h=>h.id===id)}
}
// Somebody moves into home; returns when.
function letOut(w,at=T0+1000){
  const f=w.of(home,at).fair.rent;assert.ok(w.act('list',{home,rent:f-f%10,sure:true},at).did)
  for(let k=0;k<40;k++,at+=R.slot){const q=w.of(home,at).people[0];if(q){const r=w.act('let',{home,n:q.n},at);assert.equal(r.did,'let',r.error);return at}}
  assert.fail('nobody came')
}

test('a fair rent follows the place, the state and the furniture, and who asks too much waits alone',()=>{
  const b=fresh(l,5),st=starter(l),f=fair(l,b,st).rent,worn={...b,rooms:b.rooms.map(r=>({...r,c:20}))}
  assert.ok(fair(l,worn,st).rent<f*.8);assert.ok(fair(l,b,{items:[]}).rent<f);assert.ok(fair(byId.penthouse,fresh(byId.penthouse),starter(byId.penthouse)).rent>f)
  const count=r=>{let n=0;for(let s=1;s<60;s++)n+=applicants(l,{...fresh(l,s),mode:'list',rent:Math.round(f*r)},f,T0+s*R.slot).length;return n/59}
  assert.ok(count(.7)>3.9,'cheap: everybody');assert.ok(count(1)>1&&count(1)<3.2,'fair: '+count(1));assert.ok(count(1.1)<count(1));assert.equal(count(1.3),0,'dear: nobody')
  assert.equal(applicants(l,{...worn,rooms:b.rooms.map(r=>({...r,c:10})),mode:'list',rent:f/2},f,T0).length,0,'nobody moves into a wreck')
  for(const v of [0,-100,99,1.5,NaN,'500',1e9,105])assert.equal(rentOk(v,f),false,String(v))
})
test('people are made up, differ within one lot, and what they say gives their kind away but the page never hears it',()=>{
  assert.equal(new Set([...names[0],...names[1]]).size,20);assert.equal(new Set(surnames).size,surnames.length)
  for(const j of jobs)assert.ok(catalog[j[1]]?.at==='floor',j[1]);for(const {text} of voiced())assert.ok(!/\d|[{}[\]]/.test(text),text)
  for(let s=0;s<200;s++){const four=[0,1,2,3].map(i=>personOf(9,s*4+i));assert.equal(new Set(four.map(q=>q.job)).size,4);for(const q of four)for(const a of axes)assert.ok(says[a][q.kind[a]].includes(q.said(a)))}
  const b={...fresh(l,3),mode:'list',rent:300},v=seen(l,b,{now:T0,fair:fair(l,b,starter(l))}),s=JSON.stringify(v);assert.ok(v.people.length);assert.ok(!/kind|"days"|seed/.test(s),'hidden')
  assert.ok(v.people.every(q=>Object.keys(q.said).length===1))
})
test('what the clock brings is the same whether one looks once or every hour',()=>{
  const go=step=>{const b=fresh(l,77),f=fair(l,b,starter(l)).rent,book=[];let t=T0;b.mode='list';b.rent=300;const q=applicants(l,b,f,t)[0];acts.let(l,b,{n:q.n},{now:t,fair:f},(k,c)=>book.push([k,c]));for(t+=step;t<=T0+30*DAY;t+=step)settle(l,b,t,(k,c,n,at)=>book.push([k,c,at]));return JSON.stringify([b,book])}
  assert.equal(go(H),go(30*DAY));assert.equal(go(6*H),go(5*DAY))
})
test('a repair costs by the room, a cheap one wears twice as fast and is worth less to a buyer',()=>{
  const b=fresh(l,1);b.rooms.forEach(r=>{r.c=40});const good=fixCost(l,b,0,'hea'),cheap=fixCost(l,b,0,'odav');assert.ok(cheap<good/2&&cheap>0);assert.ok(fixCost(l,b,0,'hea',true)<good)
  const end=how=>{const c=structuredClone(b);for(const r of c.rooms)acts.fix(l,c,{room:r.k,how,price:fixCost(l,c,c.rooms.indexOf(r),how)},{});c.tenant={n:3,at:T0,day:-1,until:T0+9*DAY,rent:300,r:1,mood:65,owed:0,promise:0,again:0,hush:0,pet:'',more:9,ev:null,c:0};const from=condition(l,c);settle(l,c,T0+8*DAY);return from-condition(l,c)}
  assert.ok(end('odav')>end('hea'));assert.ok(acts.fix(l,b,{room:b.rooms[0].k,how:'hea',price:1},{}).error);assert.ok(acts.fix(l,b,{room:'kelder',how:'hea',price:1},{}).error)
})
test('bought and sold on loses in every home; improved it brings back what was put in and a modest gain that takes time',()=>{
  for(const q of listings){
    const b=fresh(q,1),own={paid:q.price,at:T0,left:0};assert.ok(netOf(worth(q,b,own,T0+1),1)<q.price,q.id)
    let put=0;b.rooms.forEach((r,i)=>{const c=fixCost(q,b,i,'hea');if(c){acts.fix(q,b,{room:r.k,how:'hea',price:c},{});put+=c}})
    assert.ok(netOf(worth(q,b,own,T0+1),1)<q.price+put,q.id+' done up');const late=worth(q,b,own,T0+900*DAY);assert.ok(late<=(q.price+put)*1.2,q.id);assert.ok(late>=q.price)
    // Bought below the price: never more than was put in, plus the growth.
    assert.ok(netOf(worth(q,b,{paid:Math.round(q.price*.8),at:T0},T0+1),1)<q.price*.8+put)
  }
})
test('a year: worth it for one cheap home, a careless or greedy owner has little, five of the best do not run away',()=>{
  const o={days:240,seed:3},of=(k,who)=>play(sets[k],owners[who],o)
  for(const k in sets){const [c,e,x,g]=['careful','evening','careless','greedy'].map(q=>of(k,q));assert.ok(c.day>e.day&&e.day>x.day*2&&x.day>=0,k+' '+[c.day,e.day,x.day]);assert.ok(g.day<c.day*.45,k+' greedy '+g.day);assert.ok(c.back>7,k+' paid back in '+c.back)}
  const one=of('ühetoaline €100','careful'),best=of('viis luksust','careful');assert.ok(one.day>5&&one.back<30);assert.ok(best.day<400&&best.back>100,'five of the best: '+best.day)
  assert.ok(best.day<capOf('business').hour,'a day of the best fits in one hour of the common cap')
})
test('each choice is right sometimes and wrong at other times',()=>{for(const [name,a,,b,,x,y] of choices){assert.ok(x()>0,name+' '+a);assert.ok(y()>0,name+' '+b)}})

test('the home one lives in is neither let nor sold; moving out comes first and is asked',()=>{
  const w=world();assert.equal(w.view().live,spare)
  for(const op of ['list','sale','sell'])assert.match(w.act(op,{home:spare,rent:300,sure:true,least:w.of(spare).sale.now}).error,/elad sa ise/)
  assert.ok(w.act('list',{home,rent:300}).error,'not without being sure');assert.ok(w.act('live',{to:'penthouse'}).error);assert.ok(w.act('live',{to:'korter'}).error)
  assert.ok(w.act('live',{to:sofa}).did);assert.equal(w.view().live,sofa);assert.ok(w.act('list',{home:spare,rent:300,sure:true}).did)
  assert.ok(w.act('live',{to:spare}).error,'an offered home is not moved into');assert.ok(w.act('live',{to:home}).did);assert.match(w.act('sale',{home,sure:true}).error,/elad sa ise/)
  const one=world([home]);assert.equal(one.view().live,home);assert.ok(one.act('sell',{home,sure:true,least:one.of(home).sale.now}).error)
})
test('rent comes while nobody looks, goes into the till and out of it only under the common cap',()=>{
  const w=world(),at=letOut(w),later=at+6*DAY+H,v=w.view(later);assert.ok(v.till>0);assert.ok(w.of(home,later).cond<100)
  const again=rentStore(w.money,w.homes,w.pieces);assert.equal(again.view('mari',later).till,v.till,'the same after a restart')
  w.money.adjust('mari',0,later);const cash=w.money.state('mari',later),much=Math.floor(v.till/100);assert.ok(much>0)
  assert.ok(w.act('take',{n:much+1},later).error);assert.ok(w.act('take',{n:-5},later).error);const k=key();assert.equal(w.act('take',{n:much,key:k},later).did,'take');assert.ok(w.act('take',{n:much,key:k},later).again,'the same message twice')
  assert.equal(w.view(later).till,v.till-much*100);assert.notDeepEqual(w.money.state('mari',later),cash)
  // With the common cap of an hour: what is over it waits in the till.
  const c=world([spare,'penthouse'],T0,false),cap=capOf('business').hour;c.money.db.exec("INSERT INTO rent_owner(who,till,live) VALUES ('mari',"+(cap*2+7)*100+",NULL)")
  const n=c.money.room('mari',cap*2,T0+5,'business');assert.ok(n>0&&n<=cap);assert.ok(c.act('take',{n:cap*2}).error);assert.equal(c.view().till,(cap*2+7)*100);assert.ok(c.act('take',{n}).did);assert.ok(c.act('take',{n:cap}).error)
})
test('two at once: one tenant, one sale, one repair; a let home is not sold, furnished or let again',()=>{
  const w=world(),at=letOut(w),t=w.of(home,at).tenant;assert.ok(t)
  assert.ok(w.act('let',{home,n:t.n+1},at).error);assert.match(w.act('sell',{home,sure:true,least:w.of(home,at).sale.now},at).error,/üürnik/);assert.ok(w.act('sale',{home,sure:true},at).error);assert.ok(w.act('list',{home,rent:300,sure:true},at).error);assert.ok(w.act('unlist',{home},at).error);assert.ok(w.act('live',{to:home},at).error)
  const q=world(),before=q.of(home).sale.now,k=key(),first=q.act('sell',{home,sure:true,least:before,key:k}),second=q.act('sell',{home,sure:true,least:before,key:k}),third=q.act('sell',{home,sure:true,least:before})
  assert.equal(first.got,before);assert.ok(second.again);assert.ok(third.error);assert.ok(!q.homes.owned('mari').includes(home));assert.equal(q.rents.act('juku','sell',{home:spare,sure:true,least:1},key(),T0).error,'See kodu pole sinu')
})
test('sold at once it loses the fee, whatever it cost; nothing but the server price is taken',()=>{
  const w=world([spare]);const total=()=>{const s=w.money.state('mari',T0);return JSON.stringify(s)};w.homes.buy('mari',home,T0+5)
  const s=w.of(home).sale;for(const least of [s.now+1,s.now-1,-1,0,NaN,'5',undefined])assert.ok(w.act('sell',{home,sure:true,least}).error,String(least))
  const was=total(),r=w.act('sell',{home,sure:true,least:s.now});assert.ok(r.got<l.price*.85);assert.equal(r.gain,0);assert.equal(w.view().till,0);assert.notEqual(total(),was)
  assert.ok(!w.homes.buy('mari',home,T0+9).error,'it can be bought again');assert.equal(w.of(home).rooms[0].q,0,'as new to its owner')
})
test('an offer stands a day and does not come twice; what a home gained goes through the till',()=>{
  const w=world(),t=T0+100*DAY;assert.ok(w.act('sale',{home,sure:true},t).did);assert.equal(w.of(home,t).sale.offers.length,0)
  const later=t+R.offer*3,s=w.of(home,later).sale,o=s.offers.sort((a,b)=>b.sum-a.sum)[0];assert.equal(s.offers.length,3);assert.ok(o.sum>=s.now)
  assert.ok(w.act('sell',{home,sure:true,offer:o.s,least:o.sum},t+R.offer*40).error,'too late');const r=w.act('sell',{home,sure:true,offer:o.s,least:o.sum},later);assert.equal(r.did,'sell',r.error)
  assert.equal(r.back+r.gain,o.sum);assert.ok(r.back<=l.price);assert.equal(w.view(later).till,r.gain*100)
})
test('the furniture is the owner\'s: it waits in the store room after a sale, or goes with the home for less',()=>{
  const w=world(),place=placeOf('mari',home),buy=()=>{const r=w.pieces.buy('mari','cuckoo',key(),75,T0);assert.ok(r.id,r.error);return r.id}
  const v=w.homes.view('mari').layouts[home]||starter(l),put=()=>{const n={...v,items:[...(v.items||starter(l).items)]};for(let x=-3;x<3;x+=.5){const o={t:'cuckoo',x,y:1.5,z:-l.d/2,r:0};if(canPlace(o,n.items,roomOf(l))){n.items.push(o);break}}return w.homes.save('mari',home,n,T0+99)}
  buy();w.money.db.prepare('UPDATE pieces SET place=? WHERE who=?').run(place,'mari');void put
  const s=w.of(home).sale;assert.equal(s.furniture,75);assert.ok(s.nowFull>s.now&&s.nowFull-s.now<75);const r=w.act('sell',{home,sure:true,least:s.now});assert.ok(r.did);assert.equal(w.pieces.free('mari').length,1,'in the store room')
  const q=world();q.pieces.buy('mari','cuckoo',key(),75,T0);q.money.db.prepare('UPDATE pieces SET place=? WHERE who=?').run(place,'mari');const z=q.of(home).sale;assert.ok(q.act('sell',{home,sure:true,stay:true,least:z.nowFull}).did);assert.equal(q.pieces.free('mari').length,0);assert.equal(q.pieces.count('mari'),0)
})
test('money that is not there buys nothing, and nothing is half done',()=>{
  const w=world([spare,home]);assert.ok(w.money.adjust('mari',-w.money.state('mari',T0+400).cash,T0+500));const r=w.of(home).rooms.find(r=>r.hea>0),was=JSON.stringify(w.of(home).rooms)
  assert.ok(w.act('fix',{home,room:r.k,how:'hea',price:r.hea}).error);assert.equal(JSON.stringify(w.of(home).rooms),was);assert.ok(w.act('fix',{home,room:r.k,how:'hea',price:-r.hea}).error)
  w.money.adjust('mari',r.hea,T0+600);assert.ok(w.act('fix',{home,room:r.k,how:'hea',price:r.hea}).did);assert.equal(w.of(home).rooms.find(q=>q.k===r.k).c,100)
  assert.ok(w.act('constructor',{home}).error);assert.ok(w.rents.act('mari','fix',{home},'x',T0).error)
})
test('no more than '+R.most+' homes at once',()=>{
  const ids=[...listings].sort((a,b)=>a.price-b.price).slice(0,R.most+2).map(q=>q.id),w=world(ids);assert.ok(w.act('live',{to:sofa}).did)
  for(const [i,id] of ids.entries()){const r=w.act('list',{home:id,rent:Math.max(100,w.of(id).fair.rent),sure:true});assert.equal(!!r.did,i<R.most,id+' '+r.error)}
  assert.equal(w.view().busy,R.most)
})
test('what happens is settled on the spot only by who has been let in, and the tenant leaves in time',()=>{
  const w=world();let at=letOut(w),e=null
  for(let k=0;k<200&&!e;k++){at+=3*H;const h=w.of(home,at);if(!h.tenant){at=letAgain();continue}if(h.tenant.ev?.id&&events[h.tenant.ev.id].kohal)e=h.tenant.ev}
  function letAgain(){for(;;at+=R.slot){const q=w.of(home,at).people[0];if(q&&w.act('let',{home,n:q.n},at).did)return at}}
  assert.ok(e,'something happened');assert.ok(w.act('answer',{home,ev:e.id,way:'kohal'},at).error);assert.ok(w.act('answer',{home,ev:e.id,way:'toString'},at).error);assert.ok(w.act('answer',{home,ev:e.id,way:'kohal'},at,{visit:home}).did);assert.ok(w.act('answer',{home,ev:e.id,way:'kohal'},at,{visit:home}).error,'once')
  assert.ok(w.act('end',{home},at).did);const h=w.of(home,at+(R.notice+1)*DAY);assert.equal(h.tenant,undefined);assert.equal(h.last.why==='lopp'||h.last.why==='aeg',true);assert.equal(h.mode,'list')
})
test('an owner in the game hears of it once',()=>{
  const w=world(),at=letOut(w);let n=0,t=at;for(;t<at+40*DAY;t+=6*H){const x=w.rents.news('mari',t);if(x){n++;assert.ok(w.rents.news('mari',t)?.what!==x.what||x.what!=='left')}}
  assert.ok(n>0);assert.equal(w.rents.news('juku',t),null)
})
test('a release from before reads and sells the same database: its tables are as they were',()=>{
  const w=world(),at=letOut(w);assert.ok(w.view(at).homes.length)
  const cols=w.money.db.prepare("SELECT name FROM pragma_table_info('estate')").all().map(r=>r.name);assert.deepEqual(cols.slice(0,6),['who','home','layout','price','bought','updated'])
  const old=estateStore(w.file,w.money,w.pieces);assert.deepEqual(old.owned('mari').sort(),[spare,home].sort());assert.ok(old.view('mari').layouts[home])
})
test('the messages: one own state, a knock only at the door, a let home keeps its furniture, BUSINESS=off says nothing',()=>{
  const w=world(),a={},p={id:1,uid:'mari',room:'city',x:0,z:0},sent=[],peers=new Map([[a,p]]);let now=T0+1000
  const W={rents:w.rents,homes:w.homes,pieces:w.pieces,money:w.money,peers,send:(s,m)=>sent.push(m),testState:false},c={},say=o=>{now+=200;sent.length=0;rentField.rent({rent:o},{s:a,p,now,c,w:W});return sent.filter(m=>m.rent).at(-1)?.rent}
  assert.equal(say({view:true}).view.homes.length,2);const f=w.of(home).fair.rent;assert.equal(say({op:'list',key:key(),home,rent:f,sure:true}).did,'list')
  let q=null;for(let k=0;k<30&&!q;k++){q=w.of(home,now+=R.slot).people[0]}const r=say({op:'let',key:key(),home,n:q.n});assert.equal(r.did,'let',r.error)
  assert.ok(say({knock:home}).error);const d=l;p.x=d.x;p.z=d.z;const into=say({knock:home});assert.equal(into.in?.id,home,into.error);assert.ok(into.in.layout)
  assert.equal(say({hurry:1e9}),undefined,'the clock is not the page\'s')
  p.room='maakler';sent.length=0;estateField.estate({estate:{save:{id:home,layout:starter(l)}}},{s:a,p,now:now+500,c:{credits:9},w:W});assert.equal(sent.find(m=>m.estate)?.estate.error,'Siin elab üürnik')
  assert.equal(rentField.rent({rent:{view:true}},{s:a,p,now:now+900,c:{},w:{...W,rents:null}}),undefined);rentTick(W,now+5*DAY)
})
test('every home has room for those who come to see it, and the tenant\'s things stand where they may',()=>{
  for(const q of listings){
    const v=starter(q),at=spots(q,v.items,5);assert.ok(at.length>=4,q.id);assert.ok(roomsOf(q).length)
    const in_=lived(q.id,v,{job:jobs[slotOf(T0)%jobs.length][0],pet:'kass'});assert.ok(in_.items.length>=v.items.length);for(const o of in_.items.slice(v.items.length))assert.ok(canPlace(o,in_.items.filter(k=>k!==o),roomOf(q)),q.id+' '+o.t)
  }
})
