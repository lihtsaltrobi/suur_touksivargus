// B1908: the morning ring in front of the office: its hour, its places, sixteen different mornings, a player's choices
// and turn, and the server that keeps the day's list, pays the small bonus once and remembers who was missed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {readFileSync} from 'node:fs'
import * as R from '../public/standup-rules.js'
import {mornings,own,people,voiced,mute,weather} from '../public/standup-lines.js'
import {cityMinutes,cityEpoch,dayMs} from '../public/clock.js'
import {along} from '../public/venues.js'
import {front} from '../public/office-rules.js'
import {voiceId} from '../public/voice-rules.js'
import {jobs} from '../public/job-registry.js'
import '../public/job-list.js'
import {capOf} from '../public/earn-rules.js'
import {standupKeeper} from '../server/standup.mjs'
import {standupField,standupTick} from '../server/msg/standup.mjs'

const say=['fish','gym','theft'],opens=d=>cityEpoch-dayMs/2+d*dayMs+R.opens/1440*dayMs // the ms of 9.30 on day d
const days=mornings.map((_,d)=>d)

test('the ring stands from 9.30 to 10.00 of the city clock, every day',()=>{
  for(const d of [1,17,4000]){
    const a=R.moment(opens(d)),b=R.moment(opens(d)+R.length*1000)
    assert.equal(a.day,d);assert.ok(Math.abs(a.t)<1e-6)
    assert.ok(Math.abs(cityMinutes(opens(d))-570)<1e-6);assert.ok(Math.abs(cityMinutes(opens(d)+R.length*1000)-600)<1e-6)
    assert.ok(Math.abs(b.t-56.25)<1e-6)
  }
  for(const d of days){
    const p=R.plan(d),at=t=>R.crew.map(c=>R.stand(c,t,p)),standing=t=>at(t).filter(q=>q&&!q.walks).length
    assert.equal(at(-R.setting-.1).filter(Boolean).length,0,'nobody yet')
    assert.equal(standing(0),7,'all but Hilja at 9.30');assert.equal(standing(R.late-.5),8);assert.ok(at(R.length-.1).every(Boolean))
    assert.ok(Math.abs(p.end-R.length)<.6&&p.lines.at(-1).last,'over at ten: '+p.end)
    assert.equal(at(R.over(p)).filter(Boolean).length,0,'all in again')
  }
})

test('nobody jumps: every step of the way is a walk, and Hilja runs',()=>{
  for(const d of [0,6]){const p=R.plan(d)
    for(const c of R.crew){let was=null
      for(let t=-R.setting-1;t<R.over(p);t+=.1){
        const q=R.stand(c,t,p)
        if(q&&was)assert.ok(Math.hypot(q.x-was.x,q.z-was.z)<=(q.runs||was.runs?.36:.15),c.who+' at '+t)
        was=q
      }
    }
  }
})

test('the ring leaves the door, the pavement and the talking pair free, and nobody stands in another',()=>{
  const spots=[...R.crew.map(c=>c.seat),...R.guestPlaces]
  for(const [i,a] of spots.entries()){
    assert.ok(Math.abs(a.v)>1.6,'off the way to the door');assert.ok(a.u<13&&a.u>8.5)
    assert.ok(Math.hypot(a.u-front.u,a.v-front.v)>4,'off the scene in front of the door')
    assert.ok(!(Math.abs(a.u-8.15)<.8&&Math.abs(a.v+8)<1.1)&&!(Math.abs(a.u-13.43)<1.1&&Math.abs(a.v+7)<1.1),'in a planter')
    for(const b of spots.slice(i+1))assert.ok(Math.hypot(a.u-b.u,a.v-b.v)>.95)
  }
  const [u,v]=along(R.centre.x,R.centre.z);assert.ok(Math.abs(u-R.ring.u)<.02&&Math.abs(v-R.ring.v)<.02)
})

test('sixteen mornings, none like another, each with everybody in it and over in time',()=>{
  assert.ok(mornings.length>=12)
  const texts=mornings.flatMap(m=>m.lines.map(l=>l[1])).filter(t=>t!==mute)
  assert.equal(new Set(texts).size,texts.length,'no line twice')
  for(const [d,m] of mornings.entries()){
    assert.deepEqual([...new Set(m.lines.map(l=>l[0]))].sort(),Object.keys(people).sort(),'morning '+(d+1))
    assert.ok(m.between&&['dog','bus'].includes(m.between.kind))
    const p=R.plan(d),last=p.lines.at(-2)
    assert.ok(last.at+last.long<=R.late+.3,(d+1)+': '+(last.at+last.long).toFixed(1))
    for(const [i,l] of p.lines.entries())if(i)assert.ok(l.at>=p.lines[i-1].at+p.lines[i-1].long-1e-9)
  }
  const kinds=mornings.map(m=>m.between.kind);assert.ok(kinds.includes('dog')&&kinds.includes('bus'))
  assert.equal(R.plan(3).lines[0].text,R.plan(3+mornings.length).lines[0].text);assert.equal(R.plan(mornings.length).lines[0].text,R.plan(0).lines[0].text)
})

test('every spoken line is in the voice list once, in one voice, short and without digits',()=>{
  const list=new Map(JSON.parse(readFileSync(new URL('../voice/lines.json',import.meta.url))).map(r=>[r.id,r])),voices=new Map()
  for(const {text,voice} of voiced){
    assert.match(text,/^[A-ZÕÄÖÜŠŽ].*[.!?]$/);assert.doesNotMatch(text,/\d|\s\s| [,.!?]/);assert.ok(text.length<=90)
    if(voices.has(text))assert.equal(voices.get(text),voice);voices.set(text,voice)
    assert.equal(list.get(voiceId(text))?.voice,voice,text)
  }
  for(const q of Object.values(own))for(const k of ['y','t','o']){assert.match(q[k],/^[A-ZÕÄÖÜŠŽ].*\.$/);assert.ok(q[k].length<=50)}
})

test('rain and snow talk of themselves in the same place and time, and the dog stays away',()=>{
  const p=R.plan(0),l=p.lines.find(l=>l.kind==='dog')
  assert.equal(R.told(l,0,null),l);assert.equal(R.told(p.lines[0],0,'rain'),p.lines[0])
  for(const sky of ['rain','snow'])for(let d=0;d<4;d++){const w=R.told(l,d,sky);assert.equal(w.at,l.at);assert.notEqual(w.text,l.text)}
  for(const list of Object.values(weather))for(const two of list)for(const [,text] of two)assert.ok(R.slot(text)<=R.pairSlot+.2,text)
  assert.equal(R.skyOf({rain:.4,snowfall:0}),'rain');assert.equal(R.skyOf({rain:.4,snowfall:.4}),'snow');assert.equal(R.skyOf({rain:0,snowfall:0}),null)
  assert.ok(R.dogAt(p,l.at+2)?.sits);assert.equal(R.dogAt(p,0),null);assert.equal(R.dogAt(R.plan(1),l.at),null)
  let was=null;for(let t=0;t<56;t+=.1){const q=R.dogAt(p,t);if(q&&was)assert.ok(Math.hypot(q.x-was.x,q.z-was.z)<.4);was=q}
})

test('a long talk: the others look at their watches, sip and shift; a short one leaves them calm',()=>{
  const p=R.plan(6),l=p.lines.find(l=>l.text.startsWith('Vabandust, kass'))
  assert.ok(l.long>R.patience&&R.talkingFor(p,l.at+7)>R.patience)
  const seen=talk=>{let n=0;for(let t=0;t<20;t+=.1)for(let i=0;i<8;i++)if(R.idle(i,t,talk).watch>.5)n++;return n}
  assert.ok(seen(8)>100);assert.equal(seen(2),0)
  let sips=0;for(let t=0;t<13;t+=.1)if(R.idle(0,t).sip>.9)sips++;assert.ok(sips>2)
})

test('a player speaks after the line that is on, the rest moves on and what was said stays as it was',()=>{
  for(const d of days)for(const t of [0,7.3,21,33.3,48,52]){
    const was=R.plan(d),q=R.place(d,[],t);assert.ok(!q.error,d+' '+t)
    const p=R.plan(d,[{...q,say}]),mine=p.lines.filter(l=>l.guest===0)
    assert.deepEqual(mine.filter(l=>l.who==='g0').map(l=>l.text),[own.fish.y,own.gym.t,own.theft.o]);assert.equal(mine.length,5)
    assert.ok(mine[0].at>=t&&mine[0].at-t<8,'soon: '+(mine[0].at-t).toFixed(1))
    // Nothing on or before t changes for those who already hear it.
    assert.deepEqual(p.lines.filter(l=>l.at<=t&&l.guest===undefined),was.lines.filter(l=>l.at<=t))
    assert.ok(p.end<R.length+20)
  }
})

test('two and three players take turns; a fourth and one who comes too late hear why not',()=>{
  const list=[];for(const t of [10,11,12]){const q=R.place(2,list,t);assert.ok(!q.error,q.error);list.push({...q,say})}
  const p=R.plan(2,list),first=[0,1,2].map(g=>p.lines.find(l=>l.who==='g'+g).at)
  assert.ok(first[0]<first[1]&&first[1]<first[2]);assert.match(R.place(2,list,13).error,/kohad/)
  assert.ok(p.lines.at(-1).last&&p.lines.length<R.plan(2).lines.length+15,'the others\' words fall away')
  assert.match(R.place(0,[],R.late+.1).error,/läbi/);assert.match(R.place(0,[],-60).error,/läbi/)
  for(const [i,l] of p.lines.entries())if(i)assert.ok(l.at>=p.lines[i-1].at+p.lines[i-1].long-1e-9)
})

test('each player gets the nearest free place',()=>{
  const at=R.guestSpots[2];assert.equal(R.seatFor(at),2);assert.notEqual(R.seatFor(at,[2]),2);assert.equal(R.seatFor(R.guestSpots[1],[0,2]),1)
})

test('the choices follow what the player did, three for each part, always with something for everybody',()=>{
  const none=R.choices([],0);assert.equal(none.length,3)
  for(const part of none){assert.equal(new Set(part.map(o=>o.id)).size,3);assert.ok(part.every(o=>R.always.includes(o.id)))}
  const one=R.choices(['fish'],3);for(const part of one)assert.ok(part.some(o=>o.id==='fish')&&part.length===3)
  const many=R.choices(['theft','arrest','gym','fish'],1)
  assert.deepEqual(many[0].slice(0,2).map(o=>o.id),['theft','arrest']);assert.ok(new Set(many.flat().map(o=>o.id)).size>=5)
  for(const part of many)assert.ok(part.length===3&&part.some(o=>R.always.includes(o.id)))
  for(const [k,part] of ['y','t','o'].entries())for(const o of many[k])assert.equal(o.text,own[o.id][part])
  assert.deepEqual(R.choices(['nonsense','constructor'],0),none);assert.ok(!R.validSay(['fish','fish'])&&!R.validSay(['fish','x','gym'])&&!R.validSay(['constructor','fish','gym'])&&!R.validSay('fish'))
})

test('the server: one turn a day, the bonus only with the job, a mild word for a morning missed',()=>{
  const ring=standupKeeper(),paid=[],sent=[],all=[],now=opens(5)+15000,has=new Set(['u1'])
  const p={id:7,uid:'u1',room:'city',x:R.centre.x+3,y:0,z:R.centre.z},s={},c={},w={standup:ring,peers:new Map([[s,p]]),send:(t,m)=>sent.push(m),all:m=>all.push(m),
    tookassa:{view:uid=>({job:has.has(uid)?'industry62':''})},work:{state:uid=>({solved:uid==='u3'?0:4})},money:{earn:(uid,n,at,why)=>{paid.push([uid,n,why]);return {cash:1}}}}
  const ask=(o,at=now)=>{sent.length=0;c.nextStandup=0;standupField.standup({standup:o},{s,p,now:at,c,w});return sent.map(m=>m.standup).filter(Boolean).at(-1)}
  for(const bad of [null,4,{}])ask(bad);assert.ok(ask({say:['fish','x','y']}).error)
  p.x+=20;assert.match(ask({say}).error,/lähemale/);p.x-=20;p.ride='Bolt';assert.ok(ask({say}).error);p.ride=undefined
  assert.equal(paid.length,0)
  const r=ask({say});assert.ok(r.did)
  assert.deepEqual(paid,[['u1',R.pay,'standup']]);assert.equal(r.paid,R.pay)
  assert.deepEqual(all.at(-1).standup.guests.map(g=>[g.id,g.say]),[[7,say]]);assert.ok(!JSON.stringify(all).includes('u1'),'no identity goes out')
  assert.match(ask({say}).error,/juba/);assert.equal(paid.length,1)
  Object.assign(p,{uid:'u2',id:8});assert.deepEqual([ask({say},now+500).did,ask({say},now+500).error?.length>0,paid.length],[true,true,1],'no job, no pay, but a turn')
  assert.equal(ring.view(now+dayMs).guests.length,0,'a new day')
  // u1 came on day 5; on day 6 u1 and u3 are in the game, u3 has never worked at a desk.
  Object.assign(p,{uid:'u1',id:7});has.add('u3');w.peers.set({},{uid:'u3'})
  standupTick(w,opens(5)+50000);assert.equal(ring.remark('u1',opens(6)),'')
  standupTick(w,opens(6)-60000);standupTick(w,opens(6)+50000)
  assert.equal(ring.remark('u1',opens(6)+90000),'','not on the same day');assert.match(ring.remark('u1',opens(7)),/Ülemus/);assert.equal(ring.remark('u1',opens(7)),'','once');assert.equal(ring.remark('u3',opens(7)),'')
  assert.ok(jobs().find(j=>j.id==='desk').earns.includes('standup')&&capOf('standup').each>=R.pay)
})

test('over the socket: the day\'s list to everybody, the bonus in the purse', {timeout:60000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill());const port=await serverPort(server)
  const enter=async()=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),box=inbox(s),send=o=>s.send(JSON.stringify(o));t.after(()=>s.terminate())
    const {id}=await box.next(m=>m.id&&m.slot!==undefined);assert.ok((await box.next(m=>m.standup)).standup.guests)
    send({who:null});await box.next(m=>m.who);send({money:{hello:{tab:'tab-'+Math.random().toString(36).slice(2,10).padEnd(8,'x')}}});const {cash}=(await box.next(m=>m.money)).money
    send({pos:{room:'city',x:R.centre.x+2.5,y:0,z:R.centre.z,a:0,look:1,name:'Mari'}});return {id,box,send,cash}
  }
  const a=await enter(),b=await enter(),{day,t:sec}=R.moment(Date.now())
  a.send({standup:{test:{shift:(12-sec)*1000}}});assert.equal((await b.box.next(m=>m.standup?.shift!==undefined)).standup.day,day)
  a.send({standup:{say}});assert.deepEqual((await b.box.next(m=>m.standup?.guests?.length===1)).standup.guests[0].say,say)
  const got=(await a.box.next(m=>m.standup?.did)).standup;assert.equal(got.paid,R.pay);assert.equal((await a.box.next(m=>m.money)).money.cash,a.cash+R.pay)
  b.send({standup:{say:['walk','nod','mail']}});const two=(await a.box.next(m=>m.standup?.guests?.length===2)).standup.guests;assert.deepEqual(two.map(g=>g.id),[a.id,b.id])
  // A third one with tickets solved, there all morning and silent: a word at the desk, not that day but on the next.
  const c=await enter();c.send({desk:{hello:true,done:3}});assert.equal((await c.box.next(m=>m.desk)).desk.boss,undefined)
  const goto=async t=>{const now=R.moment(Date.now());c.send({standup:{test:{shift:(t-now.t)*1000}}});await new Promise(r=>setTimeout(r,300))}
  await goto(38);await new Promise(r=>setTimeout(r,6500));await goto(120);c.send({desk:{hello:true}});assert.equal((await c.box.next(m=>m.desk)).desk.boss,undefined)
  await goto(120+dayMs/1000);c.send({desk:{hello:true}});assert.match((await c.box.next(m=>m.desk)).desk.boss,/^Ülemus: /)
  await new Promise(r=>setTimeout(r,300));c.send({desk:{hello:true}});assert.equal((await c.box.next(m=>m.desk)).desk.boss,undefined,'once')
})
