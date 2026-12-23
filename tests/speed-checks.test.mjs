// B1695: speed checks: the radar cars, the steps of the fine, the traffic stop, the fixed cameras and the server's fine.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hasRadar,fineFor,judge,begin,next,STOP,followPace,FOLLOW,behind,ahead,passes,snapped,took,boxSpot,warnings,bearing,apart,CAMERA} from '../public/speed-checks-rules.js'
import {margin} from '../public/speeding-rules.js'
import {makeFines} from '../public/fines.js'
import {fineKeeper,STOP_GAP} from '../server/fines.mjs'
import {camerasAt,list,packCameras,source} from '../server/cameras.mjs'
import {moneyStore,start} from '../server/money.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

test('one police car in ten has a radar, by its id, the same everywhere',()=>{
  let cars=0,radars=0
  for(let i=-30;i<30;i++)for(let j=-30;j<30;j++)for(const seed of [5,13,21,29]){cars++;if(hasRadar([i*300,j*300,seed].join(',')))radars++}
  assert.ok(radars/cars>.09&&radars/cars<.11,radars+' of '+cars)
  assert.equal(hasRadar('300,-600,13'),hasRadar('300,-600,13'))
})

test('the fine goes by steps of the excess, and nothing up to 20 km/h over',()=>{
  assert.deepEqual([0,20,21,30,31,40,41,60,61,200].map(fineFor),[0,0,40,40,80,80,150,150,300,300])
  assert.deepEqual(judge(84.4,50),{over:34,fine:80})
  assert.equal(judge(50+margin,50),null)
  for(const bad of [[NaN,50],[90,null],[90,50.5],[90,0],[9999,50],['90',50]])assert.equal(judge(...bad),null,String(bad))
})

const run=(s,seconds,o,dt=.1)=>{for(let t=0;t<seconds;t+=dt){const how=next(s,dt,{speed:0,off:0,gap:20,there:false,...o});if(how)return how}return null}
test('a player who stops gets the officer and the fine; one who does not is chased',()=>{
  const s=begin()
  assert.equal(run(s,10,{speed:15}),null);assert.equal(s.phase,'follow')
  assert.equal(run(s,2,{}),null);assert.equal(s.phase,'halt')
  assert.equal(run(s,5,{gap:8}),null)
  assert.equal(run(s,1,{gap:8,there:true}),null);assert.equal(s.phase,'talk')
  assert.equal(run(s,STOP.talk+1,{there:true}),'fine')
  const f=begin();assert.equal(run(f,STOP.signal-1,{speed:20}),null);assert.equal(run(f,2,{speed:20}),'flee')
  const far=begin();assert.equal(run(far,STOP.early+1,{speed:40,gap:STOP.far+1}),'flee');assert.ok(far.t<STOP.signal)
})
test('driving off, running away and hiding are fleeing; a little rolling is not',()=>{
  const halted=()=>{const s=begin();run(s,1.5,{});assert.equal(s.phase,'halt');return s}
  const early=halted();assert.equal(run(early,1.5,{speed:8}),null);assert.equal(early.phase,'follow','still within the time of the signal')
  const late=halted();run(late,STOP.signal,{});assert.equal(run(late,1.5,{speed:8}),'flee')
  const talk=halted();run(talk,.5,{there:true});assert.equal(run(talk,1.5,{speed:8,there:true}),'flee')
  const roll=halted();assert.equal(run(roll,3,{speed:1}),null);assert.equal(roll.phase,'halt')
  assert.equal(next(halted(),.1,{speed:0,off:STOP.beside+1,gap:8}),'flee','on foot, away from the vehicle')
  assert.equal(next(halted(),.1,{speed:0,off:0,gap:8,inside:true}),'flee')
})
test('a stop never hangs: death, water, a game, a lost car or an officer who cannot come end it',()=>{
  for(const o of ['dead','water','game'])assert.equal(next(begin(),.1,{speed:9,off:0,gap:9,[o]:true}),'over',o)
  assert.equal(next(begin(),.1,{speed:9,off:0,gap:9,wanted:true}),'chase')
  assert.equal(next(begin(),.1,{speed:9,off:0,gap:0,lost:true}),'flee')
  assert.equal(next(begin(),.1,{speed:0,off:0,gap:0,lost:true}),'over')
  const s=begin();run(s,1.5,{});assert.equal(run(s,STOP.arrive+1,{gap:100}),'over')
})
test('the police car keeps up with the player and brakes for its spot',()=>{
  assert.ok(followPace(60,30,5)>30);assert.ok(followPace(60,30,0)<=FOLLOW.from)
  assert.ok(followPace(.5,0,10)<2);assert.equal(followPace(0,0,10),0);assert.ok(followPace(500,70,60)<=FOLLOW.top)
  const north={x:0,z:0,a:0}
  assert.deepEqual([behind(north,9).x,behind(north,9).z],[0,9]);assert.ok(behind(north,0,-1).x<0,'left')
  assert.equal(ahead(north,0,-5),true);assert.equal(ahead(north,0,5),false)
})

const cam=(...heads)=>({i:4,x:3,z:0,reach:8,heads})
test('a camera takes those who pass it, in its direction only',()=>{
  // Northwards along x=0: over the line CAMERA.lead m before the box.
  const north=(c,from=10,to=5)=>passes(c,0,from,0,to)
  assert.equal(north(cam()),true);assert.equal(north(cam(0)),true);assert.equal(north(cam(350)),true)
  assert.equal(north(cam(180)),false,'the other way');assert.equal(north(cam(180,10)),true,'both')
  assert.equal(north(cam(0),30,20),false,'not there yet');assert.equal(north(cam(0),5,0),false,'past the line')
  assert.equal(passes(cam(0),-20,10,-20,5),false,'on another street')
  assert.equal(passes(cam(180),0,-10,0,-5),true);assert.equal(passes(cam(0),0,0,0,0),false)
})
test('one picture a passing',()=>{
  const cams=[cam(),{...cam(),i:5,z:-28}],taken=new Map()
  const c=snapped(cams,0,10,0,5,taken,100);assert.equal(c.i,4);took(taken,4,100)
  assert.equal(snapped(cams,0,-18,0,-23,taken,101),null,'the box of the other way beside it')
  assert.equal(snapped(cams,0,10,0,5,taken,110),null);assert.equal(snapped(cams,0,10,0,5,taken,121).i,4)
})
const street={width:7,line:[[0,300],[0,-300]]} // north
test('the box stands by the road, facing the traffic it measures',()=>{
  const q=boxSpot([0,0,0,50,0],[street])
  assert.ok(q.x>3.5&&q.x<6,'on the right '+q.x);assert.ok(Math.cos(q.a)>.99,'its face to the south');assert.equal(q.both,false)
  assert.ok(boxSpot([0,0,0,50,180],[street]).x<-3.5)
  const kept=boxSpot([0,6,0,50,0],[street]);assert.deepEqual([kept.x,kept.z],[6,0]);assert.ok(kept.reach>=9)
  assert.equal(boxSpot([0,0,0,50],[street]).both,true)
  assert.equal(boxSpot([0,60,0,50],[street]),null)
  // Of a dual carriageway the half that goes its way.
  const south={width:7,oneway:1,line:[[-14,-300],[-14,300]]}
  const half=boxSpot([0,-7,0,90,180],[{...street,oneway:1},south])
  assert.equal(half.x,-7,'kept on the island');assert.ok(Math.cos(half.a)<-.99,'its face to the north');assert.equal(half.both,false)
})
test('the warning sign stands before it, for its traffic',()=>{
  const one=warnings([[0,5,0,50,0]],[street])
  assert.equal(one.length,1);assert.equal(one[0].dir,1);assert.ok(Math.abs(one[0].s-(300-CAMERA.ahead))<1)
  assert.deepEqual(warnings([[0,5,0,50]],[street]).map(w=>w.dir).sort(),[-1,1])
  assert.equal(warnings([[0,5,0,50,180]],[{...street,oneway:1}]).length,0)
})

test('the file: Estonia\'s cameras, by tile, with their source',()=>{
  assert.match(source,/OpenStreetMap contributors, ODbL/)
  assert.ok(list.length>60&&list.length<200,list.length+'')
  for(const [x,z,kmh,...heads] of list){
    assert.ok(Number.isFinite(x)&&Number.isFinite(z)&&(kmh===0||kmh>=30&&kmh<=120))
    assert.ok(heads.length<=2&&heads.every(h=>h>=0&&h<=360))
  }
  const [x,z]=list[0],i=Math.round(x/300),j=Math.round(z/300)
  assert.deepEqual(camerasAt(i,j).find(c=>c[0]===0),[0,...list[0]])
  assert.equal(camerasAt(0,0,-150).length,0)
})
test('packing: the direction from a relation, a relation without its device, and a direction tag',()=>{
  const n=(id,lat,lon,tags={})=>({type:'node',id,lat,lon,tags:{highway:'speed_camera',...tags}}),m=(role,ref,lat,lon)=>({type:'node',role,ref,lat,lon})
  const els=[n(1,59,25,{maxspeed:'70'}),n(2,59.1,25),n(3,59.2,25,{direction:'90'}),n(4,59.3,25),
    {type:'relation',members:[m('from',9,58.99,25),m('device',1,59,25)]},{type:'relation',members:[m('from',8,59.11,25),m('to',7,59.1001,25)]}]
  const by=Object.fromEntries(packCameras(els).map(c=>[c[1],c.slice(2)]).sort((a,b)=>b[0]-a[0]).map(([,v],k)=>[k+1,v]))
  assert.equal(by[1][0],70);assert.ok(apart(by[1][1],0)<2);assert.ok(apart(by[2][1],180)<2)
  assert.deepEqual(by[3],[0,270],'the camera looks east, at traffic that goes west');assert.deepEqual(by[4],[0])
  assert.equal(bearing(1,0),90)
})

function rig(){
  const money=moneyStore(':memory:',{},true),keeper=fineKeeper({money,cams:[[100,0,50],[130,0,50],[5000,0,90]]})
  const at=(uid,cash=start)=>{
    const p={room:'city',x:100,y:0,z:0};Object.defineProperty(p,'uid',{value:uid})
    if(uid){money.open(uid,'tab-'+uid.padEnd(8,'x'),0);if(cash!==start)money.change(uid,'tab-'+uid.padEnd(8,'x'),1,cash-start,0)}
    return p
  }
  return {money,keeper,at}
}
test('the server sizes the fine, takes it from the asker\'s own purse and logs it',()=>{
  const {money,keeper,at}=rig(),a=at('ua'),b=at('ub',25)
  const r=keeper.ask(a,{seq:1,kind:'stop',kmh:84,limit:50,fine:1,uid:'ub',took:-500},1000)
  assert.deepEqual(r.reply,{ack:1,ok:true,kind:'stop',took:80,over:34,fine:80})
  assert.equal(r.state.cash,start-80);assert.equal(money.state('ub',1000).cash,25)
  assert.deepEqual(keeper.ask(a,{seq:1,kind:'stop',kmh:84,limit:50},1100),{reply:r.reply},'a resend')
  assert.equal(money.state('ua',1100).cash,start-80)
  assert.equal(keeper.ask(b,{seq:1,kind:'camera',cam:0,kmh:200,limit:50},1000).reply.took,25,'all there is, never below 0')
  assert.equal(money.state('ub',1000).cash,0)
  assert.deepEqual(money.log('ua').filter(r=>r.d<0).map(r=>[r.why,r.d]),[['speeding',-80]]);assert.equal(money.log('ub')[0].why,'speed-camera')
  assert.equal(keeper.ask(at(''),{seq:1,kind:'stop',kmh:84,limit:50},1),null,'no identity')
  money.close()
})
test('the server refuses what cannot be: too slow, elsewhere, too soon, in peaceful mode',()=>{
  const {money,keeper,at}=rig(),p=at('ua');let seq=0,now=1e6
  const ask=o=>keeper.ask(p,{seq:++seq,kind:'camera',cam:0,kmh:90,limit:50,...o},now).reply
  for(const o of [{kmh:70},{kmh:-90},{kmh:'x'},{limit:0},{kind:'toString'},{kind:'gift'}])assert.equal(ask(o).why,'bad',JSON.stringify(o))
  for(const cam of [2,99,-1,null,'0'])assert.equal(ask({cam}).why,'place',String(cam))
  p.chill=true;assert.equal(ask({}).why,'calm');p.chill=false
  p.room='arena';assert.equal(ask({}).why,'room');p.room='city'
  assert.equal(ask({}).ok,true)
  now+=1000;assert.equal(ask({cam:1}).why,'pace','two boxes side by side')
  now+=6000;assert.equal(ask({}).why,'pace','the same camera');assert.equal(ask({cam:1}).ok,true)
  now+=CAMERA.again*1000;assert.equal(ask({}).ok,true)
  assert.equal(ask({kind:'stop'}).ok,true);assert.equal(ask({kind:'stop'}).why,'pace');now+=STOP_GAP*1000;assert.equal(ask({kind:'stop'}).ok,true)
  // Another connection of the same identity has the same times.
  assert.equal(keeper.ask(at('ua'),{seq:1,kind:'stop',kmh:90,limit:50},now+1).reply.why,'pace')
  assert.equal(money.state('ua',now).cash,Math.max(0,start-5*80));assert.equal(keeper.counts.camera,3)
  money.close()
})

test('the page asks the server, and pays from its own purse only without one',()=>{
  const sent=[],got=[];let online=true
  const f=makeFines({wait:()=>{}});f.bind({send:o=>sent.push(o),online:()=>online,local:n=>Math.min(n,30)})
  assert.equal(f.pay('stop',60,50,null,()=>{}),false)
  assert.equal(f.pay('camera',84.2,50,7,r=>got.push(r)),true)
  assert.deepEqual(sent,[{fine:{seq:1,kind:'camera',kmh:84,limit:50,cam:7}}])
  f.receive({ack:9,ok:true});f.receive({ack:1,ok:true,took:80,fine:80,over:34});f.receive({ack:1,ok:true,took:80,fine:80,over:34})
  assert.deepEqual(got,[{took:80,fine:80,over:34}])
  online=false;f.pay('stop',84,50,null,r=>got.push(r));assert.deepEqual(got[1],{over:34,fine:80,took:30});assert.equal(sent.length,1)
})
test('wired: the message has its place on the server, only radar cars and cameras mind speeding',()=>{
  const srv=read('server.mjs'),sp=read('public/speeding.js')
  assert.match(srv,/'arrest','fine','gear'/);assert.match(srv,/\.\.\.fineField/);assert.match(srv,/fines:fineKeeper\(\{money\}\)/)
  assert.match(sp,/if\(!c\.radar/);assert.ok(!/watchers|w\.wanted=/.test(sp))
  assert.match(read('server/geo.mjs'),/tile\.cameras=cameras/)
})
