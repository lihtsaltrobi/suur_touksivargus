// B1921: players near each other see the same traffic: who leads a car, when its row is due, how a copy gets there, the
// message on the wire and what the server lets through.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {between,phaseAt,claim,leads,yields,due,slackFor,approach,close,pack,unpack,clean,hears,allow,
  WHEEL,EDGE,AGAIN,KEEP,MOST,BURST,RATE,BEAT,REACH,LEAD,HID,LEFT,EASE,PATIENCE,CREEP} from '../public/shared-cars-rules.js'
import {network,edgeBetween,drive,sampler} from '../public/traffic.js'
import {beside} from '../public/view-clock-rules.js'
import {gate,ALIKE,capFor,NEAR} from '../public/jams-rules.js'
import {cars} from '../server/msg/cars.mjs'

test('the way along a round route is the shorter one, and a row foretells where a rolling car will be',()=>{
  assert.equal(between(98,3,100),5);assert.equal(between(3,98,100),-5)
  assert.equal(phaseAt({t:10,u:95,v:7},20,100),5)
  assert.equal(phaseAt({t:10,u:95,v:0},20,100),95)
  assert.equal(phaseAt({t:10,u:20,v:3.5},14,100),22)
  assert.equal(phaseAt({t:10,u:20,v:7},9,100),20,'never before its own moment')
})

test('one leader for each car, the same on every page: the nearest, a driver before a walker, and it does not flutter',()=>{
  const a={x:0,z:0},b={x:30,z:0}
  // Every page reckons with the same places, so exactly one of them takes a car nobody leads yet.
  for(let x=-60;x<=90;x+=5){
    const ca=claim(a,x,0),cb=claim(b,x,0)
    const one=leads(1,ca,null,[{id:2,claim:cb}]),two=leads(2,cb,null,[{id:1,claim:ca}])
    assert.notEqual(one,two,'at '+x)
  }
  assert.equal(claim({x:50,z:0,ride:'Car'},0,0),50-WHEEL)
  // Handed over only for a clear gain; at that point the one before gives it up too.
  let boss=1;const seen=[]
  for(let x=0;x<=60;x+=1){
    const ca=claim(a,x,0),cb=claim(b,x,0)
    const one=leads(1,ca,{by:boss,claim:boss===1?ca:cb},[{id:2,claim:cb}]),two=leads(2,cb,{by:boss,claim:boss===1?ca:cb},[{id:1,claim:ca}])
    assert.ok(one||two||boss===1);if(two&&boss===1){boss=2;seen.push(x)}
  }
  assert.deepEqual(seen,[26],'past the middle by half of '+EDGE)
  for(let x=60;x>=6;x--){const ca=claim(a,x,0),cb=claim(b,x,0);assert.ok(!leads(1,ca,{by:2,claim:cb},[]),'still the second at '+x)}
  // Another page's word: taken by one that does not lead, else only from a nearer player.
  assert.ok(yields(1,50,2,80,false));assert.ok(!yields(1,50,2,80,true));assert.ok(yields(1,50,2,20,true));assert.ok(yields(2,50,1,50,true));assert.ok(!yields(1,50,2,50,true))
})

test('a car that rolls freely costs a row every few seconds, one that brakes a few more, further off fewer',()=>{
  const run=(speed,d)=>{
    let u=0,last=null,n=0,worst=0
    for(let k=0;k<200;k++){
      const t=k/10,v=speed(t);u+=v/7/10
      const now={t,u:u%90,l:0,v,f:0}
      if(due(last,now,90,7,d)){last=now;n++}
      else worst=Math.max(worst,Math.abs(between(phaseAt(last,t,90),now.u,90))*7)
    }
    return {n,worst}
  }
  const free=run(()=>7,20),stop=t=>t<5?7:t<8?7-(t-5)*7/3:t<12?0:Math.min(7,(t-12)*2)
  assert.ok(free.n<=20/AGAIN+1,free.n)
  const near=run(stop,20),far=run(stop,200)
  assert.ok(near.n>free.n&&near.n<50,near.n);assert.ok(far.n<near.n)
  assert.ok(near.worst<=slackFor(20)&&far.worst<=slackFor(200))
  const row={t:0,u:5,l:0,v:0,f:0}
  assert.ok(due(null,row,90,7,20));assert.ok(!due(row,{...row,t:1},90,7,20))
  assert.ok(due(row,{...row,t:1,l:.5},90,7,20));assert.ok(due(row,{...row,t:1,f:LEFT},90,7,20));assert.ok(due({...row,v:3},{...row,t:.05},90,7,20),'it has stopped')
  assert.ok(!due({...row,f:HID},{...row,u:50,t:1,f:HID},90,7,20),'one off the road is only named again now and then')
  assert.ok(KEEP>2*AGAIN,'one lost row does not let go of a car')
})

test('a copy eases in from near by, jumps only where nobody sees it, and beside the driver at once',()=>{
  assert.equal(approach(5),'ease');assert.equal(approach(-EASE),'ease')
  assert.equal(approach(200),'wait');assert.equal(approach(200,{unseen:true}),'jump')
  assert.equal(approach(200,{since:PATIENCE+1,near:60}),'jump');assert.equal(approach(200,{since:PATIENCE+1,near:10}),'wait','never beside a player')
  assert.equal(approach(200,{aboard:true}),'jump');assert.equal(approach(2,{aboard:true}),'ease')
  // Easing never drives a car backwards or absurdly fast, and gets there.
  for(const v of [0,3,7])for(const off of [-25,-1,1,25]){
    let left=off
    for(let k=0;k<60*12;k++){const d=close(left,v,1/60);assert.ok(d>=-(v+CREEP)/60-1e-9&&d<=9/60+1e-9);left-=d}
    if(off>-3||v)assert.ok(Math.abs(left)<.05,`${v} ${off} ${left}`)
  }
})

test('a row survives the wire within centimetres, about 20 bytes each',()=>{
  const rows=Array.from({length:40},(_,k)=>({id:[k%3*300-300,1500,k].join(','),u:k*2.345,l:-1.4,v:6.3,f:k%8}))
  const m=pack(1e12+5,rows),back=unpack(JSON.parse(JSON.stringify(m)))
  assert.equal(back.length,40)
  for(const r of back){const o=rows.find(q=>q.id===r.id);assert.ok(Math.abs(r.u-o.u)<.0051&&Math.abs(r.l-o.l)<.0051&&Math.abs(r.v-o.v)<.051&&r.f===o.f&&r.t===(1e12+5)/1000)}
  assert.ok(JSON.stringify(m).length/40<22)
  assert.deepEqual(clean(m,0,1500,1e12),m)
})

test('the server lets through only such a message, made anew, from streets near the sender',()=>{
  const now=1e12,ok={t:now,g:[[1,2,[7,1200,-140,65,0]]]}
  assert.deepEqual(clean({...ok,event:1,change:{x:1}},300,600,now),ok,'nothing else goes along')
  const bad=[null,5,'x',[],{},{t:now},{...ok,t:now-20000},{...ok,t:NaN},{...ok,g:[]},{...ok,g:[[1,2]]},{...ok,g:[[1,2,[7,1200,-140,65]]]},{...ok,g:[[1.5,2,[7,1200,0,65,0]]]},
    {...ok,g:[[1,2,[-1,1200,0,65,0]]]},{...ok,g:[[1,2,[7,-5,0,65,0]]]},{...ok,g:[[1,2,[7,1200,5000,65,0]]]},{...ok,g:[[1,2,[7,1200,0,900,0]]]},{...ok,g:[[1,2,[7,1200,0,65,8]]]},
    {...ok,g:[[1,2,['7',1200,0,65,0]]]},{...ok,g:[[1,2,[{},1200,0,65,0]]]},{...ok,g:Array(41).fill([1,2,[7,1200,0,65,0]])},{...ok,g:[[1,2,Array((MOST+1)*5).fill(0)]]}]
  for(const m of bad)assert.equal(clean(m,300,600,now),null,JSON.stringify(m)?.slice(0,80))
  assert.equal(clean(ok,300,60000,now),null,'far from there')
  const s={};let n=0
  for(let k=0;k<400;k++)if(allow(s,k*10))n++
  assert.ok(n<=BURST+4*RATE+1&&n>=4*RATE,n);assert.ok(1000/BEAT<RATE)
})

test('the relay reaches those in the car and near by, nobody else, and never from a passenger',()=>{
  const sent=[],peers=new Map(),add=(id,o)=>{const s={id};peers.set(s,{id,room:'city',x:0,z:0,...o});return s}
  const me=add(1,{ride:'Car'}),mate=add(2,{seat:{with:1,at:1},x:5000}),near=add(3,{x:200});add(4,{x:LEAD+REACH+1});add(5,{room:'poker'})
  const w={peers,some:(to,obj)=>sent.push([to.map(s=>s.id),obj])},now=1e12,m={cars:{t:now,g:[[0,0,[7,1200,0,65,0]]],by:9,change:{}}}
  const run=(s,c={})=>cars.cars(m,{s,p:peers.get(s),now,c,w})
  run(me)
  assert.deepEqual(sent,[[[2,3],{cars:{by:1,t:now,g:m.cars.g}}]])
  run(mate);assert.equal(sent.length,1,'a passenger leads no car')
  peers.get(near).room='race';run(near);assert.equal(sent.length,1)
  const c={};for(let k=0;k<200;k++)run(me,c);assert.equal(sent.length,1+BURST)
  assert.ok(hears({room:'city',x:0,z:0,id:1},{room:'city',x:9e4,z:0,seat:{with:1}}))
  const src=readFileSync(new URL('../server/msg/cars.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/w\.room\(|values|money|Object\.assign\(p/)
})

test('a route tells where on it a car is, and may be looked along without moving the car',()=>{
  const ring=sampler([[0,0],[70,0],[70,70],[0,70],[0,0]],7),q=ring.at(1012)
  assert.ok(Math.abs(ring.phase-1012%40)<1e-9);const ahead=ring.peek(5);assert.ok(Math.abs(ahead.x-35)<1e-9);assert.ok(Math.abs(ring.phase-1012%40)<1e-9);assert.deepEqual(ring.at(1012),q)
  const line=[[0,0],[70,0]],nodes=network([{line,width:7,oneway:true}]),trip=drive(nodes,edgeBetween(nodes,...line),line[0],0,()=>true,320,7)
  trip.at(9.9,()=>true);const end=trip.at(14,()=>true)
  assert.ok(end.stopped);assert.ok(Math.abs(trip.phase-10)<.001,'held at the open end the route stands, whatever the clock')
  assert.ok(trip.peek(12).gone);assert.ok(Math.abs(trip.peek(17).x-7)<1e-6);assert.ok(trip.at(14.1,()=>true).stopped)
})

test('a passenger\'s town slides to the moment the car is drawn at, never by a jump',()=>{
  let v=0;for(let k=0;k<60;k++){const n=beside(v,.2,1/60);assert.ok(Math.abs(n-v)<=.2/60+1e-9);v=n}
  assert.ok(Math.abs(v-.2)<1e-9);assert.equal(beside(.01,0,.05),0)
})

test('the same cars start on every graphics tier, and close by the cap leaves none out',()=>{
  const s=readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8'),j=readFileSync(new URL('../public/jams.js',import.meta.url),'utf8')
  assert.doesNotMatch(s,/rushFor\(G\.quality\)|roomFor\(G\.quality\)/)
  assert.equal((s.match(/extraFor\(G\.quality\)/g)||[]).length,1,'only to leave out one of the crowd, counted all the same')
  assert.match(s,/extraFor\(G\.quality\)&&!officer\)\{index\+\+;left\+\+;continue\}/)
  assert.match(j,/<ALIKE\?1:scale/);assert.ok(ALIKE<NEAR)
  assert.ok(gate(Array(300).fill(.5),capFor(4))<1)
})

test('two pages that both lead a car, each with its own copy close by, agree on one of them',()=>{
  // Copies 120 m apart: judged each at its own copy, both players would be the nearest and neither would ever yield.
  const a={x:0,z:0,ride:'Car'},b={x:140,z:0,ride:'Car'}
  for(const [xa,xb] of [[10,135],[30,130],[10,130]]){
    const ca=claim(a,xa,0),cb=claim(b,xb,0)
    assert.equal(yields(1,ca,2,cb,true)+yields(2,cb,1,ca,true),1)
  }
  const s=readFileSync(new URL('../public/shared-cars.js',import.meta.url),'utf8')
  assert.match(s,/yields\(net\.id,claim\(p,s\.x,s\.z\),m\.by,claim\(q,o\.x,o\.z\),true\)/)
})
