// B1937: Santa's days, his loop on the shared clock, how near one must be, one gift in ten minutes, his stops for people,
// and the server that judges it all by its own clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import * as S from '../public/santa-rules.js'
import {line} from '../public/santa-route.js'
import {caps} from '../public/earn-rules.js'
import {santaKeeper} from '../server/santa.mjs'
import {santa as handler} from '../server/msg/santa.mjs'
import {moneyStore} from '../server/money.mjs'

const noon=Date.UTC(2026,11,24,10)
let ids=0
const person=(uid,q={x:0,z:0})=>({id:++ids,uid,name:uid,room:'city',x:q.x,z:q.z,dead:0})
const by=(now,q=S.still,off=0)=>S.point(S.place(now,q).s+off)

test('he comes on 23 December and is gone after the 27th, by the clock of Tallinn', () => {
  const at=s=>S.season(Date.parse(s))
  assert.equal(at('2026-12-22T23:59:30+02:00'),false);assert.equal(at('2026-12-23T00:00:00+02:00'),true)
  assert.equal(at('2026-12-23T16:35:00+02:00'),true);assert.equal(at('2026-12-27T23:59:59+02:00'),true)
  assert.equal(at('2026-12-28T00:00:00+02:00'),false);assert.equal(at('2027-12-24T12:00:00+02:00'),false);assert.equal(at('2025-12-24T12:00:00+02:00'),false)
})

test('the loop is closed and goes round the Old Town, past where people are', () => { // on the street all the way: tools/santa-route.mjs
  assert.ok(S.length>3000&&S.length<4500);assert.ok(Math.hypot(line[0][0]-line.at(-1)[0],line[0][1]-line.at(-1)[1])<60)
  for(const [x,z] of [[0,0],[590,600],[1070,140]]){let d=Infinity;for(let s=0;s<S.length;s+=5){const q=S.point(s);d=Math.min(d,Math.hypot(q.x-x,q.z-z))}assert.ok(d<60,x+','+z)}
})

test('he drives at a steady walk of the reindeer, rests at every halt and never jumps or slides', () => {
  let was=null,stood=new Set()
  for(let t=0;t<S.round*1000;t+=100){
    const q=S.place(noon+t,S.still),a=S.pose(q.s,1.2,{})
    if(q.at>=0)stood.add(q.at)
    if(was){
      const d=Math.hypot(a.x-was.x,a.z-was.z);assert.ok(d<=S.speed*.1+.02,'jump at '+t)
      // The nose points where it goes.
      if(d>.2){const way=Math.atan2(-(a.x-was.x),-(a.z-was.z)),off=Math.atan2(Math.sin(way-a.a),Math.cos(way-a.a));assert.ok(Math.abs(off)<.35,'sideways at '+t+' '+off)}
      const turn=Math.atan2(Math.sin(a.a-was.a),Math.cos(a.a-was.a));assert.ok(Math.abs(turn)<.12,'spins at '+t+' '+turn)
    }
    was={...a}
  }
  assert.equal(stood.size,S.halts.length)
  assert.ok(Math.abs(S.place(noon).s-S.place(noon+S.round*1000).s)<.01)
})

test('a stop for somebody brakes gently, holds him and costs just that time', () => {
  let t=noon;while(S.place(t).rest||S.place(t).v<S.speed||S.place(t+20e3).rest)t+=500
  const q=S.stopFor(t,S.still);assert.ok(q);assert.equal(q.until-q.from,S.hold.ms)
  let was=S.place(t,q).s,least=9
  for(let u=0;u<S.hold.ms+3000;u+=50){const a=S.place(t+u,q),d=a.s-was;assert.ok(d>=-1e-6&&d<=S.speed*.05+1e-6,'at '+u);least=Math.min(least,a.v);was=a.s}
  assert.equal(least,0)
  assert.ok(Math.abs(S.place(t+30e3,q).s-S.place(t+30e3-S.costOf(q)).s)<1e-6)
  // The next one begins where this one ended.
  const later=t+20e3,n=S.stopFor(later,q);if(n)assert.ok(Math.abs(S.place(later,n).s-S.place(later,q).s)<1e-6)
  // Somebody else in the middle of it: longer, without a jump.
  const m=t+6000,more=S.stopFor(m,q);assert.equal(more.until,m+S.hold.ms);assert.ok(Math.abs(S.place(m,more).s-S.place(m,q).s)<1e-6)
})

test('one gift in ten minutes, on foot and near him', () => {
  const at=S.place(noon),p=person('a',by(noon))
  assert.equal(S.refused(p,0,noon,at),null)
  assert.ok(S.refused({...p,ride:'Bolt'},0,noon,at));assert.ok(S.refused({...p,room:'office'},0,noon,at));assert.ok(S.refused({...p,dead:1},0,noon,at))
  assert.ok(S.refused({...p,x:p.x+60},0,noon,at))
  assert.match(S.refused(p,noon-60e3,noon,at),/9 minuti/);assert.equal(S.refused(p,noon-S.every,noon,at),null)
  // Beside the first reindeer counts too.
  assert.ok(S.metres(...Object.values(S.point(at.s+S.team[1])),at)<.1)
  assert.equal(caps.santa.each,S.gift);assert.ok(caps.santa.hour>=S.gift*3600e3/S.every)
})

test('the keeper: no gift outside the days, one each, kept over a restart; he stops for whoever comes on foot', () => {
  const dir=mkdtempSync(join(tmpdir(),'santa-')),path=join(dir,'g.sqlite')
  try{
    let k=santaKeeper(path);const p=person('a',by(noon));let paid=0;const pay=()=>{paid++;return true}
    const june=Date.UTC(2026,5,1);assert.ok(k.give(person('x',by(june)),june,pay).error);assert.equal(k.view(june).on,false)
    assert.ok(k.give(p,noon,()=>false).error,'the purse refused: not counted')
    assert.equal(k.give(p,noon,pay).n,0);assert.ok(k.give(p,noon+1000,pay).wait>500e3);assert.equal(paid,1)
    k.close();k=santaKeeper(path);p.id=++ids
    assert.ok(k.give(p,noon+2000,pay).error);assert.equal(paid,1)
    // He does not stop for one who has had it, for a driver or for one far off.
    let t=noon;while(S.place(t).v<S.speed||S.place(t+20e3).rest)t+=500
    assert.equal(k.tick(t,[person('a',by(t))]),false);assert.equal(k.tick(t,[{...person('b',by(t)),ride:'Car'}]),false);assert.equal(k.tick(t,[person('b',{x:-3000,z:0})]),false)
    const b=person('b',by(t));assert.equal(k.tick(t,[b]),true);assert.equal(S.place(t+3000,k.view(t)).v,0);assert.equal(k.tick(t+500,[b]),false)
    const view=k.view(t);k.close();k=santaKeeper(path);assert.deepEqual(k.view(t),view,'he is where he was after an update')
    k.close();k=santaKeeper(':memory:','off');assert.equal(k.view(noon).on,false);k.close()
    k=santaKeeper(':memory:','on');assert.equal(k.view(june).on,true);k.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('the handler pays from the server’s purse and takes nobody’s word for the time or the place', () => {
  const sleigh=santaKeeper(),money=moneyStore(':memory:',{}),sent=[],all=[],s={},now=noon,p=person('u1',by(noon)),c={}
  const w={sleigh,money,peers:new Map([[s,p]]),send:(t,m)=>sent.push(m),all:m=>all.push(m),leaps:{calm:l=>!!l}}
  money.open('u1','tab-aaaaaaaa',now)
  const say=(o,at=now)=>{sent.length=0;c.nextSanta=0;handler.santa({santa:o},{s,p,now:at,c,w});return sent.map(m=>m.santa).filter(Boolean).at(-1)},purse=()=>money.state('u1',now).cash,had=purse()
  for(const bad of [null,5,{},{gift:1},{gift:'yes'},{test:{mode:'on'}}])assert.equal(say(bad),undefined)
  c.leap={};assert.ok(say({gift:true}).error);c.leap=null
  assert.equal(say({gift:true}).gift,20);assert.equal(purse(),had+20);assert.equal(all.at(-1).santa.gave,p.id)
  assert.ok(say({gift:true}).error);assert.equal(purse(),had+20)
  sleigh.close();money.close()
})

test('the model is small', () => assert.ok(statSync(new URL('../public/models/santa.glb',import.meta.url)).size<90e3))

test('over the socket: paid once, refused far off, outside the days and within ten minutes, also after a reconnect', {timeout:60000}, async t => {
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',SANTA:'off'}})
  t.after(()=>server.kill())
  const port=await serverPort(server)
  const enter=async token=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),box=inbox(s),send=o=>s.send(JSON.stringify(o))
    t.after(()=>s.terminate())
    const {id}=await box.next(m=>m.id&&m.slot!==undefined);const first=(await box.next(m=>m.santa&&'lag' in m.santa)).santa
    send({who:token||null});const who=(await box.next(m=>m.who)).who
    send({money:{hello:{tab:'tab-'+Math.random().toString(36).slice(2,10).padEnd(8,'x')}}});const {cash}=(await box.next(m=>m.money)).money
    const go=q=>send({pos:{room:'city',x:q.x,y:0,z:q.z,a:0,look:1,name:'Mari'}})
    const wish=async()=>{await new Promise(r=>setTimeout(r,1100));send({santa:{gift:true}});return (await box.next(m=>m.santa&&(m.santa.gift||m.santa.error))).santa}
    return {s,id,box,send,go,wish,who,cash,first}
  }
  const a=await enter();assert.equal(a.first.on,false)
  a.go(by(Date.now(),a.first));assert.match((await a.wish()).error,/Põhjamaal/)
  a.send({santa:{test:{mode:'on',lag:0}}});const state=(await a.box.next(m=>m.santa?.on)).santa
  a.go({x:-3000,z:-3000});assert.match((await a.wish()).error,/kaugel/)
  a.go(by(Date.now()+1100,state))
  const got=await a.wish();assert.equal(got.gift,20)
  assert.equal((await a.box.next(m=>m.money)).money.cash,a.cash+20)
  assert.ok((await a.wish()).wait>500e3)
  a.s.close();await new Promise(r=>setTimeout(r,300))
  const b=await enter(typeof a.who==='string'?a.who:a.who.token)
  assert.equal(b.cash,a.cash+20);b.go(by(Date.now()+1100,b.first));assert.ok((await b.wish()).wait>500e3)
})
