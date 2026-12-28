// B2072: the broker as somebody to talk to: homes that fit the wish and the money, an answer to every question about every home,
// and the haggling: the server decides, asking again brings nothing, and an agreed price is what the purchase takes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {listings,byId} from '../public/plugins/maakler/rules.js'
import {estateStore} from '../server/estate.mjs'
import * as R from '../public/broker-rules.js'
import * as S from '../public/showing-rules.js'

test('three homes at most, within the money when there are such, for every wish',()=>{
  for(const w of R.wishes)for(const money of [0,250,900,2500,100000]){
    const r=R.recommend(listings,w.id,money);assert.ok(r.homes.length>0&&r.homes.length<=3,w.id+money)
    assert.ok(r.over?r.homes.every(l=>l.price>money):r.homes.every(l=>l.price<=money),w.id+money);assert.ok(r.homes.every(w.fits))
  }
})
test('an answer to every question about every home, in lines that can have a voice',()=>{
  const all=R.lines();assert.equal(new Set(all).size,all.length)
  for(const s of all)assert.ok(!/\d|[{}€]/.test(s)&&s.length<110,s)
  for(const l of listings)for(const q of R.questions)assert.ok(all.includes(R.answer(l,q.id)),l.id+q.id)
  for(const k of ['full','deal','counter','firm','last','insult','closed'])for(const l of listings)assert.ok(all.includes(R.reply(k,l,1)))
})
test('some homes go cheaper and some do not, never far under the listed price',()=>{
  const firm=listings.filter(l=>R.soft(l)===0).length;assert.ok(firm>=5&&firm<=listings.length/2,'firm '+firm)
  for(const l of listings)for(const u of [0,.5,1]){const n=R.limit(l,u);assert.ok(n<=l.price&&n>=l.price*.82,l.id+' '+n);if(R.soft(l)===0)assert.equal(n,l.price)}
})
test('no way of asking gets under the limit: a thousand talks on every home, over days',()=>{
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  for(const l of listings){
    const luck=rnd(),low=R.limit(l,luck);let row=null,now=1e9
    for(let i=0;i<1000;i++){
      const n=Math.round(l.price*(.5+rnd()*.5)),r=R.offer(l,row,n,now,row?rnd():luck);row=r.row;now+=rnd()<.1?R.rest*rnd():60e3
      assert.equal(row.luck,luck);assert.ok(row.price>=low&&row.price<=l.price,l.id);assert.ok(R.priceNow(l,row,now)>=low)
    }
  }
})
test('a bold offer insults: the full price for a day; three offers at most; a deal holds for an hour',()=>{
  const l=listings.find(q=>R.soft(q)>.05&&q.price>1000)
  let r=R.offer(l,null,Math.round(l.price*.4),0,1);assert.equal(r.kind,'insult');assert.equal(R.priceNow(l,r.row,1),l.price)
  assert.equal(R.offer(l,r.row,l.price-1,1000).kind,'closed');assert.notEqual(R.offer(l,r.row,l.price-1,R.rest+1).kind,'closed')
  const poor=Math.round(l.price*.65);r=R.offer(l,null,poor,0,1);assert.equal(r.kind,'counter');const first=r.row.price
  r=R.offer(l,r.row,poor,1);assert.equal(r.kind,'counter');assert.ok(r.row.price<=first)
  r=R.offer(l,r.row,poor,2);assert.equal(r.kind,'last');assert.equal(r.row.price,R.limit(l,1));assert.equal(R.priceNow(l,r.row,3),l.price,'an offer is no deal yet')
  const last=r.row;assert.equal(R.offer(l,last,poor,3).kind,'last');r=R.offer(l,last,last.price,4);assert.equal(r.kind,'deal')
  assert.equal(R.priceNow(l,r.row,5),last.price);assert.equal(R.priceNow(l,r.row,4+R.holds),l.price)
  for(const n of [NaN,-5,0,1.5,'9',null,Infinity])assert.equal(R.offer(l,null,n,0,.5).row.deal,false)
})
test('the store: the price is kept with the identity, the purchase takes it, and nothing sells a home back',()=>{
  let cash=1e6,paid=0
  const money={state:()=>({cash,bank:{bank:null}}),adjust:(who,n)=>{if(cash+n<0)return null;cash+=n;paid-=n;return {cash}}},s=estateStore(':memory:',money)
  const l=listings.find(q=>R.soft(q)>.05&&q.price>1000),ask=n=>s.offer('u1',l.id,n,10)
  let r=ask(Math.round(l.price*.65));for(let i=0;i<4&&r.kind!=='last';i++)r=ask(Math.round(l.price*.65))
  assert.equal(r.kind,'last');assert.deepEqual(s.deals('u1',11),{});r=ask(r.price);assert.equal(r.kind,'deal');assert.ok(r.price<l.price)
  assert.equal(s.deals('u1',11)[l.id].price,r.price);assert.deepEqual(s.deals('u2',11),{},'nobody else gets it')
  assert.equal(s.buy('u1',l.id,12).id,l.id);assert.equal(paid,r.price)
  assert.equal(s.buy('u2',l.id,12).id,l.id);assert.equal(paid,r.price+l.price)
  const other=listings.find(q=>q.id!==l.id&&R.soft(q)>.05&&q.price>1000);for(let i=0;i<4;i++)r=s.offer('u1',other.id,Math.round(other.price*.65),10)
  s.offer('u1',other.id,r.price,10);paid=0;s.buy('u1',other.id,10+R.holds);assert.equal(paid,other.price,'the hour is over')
  assert.ok(!Object.keys(s).some(k=>/sell|refund/i.test(k)));s.close()
})
test('over the socket: only face to face, only by the server\'s answer, and bought at the agreed price',{timeout:40000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(async()=>{if(server.exitCode===null&&server.signalCode===null){const gone=once(server,'exit');server.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(server);let n=0
  const open=async(name,tab)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate());const id=(await box.next(m=>m.id)).id
    s.send(JSON.stringify({who:null,playerRows:1}));await box.next(m=>m.who);s.send(JSON.stringify({money:{hello:{tab}}}));await box.next(m=>m.money?.hello)
    const send=o=>s.send(JSON.stringify(o)),sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    return {id,box,send,sync,pos:async o=>{send({pos:{room:'city',y:0,a:0,look:0,name,...o}});await sync()},
      ask:async(o,k,pred)=>{await new Promise(r=>setTimeout(r,160));box.queue.length=0;send(o);return (await box.next(m=>m[k]&&pred(m[k])))[k]},
      row:async q=>{box.queue.length=0;return (await box.next(m=>m.players)).players.map(readPlayerRow).find(o=>o.id===q)}}
  }
  // 250 euros in the pocket: a home at that price whose owner gives in.
  const l=listings.filter(q=>q.price<=250&&R.soft(q)>0).sort((x,y)=>y.price-x.price)[0]||listings.filter(q=>q.price<=250)[0],a=await open('Anu','tab-aaaaaaaa')
  const bid=price=>a.ask({haggle:{offer:{id:l.id,price}}},'haggle',m=>m.kind||m.error)
  await a.pos({x:l.x+3,z:l.z});assert.ok((await bid(l.price-5)).error,'not from the street')
  await a.ask({showing:{book:l.id,wait:0}},'showing',m=>m.booked);assert.ok((await a.ask({showing:{enter:true}},'showing',m=>m.in||m.error)).in);await a.pos({x:0,z:1,room:'maakler'})
  assert.ok((await a.ask({haggle:{offer:{id:listings.find(q=>q.id!==l.id).id,price:100}}},'haggle',m=>m.error)).error,'only about the home one stands in')
  await new Promise(r=>setTimeout(r,320));let r=await bid(Math.ceil(l.price*.7));for(let i=0;i<4&&r.kind==='counter'||r.kind==='firm'&&r.left;i++){await new Promise(r=>setTimeout(r,320));r=await bid(Math.ceil(l.price*.7))}
  await new Promise(r=>setTimeout(r,320));if(r.kind!=='deal')r=await bid(r.price)
  assert.equal(r.kind,'deal');assert.equal(r.deals[l.id].price,r.price)
  const cash=(await a.ask({estate:{buy:l.id}},'money',m=>m.cash!==undefined||m.state)).cash
  if(cash!==undefined)assert.equal(cash,250-r.price)
})
