// B883: the spring bonfire on Stroomi rand: its clock, the guests' places, the amounts and limits, and the server that
// keeps the shared stack, checks every wish against its own copy of the player and pays once for a fire.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import * as K from '../public/kevadtuli-rules.js'
import {caps} from '../public/earn-rules.js'
import {deeds,counted} from '../public/stats-rules.js'
import {foodOf} from '../public/foods.js'
import {regulars} from '../public/concert-calendar.js'
import {nextFestival,every as songEvery,song} from '../public/plugins/laulupidu/rules.js'
import {fireKeeper} from '../server/kevadtuli.mjs'
import {kevadtuli as handler,kevadtuliTick} from '../server/msg/kevadtuli.mjs'
import {moneyStore} from '../server/money.mjs'

const hour=Date.UTC(2026,11,23,10),start=hour+K.offset*1000,on=t=>start+t*1000
const store={id:-9633691533,x:-2511,z:-1179}
let ids=0
const person=(uid,q=K.pile)=>({id:++ids,uid,name:'Mari '+uid,room:'city',x:q.x,z:q.z,dead:0})
const go=(p,q)=>{p.x=q.x;p.z=q.z;return p}

test('once an hour the phases follow one another, the same for everybody', () => {
  const phases=[]
  for(let s=0;s<3600;s++){const c=K.at(hour+s*1000);if(phases.at(-1)!==c.phase)phases.push(c.phase);assert.ok(c.left>0&&c.t>=0)}
  assert.deepEqual(phases,['rest','gather','light','burn','embers','rest'])
  assert.equal(K.at(on(0)).id*1000,start)
  assert.equal(K.at(on(100)).left,200)
  assert.equal(K.nextStart(hour),start);assert.equal(K.nextStart(on(10)),start);assert.equal(K.nextStart(on(K.total+1)),start+3600e3)
  assert.equal(K.upcoming(on(10)),start+3600e3);assert.equal(K.upcoming(hour),start)
  assert.match(K.notice(hour),/^JÄRGMINE LÕKE \d\d:26$/)
})

test('the lighting and the fire meet no other concert of the clock', () => {
  assert.ok(regulars.some(r=>r.id==='kevadtuli'))
  for(let t=K.from.light;t<K.from.embers;t+=5){
    const now=on(t)/1000
    for(const r of regulars)if(r.id==='madhouse'||r.id==='elva')assert.ok(!r.open(on(t)),r.id+' at '+t)
    // The song festival's last start is long enough ago for its song to have ended.
    assert.ok(now-(nextFestival(now)-songEvery)>song.seconds,'laulupidu at '+t)
  }
})

test('guests walk in, stand still or dance and walk off, without a jump or two in one place', () => {
  const was=K.guests.map(()=>null)
  for(let t=0;t<K.total+60;t+=.1){
    const now=K.guests.map(g=>({...K.guestAt(g,t)}))
    now.forEach((q,i)=>{
      if(q.shown&&was[i]?.shown)assert.ok(Math.hypot(q.x-was[i].x,q.z-was[i].z)<.35,K.guests[i].role+' at '+t)
      // Who appears or goes does so far out, not beside the fire.
      if(was[i]&&q.shown!==was[i].shown)assert.ok(Math.hypot(q.x-K.site.x,q.z-K.site.z)>K.walkIn-1)
      if(q.shown)for(let j=0;j<i;j++)if(now[j].shown)assert.ok(Math.hypot(q.x-now[j].x,q.z-now[j].z)>.8,i+' and '+j+' at '+t)
      was[i]=q
    })
  }
  assert.ok(K.guests.every(g=>!K.guestAt(g,K.total+60).shown))
})

test('every player in the ring has an own place, clear of the guests and the stones', () => {
  for(const t of [K.from.burn+6,K.from.burn+77,K.from.embers-1]){
    const all=[...Array(K.seats)].map((_,n)=>({...K.slot(n,t)})),dancers=K.guests.filter(g=>g.role==='tantsija').map(g=>K.guestAt(g,t))
    all.forEach((q,i)=>{
      const r=Math.hypot(q.x-K.site.x,q.z-K.site.z);assert.ok(r>4&&r<K.near.ring)
      for(const o of [...all.slice(0,i),...dancers])assert.ok(Math.hypot(q.x-o.x,q.z-o.z)>1.2)
    })
  }
})

test('more wood makes a higher stack and a bigger fire, and it dies in the embers', () => {
  assert.ok(K.sizeOf(0,300)>=.39&&K.sizeOf(0,300)<.5);assert.ok(K.sizeOf(10,300)>K.sizeOf(4,300));assert.equal(K.sizeOf(500,300),1)
  assert.equal(K.strength(K.from.light+5,''),0);assert.ok(K.strength(K.from.light+5,'Mari')>0)
  assert.equal(K.strength(K.from.burn+60),1);assert.equal(K.strength(K.total),0)
  assert.equal(K.standing(0),1);assert.equal(K.standing(K.total),0)
})

test('the sausage browns and then burns; the pay stays within the purse’s limit', () => {
  assert.deepEqual([0,7,12,20].map(K.doneness),['toores','kuldne','krobe','must'])
  for(const k of Object.keys(K.roasts)){assert.match('vorst:'+k,/^\p{Ll}{2,12}(:[\p{L}\d]{1,14})?$/u);assert.ok(foodOf('vorst:'+k).heal>0)}
  assert.ok(foodOf('vorst:kuldne').heal>foodOf('vorst:must').heal)
  assert.equal(foodOf('vorst:constructor'),null)
  assert.equal(K.payOf({}),0);assert.equal(K.payOf({dance:20}),0);assert.equal(K.payOf({small:1}),6);assert.equal(K.payOf({small:5,big:3,dance:300}),K.most)
  assert.ok(K.most<=caps.kevadtuli.each)
  assert.ok(deeds.kevadtuli&&counted.includes('kevadtuled'))
})

test('an armful goes from the pile to the stack, five at most, never from afar', () => {
  const f=fireKeeper(),p=person('a'),c=on(100)
  assert.ok(f.take(p,on(-60)).error);assert.ok(f.take(p,on(K.from.embers+5)).error)
  assert.ok(f.take(go(p,K.site),c).error);assert.ok(f.take({...go(p,K.pile),ride:'car'},c).error);assert.ok(f.take({...p,room:'bar'},c).error)
  assert.ok(f.bring(go(p,K.site),c).error,'nothing in the arms')
  for(let i=0;i<K.kinds.small.most;i++){
    assert.equal(f.take(go(p,K.pile),c).did,'take');assert.ok(f.take(p,c).error,'one load at a time')
    assert.ok(f.bring(p,c).error,'not from the pile');assert.equal(f.bring(go(p,K.site),c).n,1)
  }
  assert.ok(f.take(go(p,K.pile),c).error)
  assert.equal(f.view(c).wood,5);assert.equal(f.view(on(3600)).wood,0,'the next fire starts anew')
  f.close()
})

test('pallets are bought in a hardware shop, wait for the fire and count four', () => {
  const f=fireKeeper(':memory:',{shops:[store]}),p=person('b'),paid=[],charge=n=>{paid.push(n);return true},c=on(-900)
  assert.ok(f.buy(p,c,charge).error);assert.deepEqual(paid,[])
  p.room='place-1';assert.ok(f.buy(p,c,charge).error)
  p.room='place-'+store.id
  assert.ok(f.buy(p,c,()=>false).error);assert.equal(f.you(p,c).load,'')
  assert.equal(f.buy(p,c,charge).did,'buy');assert.ok(f.buy(p,c,charge).error);assert.deepEqual(paid,[K.kinds.big.price])
  assert.deepEqual(f.view(c).carry,{[p.id]:'big'})
  p.room='city';go(p,K.site);assert.ok(f.bring(p,c).error,'no fire yet')
  assert.ok(f.bring({...p,ride:'car'},on(10)).error,'out of the car first')
  assert.equal(f.bring(p,on(10)).n,4);assert.equal(f.view(on(10)).wood,4)
  f.close()
})

test('only somebody who brought wood lights it, and only one', () => {
  const f=fireKeeper(),a=person('a'),b=person('b'),t=on(K.from.light+3)
  f.take(a,on(100));f.bring(go(a,K.site),on(101))
  assert.ok(f.light(a,on(200)).error,'too early');assert.ok(f.light(go(b,K.site),t).error,'brought nothing')
  assert.equal(f.light(a,t).did,'light');assert.equal(f.view(t).by,a.name)
  f.take(go(b,K.pile),t);f.bring(go(b,K.site),t);assert.ok(f.light(b,t).error,'it burns already')
  f.close()
})

test('the ring: places are kept, who walks off or drives drops out, and only time in it counts', () => {
  const f=fireKeeper(),a=person('a',K.site),b=person('b',K.site),t=K.from.burn+5
  assert.ok(f.dance(a,on(100),true).error)
  f.dance(a,on(t),true);f.dance(b,on(t),true);assert.deepEqual(f.view(on(t)).ring,[a.id,b.id])
  f.tick(on(t),[a,b]);go(a,K.pile);f.tick(on(t+.5),[a,b])
  assert.deepEqual(f.view(on(t)).ring,[0,b.id],'b stays in the second place')
  f.dance(go(a,K.site),on(t+1),true);assert.deepEqual(f.view(on(t)).ring,[a.id,b.id])
  b.ride='car';f.tick(on(t+1.5),[a,b]);assert.deepEqual(f.view(on(t)).ring,[a.id])
  f.gone(a.id);assert.deepEqual(f.view(on(t)).ring,[])
  f.tick(on(t+200),[a]);assert.ok(f.you(a,on(t+200)).dance<3)
  f.close()
})

test('each fire pays once at its end, three a day, and a passer-by gets nothing', () => {
  const f=fireKeeper(),p=person('a'),got=[]
  for(let h=0;h<4;h++){
    const at=t=>on(h*3600+t)
    f.take(go(p,K.pile),at(100));f.bring(go(p,K.site),at(101))
    f.tick(at(K.from.burn+1),[p]);f.dance(p,at(K.from.burn+1),true)
    for(let t=K.from.burn+1;t<K.from.burn+50;t+=.5)assert.deepEqual(f.tick(at(t),[p]).paid,[])
    got.push(...f.tick(at(K.from.embers+1),[p]).paid)
    assert.deepEqual(f.tick(at(K.from.embers+2),[p]).paid,[])
  }
  assert.deepEqual(got.map(q=>q.pay),[14,14,14,0]);assert.ok(got.every(q=>q.dance&&q.points===1))
  assert.equal(f.you(p,on(9000)).fires,4)
  f.close()
})

test('a restart in the middle keeps the stack, the load and the pay', () => {
  const dir=mkdtempSync(join(tmpdir(),'kevadtuli-')),path=join(dir,'g.sqlite')
  try{
    const p=person('a');let f=fireKeeper(path,{shops:[store]})
    f.take(p,on(100));f.bring(go(p,K.site),on(101));p.room='place-'+store.id;f.buy(p,on(110),()=>true);f.close()
    f=fireKeeper(path);p.id=++ids;p.room='city'
    assert.equal(f.view(on(120)).wood,1);f.look(p,on(120));assert.deepEqual(f.view(on(120)).carry,{[p.id]:'big'})
    f.close()
    // The server slept through the end: settled at its next tick, once.
    f=fireKeeper(path);assert.equal(f.tick(on(1200),[]).paid.length,1);assert.equal(f.tick(on(1201),[]).paid.length,0);f.close()
    f=fireKeeper(path);assert.equal(f.tick(on(1300),[]).paid.length,0);f.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('the handler charges and pays from the server’s purse and tells the sender and everybody', () => {
  const fires=fireKeeper(':memory:',{shops:[store]}),money=moneyStore(':memory:',{}),sent=[],all=[],s={},p=person('u1')
  const w={fires,money,peers:new Map([[s,p]]),send:(t,m)=>sent.push(m),all:m=>all.push(m),leaps:{calm:l=>!!l}},c={}
  let now=on(-300)
  money.open('u1','tab-aaaaaaaa',now)
  const say=(o,wait=1000)=>{now+=wait;sent.length=0;handler.kevadtuli({kevadtuli:o},{s,p,now,c,w});return sent.map(m=>m.kevadtuli).filter(Boolean).at(-1)}
  const purse=()=>money.state('u1',now).cash
  const had=purse();p.room='place-'+store.id
  assert.equal(say({buy:true,price:0}).you.load,'big');assert.equal(purse(),had-K.kinds.big.price)
  assert.equal(say({take:true},10),undefined,'too fast')
  p.room='city';go(p,K.site);now=on(50);assert.equal(say({bring:true,n:99}).n,4)
  c.leap={};go(p,K.pile);assert.ok(say({take:true}).error,'straight after a jump');c.leap=null
  assert.equal(say({test:{shift:1e6}}),undefined,'only a test server moves the clock');assert.equal(fires.shift,0)
  for(const bad of [null,5,'x',[],{},{take:1},{dance:'yes'}])assert.equal(say(bad),undefined)
  const before=purse();now=on(K.from.embers+1);kevadtuliTick(w,now)
  assert.equal(purse()-before,9);assert.equal(sent.at(-1).kevadtuli.paid.pay,9);assert.equal(all.at(-1).kevadtuli.wood,4)
  kevadtuliTick(w,now+500);assert.equal(purse()-before,9)
  fires.close();money.close?.()
})

test('over the socket two players share one stack, one lighter and one ring', {timeout: 60000}, async t => {
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=await serverPort(server)
  const enter=async (name,q)=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),box=inbox(s)
    t.after(()=>s.terminate())
    const {id}=await box.next(m=>m.id&&m.slot!==undefined),send=o=>s.send(JSON.stringify(o))
    send({who:null});await box.next(m=>m.who) // an identity, as every page has
    const go=q=>send({pos:{room:'city',x:q.x,y:0,z:q.z,a:0,look:1,name}})
    go(q);assert.ok((await box.next(m=>m.kevadtuli)).kevadtuli.id)
    // One wish at a time: the server takes four a second.
    const ask=async o=>{await new Promise(r=>setTimeout(r,300));send({kevadtuli:o});return (await box.next(m=>m.kevadtuli?.you)).kevadtuli}
    const sees=async f=>(await box.next(m=>m.kevadtuli&&!m.kevadtuli.you&&f(m.kevadtuli))).kevadtuli
    return {id,box,send,go,ask,sees}
  }
  const a=await enter('Mari',K.pile),b=await enter('Jüri',K.site)
  const shift=s=>a.send({kevadtuli:{test:{shift:(s-K.at(Date.now()).t)*1000}}})
  shift(100);await b.sees(v=>v.shift)
  assert.equal((await a.ask({take:true})).did,'take');assert.ok((await b.sees(v=>v.carry[a.id])).carry[a.id]==='small')
  assert.ok((await b.ask({bring:true,wood:50})).error)
  a.go(K.site);assert.equal((await a.ask({bring:true})).wood,1);assert.equal((await b.sees(v=>v.wood)).wood,1)
  shift(K.from.light+2);await new Promise(r=>setTimeout(r,300))
  assert.ok((await b.ask({light:true})).error);assert.equal((await a.ask({light:true})).did,'light')
  assert.equal((await b.sees(v=>v.by)).by,'Mari')
  shift(K.from.burn+2);await new Promise(r=>setTimeout(r,300))
  await a.ask({dance:true});await b.ask({dance:true})
  assert.deepEqual((await a.sees(v=>v.ring.length===2)).ring,[a.id,b.id])
})
