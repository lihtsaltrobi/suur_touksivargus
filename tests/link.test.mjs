// B2008: one player on several devices: the codes (server/link.mjs), the devices' own tokens (server/identity.mjs), what of
// a browser is set aside (public/link-rules.js), and all of it over the socket with who (server/msg/link.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {identities,mostDevices} from '../server/identity.mjs'
import {linkDesk,tries} from '../server/link.mjs'
import {signs,LIFE,LENGTH,cleanCode,shown,linkOf,codeIn,deviceName,deviceOf,ofPlayer,putAside,settle,aside,forgetAside,TOKEN,SWITCH,ASIDE,OFF,NOTE} from '../public/link-rules.js'
import {memoryStorage} from './helpers/browser.mjs'

const A='aaaaaaaaaaaa',B='bbbbbbbbbbbb',card={name:'Mari',look:1,profile:null}

test('a code: eight clear signs, typed in any way, behind the # of the link',()=>{
  assert.equal(new Set(signs).size,31);assert.ok(!/[01OIL]/.test(signs))
  assert.equal(cleanCode(' abcd-2345 '),'ABCD2345');assert.equal(cleanCode('ABCD 234'),'');assert.equal(cleanCode('ABCD234O'),'');assert.equal(cleanCode(null),'')
  const url=new URL(linkOf('https://example.com','ABCD2345'))
  assert.equal(url.pathname+url.search,'/');assert.equal(codeIn(url.hash),'ABCD2345');assert.equal(codeIn('#x'),'');assert.equal(shown('ABCD2345'),'ABCD-2345')
})
test('a code works once, for five minutes, and a new one ends the old',()=>{
  const d=linkDesk(),who={},one=d.make(A,card,0)
  assert.equal(one.code.length,LENGTH);assert.equal(one.left,LIFE)
  assert.equal(d.look(one.code,who,'9.9.9.9',1).card.name,'Mari')
  const two=d.make(A,card,2)
  assert.equal(d.size(),1);assert.equal(d.look(one.code,who,'9.9.9.9',3).error,'code')
  assert.deepEqual(d.take(two.code,who,'9.9.9.9',4,()=>({error:'many'})),{error:'many'}) // refused for another reason: it lives on
  assert.equal(d.take(two.code,who,'9.9.9.9',4).id,A)
  assert.equal(d.take(two.code,who,'9.9.9.9',5).error,'code')
  const late=d.make(B,card,10)
  assert.equal(d.look(late.code,{},'8.8.8.8',10+LIFE-1).id,B);assert.equal(d.look(late.code,{},'8.8.8.8',10+LIFE).error,'code')
  d.sweep(10+LIFE);assert.equal(d.size(),0)
})
test('wrong codes are counted per connection, per address and over all, and past a limit a right one is refused too',()=>{
  let d=linkDesk(),c=d.make(A,card,0).code,who={};const bad='22222222'
  for(let i=1;i<tries.conn;i++)assert.equal(d.look(bad,who,'1.1.1.1',i).error,'code')
  assert.equal(d.look(bad,who,'1.1.1.1',9).error,'limit');assert.equal(d.take(c,who,'1.1.1.1',9).error,'limit')
  assert.equal(d.look(c,{},'1.1.1.1',9).id,A) // another connection of the address may still
  for(let i=tries.conn;i<tries.address;i++)d.look(bad,{},'1.1.1.1',10)
  assert.equal(d.look(c,{},'1.1.1.1',11).error,'limit');assert.equal(d.look(c,{},'1.1.1.2',11).id,A)
  assert.equal(d.look(c,{},'1.1.1.1',10+tries.span).error,'code') // over in five minutes, the code too
  // An IPv6 home counts as one address.
  d=linkDesk();c=d.make(A,card,0).code
  for(let i=0;i<tries.address;i++)d.look(bad,{},'2001:db8:1:2::'+i.toString(16),1)
  assert.equal(d.look(c,{},'2001:db8:1:2:ffff::1',2).error,'limit');assert.equal(d.look(c,{},'2001:db8:1:3::1',2).id,A)
  d=linkDesk({limit:{...tries,all:3}});c=d.make(A,card,0).code
  for(let i=0;i<3;i++)d.look(bad,{},'3.3.3.'+i,1)
  assert.equal(d.look(c,{},'4.4.4.4',2).error,'limit')
})
test('each device has a token of its own; removing one leaves the others; the last one stays; a restart keeps it all',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-link-')),path=join(tmp,'g.sqlite')
  try{
    // A file from before B2008 with one player in it.
    const old='o'.repeat(32),db=new DatabaseSync(path)
    db.exec('CREATE TABLE player_ids(id TEXT PRIMARY KEY, key TEXT UNIQUE, seen INTEGER)')
    db.prepare('INSERT INTO player_ids VALUES (?,?,?)').run(A,createHash('sha256').update(old).digest('base64url'),1);db.close()
    let ids=identities(path)
    assert.deepEqual(ids.claim(old,2,'Arvuti'),{id:A})
    const phone=ids.link(A,'Telefon',3)
    assert.notEqual(phone.token,old);assert.deepEqual(ids.claim(phone.token,4,'Telefon'),{id:A})
    assert.deepEqual(ids.devices(A).map(d=>[d.name,d.seen]),[['Arvuti',2],['Telefon',4]])
    ids.hold(A,'flat','x');ids.setLast(A,phone.n)
    ids.close();ids=identities(path)
    assert.deepEqual([ids.held(A,'flat'),ids.last(A)],['x',phone.n])
    assert.deepEqual([ids.claim(old,5),ids.claim(phone.token,5)],[{id:A},{id:A}])
    // The first device goes: its token opens nothing, also for a release from before.
    const first=ids.device(old).n
    assert.deepEqual(ids.drop(B,first),{error:'none'});assert.deepEqual(ids.drop(A,first),{ok:true})
    assert.deepEqual(ids.claim(old,6),{gone:true});assert.deepEqual(ids.claim(phone.token,6),{id:A})
    assert.deepEqual(ids.drop(A,phone.n),{error:'last'});assert.deepEqual(ids.claim(phone.token,6),{id:A})
    for(let i=1;i<mostDevices;i++)assert.ok(ids.link(A,'Tahvel',7).token)
    assert.deepEqual(ids.link(A,'Tahvel',7),{error:'many'})
    ids.close()
    const raw=new DatabaseSync(path),all=JSON.stringify([raw.prepare('SELECT * FROM player_devices').all(),raw.prepare('SELECT * FROM player_ids').all()]);raw.close()
    assert.ok(!all.includes(phone.token)&&!all.includes(old),'only hashes are stored')
  }finally{rmSync(tmp,{recursive:true,force:true})}
})
test('the names of devices',()=>{
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Mobile/15E148',5),'Telefon')
  assert.equal(deviceName('Mozilla/5.0 (Linux; Android 16; Pixel) Mobile Safari',5),'Telefon');assert.equal(deviceName('Mozilla/5.0 (Linux; Android 16; SM-X) Safari',5),'Tahvel')
  assert.equal(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X)',5),'Tahvel');assert.equal(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X)',0),'Arvuti')
  assert.equal(deviceName('Mozilla/5.0 (Windows NT 10.0; Xbox; Xbox Series X)',0),'Xbox');assert.equal(deviceOf('<b>'),'Seade')
})
const store=data=>{const s=memoryStorage(data);Object.defineProperty(s,'length',{get:()=>Object.keys(data).length});s.key=i=>Object.keys(data)[i]??null;return s}
test('a switch sets the player aside, leaves the device\'s settings, and the way back restores all of it',()=>{
  const mine={[TOKEN]:'old',name:'Jaan',look:'2',appearance:'{"a":1}',tood:'{"Jaan":1}',flatKey:'k','phone.token:jaan':'p',graphics:'2',sound:'0'}
  const d={...mine},s=store(d),tab=store({resume:'x'})
  assert.ok(ofPlayer('something-new'));assert.ok(!ofPlayer('graphics'))
  // A switch that failed leaves nothing.
  putAside(s);assert.equal(aside(s),null);forgetAside(s);assert.deepEqual(d,mine)
  putAside(s);assert.equal(settle(s,tab),null);assert.deepEqual(d,mine);assert.equal(tab.getItem('resume'),'x')
  putAside(s);s.setItem(SWITCH,JSON.stringify({to:{token:'new',name:'Mari',look:1,profile:{b:2}}}))
  assert.equal(settle(s,tab),'to');assert.equal(tab.getItem('resume'),null)
  const {[ASIDE]:kept,...now}=d
  assert.deepEqual(now,{graphics:'2',sound:'0',[TOKEN]:'new',name:'Mari',look:'1',appearance:'{"b":2}'});assert.equal(aside(s).name,'Jaan')
  assert.equal(settle(s,tab),null);assert.equal(aside(s).name,'Jaan') // the next page changes nothing
  s.setItem('sound','1');s.setItem('tood','{"Mari":9}');s.setItem(SWITCH,'{"back":true}')
  assert.equal(settle(s,tab),'back');assert.deepEqual(d,{...mine,sound:'1'})
  // Removed from elsewhere, with nobody aside: nothing of that player stays here.
  s.setItem(SWITCH,'{"gone":true}');assert.equal(settle(s,tab),'gone')
  assert.deepEqual(d,{graphics:'2',sound:'1'});assert.deepEqual(JSON.parse(tab.getItem(NOTE)),{was:'Jaan',now:''})
  const t2=store({resume:'x',[OFF]:'1'});settle(s,t2);assert.equal(t2.getItem('resume'),null);assert.equal(t2.getItem(OFF),null)
})

test('over the socket: link, take over, the gear is safe, unlink, go back',{timeout:60000},async t=>{
  const {spawn}=await import('node:child_process'),{once}=await import('node:events')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const wait=async(check,what)=>{for(let i=0;i<600;i++){const r=check();if(r)return r;await new Promise(r=>setTimeout(r,10))}assert.fail('timed out: '+what)}
  const open=async(path='')=>{
    const s=new WebSocket(url+path),c={s,got:[],shut:null,send:o=>s.send(JSON.stringify(o)),last:k=>c.got.findLast(o=>o[k]!==undefined)?.[k],
      next:async(k,fn)=>{c.got.length=0;await fn();return wait(()=>c.last(k),k)}}
    t.after(()=>s.terminate());s.on('message',d=>c.got.push(JSON.parse(d)));s.on('close',(code,why)=>{c.shut=[code,String(why)]})
    await once(s,'open');return c
  }
  let tabs=0
  const play=async(token,dev,more={})=>{
    const c=await open();c.send({who:token,dev,fresh:true,again:false,...more});c.me=(await wait(()=>c.got.find(o=>o.who),'who')).who
    c.got.push({});c.send({money:{hello:{tab:'tab-'+String(++tabs).padStart(8,'0')}}});await wait(()=>c.last('money')?.hello,'purse');return c
  }
  const desk=async(token,device)=>{const c=await open('/?link=1');c.send({op:'hi',token,device});await wait(()=>c.got.some(o=>'me' in o),'hi');return c}
  const kit={owned:[0],ammo:90,rounds:[0,0,0,0],grenades:0,drone:false,bombs:0,armour:0}

  const pc=await play(null,'Arvuti'),token=pc.me.token
  const d1=await desk(token,'Arvuti')
  assert.match(await d1.next('error',()=>d1.send({op:'code',name:'Mari'})),/enne korra/) // its old progress has not moved to the server yet
  pc.send({progress:{migrate:{kala:7},first:true,last:true}});pc.send({money:{seq:1,d:5000,why:'game'}});pc.send({phone:{hello:{name:'Mari'}}})
  const key='k'.repeat(32);pc.send({pos:{room:'home',x:0,y:0,z:0,a:0,look:1,name:'Mari'}});pc.send({apartment:{open:key,buy:true}})
  await wait(()=>pc.last('apartment')?.op==='buy'&&pc.last('phone')?.me,'flat and phone')
  const flat=pc.last('apartment').flat,number=pc.last('phone').me.id,cash=(await wait(()=>pc.last('money')?.cash>=5000&&pc.last('money'),'cash')).cash

  // The phone has a player of its own.
  const own=(await play(null,'Telefon')).me,d2=await desk(own.token,'Telefon')
  const {code}=await d1.next('code',()=>d1.send({op:'code',name:'Mari',look:1})).then(code=>({code}))
  assert.equal((await d2.next('look',()=>d2.send({op:'look',code}))).name,'Mari')
  assert.match(await d1.next('error',()=>d1.send({op:'take',code})),/juba seotud/)
  d1.got.length=pc.got.length=0
  const taken=await d2.next('taken',()=>d2.send({op:'take',code,device:'Telefon'}))
  assert.ok(taken.token&&taken.token!==token);assert.ok(!JSON.stringify(taken).includes(token))
  assert.equal(await wait(()=>d1.last('linked'),'the window hears'),'Telefon');assert.equal(await wait(()=>pc.last('linked'),'the game hears'),'Telefon')
  assert.deepEqual(d1.last('devices').map(d=>[d.name,!!d.me,!!d.live]),[['Arvuti',true,true],['Telefon',false,false]])
  assert.match(await d2.next('error',()=>d2.send({op:'take',code,device:'Telefon'})),/ei kehti/) // once only

  // A grenade bought on the computer, then the phone comes: same player, and the computer's older report changes nothing.
  pc.send({gear:{seq:1,have:kit,buy:{at:'arms',item:'grenade'}}});await wait(()=>pc.last('gear')?.ok,'grenade')
  const phone=await play(taken.token,'Telefon')
  assert.equal(phone.me.id,pc.me.id);assert.equal(phone.me.token,undefined)
  assert.equal(phone.last('gear').have.grenades,1);assert.equal(phone.last('progress').v.kala,7);assert.equal(phone.last('money').cash,cash-40)
  assert.equal((await wait(()=>pc.last('taken'),'taken')).by,'Telefon')
  pc.send({gear:{have:{...kit,ammo:80}}});pc.send({progress:{seq:9,set:{kala:8}}});pc.send({money:{seq:2,d:-100,why:'game'}})
  await wait(()=>phone.last('money')?.cash===cash-140,'the last payment');assert.equal(phone.last('progress').set.kala,8) // the last things on their way arrive
  assert.deepEqual(await wait(()=>pc.shut,'closed'),[1008,'taken'])
  // The same flat and phone number, though this browser has neither secret.
  phone.send({pos:{room:'home',x:0,y:0,z:0,a:0,look:1,name:'Mari'}});phone.send({apartment:{open:'z'.repeat(32)}});phone.send({phone:{hello:{name:'Mari'}}})
  assert.equal((await wait(()=>phone.last('apartment'),'flat')).flat,flat);assert.ok(phone.last('apartment').layout)
  assert.deepEqual((await wait(()=>phone.last('phone')?.me,'number')),{id:number,name:'Mari'})

  // The computer's connection comes back by itself: it does not take the game, and its old state is not heard.
  const again=await play(token,'Arvuti',{again:true,fresh:false})
  assert.equal(again.last('taken').by,'Telefon');again.send({gear:{have:kit}});again.send({progress:{seq:1,set:{kala:1}}});again.send({money:{seq:1,d:10,why:'game'}})
  await wait(()=>phone.last('money')?.cash===cash-130,'its money still counts');assert.equal(phone.last('progress').set.kala,8);assert.equal(phone.last('taken'),undefined)
  phone.s.close();await wait(()=>phone.shut,'phone left')
  // With nobody playing an old page is told to start again, a new one gets everything.
  const old=await play(token,'Arvuti',{again:true,fresh:false});assert.equal(old.last('reload'),true)
  const pc2=await play(token,'Arvuti');assert.equal(pc2.last('gear').have.grenades,1);assert.equal(pc2.last('progress').v.kala,8);assert.equal(pc2.got.find(o=>o.who).moved,true)
  const tab=await play(token,'Arvuti');await new Promise(r=>setTimeout(r,100));assert.equal(pc2.last('taken'),undefined);tab.s.close() // two tabs of one browser, as before

  // Removing the phone: its game closes at once and its token opens nothing.
  const phone2=await play(taken.token,'Telefon'),d3=await desk(token,'Arvuti'),n=d3.last('devices').find(d=>d.name==='Telefon').n
  assert.match(await d3.next('error',()=>d3.send({op:'drop',n:'nope'})),/enam nimekirjas/)
  const left=await d3.next('devices',()=>d3.send({op:'drop',n}));assert.deepEqual(left.map(d=>d.name),['Arvuti'])
  assert.deepEqual(await wait(()=>phone2.shut,'phone closed'),[1008,'unlinked']);assert.equal(phone2.last('unlinked'),true)
  const late=await open();late.send({who:taken.token,dev:'Telefon'});assert.equal(await wait(()=>late.last('unlinked'),'told so later too'),true)
  assert.equal((await desk(taken.token,'Telefon')).last('me'),null)
  assert.match(await d3.next('error',()=>d3.send({op:'leave'})),/ainus seade/)
  // The phone's own player was never touched.
  assert.equal((await play(own.token,'Telefon')).me.id,own.id)
  // The other way round, and leaving by itself.
  const d4=await desk(own.token,'Telefon');const ph=await play(own.token,'Telefon');ph.send({progress:{migrate:{},first:true,last:true}});await wait(()=>ph.last('progress')?.migrated,'moved')
  const c2=await d4.next('code',()=>d4.send({op:'code',name:'Jaan'})),got=await d3.next('taken',()=>d3.send({op:'take',code:c2,device:'Arvuti'}))
  const d5=await desk(got.token,'Arvuti');assert.equal(await d5.next('left',()=>d5.send({op:'leave'})),true)
  assert.equal((await play(token,'Arvuti')).me.id,pc.me.id)
  // Guessing closes the connection.
  const g=await desk(null);for(let i=0;i<tries.conn;i++)g.send({op:'look',code:'2222222'+signs[i]})
  assert.deepEqual(await wait(()=>g.shut,'guessing'),[1008,'limit'])
})
