// B913: what a held district gives the members of the gang: one small thing each, on the server and on the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as C from '../public/crew-rules.js'
import {policy,price} from '../public/policy.js'
import {witnessed,witnessRange} from '../public/police.js'
import {purse as purseFields} from '../server/msg/money.mjs'
import {knockoutFee} from '../public/knockout-rules.js'
import {capOf} from '../public/earn-rules.js'
import {world,together} from './crew-world.mjs'

test('one advantage a district, each of its own kind and never in a fight',()=>{
  assert.deepEqual(Object.keys(C.perks).sort(),Object.keys(C.districts).sort())
  assert.equal(new Set(Object.values(C.perks).map(o=>o.k)).size,8)
  for(const o of Object.values(C.perks))assert.ok(!/weapon|ammo|damage|health|speed/.test(o.k)&&o.text.length<70,o.text)
  for(const o of Object.values(C.perks))if(o.cost)for(const n of [0,1,2,3,15,40]){const v=C.perkCost(true,o.k,n);assert.ok(Number.isInteger(v)&&v>=0&&v<=n,o.k+' '+n);assert.equal(C.perkCost(false,o.k,n),n)}
  assert.equal(C.perkCost(true,'toString',9),9);assert.equal(C.perkCost(true,'police',9),9)
  for(const n of [20,140,150])assert.ok(C.courierPay(true,n)<=capOf('parcel').each&&C.courierPay(true,n)>=n);assert.equal(C.courierPay(true,20),22);assert.equal(C.courierPay(false,20),20)
})
test('only the gang that holds the district has it, and loses it with the district',()=>{
  const g=world(),[a,b]=together(g,2),x=g.join('Kõrvaline')
  assert.equal(g.crews.perk(a.p.uid,'ambulance'),false)
  a.ask({test:{infl:{nomme:40}}})
  assert.ok(g.crews.perk(a.p.uid,'ambulance')&&g.crews.perk(b.p.uid,'ambulance'),'every member')
  assert.equal(g.crews.perk(a.p.uid,'courier'),false);assert.equal(g.crews.perk(x.p.uid,'ambulance'),false);assert.equal(g.crews.perk(a.p.uid,'__proto__'),false)
  a.ask({test:{infl:{nomme:5}}});assert.equal(g.crews.perk(a.p.uid,'ambulance'),false)
  assert.equal(C.hasPerk({nomme:0},0,'ambulance'),false,'nobody holds it, nobody has it');assert.equal(C.hasPerk({nomme:3},undefined,'ambulance'),false)
  g.done()
})
test('the ambulance costs a member less, by the server',()=>{
  const g=world(),[a]=together(g,1),{s,p}=a
  let seq=1;const knock=()=>{const was=a.cash();purseFields.money({money:{seq:seq++,respawn:true}},{s,p,now:g.now+=1000,c:a.c,w:g.w});return was-a.cash()}
  assert.equal(knock(),knockoutFee);a.ask({test:{infl:{nomme:40}}});assert.equal(knock(),C.perkCost(true,'ambulance',knockoutFee));assert.equal(C.perkCost(true,'ambulance',knockoutFee),5)
  g.done()
})
test('the page: prices with and without the perk; the police see a small thing from half as far, violence from as far as ever',()=>{
  assert.equal(price('wash',6),6);policy.perk=k=>k==='wash'||k==='repair';assert.equal(price('wash',6),0);assert.equal(price('repair',15),5);assert.equal(price('drink',3),3);policy.perk=()=>false
  const at={x:0,y:0,z:0},cop=d=>[{x:d,y:0,z:0}]
  assert.equal(witnessed(at,cop(40),[],witnessRange),true);assert.equal(witnessed(at,cop(40),[],witnessRange*C.blind),false);assert.equal(witnessed(at,cop(20),[],witnessRange*C.blind),true)
  const src=readFileSync(new URL('../public/police-play.js',import.meta.url),'utf8')
  assert.ok(src.includes('violent.has(crime)?1:policy.notice()'));assert.ok(src.includes('G.walls,witnessRange*notice(crime)'))
})
