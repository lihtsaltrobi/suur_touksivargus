// B2291: a tyre change in Jasper's bay: its price and whose car, the tyres kept over a restart in an old database, the grip, and the
// song that plays afterwards at the same bar for everyone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {world as shared} from '../server/msg/world.mjs'
import {tyres} from '../server/msg/tyres.mjs'
import {reasons} from '../server/economy.mjs'
import {validState} from '../server/state.mjs'
import {bay,world as spot,into} from '../public/jasper-rules.js'
import {order,kinds,cost,swap,setsOf,treadHold,off,swapped,change} from '../public/tyre-rules.js'
import {song,placeOf,drift,outsideLevel,choose,heard} from '../public/tyre-song-rules.js'
import {hold,ground} from '../public/grip-rules.js'
import {holdOn} from '../public/gravel-rules.js'
import {layout} from '../public/touch-rules.js'

const at={...spot(bay.u,(bay.v0+bay.v1)/2),a:into}
function game({cash=1000,file=':memory:',who='me',t0=1e12}={}){
  const money=moneyStore(file,{},true);money.open(who,'tab-tyres01',t0);money.adjust(who,cash,t0)
  const cars=autodStore(file,money),room={values:{},rev:0},sent=[],told=[]
  const w={autod:cars,money,peers:new Map(),send:(s,m)=>sent.push(m),inRoom:(r,m)=>told.push(m),room:()=>room}
  const p={id:7,uid:who,room:'city',ride:'Car',speed:0,...at},c={credits:99};w.peers.set({},p)
  let now=t0
  const say=(o,ms=5000)=>{now+=ms;tyres.tyres({tyres:o},{s:{},p,now,c,w});return sent.at(-1)?.tyres}
  const drive=id=>{room.values['ride:'+id]={id,type:'Car',...at,wear:0,tyres:3,color:cars.get(id).color,owner:p.id}}
  const page=ch=>shared.change({change:ch,seq:1,rev:room.rev},{s:{},p,id:7,now,c,w})
  return {money,cars,w,p,c,room,told,sent,say,drive,page,ride:id=>room.values['ride:'+id],time:()=>now,cash:()=>money.state(who,now).cash,buy:()=>cars.buy(who,'Car',0x0072ce,now).car.id}
}
test('a change costs what was shown, is paid once with its own reason, and a set one has costs the work only',()=>{
  const g=game({cash:60000}),id=g.buy(),c0=g.cash();g.drive(id)
  assert.deepEqual(g.say({view:true}),{id,kind:'',sets:[]})
  assert.match(g.say({fit:'winter',price:1}).error,/Hind on €90/);assert.equal(g.cash(),c0)
  const r=g.say({fit:'winter',price:90});assert.equal(r.paid,90);assert.equal(g.cash(),c0-90)
  const v=g.ride(id);assert.deepEqual([v.rubber,v.fitted,v.song,v.tyres],['winter',g.time(),g.time()+change,0])
  assert.ok(validState('city',g.room.values));assert.equal(g.told.length,1,'one message for everybody')
  assert.match(g.say({fit:'summer',price:60},1000).error,/juba vahetatakse/)
  assert.match(g.say({fit:'winter',price:15}).error,/juba all/)
  assert.equal(g.say({fit:'',price:swap}).paid,swap);assert.equal(g.ride(id).rubber,undefined)
  assert.equal(g.say({fit:'winter',price:swap}).paid,swap);assert.equal(g.cash(),c0-90-2*swap)
  assert.equal(reasons.tyres.kind,'out')
  for(const bad of ['__proto__','constructor','x',5,null])g.say({fit:bad,price:0}),assert.equal(g.ride(id).rubber,'winter')
})
test('only the owner, in the bay, standing, with the money; by card when the pocket is empty',()=>{
  const g=game({cash:60000}),id=g.buy();g.drive(id)
  g.p.x+=30;assert.match(g.say({fit:'summer',price:60}).error,/boksi/);g.p.x-=30
  g.p.speed=6;assert.match(g.say({fit:'summer',price:60}).error,/Peata/);g.p.speed=0
  g.p.uid='thief';assert.match(g.say({fit:'summer',price:60}).error,/sinu enda autol/);g.p.uid='me'
  g.money.adjust('me',-g.cash(),g.time());assert.match(g.say({fit:'gravel',price:120}).error,/Raha ei jätku/);assert.equal(g.ride(id).rubber,undefined)
  g.money.bank('me','tab-tyres01',1,{choose:'kalev'},g.time());g.money.adjust('me',130,g.time(),'bank');assert.equal(g.say({fit:'gravel',price:120}).paid,120);assert.equal(g.cash(),0)
  g.p.ride='';assert.match(g.say({view:true}).error,/enda autol/)
})
test('a page can neither give a car tyres or a song nor lose them, and other cars stay as they were',()=>{
  const g=game({cash:60000}),id=g.buy();g.drive(id);g.say({fit:'gravel',price:120})
  const was=g.ride(id),{rubber,fitted,song:s,...bare}=was
  g.page({['ride:'+id]:{...bare,owner:undefined,x:was.x+1}})
  assert.deepEqual([g.ride(id).rubber,g.ride(id).fitted,g.ride(id).song,g.ride(id).x],[rubber,fitted,s,was.x+1])
  const other={id:'t1',type:'Car',x:at.x,z:at.z,a:0,wear:0,color:1}
  g.page({'ride:t1':{...other,rubber:'winter',song:5}});assert.deepEqual(g.ride('t1'),other)
})
test('the song: any driver may turn it, the owner’s choice stays with the car, and a car without one has none',()=>{
  const g=game({cash:60000}),id=g.buy();g.drive(id)
  assert.match(g.say({song:true}).error,/lugu ei ole/);g.say({fit:'summer',price:60})
  g.say({song:false});assert.equal(g.ride(id).song,0);assert.equal(g.cars.get(id).song,0)
  g.say({song:true});assert.equal(g.ride(id).song,g.time());assert.equal(g.cars.get(id).song,1)
  g.p.uid='thief';g.say({song:false});assert.equal(g.ride(id).song,0);assert.equal(g.cars.get(id).song,1)
})
test('tyres, sets and the choice survive a restart, also in a database of the release before',()=>{
  const file=join(mkdtempSync(join(tmpdir(),'tyres-')),'db')
  // The table as the release before made it, with a car in it, and its count of steps.
  const m=moneyStore(file,{},true);let a=autodStore(file,m);a.close()
  const db=new DatabaseSync(file)
  for(const k of ['tyre','sets','song'])db.exec('ALTER TABLE autod DROP COLUMN '+k)
  const steps=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name).find(n=>/migrat|schema/.test(n))
  assert.ok(steps,'where the steps are counted');const col=db.prepare('PRAGMA table_info('+steps+')').all().map(c=>c.name)
  const count=col.find(c=>/^(v|version|step|steps|n)$/.test(c)),name=col.find(c=>/name|store|part|module/.test(c))
  db.exec(`UPDATE ${steps} SET ${count}=${count}-1 WHERE ${name}='autod'`)
  db.exec("INSERT INTO autod(id,who,type,color,price,made) VALUES('own-old','me','Car',29390,9000,1)");db.close()
  const g=game({file,cash:5000});assert.equal(g.cars.get('own-old').tyre,null);g.drive('own-old')
  assert.equal(g.say({fit:'winter',price:90}).paid,90);assert.equal(g.say({fit:'gravel',price:120}).paid,120);g.say({song:false});g.cars.close()
  const again=game({file,cash:1}),c=again.cars.get('own-old');assert.deepEqual([c.tyre,setsOf(c.sets),c.song],['gravel',['winter','gravel'],0])
  // Brought to the street: the tyres are on it, the song is off as it was left.
  again.p.ride='';again.p.x=again.p.z=100
  autod.autod({autod:{call:{id:'own-old',x:105,z:100,a:0}}},{s:{},p:again.p,now:again.time(),c:{},w:again.w})
  assert.deepEqual([again.ride('own-old').rubber,again.ride('own-old').song],['gravel',0])
})
test('a car without a change has no new fields and the same grip to the last bit',()=>{
  const g=game({cash:60000}),id=g.buy();g.p.ride='';g.p.x=g.p.z=100
  autod.autod({autod:{call:{id,x:105,z:100,a:0}}},{s:{},p:g.p,now:g.time(),c:{},w:g.w})
  for(const k of ['rubber','fitted','song'])assert.ok(!(k in g.ride(id)),k)
  for(const k of [undefined,''])for(const h of [1,.7,.123456789])assert.equal(treadHold(k,h,{lies:'snow',wet:1,winter:true,unpaved:true}),h)
})
test('each kind is best on its own ground and pays for it elsewhere; never more than dry asphalt',()=>{
  const wet=k=>treadHold(k,hold(1),{wet:1}),dry=k=>treadHold(k,1,{}),lies=(k,s)=>treadHold(k,ground[s],{lies:s}),loose=k=>treadHold(k,holdOn('gravel',{track:0}),{unpaved:true})
  const best=f=>order.toSorted((a,b)=>f(b)-f(a))[0]
  assert.equal(best(wet),'summer');assert.equal(best(k=>lies(k,'snow')),'winter');assert.equal(best(k=>lies(k,'ice')),'winter');assert.equal(best(loose),'gravel')
  assert.ok(lies('summer','snow')<ground.snow&&dry('winter')<1&&dry('gravel')<dry('winter'))
  for(const k of order)for(const s of ['','slush','snow','ice'])for(const u of [false,true])for(let q=0;q<=1;q+=.25){const h=treadHold(k,1,{lies:s,unpaved:u,wet:q});assert.ok(h>0&&h<=1)}
  assert.equal(cost('winter',['winter']),swap);assert.equal(cost('winter',[]),kinds.winter.price)
})
test('the wheels come off, stand, and the new ones are on at the end',()=>{
  assert.equal(off(0),0);assert.equal(off(change*.5),1);assert.equal(off(change),0);assert.ok(!swapped(change*.4)&&swapped(change*.6)&&swapped(Infinity))
})
test('everybody is at the same bar, from the first one, round and round',()=>{
  const s={from:25,to:65},t=1e12
  assert.equal(placeOf(t-3000,t,s),25);assert.equal(placeOf(t+1000,t,s),26);assert.equal(placeOf(t+41000,t,s),26);assert.equal(placeOf(t+5000,t,{from:25},45),30)
  assert.ok(Math.abs(drift(.1,39.9,40)-.2)<1e-9);assert.ok(Math.abs(drift(39.9,.1,40)+.2)<1e-9)
})
test('others’ songs fade with the distance, two at once at most, and one’s own seat alone',()=>{
  assert.ok(outsideLevel(5)>outsideLevel(20)&&outsideLevel(20)>outsideLevel(50));assert.equal(outsideLevel(heard.far),0);assert.ok(outsideLevel(10,false)>outsideLevel(10,true))
  const q=[1,2,3,4].map(id=>({id,ride:'Car',room:'city',x:id*10,z:0})),rides=q.map(o=>({id:'r'+o.id,owner:o.id,song:o.id===1?0:5})),who=id=>q.find(o=>o.id===id)
  assert.deepEqual(choose(rides,who,{x:0,z:0}).map(o=>o.id),['r2','r3'])
  assert.deepEqual(choose(rides,who,{x:0,z:0},{others:false}),[])
  const mine=choose(rides,who,{x:0,z:0},{seat:4});assert.deepEqual(mine.map(o=>[o.id,o.inside]),[['r4',true]])
  q[1].ride='';assert.deepEqual(choose(rides,who,{x:0,z:0}).map(o=>o.id),['r3','r4'])
})
test('the song file is small and a phone has a button for it',()=>{
  assert.ok(statSync(new URL('../public/'+song.file,import.meta.url)).size<700*1024)
  const keys=s=>{const l=layout({mode:'drive',song:s});return [...l.chips,...l.more].map(c=>c.key)}
  assert.ok(keys('on').includes('KeyY')&&keys('off').includes('KeyY')&&!keys('').includes('KeyY'))
})
