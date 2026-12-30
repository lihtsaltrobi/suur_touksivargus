// B886: insuring the shops of a street: offers in the shop, one insurer a shop, premiums every city day, streets owned.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {insure,premium,streetOf,agrees,owns,due,payAll,payWas,euros,dayOf,said} from '../public/insure-rules.js'
import {insureStore} from '../server/insure.mjs'
import {insureField} from '../server/msg/insure.mjs'

const D=insure.day,t0=1000*D
const shops=[{id:1,name:'Tipsu Kioskike',shop:'kiosk',address:'Laki 11c, Mustamäe'},{id:2,name:'Põdra Naelakamber',shop:'raud',address:'Laki 13, Mustamäe'},
  {id:3,name:'Mõnusa Joogikamber',shop:'alko',address:'Laki 15/1, Mustamäe'},{id:4,name:'Liiva Rauapood',shop:'raud',address:'Kadaka tee 38, Kristiine'},
  {id:5,name:'Kuhugi',shop:'toit',address:'Kesklinna'}]
function purse(){const paid=[];return {paid,earn:(who,d,now)=>{paid.push([who,d]);return {cash:d}}}}

test('B886 a street is the address before the comma without the house number; a district alone is no street',()=>{
  assert.equal(streetOf('Mustamäe tee 45a, Kristiine'),'Mustamäe tee');assert.equal(streetOf('Laki 15/1, Mustamäe'),'Laki')
  assert.equal(streetOf('Pärnu mnt 22-1'),'Pärnu mnt');assert.equal(streetOf('Kesklinna'),null);assert.equal(streetOf(''),null)
})

test('B886 premiums by kind, a fifth more on an owned street of three or more, 0.7 for each next one; days due up to the end',()=>{
  assert.equal(premium({shop:'kiosk'}),3);assert.equal(premium({shop:'?'}),4);assert.equal(payWas({shop:'alko'},true),900)
  assert.ok(owns(3,3));assert.ok(!owns(2,2),'two shops make no street');assert.ok(!owns(2,3))
  const c={since:0,until:3*D,paid:1};assert.equal(due(c,2.5*D),1);assert.equal(due(c,10*D),2)
  assert.equal(agrees(7,'u',5),agrees(7,'u',5),'the same answer all day')
  let yes=0;for(let d=0;d<400;d++)yes+=agrees(7,'u',d);assert.ok(yes>150&&yes<290)
})

test('B886 offers: yes or no for the day, one insurer a shop, renewal, the limit, no street no deal',()=>{
  const s=insureStore(':memory:',purse(),shops)
  assert.equal(s.offer('mari',1,t0,true).result,'yes')
  assert.equal(s.offer('jaan',1,t0).error,said.taken)
  assert.equal(s.offer('mari',1,t0+D).result,'renewed');assert.equal(s.here('mari',1,t0+D).days,insure.len)
  assert.equal(s.offer('mari',5,t0).error,said.street)
  let day=dayOf(t0),k=0;while(agrees('2','jaan',day))day++
  assert.equal(s.offer('jaan',2,day*D).result,'no');assert.equal(s.offer('jaan',2,day*D+5).error,said.asked)
  assert.equal(s.here('jaan',2,day*D).asked,true)
})

test('B886 the tick pays whole city days to the holder, once; a whole street pays half as much again; ended ones go',()=>{
  const m=purse(),s=insureStore(':memory:',m,shops,{from:Infinity})
  for(const id of [1,2,3])s.offer('mari',id,t0,true)
  s.offer('jaan',4,t0,true)
  assert.deepEqual(s.tick(t0+D/2),[],'nothing before a whole day')
  const out=s.tick(t0+2*D+5),mari=out.find(o=>o.who==='mari')
  assert.equal(mari.n,6);assert.equal(mari.sum,2*(5+8+9))
  assert.equal(out.find(o=>o.who==='jaan').sum,2*premium({shop:'raud'}))
  assert.deepEqual(s.tick(t0+2*D+9),[],'paid once')
  const v=s.view('mari',t0+2*D+9);assert.equal(v.streets[0].owned,true);assert.equal(v.mine.length,3);assert.equal(v.log[0].sum,mari.sum)
  s.tick(t0+(insure.len+1)*D);assert.equal(s.view('jaan',t0+(insure.len+1)*D).mine.length,0,'run out')
  assert.equal(s.offer('jaan',1,t0+(insure.len+2)*D,true).result,'yes','a run-out shop is free again')
})

test('B886 refused by the earning caps, the premiums wait for the next tick',()=>{
  let open=false;const s=insureStore(':memory:',{earn:(w,d)=>open?{cash:d}:null},shops)
  s.offer('mari',4,t0,true)
  assert.deepEqual(s.tick(t0+D+1),[]);open=true;assert.equal(s.tick(t0+D+2)[0].sum,premium({shop:'raud'}))
})

test('B886 the handler needs the player inside that shop and answers only the sender',()=>{
  const sent=[],w={insured:insureStore(':memory:',purse(),shops),send:(s,o)=>sent.push(o)},p={uid:'mari',room:'city'}
  insureField.insure({insure:{offer:1}},{s:1,p,now:t0,c:{},w});assert.equal(sent.pop().insure.error,'Mine poodi sisse')
  p.room='place-1';insureField.insure({insure:{offer:1,test:true}},{s:1,p,now:t0,c:{},w})
  const r=sent.pop().insure;assert.ok(r.result==='yes'||r.result==='no');assert.ok(r.view&&r.here)
  insureField.insure({insure:{test:{days:3}}},{s:1,p,now:t0+9e5,c:{},w});assert.equal(sent.length,0,'no test hooks without a test clock')
})

test('B886 the server wires the store, the field and the tick; the client registers the module',()=>{
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  for(const s of ['const insured=insureStore(process.env.GRAFFITI_DB,money,shopSource.shops)','...insureField,',"'mob','insure',",'insureTick(w,Date.now())'])assert.ok(server.includes(s),s)
  assert.ok(readFileSync(new URL('../public/features.js',import.meta.url),'utf8').includes("import './insure.js' // B886"))
})

// ---- B2248: each next shop brings less, a shop may stop until its insurer comes, and the terms from before run out by themselves.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore} from '../server/money.mjs'
import {insureTick} from '../server/msg/insure.mjs'
const many=Array.from({length:14},(_,i)=>({id:i+1,name:'Pood '+(i+1),shop:['alko','raud','toit','kiosk'][i%4],address:'Pikk tänav '+(i+1),door:[i*10,5]}))
const all=l=>[...payAll(l).values()].reduce((a,b)=>a+b,0)
const never=()=>.99
test('B2248 one shop more never brings less, and always less than the one before',()=>{
  const l=n=>Array.from({length:n},(_,i)=>({id:i,shop:'toit',owned:false}));let last=0,add=Infinity
  for(let n=1;n<=insure.most;n++){const s=all(l(n));assert.ok(s>last&&s-last<add,n);add=s-last;last=s}
  assert.equal(all(l(1)),400,'the first one pays all')
  for(let i=0;i<many.length;i++){const have=many.filter((_,k)=>k!==i&&k%3);assert.ok(all([...have,many[i]])>=all(have))}
  assert.equal(all([...many].reverse()),all(many),'the order makes no difference')
  assert.ok(all(l(5).map(o=>({...o,owned:true})))<=all(l(5))*(1+insure.bonus)+5)
  assert.equal(euros(350),'€3,50');assert.equal(euros(400),'€4')
})
test('B2248 cents add up: what is paid is what was earned',()=>{
  const m=purse(),s=insureStore(':memory:',m,many,{rand:never});for(let i=1;i<=6;i++)s.offer('mari',i,t0,true)
  const day=Math.round(s.view('mari',t0).perDay*100);for(let h=1;h<=100;h++)s.tick(t0+h*D/10)
  assert.equal(m.paid.reduce((n,p)=>n+p[1]*100,0)+s.owed('mari'),day*10);assert.ok(s.owed('mari')<100)
})
test('B2248 a shop never stops soon after a visit, then it may; it pays nothing until its insurer comes, and the others go on',()=>{
  const m=purse(),s=insureStore(':memory:',m,many.slice(0,3),{rand:()=>0});s.offer('mari',1,t0,true);s.offer('jaan',2,t0,true)
  const total=who=>m.paid.filter(p=>p[0]===who).reduce((n,p)=>n+p[1],0)
  for(let d=1;d<insure.calm;d++)assert.ok(s.tick(t0+d*D).every(o=>!o.stops.length),'day '+d)
  const out=s.tick(t0+insure.calm*D);assert.deepEqual(out.map(o=>o.stops),[['Pood 2'],['Pood 1']]);const had=total('mari');assert.equal(had,insure.calm*6)
  for(let d=5;d<9;d++)assert.deepEqual(s.tick(t0+d*D),[],'told once');assert.equal(total('mari'),had)
  const v=s.view('mari',t0+8*D);assert.equal(v.perDay,0);assert.deepEqual([v.mine[0].x,v.mine[0].z],[0,5]);assert.ok(v.mine[0].stop);assert.equal(s.here('mari',1,t0+8*D).stop,true)
  assert.equal(s.offer('jaan',1,t0+8*D).error,said.taken,'it is still her shop')
  assert.equal(s.offer('mari',1,t0+9.5*D).result,'calmed');assert.equal(s.here('mari',1,t0+9.5*D).stop,false);assert.equal(s.here('mari',1,t0+9.5*D).days,insure.len)
  s.tick(t0+9.6*D);assert.equal(total('mari'),had,'the days between are not paid afterwards')
  s.tick(t0+10*D);assert.equal(total('mari'),had+6);assert.equal(total('jaan'),insure.calm*5)
  assert.equal(s.offer('mari',1,t0+10*D).result,'renewed','the same message again only renews');s.tick(t0+10*D);assert.equal(total('mari'),had+6)
})
test('B2248 a contract that ends while its shop stands is over, and the shop is free',()=>{
  const s=insureStore(':memory:',purse(),many,{rand:()=>0});s.offer('mari',1,t0,true);for(let d=1;d<=17;d++)s.tick(t0+d*D)
  assert.equal(s.view('mari',t0+17*D).mine.length,0);assert.equal(s.offer('jaan',1,t0+17*D,true).result,'yes')
})
test('B2248 contracts from before the turn are paid as before to their end; what is agreed after it is new',()=>{
  const turn=t0+10*D,m=purse(),s=insureStore(':memory:',m,many,{from:turn,rand:()=>0}),got=()=>m.paid.reduce((n,p)=>n+p[1],0)
  for(const i of [1,5,9])s.offer('mari',i,t0,true) // three alko shops, 6 each
  s.tick(t0+16*D);assert.equal(got(),3*16*6,'no shop stopped and each paid in full');assert.equal(s.view('mari',t0+16*D).mine.length,0)
  const b=insureStore(':memory:',purse(),many,{from:turn,rand:never});b.offer('jaan',1,t0,true);b.offer('jaan',5,t0,true);b.offer('jaan',1,turn+D,true);b.offer('jaan',5,turn+D,true)
  assert.equal(b.view('jaan',turn+2*D).perDay,12);assert.equal(b.view('jaan',t0+16*D+1).perDay,6+4.2,'renewed after the turn: as before until the end agreed then')
})
test('B2248 a file of the server before: contracts, an unpaid day, a restart, that server again; nothing twice',()=>{
  const dir=mkdtempSync(join(tmpdir(),'insure-')),path=join(dir,'g.db'),T=Date.UTC(2027,0,4,9)
  const open=now=>{const m=moneyStore(path,{TEST_CLOCK:'1'},false,{now});return {m,s:insureStore(path,m,many,{rand:never})}}
  try{
    let {m,s}=open(T);m.open('mari','tab-mari-0001',T);const cash=()=>m.state('mari',T).cash,was=cash()
    m.db.exec("DROP TABLE insure;DROP TABLE insure_owed;DROP TABLE insure_log;DELETE FROM schema_steps WHERE store='insure';CREATE TABLE insure(shop TEXT PRIMARY KEY, who TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, paid INTEGER NOT NULL);CREATE TABLE insure_log(who TEXT NOT NULL, at INTEGER NOT NULL, sum INTEGER NOT NULL, n INTEGER NOT NULL)")
    const put=k=>m.db.prepare('INSERT INTO insure(shop,who,since,until,paid) VALUES (?,?,?,?,?)').run(String(k),'mari',T-2*D,T+14*D,1);put(1);m.db.prepare("INSERT INTO schema_steps(store,step,at) VALUES ('insure',1,1)").run()
    m.close();({m,s}=open(T))
    assert.equal(s.view('mari',T).mine[0].days,14);s.tick(T);assert.equal(cash()-was,6);s.tick(T);assert.equal(cash()-was,6)
    m.close();({m,s}=open(T+D));s.tick(T+D);assert.equal(m.state('mari',T).cash-was,12);assert.equal(m.books.audit().off,0)
    put(2);s.tick(T+D);assert.equal(m.state('mari',T).cash-was,12+2*5,'a row that the old server wrote is read as before');m.close()
  }finally{rmSync(dir,{recursive:true})}
})
test('B2248 a stop is told to its holder alone, without a payment',()=>{
  const sent=[],w={insured:insureStore(':memory:',purse(),many,{rand:()=>0}),send:(s,o)=>sent.push([s,o.insure]),peers:new Map([[1,{uid:'mari'}],[2,{uid:'jaan'}]]),money:{ack:()=>0}}
  w.insured.offer('mari',1,t0,true);for(let d=1;d<=4;d++)insureTick(w,t0+d*D)
  const told=sent.filter(q=>q[1].stops);assert.equal(told.length,1);assert.equal(told[0][0],1);assert.deepEqual(told[0][1].stops,['Pood 1'])
})
