// B1378: socket-level tests for the HTTP routes and the 14 message fields that were only tested
// through their rule modules (docs/practices-review.md 3.3). Each field gets one valid input with
// its effect and invalid ones (wrong type, out of range, huge, missing) that the server rejects or
// ignores; a ping round trip proves it is still serving and nothing else came back. Only the sender's
// own replies are checked, so narrowing who else hears a room message (B1375) changes nothing here.
import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import http from 'node:http'
import {gunzipSync} from 'node:zlib'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import {cityPickups} from '../public/pickup-rules.js'
import {memorials} from '../public/cemetery-rules.js'
import {plots} from '../public/build-rules.js'
import {bossAt} from '../public/seaboss-rules.js'
import {vehicles} from '../public/motion.js'
import {prefix} from '../public/photo-rules.js'
import {tickets,desks,minRead} from '../public/desk-rules.js'
import {spot} from '../public/venues.js'
import {level} from '../public/office-rules.js'
import {where} from '../public/enn-rules.js'

let server,port,log=''
const open=new Set()
before(async()=>{
  server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  server.stderr.on('data',d=>{log+=d})
  port=await serverPort(server)
})
after(()=>{for(const s of open)s.terminate();server.kill()})

const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let pings=0
// A player with an identity (who), so votes, plots, events and likes have someone to belong to.
async function join(){
  const s=new WebSocket('ws://127.0.0.1:'+port),got=[]
  open.add(s);s.on('close',()=>open.delete(s))
  s.on('message',d=>got.push(JSON.parse(d)))
  await once(s,'open')
  const c={s,got,send:o=>s.send(JSON.stringify(o)),
    async wait(pred,from=0,ms=3000){
      for(const end=Date.now()+ms;Date.now()<end;await sleep(10)){const m=got.slice(from).find(pred);if(m)return m}
      assert.fail('no matching message within '+ms+' ms')
    },
    // Everything that came back for what was sent since mark, ended by a ping's pong: the server
    // still answers, and handled the earlier messages first (one socket, in order).
    async since(mark){const n=++pings;c.send({ping:n});await c.wait(m=>m.pong===n,mark);return got.slice(mark,got.findIndex((m,i)=>i>=mark&&m.pong===n))},
    close:()=>s.terminate()}
  c.send({who:null})
  c.id=(await c.wait(m=>m.id&&m.slot!==undefined)).id
  c.me=(await c.wait(m=>m.who)).who
  await c.since(0)
  return c
}
const pos=(x,z,o={})=>({room:'city',x,y:0,z,a:0,look:1,name:'Tester',...o})
// Sends each bad packet and asserts that nothing matching pred came back for any of them.
async function ignored(c,bad,pred,what){
  for(const m of bad){
    const mark=c.got.length;c.send(m)
    const back=await c.since(mark)
    assert.ok(!back.some(pred),what+': '+JSON.stringify(m).slice(0,120)+' got '+JSON.stringify(back.find(pred))?.slice(0,200))
  }
}
// A reply to one packet sent by a fresh player at a spot (fresh: no pace limit from an earlier case).
async function reply(m,pred,place){
  const c=await join()
  if(place)c.send({pos:place})
  const mark=c.got.length;c.send(m)
  const r=await c.wait(pred,mark);c.close();return r
}
const huge='x'.repeat(9000),evil={toString:1}

test('air: the radio is taken only at the Telliskivi roof spot, then calls the drop',async()=>{
  const c=await join()
  c.send({pos:pos(50,50,{y:16})})
  await ignored(c,[{air:'take'},{air:'TAKE'},{air:evil},{air:1},{air:huge},{air:'call'}],m=>m.air,'air off the spot or without a radio')
  c.send({pos:pos(0,0,{y:16})})
  await ignored(c,[{air:['take']},{air:{take:true}},{air:'call'}],m=>m.air,'malformed air at the spot')
  let mark=c.got.length;c.send({air:'take'})
  assert.deepEqual((await c.wait(m=>m.air,mark)).air,{ready:true})
  mark=c.got.length;c.send({air:'call'})
  const {flight}=(await c.wait(m=>m.air?.flight,mark)).air
  assert.equal(flight.owner,c.id)
  await ignored(c,[{air:'call'}],m=>m.air,'a second call without a radio')
  c.close()
})

test('pickup: an item within reach is taken once; far, unknown, huge or malformed ids are refused',async()=>{
  const [item,other]=cityPickups(0,0)
  const c=await join()
  c.send({pos:pos(item.x,item.z)})
  await ignored(c,[{pickup:{take:huge}},{pickup:{take:'c'.repeat(24)}},{pickup:{take:evil}},{pickup:{take:7}},{pickup:'c0,0,0'},
    {pickup:{drop:{kind:'nuke',x:item.x,y:0,z:item.z}}},{pickup:{drop:{kind:'cash',x:'a',y:0,z:item.z}}},{pickup:{drop:{kind:'cash',x:item.x+500,y:0,z:item.z}}}],
  m=>m.pickup?.taken||m.pickup?.fail||m.pickup?.dropped,'malformed pickup')
  let mark=c.got.length;c.send({pickup:{take:'nope'}})
  assert.equal((await c.wait(m=>m.pickup?.fail,mark)).pickup.error,'gone')
  if(other&&Math.hypot(other.x-item.x,other.z-item.z)>40){
    mark=c.got.length;c.send({pickup:{take:other.id}})
    assert.equal((await c.wait(m=>m.pickup?.fail,mark)).pickup.error,'far')
  }
  mark=c.got.length;c.send({pickup:{take:item.id}})
  const taken=(await c.wait(m=>m.pickup?.taken,mark)).pickup
  assert.deepEqual([taken.taken,taken.by,taken.item.kind],[item.id,c.id,item.kind])
  mark=c.got.length;c.send({pickup:{take:item.id}})
  assert.equal((await c.wait(m=>m.pickup?.fail,mark)).pickup.error,'taken')
  c.close()
})

test('wealth: a whole-euro report joins the board; negative, fractional, string or nameless reports do not',async()=>{
  const ok=await reply({wealth:{cash:10,bank:20,at:'kalev'}},m=>m.board,pos(5,5,{name:'Rikas'}))
  assert.deepEqual(ok.board.find(r=>r.name==='Rikas'),{name:'Rikas',cash:10,bank:20,at:'kalev',cheat:false,online:true,me:true})
  for(const [i,wealth] of [{cash:-5,bank:1},{cash:1.5,bank:1},{cash:'10',bank:1},{cash:1e308,bank:0},{bank:1},{cash:evil,bank:evil}].entries()){
    const r=await reply({wealth},m=>m.board,pos(5,5,{name:'Vale'+i}))
    assert.ok(!r.board.some(q=>q.name==='Vale'+i),JSON.stringify(wealth))
  }
  const c=await join()
  await ignored(c,[{wealth:{cash:1,bank:1}}],m=>m.board,'a nameless report')
  c.send({pos:pos(5,5,{name:'Sone'})})
  await ignored(c,[{wealth:'10'},{wealth:5}],m=>m.board,'a report that is not an object')
  c.close()
})

test('fallen and candle: a city knockout enters the book; a candle burns only at the memorial',async()=>{
  const spot=memorials[0]
  const c=await join()
  c.send({pos:pos(spot.x+1,spot.z,{name:'Langenu'})})
  await ignored(c,[{fallen:'true'},{fallen:1},{fallen:{}},{candle:'x'},{candle:7}],m=>m.memorial,'malformed fallen or candle')
  let mark=c.got.length;c.send({fallen:true})
  const entry=(await c.wait(m=>m.memorial?.book?.some(e=>e.name==='Langenu'),mark)).memorial.book.find(e=>e.name==='Langenu')
  const nameless=await join()
  await ignored(nameless,[{fallen:true}],m=>m.memorial,'a nameless knockout')
  nameless.close()
  mark=c.got.length;c.send({candle:{spot:0,id:entry.id}})
  const lit=(await c.wait(m=>m.memorial&&!m.memorial.error&&m.memorial.candles?.length,mark)).memorial
  assert.deepEqual(lit.candles.map(q=>[q.id,q.spot,q.name]),[[entry.id,0,'Langenu']])
  for(const [candle,place] of [[{spot:1,id:entry.id},spot],[{spot:0,id:999999},spot],[{spot:evil,id:evil},spot],[{spot:0,id:entry.id},{x:spot.x+500,z:spot.z}]]){
    const r=await reply({candle},m=>m.memorial?.error,pos(place.x+1,place.z,{name:'Kylaline'}))
    assert.equal(r.memorial.candles.length,1,'no extra candle for '+JSON.stringify(candle))
  }
  c.close()
})

test('math: a start deals a round; malformed starts, shifts and submits do not',async()=>{
  const c=await join()
  c.send({pos:pos(5,5,{name:'Arvutaja'})})
  await ignored(c,[{math:7},{math:'start'},{math:{start:'true'}},{math:{start:1}},{math:{shift:'x'}},{math:{shift:evil}}],m=>m.math,'malformed math')
  let mark=c.got.length;c.send({math:{submit:{answers:'abc'}}})
  assert.equal((await c.wait(m=>m.math?.result,mark)).math.result.error,'No round')
  await sleep(310)
  mark=c.got.length;c.send({math:{start:true}})
  const {round}=(await c.wait(m=>m.math?.round,mark)).math
  assert.ok(Number.isSafeInteger(round.seed)&&round.seconds>0)
  mark=c.got.length;c.send({math:{submit:{answers:huge}}})
  assert.ok((await c.wait(m=>m.math?.result,mark)).math.result.error)
  c.close()
})

test('gather: an event is created; a bad type, unknown rsvp or oversized packet is refused',async()=>{
  const ok={type:'piknik',place:'toompark',title:'Piknik',text:'',at:Date.now()+3600e3,len:60}
  const made=(await reply({gather:{create:ok}},m=>m.events?.made||m.events?.error,pos(5,5,{name:'Korraldaja'}))).events
  assert.ok(Number.isSafeInteger(made.made),made.error)
  assert.equal(made.list.find(e=>e.id===made.made).title,'Piknik')
  for(const gather of [{create:{...ok,type:'bogus'}},{create:{...ok,at:'soon'}},{rsvp:'1'},{rsvp:999999},{cancel:made.made},{create:evil}]){
    const r=await reply({gather},m=>m.events?.error||m.events?.made,pos(5,5,{name:'Teine'}))
    assert.ok(r.events.error&&!r.events.made,JSON.stringify(gather))
  }
  const c=await join()
  c.send({pos:pos(5,5,{name:'Suur'})})
  await ignored(c,[{gather:{create:{...ok,title:huge}}},{gather:'x'},{gather:1}],m=>m.events,'oversized or non-object gather')
  c.close()
})

test('seaboss: a gun hit from a boat in range costs HP; bad kinds and boatless hits do not',async()=>{
  const c=await join()
  let mark=c.got.length;c.send({seaboss:{test:'start'}})
  const run=(await c.wait(m=>m.seaboss?.start,mark)).seaboss.start
  try{
    const at=bossAt(run.start,Date.now())
    c.send({pos:pos(at.x+20,at.z,{name:'Meremees'})})
    mark=c.got.length;c.send({seaboss:{hit:'gun'}})
    assert.equal((await c.wait(m=>m.seaboss?.error,mark)).seaboss.error,'Not on a boat')
    await ignored(c,[{seaboss:{hit:'laser'}},{seaboss:{hit:'shot'}},{seaboss:{hit:evil}},{seaboss:'gun'},{seaboss:{test:{hit:'1e9'}}}],
      m=>m.seaboss?.error||m.seaboss?.view?.hp<run.hp,'a bad hit')
    const now=bossAt(run.start,Date.now())
    mark=c.got.length;c.send({pos:pos(now.x+20,now.z,{name:'Meremees',boat:'kala'}),seaboss:{hit:'gun'}})
    const view=(await c.wait(m=>m.seaboss?.view?.hp<run.hp,mark)).seaboss.view
    assert.equal(view.hp,run.hp-6)
  }finally{c.send({seaboss:{test:'timeout'}});await c.since(c.got.length);c.close()}
})

test('election: joining a real party enrols; an unknown party or a non-string join changes nothing',async()=>{
  const c=await join()
  c.send({pos:pos(5,5,{name:'Valija'})})
  await ignored(c,[{election:'kass'},{election:1}],m=>m.election,'a non-object election')
  for(const el of [{join:'bogus'},{join:huge},{join:evil},{vote:7}]){
    const mark=c.got.length;c.send({election:el})
    const v=(await c.wait(m=>m.election,mark)).election
    assert.equal(v.me.party,null,JSON.stringify(el).slice(0,40))
    if(typeof el.join==='string')assert.equal(v.error,'Unknown party')
    await sleep(210)
  }
  const mark=c.got.length;c.send({election:{join:'kass'}})
  assert.equal((await c.wait(m=>m.election?.me?.party,mark)).election.me.party,'kass')
  c.close()
})

test('build: a plot is claimed on site; unknown, far or malformed claims and steps are refused',async()=>{
  const [q,r]=plots
  const done=(await reply({build:{claim:q.id}},m=>m.builds?.list||m.builds?.error,pos(q.x,q.z,{name:'Ehitaja'}))).builds
  assert.equal(done.error,undefined)
  const c=await join()
  for(const [build,place] of [[{claim:'nope'},q],[{claim:r.id},{x:q.x+5000,z:q.z}],[{claim:q.id},q],[{step:{plot:1,stage:'a'}},q],[{step:{plot:r.id,stage:1.5}},r],[{},q],[{claim:evil},q]]){
    const b=(await reply({build},m=>m.builds?.error,pos(place.x,place.z,{name:'Naaber'}))).builds
    assert.ok(b.error,JSON.stringify(build))
    assert.deepEqual(b.list.map(x=>x.plot),[q.id],'the claimed plot stays the only one')
  }
  await ignored(c,[{build:'rapla1'},{build:1}],m=>m.builds,'a non-object build')
  c.close()
})

// Raw requests: no client-side path normalising and no automatic gzip decoding.
const get=(path,{method='GET',headers={},body}={})=>new Promise((resolve,reject)=>{
  const req=http.request({host:'127.0.0.1',port,path,method,headers},res=>{
    const parts=[];res.on('data',d=>parts.push(d));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}))
  })
  req.on('error',reject);req.end(body)
})
const post=(body,type='application/json')=>get('/snaps',{method:'POST',headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)})
const jpeg=Buffer.from([0xff,0xd8,0xff,0xe0,0,0x10,0x4a,0x46,0x49,0x46,0,1,0xff,0xd9])

test('POST /snaps, /snaps/N.jpg and like: a named player shares a photo, another likes it once',async()=>{
  const a=await join(),b=await join()
  a.send({pos:pos(5,5,{name:'Pildistaja'})});b.send({pos:pos(6,5,{name:'Vaataja'})})
  await a.since(a.got.length);await b.since(b.got.length)
  const key=a.got.find(m=>m.snapKey).snapKey
  assert.equal((await post({key,image:prefix+jpeg.toString('base64')},'text/plain')).status,415)
  assert.equal((await get('/snaps',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':'150000'},body:'x'.repeat(150000)}).catch(()=>({status:413}))).status,413)
  assert.equal((await post('{nope')).status,400)
  assert.equal((await post({key:'stolen',image:prefix+jpeg.toString('base64')})).status,403)
  assert.equal(JSON.parse((await post({key,image:prefix+'bm90IGEganBlZw=='})).body).error,'Photo too large or not a JPEG')
  const ok=await post({key,image:prefix+jpeg.toString('base64'),caption:'Tere'})
  assert.equal(ok.status,200,String(ok.body))
  const {id}=JSON.parse(ok.body)
  const img=await get('/snaps/'+id+'.jpg')
  assert.equal(img.headers['content-type'],'image/jpeg');assert.deepEqual(img.body,jpeg)
  for(const path of ['/snaps/999999.jpg','/snaps/abc.jpg','/snaps/'+id+'.png','/snaps/1234567890.jpg'])assert.equal((await get(path)).status,404,path)
  // like: only a whole number counts; a missing photo or the author's own is an error to the sender.
  await ignored(b,[{like:String(id)},{like:id+.5},{like:evil},{like:[id]},{like:1e308}],m=>m.photos,'a non-integer like')
  let mark=b.got.length;b.send({like:999999})
  assert.equal((await b.wait(m=>m.photos?.error,mark)).photos.error,'Photo gone')
  mark=a.got.length;a.send({like:id})
  assert.equal((await a.wait(m=>m.photos?.error,mark)).photos.error,'Your own photo')
  await sleep(260)
  mark=b.got.length;b.send({like:id})
  assert.deepEqual((await b.wait(m=>m.photos?.mine?.length,mark)).photos.mine,[id])
  await sleep(260)
  mark=b.got.length;b.send({like:id})
  assert.equal((await b.wait(m=>m.photos?.error,mark)).photos.error,'Already liked')
  a.close();b.close()
})

test('pop: a city player on foot pops; non-true values and a rider do not',async()=>{
  const c=await join()
  c.send({pos:pos(40,40)})
  await ignored(c,[{pop:'true'},{pop:1},{pop:{}},{pos:pos(40,40,{ride:'Car'}),pop:true}],m=>m.pop,'a bad pop')
  const mark=c.got.length;c.send({pos:pos(40,41),pop:true})
  assert.deepEqual((await c.wait(m=>m.pop,mark)).pop.from,{x:40,z:41})
  c.close()
})

test('spray: a tag on a facing wall is painted once; empty, far, malformed or pos-less sprays are refused',async()=>{
  const at={x:500,y:1.35,z:501,a:Math.PI,text:'Tõuks',color:1},me=pos(500,500,{name:'Sprayer'})
  assert.equal((await reply({pos:me,spray:at},m=>m.sprayResult)).sprayResult,'Graffiti · 7 game days')
  for(const [spray,want] of [[at,'Already painted'],[{...at,text:''},'Enter a message'],[{...at,text:evil},'Enter a message'],
    [{...at,x:520},'Face a nearby wall'],[{...at,a:'up'},'Face a nearby wall'],[{...at,z:499,a:0,x:500.5,y:9},'Face a nearby wall']])
    assert.equal((await reply({pos:me,spray},m=>m.sprayResult)).sprayResult,want,JSON.stringify(spray))
  const c=await join()
  c.send({pos:me})
  await ignored(c,[{spray:at}],m=>m.sprayResult,'a spray without the snapshot')
  c.close()
})

test('contact: a moving car touching a walker reports the hit; on foot, unknown or malformed targets do not',async()=>{
  const car=vehicles.Car,front={id:'3,4,5',x:100,y:0,z:100-car.length-.1}
  const drive=(o={})=>pos(100,100,{ride:'Car',speed:10,...o})
  const c=await join()
  c.send({pos:drive()})
  await ignored(c,[{pos:pos(100,100),contact:front},{pos:drive({speed:0}),contact:front},{pos:drive(),contact:{...front,id:evil}},
    {pos:drive(),contact:{...front,id:'3,4'}},{pos:drive(),contact:{...front,x:'a'}},{pos:drive(),contact:{...front,z:150}},{pos:drive(),contact:{id:999}},
    {contact:front}],m=>m.contact,'a contact that is not a hit')
  const mark=c.got.length;c.send({pos:drive(),contact:front})
  const hit=(await c.wait(m=>m.contact,mark)).contact
  assert.equal(hit.id,front.id);assert.ok(hit.strength>0)
  c.close()
})
test('B1546: a car knocks a player off a scooter, not out of a car',async()=>{
  const car=vehicles.Car,c=await join(),q=await join()
  const ahead=200-car.length-.6
  for(const [ride,hit] of [['Bolt',true],['Van',false]]){
    q.send({pos:pos(200,ahead,{ride,speed:0})});await q.since(q.got.length)
    c.send({pos:pos(200,200,{ride:'Car',speed:10})});await c.since(c.got.length)
    await sleep(400) // the contact cooldown
    const mark=c.got.length;c.send({pos:pos(200,200,{ride:'Car',speed:10}),contact:{id:q.id,x:200,y:0,z:ahead}})
    const back=await c.since(mark)
    assert.equal(back.some(m=>m.contact?.id===q.id),hit,ride)
  }
  c.close();q.close()
})

test('desk (B1566): a ticket only at a desk upstairs; the server judges and pays the answer, a forged amount counts for nothing',async()=>{
  const c=await join(),chair=spot(desks[0]),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  c.send({money:{hello:{tab:'tab-deskdesk'}}});await c.wait(m=>m.money?.hello)
  const ask=async(o,pred=m=>m.desk)=>{await sleep(260);const mark=c.got.length;c.send({desk:o});return (await c.wait(pred,mark)).desk}
  const s=await ask({hello:true,done:0})
  assert.deepEqual([s.hello,s.level,s.solved,s.ticket,s.ai.on],[true,0,0,null,false])
  assert.match((await ask({next:true})).error,/arvuti taha/,'in the street')
  c.send({pos:pos(chair.x,chair.z,{y:level})});await c.since(c.got.length)
  const t=(await ask({next:true})).ticket
  assert.equal(t.id,tickets[0].id);assert.ok(!('answer' in t))
  const good=tickets[0].options.findIndex((_,i)=>tickets[0].tests.every(([a,want])=>Object.is(tickets[0].options[i][1](...a),want)))
  assert.match((await ask({answer:{id:t.id,choice:good}})).error,/Loe pilet/)
  for(const bad of [{id:t.id,choice:'1'},{id:t.id,choice:[good]},{id:{},choice:good}])assert.match((await ask({answer:bad})).error,/Loe pilet|Vali vastus|pole enam/)
  await sleep(minRead)
  const r=await ask({answer:{id:t.id,choice:good,paid:99999},paid:99999})
  assert.deepEqual([r.result.ok,r.result.paid,r.solved],[true,tickets[0].pay,1])
  assert.equal(c.got.findLast(m=>m.money)?.money.cash,250+tickets[0].pay)
  c.close()
})

test('HTTP: whole-data routes, tiles, stations, 405 and traversal paths',async()=>{
  for(const path of ['/transit','/country']){
    const z=await get(path,{headers:{'Accept-Encoding':'gzip'}}),plain=await get(path)
    assert.equal(z.status,200);assert.equal(z.headers['content-encoding'],'gzip')
    assert.equal(plain.headers['content-encoding'],undefined)
    assert.deepEqual(JSON.parse(gunzipSync(z.body)),JSON.parse(plain.body),path)
  }
  const st=await get('/stations')
  assert.equal(st.headers['content-type'],'application/json')
  const stations=JSON.parse(st.body);assert.ok(stations.length&&stations.every(([x,z,name])=>Number.isFinite(x)&&Number.isFinite(z)&&typeof name==='string'))
  assert.ok(Array.isArray(JSON.parse((await get('/pace')).body)))
  // Every tile type answers with its own content type or 404 offline, never 500; a bad key is a 404.
  const kinds={tile:'json',terrain:'json',cover:'json',streets:'json',houses:'json',live:'json',roads:'json',walks:'json',oldtown:'json',photo:'jpeg',atlas:'jpeg'}
  for(const [type,kind] of Object.entries(kinds)){
    const r=await get('/'+type+'/0/0')
    assert.ok([200,404].includes(r.status),type+' '+r.status)
    if(r.status===200)assert.match(r.headers['content-type'],kind==='jpeg'?/^image\/jpeg/:/^application\/json/,type)
    for(const bad of ['/'+type+'/12345/0','/'+type+'/a/0','/'+type+'/0','/'+type+'/0/0/0'])assert.equal((await get(bad)).status,404,bad)
  }
  for(const method of ['PUT','DELETE','PATCH']){
    const r=await get('/',{method});assert.equal(r.status,405);assert.equal(r.headers.allow,'GET, HEAD, POST')
  }
  assert.equal((await get('/stations',{method:'POST'})).status,405)
  for(const path of ['/../server.mjs','/%2e%2e/server.mjs','/..%2fserver.mjs','/a/../../server.mjs','/.git/config','/%2e%2e%2f%2e%2e%2fetc/passwd','/x'.repeat(150)]){
    const r=await get(path)
    assert.ok([400,404].includes(r.status),path+' '+r.status)
    assert.ok(!String(r.body).includes('createServer'),path)
  }
  assert.equal((await get('/healthz')).status,200)
})

test('taara: the identity hears its street rep; Pudeli-Enn counts empties only next to him, never a forged rep',async()=>{
  const c=await join()
  assert.deepEqual(c.got.find(m=>m.taara).taara,{rep:0,given:0,bottles:0},'with the identity')
  c.send({pos:pos(0,0)})
  await ignored(c,[{taara:null},{taara:1},{taara:'give'},{taara:{}},{taara:{rep:500}}],m=>m.taara,'nothing to give')
  let mark=c.got.length;c.send({taara:{give:3,rep:9999}})
  assert.match((await c.wait(m=>m.taara,mark)).taara.error,/lähemale/,'far from him')
  // By day he is somewhere in Jõgeva: next to him it counts once (the server's clock; at night he is home).
  const q=where(Date.now()+300)
  if(q){
    await new Promise(r=>setTimeout(r,1100)) // the pace limit
    c.send({pos:pos(q.x,q.z)});mark=c.got.length;c.send({taara:{give:2}})
    const back=(await c.wait(m=>m.taara,mark)).taara
    assert.deepEqual([back.rep,back.d,back.n],[10,10,2],JSON.stringify(back))
  }
  c.close()
})

test('no handler threw while the fields above were tested',()=>{
  assert.doesNotMatch(log,/"event":"(handler-error|uncaughtException|unhandledRejection)"/,log.slice(0,3000))
})
