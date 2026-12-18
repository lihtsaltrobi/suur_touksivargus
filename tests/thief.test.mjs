// B1521: the shoplifter at the Pelgulinn corner shop: the shared run on the server (server/thief.mjs), its
// message handler that pays the reward (server/msg/thief.mjs, money.earn) and the pure rules (thief-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {thiefRun} from '../server/thief.mjs'
import {thief as handler} from '../server/msg/thief.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {project} from '../public/projection.js'
import {spot,door,shop,reach,reward,respawn,escapeAfter,stationNear,nearShop,pace,tuneLevel,tune,grab,thief} from '../public/thief-rules.js'
import {shopOf} from '../public/shop-rules.js'

const stations=JSON.parse(readFileSync(new URL('../server/police.json',import.meta.url),'utf8')).map(([lon,lat,name])=>[...project([lon,lat]),name])
const station=stations.find(s=>s[2]==='Kesklinna politseijaoskond')
const at=(x,z,o={})=>({id:1,uid:'uid-a',name:'Mari',room:'city',x,z,...o})

test('the shop is the real corner shop in Pelgulinn and the nearest station is walking distance away',()=>{
  const [x,z]=project([24.7142943,59.44159])
  assert.ok(Math.hypot(shop.x-x,shop.z-z)<1)
  assert.ok(Math.hypot(spot.x-door.x,spot.z-door.z)<3,'he stands at the door')
  assert.ok(x>-2150&&x<-550,'inside the Pelgulinn box of city.js')
  const s=shopOf('kolde');assert.equal(s.room,true);assert.equal(s.address,shop.address)
  assert.ok(Math.hypot(station[0]-spot.x,station[1]-spot.z)<700,'Kesklinna jaoskond on Kolde puiesteel')
  assert.equal(stationNear(stations,spot.x,spot.z),null,'no hand-over at the shop')
  assert.equal(stationNear(stations,station[0]+5,station[1]-5).name,'Kesklinna politseijaoskond')
  // He paces about the door and never wanders off the server's reach.
  for(let t=0;t<16;t+=.5){const q=pace(t);assert.ok(nearShop(q.x,q.z,4),'t '+t)}
  assert.equal(thief.name,'MC Mähe')
})

test('stealing → caught → handed over → gone, then the next one after 10–15 minutes',()=>{
  const r=thiefRun({stations,rand:()=>.5,now:0})
  assert.equal(r.view().phase,'stealing')
  assert.match(r.catch(at(spot.x+40,spot.z),1),/kaugel/,'not from far away')
  assert.match(r.catch(at(spot.x,spot.z,{room:'shop-kolde'}),1),/kaugel/,'not from a room')
  assert.match(r.catch(at(spot.x,spot.z,{uid:undefined}),1),/Oota/)
  assert.equal(r.catch(at(spot.x+2,spot.z),1000),null)
  assert.deepEqual([r.view().phase,r.view().with,r.view().name],['caught',1,'Mari'])
  assert.match(r.catch(at(spot.x,spot.z,{id:2,uid:'uid-b'}),1001),/Keegi teine/)
  // Only the catcher's identity, only at a station.
  assert.match(r.handover(at(spot.x,spot.z),2000),/politseijaoskonna/)
  assert.match(r.handover(at(station[0],station[1],{id:2,uid:'uid-b'}),2000),/sinu/)
  const done=r.handover(at(station[0]+3,station[1],{id:7}),3000) // another tab of the same identity may hand over
  assert.deepEqual(done,{reward,station:'Kesklinna politseijaoskond',round:1})
  assert.equal(r.view().phase,'gone');assert.equal(r.view().back,3000+respawn(.5))
  // Once: a second hand-over finds nobody.
  assert.match(r.handover(at(station[0],station[1]),3001),/Sul pole/)
  assert.match(r.catch(at(spot.x,spot.z),3002),/pole praegu/)
  assert.equal(r.tick(3000+respawn(.5)-1),false)
  assert.equal(r.tick(3000+respawn(.5)),true)
  assert.deepEqual([r.view().phase,r.view().round],['stealing',2])
  assert.deepEqual([respawn(0),respawn(1),respawn(7),respawn(NaN)],[600000,900000,900000,600000])
})

test('a thief nobody hands over gets away: after 10 minutes or when the catcher leaves',()=>{
  const r=thiefRun({stations,now:0})
  r.catch(at(spot.x,spot.z),0)
  assert.equal(r.tick(escapeAfter-1,()=>true),false)
  assert.equal(r.tick(escapeAfter,()=>true),true)
  assert.deepEqual([r.view().phase,r.view().escaped,r.view().round],['stealing',true,2])
  r.catch(at(spot.x,spot.z,{id:9}),1)
  assert.equal(r.tick(2,id=>id!==9),true);assert.equal(r.view().phase,'stealing')
  assert.match(r.handover(at(station[0],station[1],{id:9}),3),/Sul pole/,'the one who got away pays nothing')
})

// The handler with a fake world: what goes to whom and what lands in the purse.
function world(){
  const sent=[],peers=new Map(),money=moneyStore(':memory:',{})
  const w={peers,money,thieves:thiefRun({stations,rand:()=>0,now:0}),testClock:false,
    send:(s,o)=>sent.push([s.n,o]),all:o=>{for(const s of peers.keys())sent.push([s.n,o])}}
  const join=(n,p)=>{const s={n,money:{tab:'tab-'+'abcdefgh'+n}};peers.set(s,p);money.open(p.uid,s.money.tab,0);return {s,p,c:{}}}
  return {w,sent,join}
}
const run=(k,w,m,now)=>handler.thief(m,{...k,now,w})

test('the server pays the reward into the purse once, and only at a station',()=>{
  const {w,sent,join}=world()
  const a=join(1,at(spot.x,spot.z,{id:1})),b=join(2,at(spot.x+1,spot.z,{id:2,uid:'uid-b',name:'Jüri'}))
  run(a,w,{thief:{handover:true}},1000)
  assert.match(sent.at(-1)[1].thief.error,/Sul pole/)
  run(a,w,{thief:{catch:true}},2000)
  assert.deepEqual(sent.slice(-2).map(([n,o])=>[n,o.thief.phase,o.thief.with]),[[1,'caught',1],[2,'caught',1]])
  run(b,w,{thief:{catch:true}},3000)
  assert.deepEqual(sent.at(-1)[0],2);assert.match(sent.at(-1)[1].thief.error,/Keegi teine/)
  // At the shop: no reward. The pace limit swallows a burst.
  run(a,w,{thief:{handover:true}},4000);assert.match(sent.at(-1)[1].thief.error,/politseijaoskonna/)
  const n=sent.length;run(a,w,{thief:{handover:true}},4100);assert.equal(sent.length,n)
  // The client's word about money counts for nothing: only the server's position and state.
  run(a,w,{thief:{handover:true,reward:99999}},5000);assert.match(sent.at(-1)[1].thief.error,/politseijaoskonna/)
  Object.assign(a.p,{x:station[0],z:station[1]})
  run(a,w,{thief:{handover:true}},6000)
  assert.equal(w.money.state('uid-a',6000).cash,start+reward)
  const money=sent.find(([n,o])=>n===1&&o.money)?.[1].money,done=sent.find(([n,o])=>n===1&&o.thief?.done)?.[1].thief
  assert.equal(money.cash,start+reward,'the purse hears of it')
  assert.deepEqual([done.phase,done.done.paid,done.done.station],['gone',reward,'Kesklinna politseijaoskond'])
  assert.equal(sent.findLast(([n])=>n===2)[1].thief.phase,'gone','the others see him gone')
  // Again, from the station: nothing more.
  run(a,w,{thief:{handover:true}},7000);assert.match(sent.at(-1)[1].thief.error,/Sul pole/)
  assert.equal(w.money.state('uid-a',7000).cash,start+reward)
  assert.equal(w.money.state('uid-b',7000).cash,start)
})

test('the reward goes through the purse earning caps',()=>{
  const m=moneyStore(':memory:',{MONEY_EARN_BURST:'200',MONEY_EARN_PER_HOUR:'0'})
  m.open('u','tab-aaaaaaaa',0)
  assert.equal(m.earn('u',reward,1).cash,start+reward)
  assert.equal(m.earn('u',reward,2),null,'the hour bucket is empty')
  assert.equal(m.earn('nobody',reward,3),null)
  for(const bad of [0,-5,1.5,NaN])assert.equal(m.earn('u',bad,4),null)
  const big=moneyStore(':memory:',{MONEY_CREDIT_MAX:'100'});big.open('u','tab-aaaaaaaa',0)
  assert.equal(big.earn('u',reward,1),null,'over a single credit cap');assert.equal(big.state('u',1).cash,start)
  m.close();big.close()
})

test('the track fades out within 40 m and the grab holds six times in ten',()=>{
  assert.equal(tuneLevel(0),tune.peak);assert.ok(tuneLevel(20)<tune.peak/2);assert.equal(tuneLevel(40),0);assert.equal(tuneLevel(NaN),0)
  assert.ok(tuneLevel(10)>tuneLevel(30))
  assert.equal(tune.url,'audio/b1521-poevaras.mp3')
  assert.deepEqual([grab(.59),grab(.6)],[true,false])
  assert.ok(reach.grab<reach.server&&reach.prompt<reach.station)
})
