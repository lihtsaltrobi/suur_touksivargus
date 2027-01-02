// B1543: steadier traffic on the main roads all day, room for their cars and walkers on a busy tile, the far cars in
// one draw, and the city buses' doors at the stops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {density,day,rush,extra,daytime,steady,need,rushCars,STRETCH,allot,extras,caps,room,extraFor,capFor,roomFor,gate} from '../public/jams-rules.js'
import {types,stands,simple,farFor,far,slack,share} from '../public/far-cars-rules.js'
import {lines,trip,start,running,timetable,doorsOpen,DOORS,fleet,fleetFor,wait} from '../public/transit.js'

const h=(hh,mm=0)=>hh*60+mm
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const cars=(cls,minutes,weekend=false,n=2000)=>{
  let out=0
  for(let s=0;s<n;s++)for(let k=0;k<=rushCars(cls);k++)if(need(s,k)<density(minutes,cls,weekend))out++
  return out/n
}

test('main and arterial roads carry steady traffic by day, the rush busier still, the night as quiet as before',()=>{
  // From the same day curve: a side street is exactly as it was, and the extra is gone at night.
  for(let m=0;m<1440;m+=15)assert.equal(density(m,'street'),day(m)+rush(m)*extra.street)
  for(const hh of [0,1,2,3,4,5,23])assert.equal(daytime(h(hh)),0,'night '+hh)
  assert.equal(daytime(h(13)),1)
  const noon=cars('main',h(13)),eve=cars('main',h(17,30)),night=cars('main',h(2)),art=cars('arterial',h(13))
  assert.ok(noon>1.7&&noon<2.1,'noon main '+noon)
  assert.ok(eve>noon*2.5,'rush '+eve+' noon '+noon)
  assert.ok(night<.25,'night '+night)
  assert.ok(art>1.3&&art<noon,'arterial '+art)
  assert.ok(cars('street',h(13))<1)
  // A weekend noon has its steady traffic too, its rush stays small.
  assert.ok(cars('main',h(13),true)>1.7&&cars('main',h(17,30),true)<eve*.6)
  assert.ok(steady.main>steady.arterial&&steady.arterial>0&&!steady.street)
})

test('tier caps: the better tiers a little more, never fewer on a better one, the slowest as before',()=>{
  for(const list of [extras,caps,room])for(let i=1;i<list.length;i++)assert.ok(list[i]<=list[i-1],list.join())
  assert.equal(extraFor(4),10);assert.equal(capFor(4),60);assert.equal(roomFor(4),0)
  assert.equal(capFor(9),60);assert.equal(capFor(-1),caps[0])
  // The cap holds whatever the density: no more than capFor are let out.
  const ratios=Array.from({length:600},(_,i)=>need(i,i%6)/density(h(17,30),'main'))
  for(let level=0;level<5;level++){const s=gate(ratios,capFor(level));assert.ok(ratios.filter(r=>r<s).length<=capFor(level))}
  for(let i=1;i<fleet.length;i++)assert.ok(fleet[i]<=fleet[i-1])
  assert.equal(fleetFor(2),8)
})

test('a main road keeps its cars and its walker past a busy tile, within roomFor, the same on every tier (B1921)',()=>{
  const s=src('road-art.js')
  assert.match(s,/roomy=!open&&!parnu&&width>=5&&cls!=='street'&&begun\(\)<tileBusy\(\.\.\.mid,today\.season\)\+roomFor\(0\)/)
  assert.match(s,/open\|\|roomy\?carsOn\(way\.noise,index\)/)
  assert.match(s,/open\|\|roomy\?needs\.slice\(0,1\)/)
  // A main road cut into 1–2 m pieces still starts its traffic every STRETCH m (it had none on such a curve).
  assert.match(s,/const due=len>18\|\|(bent>=STRETCH\*1\.5\|\|)?cls!=='street'&&width>=5&&run>=STRETCH/)
  assert.match(s,/if\(!due\|\|!ownSpot\(t,p,q,len,len\/2\)\)\{t\.jams\?\?=0;continue\}/) // B2302: elsewhere nothing starts
  const pieces=Array(300).fill(1.5)
  let run=0,due=0
  for(const len of pieces){run+=len;if(len>18||run>=STRETCH){due++;run=0}}
  assert.equal(due,Math.floor(300*1.5/STRETCH))
})

test('a tile shares its rush hour cars out along all its main and arterial roads, within its budget',()=>{
  // Three roads listed one after the other: a main road of 600 m, an arterial one of 300 m and a main one of 300 m.
  const roads=[['main',600],['arterial',300],['main',300]],total=roads.reduce((a,[c,m])=>a+m*rushCars(c),0)
  for(const budget of extras){
    const owed={},by=[0,0,0];let all=0
    roads.forEach(([cls,m],i)=>{for(let d=0;d<m;d+=STRETCH){const n=allot(owed,budget,STRETCH,cls,total);assert.ok(n>=0&&n<=rushCars(cls));by[i]+=n;all+=n}})
    assert.ok(all<=budget&&all>=budget-2,budget+' '+all)
    // Every road gets its part (before, the first one listed took the whole budget), a main metre more than an arterial one.
    assert.ok(by.every(n=>n>0),by.join())
    assert.ok(by[2]>by[1])
  }
  // The same for every player of the same tier, whatever else happens: a pure share of the tile's own roads.
  const a={},b={};assert.deepEqual([1,2,3].map(()=>allot(a,40,30,'main',3000)),[1,2,3].map(()=>allot(b,40,30,'main',3000)))
  assert.equal(allot({},40,30,'street',3000),0);assert.equal(allot({},0,30,'main',3000),0);assert.equal(allot({},40,30,'main',0),0)
  assert.match(src('road-art.js'),/Math\.min\(allot\(owed,rushFor\(0\),piece,cls,weighed\)/)
})

test('far cars: stand-ins past the tier distance, cross-fading for a moment, only for ordinary cars',()=>{
  for(let i=1;i<far.length;i++)assert.ok(far[i]<far[i-1])
  const d=farFor(0)
  assert.equal(simple(d+slack+1,false,0),true);assert.equal(simple(d+slack-1,false,0),false)
  assert.equal(simple(d-slack+1,true,0),true);assert.equal(simple(d-slack-1,true,0),false)
  assert.ok(stands({type:'Car'})&&stands({type:'SUV'})&&stands({type:'Van'}))
  // B1820: a patrol or MUPO car on its round has a stand-in too, in a chase it is drawn itself.
  assert.ok(stands({type:'Car',police:true})&&stands({type:'Car',mupo:true}))
  for(const c of [{type:'Car',police:true,pursuit:true},{type:'Car',mupo:true,crash:{}},{type:'Car',taxi:true},{type:'Dozer'},{type:'Car',crash:{}},{type:'Car',pursuit:true},{type:'Car',stolen:true}])
    assert.equal(stands(c),false,JSON.stringify(c))
  // B1773: the car alone inside the switch, the stand-in alone past it, both only just after it has passed it.
  const q={};assert.equal(share(q,d-15,0,true,0),0);const f=share(q,d+15,9,false,0);assert.ok(f>0&&f<1);assert.equal(share(q,d+15,10,false,0),1);assert.equal(share(q,d,11,false,0),1)
  // Wired into the picture: unseen.js puts each such car in the stand-ins and leaves out its own model.
  assert.match(src('unseen.js'),/for\(const c of t\.cars\)\{.*distantCar\(c\)\}/)
})

test('bus doors open a moment after it stops and close a moment before it leaves, the same for every player',()=>{
  const [r]=lines([[1,'7','Test',[0,0,0,-400],[0,150,300]]]),t0=start(r,0)
  const {arrive}=timetable(r)
  let opened=0,closedAt=null
  for(let t=t0;t<t0+timetable(r).gone;t+=.1){
    const s=trip(r,t-t0),open=doorsOpen(r,s)
    if(open){opened++;assert.equal(s.state,'wait')}
    if(s&&s.state==='drive')assert.equal(open,false)
    if(s&&s.state==='wait'){
      const since=wait(r,s.next-1)-s.wait
      if(since<DOORS-1e-9||s.wait<DOORS-1e-9)assert.equal(open,false)
      if(since>DOORS+.01&&s.wait>DOORS+.01)assert.equal(open,true)
    }
    // Two browsers that agree on the clock agree on the doors.
    assert.equal(doorsOpen(r,trip(r,t-t0)),open)
  }
  assert.ok(opened>0)
  assert.equal(doorsOpen(r,null),false);assert.equal(doorsOpen(r,{state:'end',next:3,wait:0}),false)
  // A departure numbered from the shared clock is the same vehicle on every client.
  assert.deepEqual(running(r,t0+arrive[1]+3),running(r,t0+arrive[1]+3))
  // The fleet opens the body itself while it stands (B1815, tests/doorway.test.mjs).
  const b=src('buses.js')
  assert.match(b,/userData\.doors=doorsOn\(/)
  assert.match(b,/doorsOpen\(v\.r,v\)/)
  assert.match(b,/slice\(0,fleetFor\(G\.quality\)\)/)
})
