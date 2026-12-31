// B2115: a long-haul driver's career: what experience opens, one's own lorry with its loan, fuel, wear and extras, and months of it by
// the simulation: no endless money and a way out of every hole.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as C from '../public/haul-career-rules.js'
import * as H from '../public/haul-rules.js'
import {places,roads} from '../public/haul-places.js'
import {live,players} from '../dev/haul-career-sim.mjs'

const ids=places.map(q=>q.id),buy=(d,type='vana',loan=true)=>{const r=C.deals.buy(d,{type,loan,color:C.paints[0],price:C.trucks[type].price});assert.ok(!r.error,r.error);r.do();return r.cost}
test('experience: every load belongs to a kind, kinds open one after another, a good haul teaches more than a bad one',()=>{
  for(const id in H.loads)assert.ok(C.kinds.some(k=>k.id===C.kindOf(id)),id);for(const k of C.kinds)assert.ok(Object.keys(H.loads).some(id=>C.kindOf(id)===k.id),k.id)
  let was=-1;for(const k of C.kinds){assert.ok(k.from>was);was=k.from;assert.ok(k.name&&k.line)}
  assert.equal(C.openKinds(0).length,1);assert.equal(C.nextKind(0).id,C.kinds[1].id);assert.equal(C.nextKind(9999),undefined??C.nextKind(9999));assert.ok(!C.nextKind(9999))
  const q={metres:190e3,state:100,late:false,clean:true};assert.ok(C.learn(q)>C.learn({...q,late:true}));assert.ok(C.learn(q)>C.learn({...q,state:60}));assert.ok(C.learn(q)>C.learn({...q,metres:20e3}));assert.ok(C.learn({metres:0,state:0,late:true,clean:false})>=1)
  for(let day=0;day<40;day++)for(const from of ids)for(const o of H.offers(from,ids,roads,day,day,l=>C.isOpen(l,0)))assert.ok(C.isOpen(o.load,0),o.load)
  const d=C.fresh();d.exp=C.kinds[1].from-1;const r=C.arrived(d,{to:'tartu',metres:190e3,state:100,late:false,clean:true});assert.deepEqual(r.open,[C.kinds[1].id]);assert.deepEqual(d.towns,['tartu'])
})
test('a load that may not go fast, or through a tunnel, pays less when it did, and never less than nothing',()=>{
  const q={load:'bensiin',metres:190e3,rolled:5e3,state:100,used:100,limit:900,clean:false},n=H.payFor(q)
  assert.ok(H.payFor({...q,fast:30})<n);assert.ok(H.payFor({...q,tunnel:true})<n);assert.ok(H.payFor({...q,fast:1e6,tunnel:true,state:0,used:1e6})>=0);assert.ok(H.payFor({...q,earns:1.75})>n)
})
test('a lorry of one\'s own: bought once at its price, fuel and service only when needed, sold for less than it cost',()=>{
  for(const type in C.trucks){
    const d=C.fresh();assert.ok(C.deals.buy(d,{type,price:1,color:C.paints[0]}).error);assert.ok(C.deals.buy(d,{type:'__proto__',price:1}).error)
    assert.equal(buy(d,type,false),C.trucks[type].price);assert.ok(C.isOwn(d));assert.ok(C.deals.buy(d,{type,price:C.trucks[type].price,color:C.paints[0]}).error);assert.ok(-C.deals.sell(d).cost<=C.trucks[type].price*.6)
  }
  const d=C.fresh();buy(d,'vana',false);const o=d.own,full=o.fuel;C.drove(o,200e3,{harm:0});assert.ok(o.fuel<full&&o.wear>0);o.fuel=5;assert.ok(C.ready(o,190e3));const f=C.deals.fuel(d);assert.ok(f.cost>0);f.do();assert.ok(!C.ready(o,190e3))
  o.wear=C.worn;assert.ok(C.ready(o,20e3));C.deals.service(d).do();assert.ok(!C.ready(o,20e3));const k=C.deals.kit(d,{id:'tuled'});assert.equal(k.cost,C.kits.tuled.price);k.do();assert.ok(C.deals.kit(d,{id:'tuled'}).error);assert.ok(C.deals.kit(d,{id:'constructor'}).error)
})
test('the loan: only days one plays count, a part missed is said, two take the lorry and nothing is owed',()=>{
  const d=C.fresh();buy(d);const owed=d.own.owed;assert.equal(owed,C.trucks.vana.price-C.trucks.vana.down);assert.equal(C.newDay(d,'a',()=>true),'')
  let n=0;const says=[];for(let i=1;i<=C.every;i++)says.push(C.newDay(d,'b'+i,()=>{n++;return true}));assert.equal(n,1);assert.ok(says.includes('paid'));assert.ok(d.own.owed<owed);assert.equal(C.newDay(d,'b'+C.every,()=>{throw Error('twice')}),'','the same day once')
  const out=[];for(let i=0;i<C.every*2+1&&d.own;i++)out.push(C.newDay(d,'c'+i,()=>false));assert.ok(out.includes('late')&&out.includes('lost'),out.join());assert.equal(d.own,null);assert.equal(d.use,'firm');assert.ok(!C.mayBorrow(d));d.exp+=C.patience;assert.ok(C.mayBorrow(d))
  const e=C.fresh();buy(e);for(let i=0;i<C.every;i++)C.newDay(e,'d'+i,()=>false);assert.ok(e.own.late>0);const r=C.fromPay(e,1000);assert.ok(r.took>0&&r.left+r.took===1000);assert.equal(e.own.late,0)
})
test('months: the good driver lives, nobody gets rich, who does not pay loses the lorry and still has work',()=>{
  const r=Object.fromEntries(Object.entries(players).map(([k,q])=>[k,live(q,120)]))
  const firm=r['Firma rekkaga'],used=r['Hea, kasutatud rekka'],fresh=r['Hea, uus rekka'],bad=r['Ei maksa']
  assert.ok(used.hour>firm.hour&&fresh.hour>used.hour*.95);for(const [k,q] of Object.entries(r)){assert.ok(q.gross<900,k+' stays under the cap of an hour');assert.ok(q.worst>=0,k+' is never below nothing');assert.equal(q.stuck,0,k+' always has paid work')}
  assert.ok(fresh.hour<firm.hour*1.8,'a lorry helps, it is no mint');assert.ok(bad.lost>=1&&bad.earned>0);assert.ok(r['Ei maksa ega sõida'].lost>=1)
})
