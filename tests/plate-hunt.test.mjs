// B2223: the game of number plates: the rules and the server's part.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/plate-hunt-rules.js'
import {plateOf} from '../public/plates-rules.js'
import {plateBook,plateDesk,homeOf,busHome,rideAt} from '../server/plate-hunt.mjs'
import {drivenLine} from '../server/geo.mjs'
import {running,point,vehicleId} from '../public/transit.js'
import {tripAt} from '../public/transit-late.js'
import {trailerId} from '../public/plates-rules.js'
import {yardsOf,yardsFrom} from '../server/plate-yards.mjs'

const T=R.towns.tallinn,at=(more={})=>({uid:'u1',room:'city',x:T.x,z:T.z,...more})
const car=i=>'p'+(T.x+i%50).toFixed(1)+':'+(T.z+Math.floor(i/50)).toFixed(1)
function desk(o={}){
  const log=[],money={once:(who,key,n,now,why)=>{if(log.some(r=>r[1]===key&&r[0]===who))return null;log.push([who,key,n,why]);return {n,state:{cash:n}}}}
  return {log,store:o.store||plateBook(),...{},make(more){return plateDesk({store:this.store,money,...o,...more})}}
}
test('the chance grows with every car and is certain at the thousandth',()=>{
  let was=0;for(let k=0;k<R.sure;k++){const c=R.chance(k);assert.ok(c>=was&&c<=1);was=c}
  assert.equal(R.chance(R.sure-1),1);assert.ok(R.chance(0)<.01)
  assert.equal(R.townAt(T.x+50,T.z),'tallinn');assert.equal(R.townAt(T.x+40000,T.z+40000),null)
  for(const h of R.hunters)assert.equal(R.townAt(h.x,h.z),h.town,h.name)
})
test('one reads cars, is given the next number on one not read, photographs it and goes on',()=>{
  const k=desk(),d=k.make({random:()=>0}),p=at();let now=1e9
  const {news}=d.read(p,[car(1),car(2)],[car(3),car(2)],now)
  assert.deepEqual(news,[[car(3),1]]);assert.deepEqual(d.over(now),[[car(3),1]])
  assert.match(d.take(p,car(1),plateOf(car(1)).n,now).error,/Otsid numbrit 001/)
  const r=d.take(p,car(3),1,now);assert.equal(r.got.n,1);assert.equal(d.view(p).tallinn,1)
  // Only one gift at a time, and none on a car read before.
  now+=5e3;assert.deepEqual(d.read(p,[car(4)],[car(1),car(4)],now).news,[]);assert.deepEqual(d.read(p,[car(5)],[car(6)],now+1).news,[[car(6),2]])
  assert.deepEqual(d.read(p,[car(7)],[car(8)],now+2).news,[])
})
test('by the thousandth car the number is there, and the count lasts over a restart',()=>{
  const k=desk();let d=k.make({random:()=>.9999}),now=1e9,n=0,got=null;const p=at()
  while(!got&&n<1100){if(n===500)d=k.make({random:()=>.9999});now+=2000;got=d.read(p,[car(n)],[car(n+2000)],now).news[0];n++}
  assert.ok(got,'given');assert.ok(n<=R.sure+1&&n>900,'after '+n)
})
test('far cars, foreign ids, too many at once and other rooms count for nothing',()=>{
  const k=desk(),d=k.make({random:()=>0}),p=at(),far='p'+(T.x+900).toFixed(1)+':'+T.z.toFixed(1)
  for(const ids of [[far],['x'],[null],'nope',[{}]])assert.deepEqual(d.read(p,ids,[car(1)],1e9).news,[])
  assert.deepEqual(d.read(at({room:'bank'}),[car(1)],[car(2)],1e9).news,[]);assert.equal(d.take(p,far,1,1e9),null)
  assert.equal(homeOf('ride:x'),null);assert.ok(homeOf('300,-600,4'))
  const q=desk(),e=q.make({random:()=>.9999}),list=Array.from({length:400},(_,i)=>car(i));for(let i=0;i<10;i++)e.read(p,list.slice(i*40,i*40+40),[],1e9)
  assert.equal(q.store.get('u1','tallinn').read,R.pace)
})
test('a tip names a yard, any of its cars that shows the number will do, and prizes come once',()=>{
  const h=R.hunters[0],yard={x:h.x+300,z:h.z,street:'Näidise 4'},k=desk(),d=k.make({random:()=>0,hunters:R.hunters,yards:yardsFrom([yard]),open:true}),p=at({x:h.x,z:h.z});let now=1e9
  d.wish(p,9,now);const r=d.tip(p,now);assert.equal(r.tip.street,'Näidise 4');assert.equal(r.tip.n,10);assert.equal(r.news[0][1],10)
  assert.equal(d.tip(p,now).tip,r.tip,'the same again');assert.equal(d.tip(at({x:h.x+50,z:h.z}),now).tip,undefined)
  const q=at({x:yard.x,z:yard.z}),id='p'+(yard.x+12).toFixed(1)+':'+yard.z.toFixed(1)
  const got=d.take(q,id,10,now+60e3);assert.deepEqual(got.got,{town:'tallinn',n:10,pay:60,all:false});assert.equal(k.log[0][3],'plates')
  d.wish(p,9,now);d.tip(p,now+120e3);assert.equal(d.take(q,id,10,now+180e3)?.got?.pay??0,0)
  d.tick(now+2*R.tip.keeps);assert.deepEqual(d.over(now+2*R.tip.keeps),[])
})
test('yards are small car parks of the towns with the nearest address',()=>{
  const list=yardsOf({'0,0':{b:[0,0,0,8,250,0]},'900,900':{b:[0,0,0,8,250,0]},'1,1':{b:[0,0,0,90,250,0]}},[['Näidise',0,0,T.x,T.z,'2 400 400|4 20 10']])
  assert.deepEqual(list,[{x:9,z:0,n:8,street:'Näidise 4'}])
})
test('B2362: trailers and buses count too, where they are; trams and departures that are not do not',()=>{
  const now=Date.UTC(2027,0,1,10),k=desk(),d=k.make({random:()=>.9999,line:drivenLine,rideHome:id=>id==='haul-3'?{x:T.x,z:T.z}:null})
  let bus=null;for(let i=0;i<400&&!bus;i++){const r=drivenLine(i);if(r?.mode!==1)continue;for(const n of running(r,now/1000)){const s=tripAt(r,n,now/1000),q=s&&point(r,s.d);if(q&&R.townAt(q.x,q.z)==='tallinn'){bus={id:'bus:'+vehicleId(r,n),x:q.x,z:q.z};break}}}
  assert.ok(bus);const home=busHome(bus.id,drivenLine,now);assert.ok(Math.hypot(home.x-bus.x,home.z-bus.z)<1)
  for(const id of ['bus:9999:1','bus:x','bus:1:1:1',bus.id.slice(4)])assert.equal(busHome(id,drivenLine,now),null,id)
  let tram=0;while(drivenLine(tram)?.mode!==4)tram++
  assert.equal(busHome('bus:'+vehicleId(drivenLine(tram),running(drivenLine(tram),now/1000)[0]),drivenLine,now),null)
  const p=at(),near=at({x:bus.x,z:bus.z});d.read(p,[trailerId('haul-3'),trailerId(car(1)),trailerId('haul-4')],[],now);assert.equal(k.store.get('u1','tallinn').read,2)
  d.read(near,[bus.id],[],now+1e3);assert.equal(k.store.get('u1','tallinn').read,3)
  assert.match(d.take(near,bus.id,plateOf(bus.id).n,now+2e3).error,/Otsid numbrit 001/)
})
test('B2362: a shared ride is where its driver is, else where it was left',()=>{
  const values={'ride:a':{x:5,z:6},'ride:b':{x:5,z:6,owner:7},'ride:c':{x:5,z:6,owner:8},'ride:d':{}},peers=new Map([[{}, {id:7,room:'city',x:90,z:80}],[{}, {id:8,room:'gym',x:1,z:1}]])
  assert.deepEqual(['a','b','c','d','e'].map(id=>rideAt(values,peers,id)),[{x:5,z:6},{x:90,z:80},{x:5,z:6},null,null])
})
