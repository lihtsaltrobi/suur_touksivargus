// B1503: an MP's or minister's influential friends: made-up people only, the seat from the election, the far
// places, the perks' caps, the bill's favours and offences, and a socket round that forges what it can.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import {friends,friendOf,places,placeOf,perks,bills,billOf,judge,rules,gameDay,dayKey,capKey,officeTitle,portfolios} from '../public/friends-rules.js'
import {dayMs,cityEpoch} from '../public/clock.js'
import {frame} from '../public/varbola-court-rules.js'
import {vehicles} from '../public/motion.js'
import {busAt} from '../public/canvass-rules.js'
import {electionBoard} from '../server/election.mjs'
import {friendStore} from '../server/friends.mjs'
import {friends as handler} from '../server/msg/friends.mjs'
import {write} from '../public/news-rules.js'

// A Tuesday noon in Tallinn: campaign week, so votes count; the game day starts at a whole multiple of dayMs.
const T0=Date.parse('2026-12-15T12:00:00+02:00'),day0=cityEpoch+gameDay(T0)*dayMs+1000
const player=(uid,o={})=>({uid,name:'Tester '+uid.slice(0,3),room:'city',x:0,z:0,...o})

test('the friends are made up: no real person, politician, party or celebrity',()=>{
  // Surnames and names of real Estonian public figures that a parody might echo.
  const real=['Kallas','Michal','Ratas','Karis','Ilves','Rüütel','Meri','Ansip','Savisaar','Helme','Seeder','Reinsalu','Kõlvart','Tsahkna','Rõivas','Parts',
    'Tänak','Märtin','Gross','Kõiv','Lepland','Padar','Saar','Sildam','Eesmaa','Ossinovski','Aab','Stalnuhhin','Ligi','Pevkur','Kersna','Pentus',
    'Laaneots','Nestor','Hirvonen','Ojuland','Vahtre','Kiik','Joller','Seppik','Mihkelson','Danilson','Koobas','Kaljulaid','Simson','Lukas',
    'Kerli','Tanel','Ott ','Getter','Jaagup','Vaiko','Laine','Toomas Hendrik','Arnold','Lennart','Jüri','Edgar','Kaja','Siim','Mart','Martin Helme','Urmas']
  for(const f of friends){
    for(const r of real)assert.ok(!(f.name+' ').toLowerCase().includes(r.toLowerCase()),f.name+' echoes '+r)
    assert.match(f.name,/^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+$/u,f.name)
    assert.ok(vehicles[f.car.type],f.car.type)
    assert.match(f.car.plate,/^[A-ZÕÄÖÜ0-9 ]{3,9}$/,f.car.plate)
    assert.ok(f.hello.length&&f.chat.length>=4&&f.arrive&&f.pleased,f.name)
    assert.match(f.offended,/^Ma arvasin, et oleme sõbrad…/,f.name)
    assert.ok(f.perk===null||perks[f.perk],f.name)
  }
  assert.equal(new Set(friends.map(f=>f.id)).size,friends.length)
  assert.equal(new Set(friends.map(f=>f.car.plate)).size,friends.length)
  // No real party: only the game's made-up parties are named anywhere in the lines.
  const text=JSON.stringify([friends,bills,perks,portfolios])
  for(const p of ['Reformierakond','Keskerakond','Isamaa','EKRE','Sotsiaaldemokraat','Eesti 200','Parempoolsed'])assert.ok(!text.includes(p),p)
  assert.ok(Object.values(perks).filter(Boolean).length>=2)
})

test('the ride destinations are far places the game knows; no ferry town',()=>{
  const towns=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).towns
  assert.ok(places.length>=6)
  for(const q of places){
    assert.equal(placeOf(q.id),q)
    if(q.id==='varbola'){assert.ok(Math.hypot(q.x-frame.x,q.z-frame.z)<200);continue}
    const t=towns.find(t=>t[0]===q.name)
    assert.ok(t,q.name+' is a town of the country map')
    assert.ok(Math.hypot(t[1]-q.x,t[2]-q.z)<50,q.name)
    assert.ok(Math.hypot(q.x,q.z)>30000,q.name+' is far from Tallinn')
  }
  for(const n of ['Varbola','Põlva','Võru','Tartu','Pärnu','Narva'])assert.ok(places.some(q=>q.name===n),n)
  assert.ok(!places.some(q=>q.name==='Kuressaare'))
  assert.equal(placeOf('mars'),undefined);assert.equal(placeOf('__proto__'),undefined)
})

test('bills name two friends each and a vote pleases some, offends the others',()=>{
  for(const b of bills){
    const ids=Object.keys(b.wish)
    assert.equal(ids.length,2,b.id);for(const id of ids)assert.ok(friendOf(id),id)
    const yes=judge(b,true),no=judge(b,false)
    assert.deepEqual([...yes.pleased,...yes.offended].sort(),ids.sort())
    assert.deepEqual(yes.pleased.sort(),no.offended.sort())
  }
  assert.deepEqual(judge(bills[0],true),{pleased:['olev'],offended:['helgi']})
  // One bill a game day, in turn.
  assert.notEqual(billOf(day0).id,billOf(day0+dayMs).id)
  assert.equal(billOf(day0).id,billOf(day0+dayMs*bills.length).id)
  assert.equal(officeTitle({kind:'mp'}),'Riigikogu liige');assert.equal(officeTitle({kind:'minister',seat:1}),portfolios[1])
  // The cash envelope is per Tallinn day, the others per game day.
  assert.match(capKey('cash',T0),/^d2026-12-15$/);assert.equal(capKey('wanted',T0),dayKey(T0))
})

// An election board and the friends on one in-memory database each, with a purse that records what it paid.
function setup({refuse=false,from=Infinity,rand}={}){
  const elect=electionBoard(),paid=[]
  const pals=friendStore(':memory:',{from,rand,office:p=>elect.office(p),earn:(uid,d,now)=>refuse?null:(paid.push([uid,d]),{cash:d,rev:paid.length})})
  return {elect,pals,paid}
}
test('only the winning party\'s members who took part sit; the busiest leafleters are ministers',()=>{
  const {elect,pals}=setup()
  const a=player('aaaaaaaaaaaa'),b=player('bbbbbbbbbbbb'),c=player('cccccccccccc'),d=player('dddddddddddd')
  const sq=busAt(T0).square,atBus={x:sq.x,z:sq.z}
  for(const q of [a,b,c,d])assert.equal(elect.join(q,q===d?'kass':'tousk',T0),null)
  assert.equal(elect.vote(a,'tousk',T0),null);assert.equal(elect.vote(d,'kass',T0),null)
  Object.assign(b,atBus);assert.equal(elect.campaign(b,T0),null);assert.equal(elect.campaign(b,T0),null)
  assert.equal(pals.seat(a),null,'no result yet')
  elect.force(T0)
  assert.deepEqual(pals.seat(a),{kind:'mp',party:'tousk',week:'2026-W51',seat:0})
  assert.equal(pals.seat(b).kind,'minister')
  assert.equal(pals.seat(c),null,'a member who did nothing that week')
  assert.equal(pals.seat(d),null,'the losing party')
  assert.equal(pals.seat({name:'x'}),null,'no identity')
  // Friends only for office holders.
  assert.deepEqual(pals.view(c,T0),{office:null})
  assert.equal(pals.ride(c,'olev','polva',T0),'Not in office')
  assert.equal(pals.perk(c,'olev',T0),'Not in office')
  assert.equal(pals.vote(c,true,T0),'Not in office')
  assert.equal(pals.view(a,T0).office.kind,'mp')
  // Switching party gives the seat up.
  assert.equal(elect.join(a,'ratas',T0+864e5*7),null)
  assert.equal(pals.seat(a),null)
})

test('rides: a known place, from the city, a few a game day',()=>{
  const {pals}=setup(),a=player('aaaaaaaaaaaa')
  pals.force(a,'mp')
  assert.equal(pals.ride(a,'olev','mars',day0),'No such place')
  assert.equal(pals.ride(a,'nobody','polva',day0),'Unknown friend')
  assert.equal(pals.ride(a,{id:'olev'},'polva',day0),'Unknown friend')
  assert.equal(pals.ride({...a,room:'arena'},'olev','polva',day0),'In the city only')
  for(let i=0;i<rules.rides;i++)assert.deepEqual(pals.ride(a,'kevin','varbola',day0+i),{friend:'kevin',to:'varbola'})
  assert.equal(pals.ride(a,'kevin','varbola',day0+99),'Enough rides today')
  assert.equal(pals.view(a,day0).rides,rules.rides)
  assert.deepEqual(pals.ride(a,'kevin','varbola',day0+dayMs),{friend:'kevin',to:'varbola'})
  pals.force(a,null);assert.equal(pals.ride(a,'kevin','varbola',day0+dayMs),'Not in office')
})

test('perks run once per cap; the envelope is paid by the server and a refused one is not counted',()=>{
  const {pals,paid}=setup(),a=player('aaaaaaaaaaaa')
  pals.force(a,'minister')
  assert.deepEqual(pals.perk(a,'olev',day0),{perk:'cash',friend:'olev',paid:rules.was.cash,state:{cash:rules.was.cash,rev:1}})
  assert.equal(pals.perk(a,'olev',day0+60000),'Used today')
  assert.equal(pals.perk(a,'olev',day0+dayMs),'Used today','the envelope waits for the next Tallinn day')
  assert.deepEqual(paid,[['aaaaaaaaaaaa',rules.was.cash]])
  assert.equal(pals.perk(a,'kevin',day0),'No perk')
  assert.equal(pals.perk(a,'mati',day0).perk,'wanted');assert.equal(pals.perk(a,'mati',day0+1),'Used today')
  assert.equal(pals.perk(a,'mati',day0+dayMs).perk,'wanted','again the next game day')
  assert.equal(pals.perk(a,'helgi',day0).paid,0)
  assert.deepEqual(pals.view(a,day0).used,{cash:true,wanted:true,spa:true})
  const s=setup({refuse:true}),b=player('bbbbbbbbbbbb')
  s.pals.force(b,'mp')
  assert.equal(s.pals.perk(b,'olev',day0),'Purse full')
  assert.equal(s.pals.view(b,day0).used.cash,false)
})

test('the bill: one vote a game day; a friend voted against is offended for a game day, one voted for pays a bonus',()=>{
  const {pals,paid}=setup(),a=player('aaaaaaaaaaaa'),bill=billOf(day0)
  pals.force(a,'mp')
  const yes=bill.wish[Object.keys(bill.wish)[0]],[fan,foe]=Object.keys(bill.wish)
  assert.equal(pals.vote(a,'yes',day0),'Bad vote')
  const r=pals.vote(a,yes,day0)
  assert.deepEqual([r.bill,r.pleased,r.offended,r.paid],[bill.id,[fan],[foe],rules.was.bonus])
  assert.deepEqual(paid,[['aaaaaaaaaaaa',rules.was.bonus]])
  assert.equal(pals.vote(a,!yes,day0+1000),'Already voted')
  const v=pals.view(a,day0+1000)
  assert.equal(v.voted,yes);assert.equal(v.bill,bill.id);assert.ok(v.moods[foe]>day0)
  assert.equal(pals.ride(a,foe,'polva',day0+1000),'Offended')
  assert.equal(pals.perk(a,foe,day0+1000),'Offended')
  assert.deepEqual(pals.ride(a,fan,'polva',day0+1000),{friend:fan,to:'polva'})
  // A game day later he talks again, and there is a new bill to vote on.
  const later=day0+dayMs+1
  assert.deepEqual(pals.view(a,later).moods,{})
  assert.deepEqual(pals.ride(a,foe,'tartu',later),{friend:foe,to:'tartu'})
  assert.equal(pals.view(a,later).voted,null)
  assert.notEqual(pals.view(a,later).bill,bill.id)
})

test('the vote is a Poliitika story under the server\'s name',()=>{
  const s=write('bill',{by:'Mari',title:'Kajakatele hääleõigus',yes:true,friend:'Kevin Kõrvaklapp'},1,()=>0)
  assert.equal(s.section,'Poliitika');assert.match(s.headline,/Mari.*Kajakatele hääleõigus.*poolt/);assert.match(s.body,/Kevin Kõrvaklapp/)
  assert.equal(write('bill',{title:'x'}),null,'no name, no story')
})

test('the test seat is only for a test server; other fields of the packet are ignored',()=>{
  const {pals}=setup(),a=player('aaaaaaaaaaaa'),sent=[],news=[]
  const w={pals,testClock:false,send:(s,o)=>sent.push(o),peers:new Map(),money:{ack:()=>0},news:(k,o)=>news.push([k,o])}
  const run=(m,now=day0)=>{handler.friends(m,{s:{},p:a,now,c:{},w});return sent.at(-1).friends}
  assert.deepEqual(run({friends:{test:{office:'minister'}}}),{office:null})
  assert.deepEqual(run({friends:{office:{kind:'minister'},seat:1}}),{office:null})
  w.testClock=true
  assert.equal(run({friends:{test:{office:'minister'}}}).office.kind,'minister')
  const r=run({friends:{vote:true,paid:99999,pleased:['olev','kevin','mati','helgi']}})
  assert.equal(r.cast.paid,rules.was.bonus);assert.equal(r.cast.pleased.length,1);assert.equal(r.voted,true)
  assert.equal(news[0][0],'bill');assert.equal(news[0][1].by,a.name)
  assert.equal(run({friends:{perk:'olev',paid:1e6}},day0+1000).perk.paid,rules.was.cash)
  assert.equal(run({friends:{test:{office:'election'}}}).office,null)
})

// One test server over the socket: the real seat from the election, the purse and forged packets.
let port
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function join(name){
  const s=new WebSocket('ws://127.0.0.1:'+port),got=[]
  s.on('message',d=>got.push(JSON.parse(d)))
  await once(s,'open')
  const c={s,got,send:o=>s.send(JSON.stringify(o)),
    async wait(pred,from=0,ms=4000){for(const end=Date.now()+ms;Date.now()<end;await sleep(10)){const m=got.slice(from).find(pred);if(m)return m}assert.fail('no matching message')},
    async ask(o,pred=m=>m.friends){await sleep(320);const mark=got.length;c.send(o);return (await c.wait(pred,mark)).friends}}
  c.send({who:null});await c.wait(m=>m.who)
  c.send({pos:{room:'city',x:5,y:0,z:5,a:0,look:1,name}})
  c.send({money:{hello:{tab:'tab-'+name.toLowerCase()}}});await c.wait(m=>m.money?.hello)
  return c
}
test('over the socket: the election seats the voter, forged sums and seats change nothing',{timeout:60000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  port=await serverPort(server,30000)
  const a=await join('Mari'),b=await join('Jaan')
  assert.deepEqual(await a.ask({friends:{}}),{office:null})
  // A week's result counted early by the test server, at a Tuesday noon so the vote is open.
  a.send({election:{test:{at:T0}}});await sleep(250)
  a.send({election:{join:'seapraad'}});await sleep(250)
  a.send({election:{vote:'seapraad'}});await sleep(250)
  a.send({election:{test:'tally'}});await a.wait(m=>m.election?.last?.winner==='seapraad')
  const v=await a.ask({friends:{}})
  assert.equal(v.office.kind,'mp');assert.equal(v.office.party,'seapraad')
  // The other player has no seat whatever he claims.
  const no=await b.ask({friends:{perk:'olev',office:{kind:'minister'},paid:5000}})
  assert.equal(no.error,'Not in office');assert.equal(no.office,null)
  assert.equal((await b.ask({friends:{ride:{friend:'olev',to:'polva'}}})).error,'Not in office')
  // The envelope pays the rules' sum into the server purse, once.
  const mark=a.got.length
  const r=await a.ask({friends:{perk:'olev',paid:99999,d:99999}})
  assert.equal(r.perk.paid,rules.was.cash)
  const cash=(await a.wait(m=>m.money&&!m.money.hello&&m.money.cash!==undefined,mark)).money.cash
  assert.equal((await a.ask({friends:{perk:'olev'}})).error,'Used today')
  assert.equal((await a.ask({friends:{ride:{friend:'kevin',to:'varbola'}}})).ride.to,'varbola')
  assert.equal((await a.ask({friends:{ride:{friend:'kevin',to:'mars'}}})).error,'No such place')
  assert.equal((await a.ask({friends:{vote:'poolt'}})).error,'Bad vote')
  const voted=await a.ask({friends:{vote:false}})
  assert.equal(voted.voted,false);assert.equal(voted.cast.pleased.length+voted.cast.offended.length,2)
  assert.ok(cash>=rules.was.cash)
  a.s.terminate();b.s.terminate()
})
