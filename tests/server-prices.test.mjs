// B1624: purchases at the server's price: the Rapla plot and its building stages (server/msg/contests.mjs) and a new
// flat (server/msg/social.mjs) are paid from the synced purse on the server, and given back when the board refuses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore,start} from '../server/money.mjs'
import {buildBoard} from '../server/build.mjs'
import {apartments} from '../server/apartment.mjs'
import {contests} from '../server/msg/contests.mjs'
import {social} from '../server/msg/social.mjs'
import {plots,claim,stages} from '../public/build-rules.js'
import {flatPrice} from '../public/plugins/home/layout.js'

const T='tab-aaaaaaaa',U='uidaaaaaaaaa'
function rig(){
  const money=moneyStore(':memory:',{}),out=[]
  money.open(U,T,1)
  const w={peers:new Map(),money,builds:buildBoard(),flats:apartments(),send:(s,m)=>out.push(m),all:m=>out.push(m)}
  const p={id:1,name:'Mari',room:'city',x:plots[0].x,z:plots[0].z};Object.defineProperty(p,'uid',{value:U,enumerable:false})
  return {w,p,s:{money:{tab:T}},c:{made:{may:()=>true}},out,money}
}

test('a plot and its stages are paid on the server, and a refused claim costs nothing',()=>{
  const {w,p,s,c,out,money}=rig(),run=(m,now)=>{c.nextBuild=0;contests.build(m,{s,p,c,now,w})}
  run({build:{claim:plots[0].id}},10)
  assert.equal(money.state(U,11).cash,start-claim.price)
  assert.equal(out.find(m=>m.builds?.paid)?.builds.paid,claim.price)
  run({build:{claim:plots[1].id}},20) // one plot each: refused, so nothing kept
  assert.equal(money.state(U,21).cash,start-claim.price)
  run({build:{step:{plot:plots[0].id,stage:1}}},30)
  assert.equal(money.state(U,31).cash,start-claim.price-stages[0].money)
  run({build:{step:{plot:plots[0].id,stage:3}}},40) // one stage at a time
  assert.equal(money.state(U,41).cash,start-claim.price-stages[0].money)
  money.change(U,T,1,-money.state(U,50).cash,50)
  out.length=0;run({build:{step:{plot:plots[0].id,stage:2}}},60)
  assert.equal(out.at(-1).builds.error,'Raha ei jätku')
  assert.equal(w.builds.view().list[0].stage,1)
})

test('a new flat costs flatPrice once; an existing flat opens free; no money, no flat',()=>{
  const {w,p,s,c,money,out}=rig(),key='k'.repeat(30),run=(m,now)=>social.apartment(m,{s,p,c,now,w})
  p.room='home'
  run({apartment:{open:key,buy:true}},10)
  assert.ok(out.at(-1).apartment.layout)
  assert.equal(money.state(U,11).cash,start-flatPrice)
  run({apartment:{open:key,buy:true}},20)
  assert.equal(money.state(U,21).cash,start-flatPrice)
  money.change(U,T,1,-money.state(U,30).cash,30)
  run({apartment:{open:'z'.repeat(30),buy:true}},40)
  assert.equal(out.at(-1).apartment.error,'Korteri jaoks on vaja €'+flatPrice)
  assert.equal(w.flats.get(c.owner),null)
})
