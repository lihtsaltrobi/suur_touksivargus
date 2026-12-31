// B1997: knocked-over things and parked scooters tumble, bounce, push each other and come to rest lying; every page plays the
// same way (public/topple-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {body,strike,settle,forms,rideForm,yawed,rise,outline,sample,pose,encode,decode,shorten,validWay,validFell,endOf,atRest,limits,size} from '../public/topple-rules.js'
import {tumbles} from '../public/topple-steps.js'
import {inside,solid} from '../public/shapes.js'
import {normalAt} from '../public/crash.js'
import {fromWasm} from '../public/phys.js'
import {readFileSync} from 'node:fs'
import {validState} from '../server/state.mjs'
import {rideKeeper} from '../server/rides.mjs'

// B2327: topple-core.test.mjs runs all of it again with the compiled physics.
const phys=import.meta.url.endsWith('?core')?await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url))):null
const flat=()=>0,env=(height=flat,walls=[])=>({height,walls,inside,normalAt,phys})
const slab=(w,h,d)=>({com:h/2,half:[w/2,h/2,d/2],points:outline([-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].flatMap(z=>[x*w/2,y*h/2,z*d/2]))),[0,0,0])})
const kinds={...forms,sign:slab(.5,2.6,.08),lamp:slab(.4,5.4,.4),bench:slab(.5,.8,1.8),Bolt:rideForm('Bolt'),Bike:rideForm('Bike'),Moto:rideForm('Moto')}
const kgOf={Bolt:20,Bike:15,Moto:215}
const make=(kind,o={})=>body({kind,kg:kgOf[kind],form:kinds[kind],at:[0,kinds[kind].com,0],...o})
// As things.js does it: slowly it is pushed over high up, fast it is met by a bumper.
const hit=(b,angle,v,luck)=>{const tall=b.p[1]*2;return strike(b,angle,v,v<5?Math.min(1.1,tall*.8):Math.min(.5,tall*.5),0,luck)}
const slope=k=>x=>k*x
// How high the lowest point is over the ground, and how many are within 5 cm of it.
function lies(b,height){
  let low=Infinity,on=0;const e=b.way.rows.at(-1),q=e.slice(4,8),m=(v)=>{const [x,y,z,w]=q,[a,c,d]=v,tx=2*(y*d-z*c),ty=2*(z*a-x*d),tz=2*(x*c-y*a);return [a+w*tx+y*tz-z*ty,c+w*ty+z*tx-x*tz,d+w*tz+x*ty-y*tx]}
  for(const p of b.points){const [x,y,z]=m(p),h=e[2]+y-height(e[1]+x,e[3]+z);low=Math.min(low,h);if(h<.05)on++}
  return {low,on}
}

test('every kind, slow and fast, on the flat and on a steep street, comes to rest lying on the ground',()=>{
  let bad=0,n=0
  for(const kind of Object.keys(kinds))for(const v of [1.5,4.5,9,14,25])for(let i=0;i<12;i++){
    const h=slope(i%3*.09),b=make(kind,{at:[0,kinds[kind].com,0],q:yawed(i)});hit(b,i*.7,v,(i*.37)%1)
    const r=settle([b],env(h)),l=lies(b,h),far=Math.hypot(b.p[0],b.p[2]),what=kind+' '+v+' m/s '+i
    assert.equal(r.moved.length,1);assert.ok(Math.abs(l.low)<.05,what+' is '+l.low+' over the ground')
    assert.ok(far<limits.reach+2,what+' went '+far);assert.ok(b.way.end<=limits.long+.02&&b.way.rows.length<=limits.keys,what)
    n++;if(l.on<3)bad++
  }
  assert.ok(bad<n*.04,bad+' of '+n+' stand on an edge') // a rare one leans, as in life
})
test('the harder the blow, the farther; a bin at town speed is thrown out of the way, a kicked one falls over',()=>{
  const far=(kind,v)=>{let s=0;for(let i=0;i<10;i++){const b=make(kind);hit(b,0,v,i/10);settle([b],env());assert.ok(b.p[2]<0,'ahead of the car');s-=b.p[2]/10}return s}
  for(const kind of ['bin','cone','crate','bench','Bolt']){const a=far(kind,4),b=far(kind,9),c=far(kind,14);assert.ok(a<b&&b<c&&c<limits.reach,kind+' '+[a,b,c])}
  assert.ok(far('bin',14)>6)
  for(let i=0;i<10;i++){const b=make('bin');hit(b,i,4.5,i/10);settle([b],env());assert.ok(b.p[1]<.36,'it lies: '+b.p[1])}
})
test('off a wall it bounces: never through it, and back a little, a tin bin more than a box of card',()=>{
  const wall=[solid(0,-4,30,.4,6)],back={}
  for(const kind of ['cone','box','bin','sign','bench','Bolt'])for(const v of [6,14,25])for(let i=0;i<8;i++){
    const b=make(kind,{q:yawed(i)});hit(b,(i-4)*.12,v,i/8);settle([b],env(flat,wall))
    for(const r of b.way.rows)assert.ok(r[3]>-4,kind+' '+v+' went through: '+r[3])
    back[kind]=(back[kind]||0)+b.p[2]
  }
  assert.ok(back.bin>back.box,JSON.stringify(back))
})
test('a lamp post is no way through either, and a house of lines holds as a box does',()=>{
  let past=0;for(let i=0;i<20;i++){const b=make('bin');hit(b,0,10,i/20);settle([b],env(flat,[solid(0,-3,.24,.24,5)]));if(b.p[2]<-3&&Math.abs(b.p[0])<.2)past++}
  assert.equal(past,0)
  const house={line:[[-10,-4],[10,-4],[10,-12],[-10,-12],[-10,-4]],minX:-10,maxX:10,minZ:-12,maxZ:-4,h:9}
  for(let i=0;i<10;i++){const b=make('chair');hit(b,0,16,i/10);settle([b],env(flat,[house]));assert.ok(b.p[2]>-4)}
})
test('things push each other: one thrown into a standing one knocks it over, into a lying one moves it, a heavy one hardly moves',()=>{
  let hits=0,moved=0
  for(let i=0;i<10;i++){
    const a=make('bin'),b=make('cone',{at:[0,.17,-2.5]}),c=make('Bolt',{at:[.1,kinds.Bolt.com,-4.5],q:yawed(1.5)});hit(a,0,11,i/10)
    const r=settle([a,b,c],env());if(r.moved.includes(b))hits++;if(r.moved.includes(c)&&Math.hypot(c.p[0]-.1,c.p[2]+4.5)>.05)moved++
    for(const o of r.moved)assert.ok(validWay(o.code))
  }
  assert.ok(hits>=8,'cones '+hits);assert.ok(moved>=5,'scooters '+moved)
  const light=make('box'),heavy=make('Moto',{at:[0,kinds.Moto.com,-2],q:yawed(1.57)});hit(light,0,9,.5);settle([light,heavy],env())
  assert.ok(Math.hypot(heavy.p[0],heavy.p[2]+2)<.6)
  // One that stands on a foot gives way only to a blow stronger than it.
  for(const [holds,gives] of [[50,false],[.05,true]]){const a=make('bin'),b=make('bin',{at:[0,kinds.bin.com,-2.2],free:false,holds});hit(a,0,9,.5);assert.equal(settle([a,b],env()).moved.includes(b),gives)}
})
test('one that flies still is met where it is, and the parts of one thing leave each other alone',()=>{
  const first=make('box');hit(first,0,7,.5);settle([first],env());const way=first.way
  const half=pose();sample(way,way.end/2,half)
  const again=make('box',{way,since:way.end/2,at:[...half.p],q:[...half.q]}),b=make('bin',{at:[half.p[0],kinds.bin.com,half.p[2]+1]});hit(b,0,14,.5)
  assert.ok(settle([b,again],env()).moved.includes(again));assert.ok(again.p[2]<first.p[2],'pushed on')
  const g={},p=[0,1,2].map(()=>make('bench',{group:g}));for(const o of p)hit(o,0,8,.5)
  settle(p,env());assert.deepEqual(p[0].p,p[1].p)
})
test('the way: a short string that every page plays the same, close to the tumble, over the ground all along',()=>{
  for(const kind of ['bin','cone','sign','Bolt'])for(let i=0;i<6;i++){
    const at=[1200+i,20+kinds[kind].com,-800],b=make(kind,{at,ref:{x:1200+i,y:20,z:-800}});hit(b,i,9,i/6);b.hit=0
    settle([b],env(()=>20));assert.ok(validWay(b.code)&&b.code.length<=limits.keys*size&&b.code.length<=256)
    const other=decode(b.code,{x:1200+i,y:20,z:-800}),x=pose(),y=pose();assert.deepEqual(other,b.way)
    assert.equal(sample(other,0,x),x,'no new object a frame')
    for(let t=0;t<=other.end;t+=.05){sample(other,t,x);assert.ok(Math.abs(Math.hypot(...x.q)-1)<1e-6);assert.ok(x.p[1]>20-.02,kind+' in the ground at '+t+': '+x.p[1])}
    sample(other,99,x);assert.ok(x.done);sample(atRest(endOf(b.code),{x:1200+i,y:20,z:-800}),0,y)
    x.p.forEach((n,k)=>assert.ok(Math.abs(n-y.p[k])<.002));assert.ok(Math.abs(x.q.reduce((s,n,k)=>s+n*y.q[k],0))>.99999)
  }
})
test('the numbers survive the string: a millimetre and a tenth of a degree',()=>{
  const home={x:3000,y:12,z:-900}
  for(let i=0;i<60;i++){
    const l=q=>{const s=Math.hypot(...q);return q.map(v=>v/s)},q=l([Math.sin(i),Math.cos(i*2.3),Math.sin(i*1.7),Math.cos(i*.9)])
    const [r]=decode(encode([[.5,3000+i*.313,12+i*.05,-900-i*.777,...q,1,3]],home),home).rows
    assert.ok(Math.abs(r[1]-3000-i*.313)<.0006&&Math.abs(r[3]+900+i*.777)<.0006);assert.ok(Math.abs(r[4]*q[0]+r[5]*q[1]+r[6]*q[2]+r[7]*q[3])>.99999)
  }
  assert.equal(decode('no way at all',home),null)
  for(const bad of ['',null,'AB','!'.repeat(18),'A'.repeat(18*15)])assert.ok(!validWay(bad),String(bad).slice(0,9))
})
test('a free fall is kept as a parabola in a few poses',()=>{
  const rows=[];for(let i=0;i<=30;i++){const t=i/60;rows.push([t,t*8,5-9.81*t*t/2,0,0,0,0,1,1,0])}
  const s=shorten(rows);assert.equal(s.length,2)
})
test('a parked scooter that fell: the server keeps its way, near its place only, and anybody may knock one over',()=>{
  const v={type:'Bolt',id:'s1',x:10,z:10,a:1,wear:0},form=rideForm('Bolt'),at=[10,1+form.com,10]
  const b=make('Bolt',{at,q:yawed(1),ref:{x:10,y:1+form.com,z:10},reach:limits.ride});hit(b,0,9,.5);settle([b],env(()=>1))
  const e=b.way.rows.at(-1),fell={at:5e12,from:at,way:b.code},entry={...v,x:e[1],z:e[3],wear:.2,fell}
  assert.ok(validFell(fell,entry));assert.ok(validState('city',{'ride:s1':entry}))
  assert.ok(!validState('city',{'ride:s1':{...entry,x:60}}));assert.ok(!validState('city',{'ride:s1':{...entry,fell:{...fell,way:'x'}}}));assert.ok(!validFell({...fell,more:1}))
  const k=rideKeeper({mode:'on'}),one={id:7,x:10,z:12};assert.equal(k.judge(one,{'ride:s1':v},{'ride:s1':entry},0).drop,false)
  assert.equal(k.judge(one,{'ride:s1':v},{'ride:s1':{...entry,fell:{...fell,from:[40,1,10]}}},0).drop,true)
  // Lying it rests on the wheels and a bar end, its weight low.
  assert.ok(e[2]-1<.3&&rise(form.points,e.slice(4,8))<.3)
})
test('cheap: a tumble among a dozen others is some milliseconds, once',()=>{
  const run=()=>{const list=[make('bin'),...Array.from({length:11},(_,i)=>make('cone',{at:[(i%3-1)*.5,.17,-2-i*.7]}))];hit(list[0],0,14,.5);const t=performance.now();settle(list,env(flat,[solid(0,-14,30,.4,6)]));return performance.now()-t}
  for(let i=0;i<5;i++)run()
  const all=Array.from({length:9},run).sort((a,b)=>a-b);assert.ok(all[4]<60,'ms '+all[4])
  console.log('# a bin into eleven cones: '+all[4].toFixed(1)+' ms')
})
// B1982: played while it is worked out.
const row=()=>{const l=[make('bin'),...Array.from({length:6},(_,i)=>make('cone',{at:[(i%3-1)*.5,.17,-2-i*.7]}))];hit(l[0],0,14,.5);return l}
test('worked out in steps it is the very same tumble, and what is played till then is that way',()=>{
  const whole=row(),wall=[solid(0,-14,30,.4,6)],r=settle(whole,env(flat,wall))
  const parts=row(),seen=new Map();let over=null,now=0
  const all=tumbles({most:8,clock:()=>now++}) // eight steps a picture
  all.start(parts,env(flat,wall),5,{begin(b,at){assert.equal(at,5);seen.set(b,[]);assert.ok(b.live.rows.length)},end(moved){over=moved}})
  assert.equal(seen.size,1);assert.equal(over,null)
  let pictures=0,t=0,before=-1
  const shown=()=>{for(const [b,list] of seen)list.push([t,sample(b.live,t,pose()).p.slice()])}
  for(;all.jobs.length;t+=1/60){
    pictures++;all.run(5+t);shown()
    if(all.jobs.length){const k=all.jobs[0].t;assert.ok(k>=t-1e-9||k===before||pictures<4,'the reckoning is ahead of the picture, or at its end');before=k}
  }
  assert.ok(pictures>10,pictures);assert.equal(over.length,r.moved.length);assert.equal(seen.size,over.length)
  assert.deepEqual(parts.map(b=>b.code),whole.map(b=>b.code))
  for(;t<limits.long;t+=1/60)shown()
  for(const [b,list] of seen){
    assert.equal(b.live.end,b.way.end);assert.deepEqual(b.live.rows.at(-1),b.way.rows.at(-1))
    // No jump where the shared way takes over: never faster than the tumble itself.
    const by=l=>Math.max(...l.slice(1).map(([,p],i)=>Math.hypot(...p.map((v,k)=>v-l[i][1][k])))),raw=list.map(([t])=>[t,sample({rows:b.trace,end:99},t,pose()).p.slice()])
    assert.ok(by(list)<by(raw)*1.6+.02,b.kind+' '+by(list)+' '+by(raw))
  }
})
test('two at once: the later never runs ahead of the one it may meet, and both end',()=>{
  let now=0;const ended=[],all=tumbles({most:20,clock:()=>now++}),a=row(),bump=make('bin',{at:[0,.42,3]})
  all.start(a,env(),0,{end:()=>ended.push('a')})
  for(let i=0;i<(phys?6:3);i++)all.run(phys?i/60:0)
  // The bin of the first one, still on its way, is met by a cart that comes after it.
  a[0].own='the bin'
  const s=make('bin',{at:[...a[0].p],q:[...a[0].q],way:a[0].live,since:.1});s.own='the bin';hit(bump,0,20,.5)
  all.start([bump,s],env(),.1,{end:()=>ended.push('b')})
  let t=.1;while(all.jobs.length&&t<20){all.run(phys?t+=1/60:.1);if(all.jobs.length===2&&all.jobs[0].bodies.some(b=>b.moving))assert.ok(all.jobs[1].at+all.jobs[1].t<=all.jobs[0].at+all.jobs[0].t+.01)}
  assert.deepEqual(ended.sort(),['a','b']);assert.ok(bump.way)
  if(phys){assert.ok(bump.t0>.05,'it came into the world of the first one');assert.ok(bump.way.rows[0][0]===0&&bump.way.end<=limits.long,'its way begins when it was hit')}
})
test('a picture gets one end or one new body at most, and never a step more than its share',()=>{
  let now=0,ends=0;const all=tumbles({most:4,clock:()=>now++})
  for(let i=0;i<3;i++){const b=make('cone');hit(b,0,6,i/3);all.start([b],env(),0,{end:()=>ends++})}
  let t=0;while(all.jobs.length&&t<20){const was=ends,took=all.run(phys?t+=1/60:0);assert.ok(phys||ends-was<=1);assert.ok(took<=5,'steps '+took)}
  assert.equal(ends,3)
  all.start([make('cone')],env(),0,{end:l=>assert.equal(l.length,0)});assert.equal(all.jobs.length,0)
})
