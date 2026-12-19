// B886: insuring the shops of a street: offers in the shop, one insurer a shop, premiums every city day, streets owned.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {insure,premium,streetOf,agrees,owns,due,pay,dayOf,said} from '../public/insure-rules.js'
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

test('B886 premiums by kind, half as much again on an owned street of three or more; days due up to the end',()=>{
  assert.equal(premium({shop:'kiosk'}),3);assert.equal(premium({shop:'?'}),4);assert.equal(pay({shop:'alko'},true),9)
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
  const m=purse(),s=insureStore(':memory:',m,shops)
  for(const id of [1,2,3])s.offer('mari',id,t0,true)
  s.offer('jaan',4,t0,true)
  assert.deepEqual(s.tick(t0+D/2),[],'nothing before a whole day')
  const out=s.tick(t0+2*D+5),mari=out.find(o=>o.who==='mari')
  assert.equal(mari.n,6);assert.equal(mari.sum,2*(pay({shop:'kiosk'},true)+pay({shop:'raud'},true)+pay({shop:'alko'},true)))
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
