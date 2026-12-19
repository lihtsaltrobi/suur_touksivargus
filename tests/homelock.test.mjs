// B871: home doors: locked by default, toggled only by the owner (unlocked only from inside), a visitor only into an
// open home with its owner at home, put out when it is locked or the owner leaves; and what the player sees before
// leaving the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {protection,isLocked,validHome,nearDoor,korter,korterDoor,tagKind,titleOf,homeRooms} from '../public/homelock-rules.js'
import {byId} from '../public/plugins/maakler/rules.js'
import {spot} from '../public/venues.js'
import {lockStore} from '../server/homelock.mjs'
import {doorField,leave,moved,here} from '../server/msg/homelock.mjs'

test('the rules: which homes have a door, where a visitor stands, a missing lock is a locked one',()=>{
  assert.ok(validHome(korter)&&validHome('valga')&&!validHome('sostra')&&!validHome('nope')&&!validHome('__proto__'))
  assert.deepEqual(korterDoor,spot([-5.3,7]),'the KORTER door of plugins/home')
  assert.ok(nearDoor(korter,korterDoor.x+3,korterDoor.z)&&!nearDoor(korter,korterDoor.x+9,korterDoor.z))
  const l=byId.valga
  assert.ok(nearDoor('valga',l.x+30,l.z)&&!nearDoor('valga',l.x+80,l.z)&&!nearDoor('nope',0,0))
  assert.equal(isLocked({},'valga'),true);assert.equal(isLocked({valga:false},'valga'),false);assert.equal(isLocked({valga:true},'valga'),true);assert.equal(isLocked(null,'x'),true)
  assert.equal(tagKind('k:abc'),korter);assert.equal(tagKind('e:valga:xyz'),'valga');assert.equal(tagKind(undefined),'')
  assert.equal(titleOf(korter),'Korter 62');assert.equal(titleOf('valga'),l.title)
  assert.deepEqual(homeRooms,['home','maakler'])
})
test('the store: locked unless the owner opened it, per identity, across a restart; break-in rests',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-lock-')),path=join(tmp,'g.sqlite')
  try{
    let s=lockStore(path)
    assert.equal(s.locked('a','valga'),true);assert.deepEqual(s.locks('a'),{})
    assert.equal(s.set('a','valga',false,1),true)
    assert.equal(s.set('a','nope',false,1),false);assert.equal(s.set('','valga',false,1),false);assert.equal(s.set('a','valga','no',1),false)
    assert.equal(s.locked('a','valga'),false);assert.equal(s.locked('b','valga'),true,'another owner of the same listing')
    s.set('a',korter,true,2)
    assert.deepEqual(s.locks('a'),{valga:false,korter:true})
    s.rest('a','sostra',500);assert.equal(s.until('a','sostra'),500);assert.equal(s.until('b','sostra'),0)
    s.close();s=lockStore(path)
    assert.equal(s.locked('a','valga'),false)
    assert.equal(s.prune(600),1);assert.equal(s.until('a','sostra'),0)
    s.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
})

// The handler with a fake world: two players and their sockets.
function world(){
  const locks=lockStore(),sent=[]
  const homes={owned:uid=>uid==='uid-a'?['valga']:[],view:uid=>({owned:['valga'],layouts:{valga:{owner:uid}}})}
  const flats={get:k=>k==='hash-a'?{flatOf:'a'}:null}
  const sa={n:'a'},sb={n:'b'},sc={n:'c'}
  const l=byId.valga
  const a={id:1,uid:'uid-a',name:'Anu',room:'city',x:l.x,z:l.z,flat:'flat-a'},b={id:2,uid:'uid-b',name:'Berit',room:'city',x:l.x+5,z:l.z},a2={id:3,uid:'uid-a',name:'Anu',room:'city',x:0,z:0}
  const peers=new Map([[sa,a],[sb,b],[sc,a2]])
  const w={locks,homes,flats,peers,send:(s,m)=>sent.push([s.n,m.door])}
  const cs=new Map([[a,{owner:'hash-a'}],[b,{}],[a2,{}]])
  let now=1e6
  const say=(p,o)=>{now+=200;doorField.door({door:o},{s:[...peers].find(([,q])=>q===p)[0],p,now,c:cs.get(p),w})}
  const take=()=>sent.splice(0)
  return {w,a,b,a2,say,take,locks,get now(){return now}}
}
test('only the owner locks and unlocks, unlocking only from inside; every tab of the owner hears it',()=>{
  const t=world()
  t.say(t.b,{lock:{id:'valga',locked:false}});assert.deepEqual(t.take(),[['b',{error:'Uks avaneb ainult seestpoolt'}]])
  t.say(t.b,{lock:{id:'valga',locked:true}});assert.deepEqual(t.take(),[['b',{error:'See uks pole sinu'}]])
  t.say(t.a,{lock:{id:'valga',locked:false}});assert.deepEqual(t.take(),[['a',{error:'Uks avaneb ainult seestpoolt'}]])
  t.say(t.b,{enter:'valga'});assert.deepEqual(t.take(),[['b',{error:'See kodu pole sinu'}]])
  t.a.room='maakler';t.say(t.a,{enter:'valga'})
  const [[to,m]]=t.take()
  assert.equal(to,'a');assert.equal(m.home,'valga');assert.equal(m.locked,true);assert.match(m.tag,/^e:valga:[\w-]{10}$/)
  assert.equal(t.a.home,m.tag);assert.equal(t.a.open,undefined);assert.ok(!m.tag.includes('uid-a'),'the tag never shows the identity')
  t.say(t.a,{lock:{id:'valga',locked:false}})
  assert.deepEqual(t.take(),[['a',{locks:{valga:false}}],['c',{locks:{valga:false}}]])
  assert.equal(t.a.open,true);assert.equal(t.locks.locked('uid-a','valga'),false)
  t.say(t.b,{lock:{id:'valga',locked:true}});assert.deepEqual(t.take(),[['b',{error:'See uks pole sinu'}]])
  assert.equal(t.locks.locked('uid-a','valga'),false,'a stranger cannot lock it either')
  // The owner's other tab, out in the city, may lock it (Lahku: lock everything), not open it.
  t.say(t.a2,{lock:{id:'valga',locked:true}});t.take()
  assert.equal(t.locks.locked('uid-a','valga'),true);assert.equal(t.a.open,undefined)
  t.say(t.a2,{lock:{id:'valga',locked:false}});assert.deepEqual(t.take(),[['c',{error:'Uks avaneb ainult seestpoolt'}]])
  t.say(t.a,{view:true});assert.deepEqual(t.take(),[['a',{locks:{valga:true}}]])
})
test('a locked home lets nobody in; an open one lets a visitor in at its door while the owner is at home',()=>{
  const t=world()
  t.a.room='maakler';t.say(t.a,{enter:'valga'});t.take()
  t.say(t.b,{visit:t.a.id});assert.deepEqual(t.take(),[['b',{error:'Uks on lukus'}]])
  assert.equal(t.b.home,undefined)
  t.say(t.a,{lock:{id:'valga',locked:false}});t.take()
  t.b.x+=200;t.say(t.b,{visit:t.a.id});assert.deepEqual(t.take(),[['b',{error:'Mine selle kodu ukse juurde'}]]);t.b.x-=200
  t.say(t.b,{visit:99});assert.deepEqual(t.take(),[['b',{error:'Kedagi pole kodus'}]])
  t.say(t.a2,{visit:t.a.id});assert.deepEqual(t.take(),[['c',{error:'See on sinu enda kodu'}]])
  t.say(t.b,{visit:t.a.id})
  const got=t.take()
  assert.deepEqual(got[0],['a',{guest:{name:'Berit'}}])
  assert.deepEqual(got[1],['b',{visit:{id:'valga',tag:t.a.home,host:'Anu',hostId:1,layout:{owner:'uid-a'}}}])
  assert.equal(t.b.home,t.a.home);assert.equal(t.b.open,undefined,'a visitor never opens the door to others')
  // A visitor cannot open, lock or enter as owner, nor pick it.
  t.b.room='maakler';moved(t.w,t.b,'maakler',t.now)
  t.say(t.b,{lock:{id:'valga',locked:false}});assert.deepEqual(t.take(),[['b',{error:'Uks avaneb ainult seestpoolt'}]])
  t.say(t.b,{pick:{id:'valga'}});assert.deepEqual(t.take(),[['b',{error:'Siin pole midagi muukida'}]])
  // Locking puts the visitor out at once.
  t.say(t.a,{lock:{id:'valga',locked:true}})
  const out=t.take()
  assert.ok(out.some(([to,m])=>to==='b'&&m.out==='locked'))
  assert.equal(t.b.home,undefined);assert.equal(here(t.b),null);assert.equal(t.a.home!==undefined,true)
})
test('the owner leaving the home or the game puts the visitors out; a visitor leaving changes nothing for the owner',()=>{
  const t=world()
  t.a.room='maakler';t.say(t.a,{enter:'valga'});t.say(t.a,{lock:{id:'valga',locked:false}});t.take()
  t.say(t.b,{visit:t.a.id});t.take()
  // The visitor's few seconds between the yes and going in: still in the city, still a visitor.
  moved(t.w,t.b,'city',t.now+1000);assert.equal(t.b.home,t.a.home)
  moved(t.w,t.b,'city',t.now+6000);assert.equal(t.b.home,undefined,'never went in')
  assert.equal(t.a.home!==undefined,true)
  t.say(t.b,{visit:t.a.id});t.take();t.b.room='maakler'
  // The owner closes the tab (server.mjs close: leave): the visitor is out.
  t.w.peers.forEach((q,s)=>{if(q===t.a)t.w.peers.delete(s)})
  leave(t.w,t.a)
  assert.deepEqual(t.take(),[['b',{out:'left'}]])
  assert.equal(t.b.home,undefined);assert.equal(t.a.home,undefined);assert.equal(t.a.open,undefined)
})
test('Korter 62: the owner is known by the flat key opened on this connection; its visitor sees that flat',()=>{
  const t=world()
  t.a.room='home';t.say(t.a,{enter:korter})
  const [[,m]]=t.take()
  assert.equal(m.tag,'k:flat-a');assert.equal(t.a.home,'k:flat-a')
  t.say(t.a,{lock:{id:korter,locked:false}});t.take()
  Object.assign(t.b,{x:korterDoor.x+1,z:korterDoor.z})
  t.say(t.b,{visit:t.a.id})
  const v=t.take().find(([to])=>to==='b')[1].visit
  assert.deepEqual(v.layout,{flatOf:'a'});assert.equal(v.id,korter)
  // b has no Korter of its own open on this connection: it cannot say it is in one.
  t.say(t.b,{enter:korter});assert.deepEqual(t.take(),[['b',{error:'See kodu pole sinu'}]])
})
test('the protection summary before leaving: doors, money, gear, a vehicle and the stars',()=>{
  const safe=protection({homes:[{id:korter,title:'Korter 62'},{id:'valga'}],locks:{},online:true,purse:{ready:true,pending:0,cash:312},gear:{on:true,pending:false},ride:'',stars:0,room:'city'})
  assert.equal(safe.safe,true);assert.equal(safe.open,0)
  assert.deepEqual(safe.lines.map(l=>l.icon),['🔒','🔒','💶','🎒','🅿️','👤'])
  assert.match(safe.lines[0].text,/Korter 62: uks on lukus/);assert.match(safe.lines[1].text,new RegExp(byId.valga.title))
  assert.match(safe.lines[2].text,/serveris \(€312\)/);assert.match(safe.lines[5].text,/samast kohast/)
  assert.match(safe.short,/Kõik on kaitstud · 🔒 kodu lukus/)
  const risky=protection({homes:[{id:'valga'}],locks:{valga:false},online:true,purse:{ready:true,pending:2,cash:5},gear:{on:true,pending:true},ride:'Car',stars:2,room:'maakler'})
  assert.equal(risky.safe,false);assert.equal(risky.open,1)
  assert.deepEqual(risky.lines.filter(l=>!l.ok).map(l=>l.icon),['🔓','💶','🎒','🚗','🚨'])
  assert.match(risky.lines[0].text,/lahti · .*varastada ei saa/)
  assert.match(risky.short,/^⚠️ .*lahti · raha salvestub · varustus salvestub · sõiduk tänaval · tagaotsitav$/)
  assert.match(risky.lines.at(-1).text,/viimasest kohast linnas/)
  const offline=protection({homes:[],online:false})
  assert.match(offline.lines[0].text,/pole kodu/);assert.ok(offline.lines.some(l=>!l.ok&&/Ühendus puudub/.test(l.text)))
  assert.match(protection({online:true,purse:{ready:true,pending:0},gear:{on:false}}).lines.find(l=>l.icon==='🎒').text,/ainult selles brauseris/)
})
