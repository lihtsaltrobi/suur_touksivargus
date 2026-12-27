import test from 'node:test'
import assert from 'node:assert/strict'
import {turns,RESTS,AFAR,DEEPLY,OFF,OFFTURNS,LOOKING,REST} from '../public/traffic-turns.js'
import {trafficObstacles} from '../public/spacing.js'

const tile=n=>{const asked=Array(n).fill(0),out=Array(n).fill(true);return {asked,out,traffic:asked.map((_,i)=>()=>{asked[i]++;return out[i]?undefined:true})}}
test('B1674: who is off the map is asked every few frames, who is on it in every frame',()=>{
  const t=tile(20),run=turns(assert.fail)
  for(let i=0;i<20;i+=2)t.out[i]=false
  for(let f=0;f<RESTS*10;f++){run.next();run.run(t)}
  for(let i=0;i<20;i++)if(i%2)assert.equal(t.asked[i],RESTS*10);else assert.ok(t.asked[i]>=10&&t.asked[i]<=11,i+': '+t.asked[i])
  // Sent out: on the road again within RESTS frames, then in every one.
  t.out.fill(true);const was=[...t.asked]
  for(let f=0;f<RESTS*2;f++){run.next();run.run(t)}
  for(let i=0;i<20;i++)assert.ok(t.asked[i]-was[i]>=RESTS+1,i+': '+(t.asked[i]-was[i]))
})
test('B1674: when somebody leaves a tile everybody is asked, when somebody joins only who is new (B1982), and a step that throws is told of once',()=>{
  const told=[],t=tile(6),run=turns((_,e)=>told.push(e.message))
  t.out.fill(false);run.next();run.run(t)
  t.traffic.splice(0,1);run.next();run.run(t)
  assert.deepEqual(t.asked,[1,2,2,2,2,2])
  let fresh=0;for(let i=0;i<50;i++)t.traffic.push(()=>{fresh++;return OFF});run.next();run.run(t)
  assert.equal(fresh,50);assert.ok(t.asked.reduce((a,b)=>a+b,0)<=13,'the others wait on: '+t.asked)
  let calls=0;t.traffic.push(()=>{calls++;throw Error('katki')})
  for(let f=0;f<9;f++){run.next();run.run(t)}
  assert.equal(calls,1);assert.deepEqual(told,['katki'])
})
const man=(x,y)=>({actor:{position:{x,y,z:0}}}),car=(x,y,o)=>({actor:{position:{x,y,z:0},rotation:{y:0}},...o})
test('B1674: the list of the map and the obstacles leave out who waits far away below the ground, in the same order',()=>{
  const a=man(1,0),b=man(5e5,-60),c=car(3,0),d=car(5e5,-60,{off:true}),e=car(4,-2),tiles=[{walkers:[a,b],cars:[c,d]},{walkers:[man(2,1)],cars:[e]}]
  const seated=(walks,list)=>list.map(is=>Object.assign(()=>is.actor.position.y<-50||undefined,{seated:{is,walks,actor:is.actor,seat:0}}))
  for(const t of tiles)t.traffic=[...seated(true,t.walkers),...seated(false,t.cars)]
  const list={walkers:[],cars:[]},run=turns(assert.fail)
  for(let f=0;f<9;f++){
    run.next(0,list);for(const t of tiles)run.run(t,f/60,0,0,[],null,[],[],list)
    assert.deepEqual([list.walkers.length,list.cars.length],[2,2],'frame '+f)
  }
  assert.deepEqual(list.walkers,[a,tiles[1].walkers[0]]);assert.deepEqual(list.cars,[c,e])
  const out=[];trafficObstacles(out,[],[],tiles)
  assert.deepEqual(out.map(q=>q.x),[1,3,2,4])
})
test('B1982: one far off is left till its turn while out of the picture, stays on the list, and is asked at once when it comes into it',()=>{
  const list={walkers:[],cars:[]},run=turns(assert.fail),asked=Array(40).fill(0),at=Array(40).fill(0);let longest=0
  const cars=asked.map((_,i)=>({actor:{position:{x:i,y:0,z:0},userData:{unseen:true}}}))
  const t={traffic:cars.map((is,i)=>Object.assign(time=>{asked[i]++;if(at[i])longest=Math.max(longest,time-at[i]);at[i]=time;return AFAR},{seated:{is,walks:false,actor:is.actor,seat:i}}))}
  const frame=f=>{run.next(16.7,list);run.run(t,1+f*.0167,0,0,[],null,[],[],list)}
  for(let f=0;f<101;f++){frame(f);assert.deepEqual(list.cars,cars,'all of them on the list, in order')}
  for(const n of asked)assert.ok(n>=20&&n<=22,n+' times in 101 pictures')
  assert.ok(longest<.09,'waited '+longest)
  // In the picture: every time from the very next one.
  cars[7].actor.userData.unseen=false;const was=[...asked]
  for(let f=101;f<111;f++)frame(f)
  assert.equal(asked[7]-was[7],10);assert.equal(asked[8]-was[8],2)
  // The clock stood still for a while or went back: everybody moves.
  const then=[...asked];frame(200);for(let i=0;i<40;i++)assert.equal(asked[i]-then[i],1)
  frame(150);for(let i=0;i<40;i++)assert.equal(asked[i]-then[i],2)
})
test('B1982: very far off a car moves on some twice a second and a walker at least every second and a half or so while out of the picture, at once in it, and who is not out at this hour is hardly asked',()=>{
  const list={walkers:[],cars:[]},run=turns(assert.fail),n=60,asked=Array(n).fill(0),last=Array(n).fill(null),longest=Array(n).fill(0)
  const kind=i=>['car','walker','animal','off'][i%4],seats={car:0,walker:0,animal:0,off:0}
  const who=asked.map((_,i)=>({actor:{position:{x:0,y:0,z:300},rotation:{y:0},userData:{unseen:true}}}))
  const t={traffic:who.map((is,i)=>{const k=kind(i);return Object.assign(time=>{asked[i]++;if(last[i]!==null)longest[i]=Math.max(longest[i],time-last[i]);last[i]=time;return k==='off'?OFF:DEEPLY},{seated:{is:k==='animal'?null:is,walks:k==='walker',actor:is.actor,seat:seats[k]++}})})}
  let time=5,frame=0;const step=()=>{run.next(25,list,true,time+=.025);run.run(t,time,0,0,[],null,[],[],list);return frame++}
  for(let f=0;f<200;f++){step();assert.equal(list.walkers.length,15);assert.ok(list.cars.length>=15)} // 5 s
  for(let i=0;i<n;i++){
    const [a,b]={car:[8,12],walker:[3,5],animal:[8,13],off:[24,27]}[kind(i)]
    assert.ok(asked[i]>=a&&asked[i]<=b,kind(i)+' asked '+asked[i])
    assert.ok(longest[i]<=(kind(i)==='car'?.65:kind(i)==='off'?OFFTURNS*.025+1e-6:kind(i)==='walker'?1.75:.6),kind(i)+' waited '+longest[i])
  }
  // Seen: it steps in the very next picture.
  for(const o of who)o.actor.userData.unseen=false
  const then=time;step();step();for(let i=0;i<n;i++)if(kind(i)!=='off')assert.ok(last[i]>=then,kind(i)+' still waits') // half of them are looked at in each
})
test('B1982: in the picture far off, where a picture takes long, every fourth one decides and it goes on evenly between',()=>{
  const list={walkers:[],cars:[]},run=turns(assert.fail);let asked=0
  const all=[0,1,2,3,4,5].map(i=>{const is={actor:{position:{x:0,y:0,z:300},rotation:{y:0},userData:{unseen:false}}};return Object.assign(time=>{asked++;is.actor.position.x=time*7;return DEEPLY},{seated:{is,walks:false,actor:is.actor,seat:i}})})
  const tile={traffic:all};let time=1,worst=0;const x=()=>all.map(s=>s.seated.actor.position.x)
  for(let f=0;f<120;f++){
    const dt=.02+.01*(f%3),before=x();time+=dt;run.next(25,list,true,time);run.run(tile,time,0,0,[],null,[],[],list)
    if(f>5)x().forEach((v,i)=>{worst=Math.max(worst,Math.abs(v-before[i]-7*dt))})
    assert.equal(list.cars.length,6)
  }
  assert.ok(worst<1e-6,'uneven by '+worst);assert.ok(asked<120*6*.32,'asked '+asked)
})
// The town's own order (city.js drive()): one picture goes through everybody, the next two have what it left.
const street=(spots,answer)=>{
  const list={walkers:[],cars:[]},run=turns(assert.fail),n=spots.length,asked=Array(n).fill(0),last=Array(n).fill(null),longest=Array(n).fill(0);let time=5,f=0
  const who=spots.map(([x,unseen=false,more={}])=>({speed:7,...more,actor:{position:{x,y:0,z:0},rotation:{y:0},userData:{unseen}}}))
  const t={traffic:who.map((is,i)=>Object.assign(at=>{asked[i]++;if(last[i]!==null)longest[i]=Math.max(longest[i],at-last[i]);last[i]=at;is.actor.position.z=is.speed*(at-5);return answer(i)},{seated:{is,walks:false,actor:is.actor,seat:i}}))}
  const step=(player=0,dt=1/60)=>{const of=f++%3?REST:LOOKING;time+=dt;run.next(dt*1000,list,true,time,of,player,0);run.run(t,time,player,0,[],null,[],[],list);return time}
  return {step,who,asked,last,longest,list,t,get time(){return time}}
}
test('B1982: a third of those in the picture decide in each picture and all go evenly; those very far off are left to the pictures between',()=>{
  // 30 cars 60 m off, 30 of 20 m, 60 far off and out of the picture.
  const spots=Array.from({length:120},(_,i)=>i<30?[60,false,{speed:1}]:i<60?[20,false,{speed:.5}]:[300,true]),s=street(spots,i=>i<30?AFAR:i<60?undefined:DEEPLY),per=[]
  for(let f=0;f<600;f++){
    const was=[...s.asked],z=s.who.map(o=>o.actor.position.z);s.step()
    assert.equal(s.list.cars.length,120)
    if(f<12)continue
    const d=s.asked.map((v,i)=>v-was[i]),sum=(a,b)=>d.slice(a,b).reduce((x,y)=>x+y,0);per.push([f%3,sum(0,30),sum(30,60),sum(60,120)])
    for(let i=0;i<60;i++)assert.ok(Math.abs(s.who[i].actor.position.z-z[i]-s.who[i].speed/60)<1e-6,'uneven: '+(s.who[i].actor.position.z-z[i]))
  }
  for(const [,far,near] of per){assert.equal(far,10);assert.equal(near,15)}
  assert.ok(per.filter(p=>!p[0]).every(p=>p[3]===0),'the picture that goes through all of them moves none of the very far')
  assert.ok(per.reduce((a,p)=>a+p[3],0)/per.length<60/60/.5,'some twice a second each')
  for(let i=60;i<120;i++)assert.ok(s.longest[i]<=.72,'waited '+s.longest[i])
})
test('B1982: a player who drives towards those very far off finds them moving as the nearer ones do',()=>{
  const s=street(Array.from({length:40},(_,i)=>[260+i,true]),()=>DEEPLY);let px=0
  for(let f=0;f<120;f++)s.step()
  s.longest.fill(0);for(let f=0;f<150;f++)s.step(px+=2) // 120 m/s: 100 m from them after 1.3 s
  s.longest.fill(0);const from=s.time;for(let f=0;f<60;f++)s.step(px+=.01)
  for(let i=0;i<40;i++)assert.ok(s.last[i]>from,'has moved')
  // Turned to: at once in the next look, and the picture after it at the latest.
  const u=street([[300,true]],()=>DEEPLY);for(let f=0;f<90;f++)u.step()
  u.who[0].actor.userData.unseen=false;const then=u.time;for(let f=0;f<7;f++)u.step();assert.ok(u.last[0]>then)
})
test('B1982: whoever has only just come goes on at once, and does not stand till its turn comes again',()=>{
  const s=street([[300],[60]],i=>i?AFAR:DEEPLY);for(let f=0;f<40;f++){const z=s.who.map(o=>o.actor.position.z);s.step();if(f)for(const i of [0,1])assert.ok(s.who[i].actor.position.z-z[i]>.1,'stands in picture '+f)}
})
test('B1982: a car looking a picture later is not in its own way when it changes lanes',async()=>{
  const {scanLane,sideBlocked}=await import('../public/overtake-rules.js')
  const pool=[],out=[],car={seat:7,actor:{position:{x:0,y:0,z:0},rotation:{y:0}},type:'Car',speed:7,mv:{sig:1,to:3,shift:0}}
  trafficObstacles(out,pool,[],[{walkers:[],cars:[car]}]);assert.equal(out[0].tx,3)
  const me={x:0,y:0,z:-.3,a:0,half:2.2,seat:7} // 0.3 m further on
  assert.equal(scanLane(out,me,3,{}).back,Infinity);assert.equal(sideBlocked(out,me,1),false)
  assert.ok(scanLane(out,{...me,seat:8},3,{}).back<Infinity,'another one there is')
})
test('B1982: a bus near the player keeps to its timetable in every picture, one further off in every third, a far one in every sixth, as many in each',async()=>{
  const {busTurn,NEARBY,FAR}=await import('../public/transit-yield.js'),count=(off,beat)=>Array.from({length:12},(_,seat)=>busTurn(off,seat,beat)).filter(Boolean).length
  for(let beat=0;beat<12;beat++){assert.equal(count(NEARBY-1,beat),12);assert.equal(count(NEARBY,beat),4);assert.equal(count(FAR+1,beat),2)}
})
test('B1982: a walker\'s way is looked for at once near by or in the picture, and later while its street is far off behind',async()=>{
  const {planLater,LATER}=await import('../public/lod-rules.js'),no=()=>false,yes=()=>true
  assert.equal(planLater(0,0,LATER+1,0,no),true);assert.equal(planLater(0,0,LATER+1,0,yes),false);assert.equal(planLater(0,0,LATER-1,0,no),false)
  assert.equal(planLater(0,0,undefined,undefined,no),false,'no player yet')
})
test('B1982: a car or a walker that is sent out sets off in the next pass, not when its turn comes: all players see it at the same time',()=>{
  const s=street(Array.from({length:20},()=>[60]),i=>s.who[i].on===false?OFF:AFAR);for(const o of s.who)o.on=false
  for(let f=0;f<200;f++)s.step()
  const was=[...s.asked];for(let f=0;f<240;f++)s.step()
  s.asked.forEach((n,i)=>assert.ok(n-was[i]<=240/3/OFFTURNS+1,'hardly asked while it is off: '+(n-was[i])))
  for(const o of s.who)o.on=true
  const then=s.time;for(let f=0;f<3;f++)s.step()
  for(const at of s.last)assert.ok(at>then,'still waits')
})
