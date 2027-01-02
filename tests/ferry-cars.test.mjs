// B2387: the cars that cross with the ferries: which, when and where, what becomes of one that is held up, and the word others go by.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {yards,hours,quayFrame,laneOf,gateState} from '../public/ferry-harbour-rules.js'
import {departures,ferry,layout,raise} from '../public/ferry-rules.js'
import {atBerth} from '../public/transit-folk-rules.js'
import {about,box,touches} from '../public/drive-rules.js'
import {hulls} from '../public/thing-rules.js'
import {world} from '../server/msg/world.mjs'
import {validState} from '../server/state.mjs'
import * as R from '../public/ferry-cars-rules.js'

const day=Date.UTC(2026,11,18)/1000,next=(y,t=day+7000)=>departures(y.q,y.berth.end,t,1)[0].time,size=c=>hulls[c.type].size
const stood=(trip,c,t)=>{const s=R.planned(trip,c,t);return s&&R.poseOf(trip,c,s,t,{})}
const yard=(h,l)=>yards.find(y=>y.berth.harbour===h&&y.line===l)

test('the cars of a departure: many makes and colours, never two alike beside each other, lorries and vans among them',()=>{
  const kinds=new Set()
  for(const y of yards)for(let d=0;d<5;d++){
    const trip=R.tripOf(y,next(y,day+7000+d*9000)),list=trip.cars,paint=new Set(list.map(c=>c.type+c.color))
    assert.ok(list.length>=2&&list.length<=hours(y.q).most);for(const c of list){kinds.add(c.type);assert.ok(y.taken.includes(c.lane))}
    assert.ok(paint.size>=list.length*.8,y.name);if(list.length>9)assert.ok(new Set(list.map(c=>c.type)).size>=6,y.name)
    for(const a of list)for(const b of list)if(a!==b&&a.type===b.type&&a.color===b.color){
      assert.ok(Math.abs(a.u-b.u)>6.5||Math.abs(a.v-b.v)>3,y.name+': alike on the deck')
      assert.ok(a.lane!==b.lane||Math.abs(a.row-b.row)>1,y.name+': alike in the lane')
    }
    assert.deepEqual(list.map(c=>[c.id,c.type,c.color,c.load]),R.tripOf(y,trip.time).cars.map(c=>[c.id,c.type,c.color,c.load]))
    for(const c of list){const o=R.ofNumber(c.n);assert.ok(o.y===y&&o.i===c.i&&Math.abs(R.timeOf(o)-trip.time)<1)}
  }
  assert.ok(kinds.size>12&&['Van','Truck','Rig'].every(k=>kinds.has(k)),[...kinds].join())
})
test('left alone they go by the clock: nobody through another, all aboard before the ramp goes up, all ashore before the next are let on',()=>{
  for(const y of yards){
    const time=next(y),trip=R.tripOf(y,time),h=hours(y.q),o=layout(y.q.size),was=new Map()
    for(let t=time-y.q.headway;t<time+y.q.sail+200;t+=.5){
      const list=[];about.n=0
      for(const c of trip.cars){
        const q=stood(trip,c,t);if(!q)continue
        // Never further in half a second than it drives; the ship it stands on may be faster.
        const b=was.get(c);if(b&&!q.ship)assert.ok(Math.hypot(q.x-b.x,q.z-b.z)<R.ROAD*.5+.3,y.name+' '+c.i+' jumps');was.set(c,{...q})
        list.push([c,q]);box(q.x,q.z,q.a,size(c)[1]/2-.1,size(c)[0]/2-.1)
      }
      list.forEach(([c,q],i)=>{const k=touches(q.x,q.z,q.a,size(c)[1]/2-.1,size(c)[0]/2-.1,1<<i);assert.ok(!k,y.name+' '+(t-time).toFixed(1)+': '+c.i+' in '+(k&&list[k-1][0].i))})
    }
    for(const c of trip.cars){
      const w=stood(trip,c,time-y.q.dock+h.open-12);assert.equal(laneOf(y,w.x,w.z),c.lane);assert.ok(gateState(y,c.load+.5).lanes.length)
      const q=stood(trip,c,time-raise);assert.ok(q.deck&&q.v===0,y.name+' '+c.i);assert.ok(Math.abs(c.v)>2&&Math.abs(c.v)+1<o.casing.v0)
      const a=stood(trip,c,time+y.q.sail+h.open);assert.ok(!a.deck&&quayFrame(R.other(y),a.x,a.z).u>20,y.name+' '+c.i+' ashore')
    }
  }
})
test('one that is held up is late, never put elsewhere: whoever goes by its word comes to the same place, whenever he came',()=>{
  const y=yard('virtsu','VK'),trip=R.tripOf(y,next(y)),c=trip.cars[1],t0=c.load+4,is=R.planned(trip,c,t0),st={l:is.l,n:0,m:0,p:null,o:null,s:is.s,v:is.v,t:t0}
  for(let k=0;k<100;k++)R.step(trip,c,st,R.H,0) // somebody stands before it for ten seconds
  assert.ok(st.v===0&&st.s<is.s+8);const held=st.s,word=JSON.parse(JSON.stringify(R.wordOf(st,1)));assert.ok(R.validWord(R.wordKey(c),word))
  const a=R.stateOf(word),b=R.stateOf(word),other=R.tripOf(y,trip.time)
  for(let t=word.t;t<word.t+60;t+=1/7)R.onTo(trip,c,a,t);R.onTo(other,other.cars[1],b,word.t+60)
  const p=R.poseOf(trip,c,a,word.t+60,{}),q=R.poseOf(other,other.cars[1],b,word.t+60,{})
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1.5&&(a.l===3||a.s>held));assert.equal(a.l,b.l)
  // Blocked it waits where it is.
  const w=R.stateOf(R.wordOf(st,0));R.onTo(trip,c,w,word.t+30,false);assert.ok(Math.abs(w.s-held)<.2)
})
test('the ferry does not wait, and its ramp never goes up under a car: who is late takes the next one',()=>{
  for(const y of yards){
    const time=next(y),trip=R.tripOf(y,time),c=trip.cars[0],o=R.other(y)
    for(const late of [5,40]){
      const st={l:2,n:0,m:0,p:null,o:null,s:0,v:0,t:time-raise-late},q={};let under=0
      for(let t=st.t;t<time+y.q.headway+y.q.sail+240&&!st.done;t+=.5){
        R.onTo(trip,c,st,t);R.poseOf(trip,c,st,t,q);if(q.ship)continue
        for(const e of [y,o]){const {u,v}=quayFrame(e,q.x,q.z);if(u<4&&u>-8&&Math.abs(v)<8&&!ferry(y.q,departures(y.q,e.berth.end,t,1)[0].k,t).ramps[e.berth.end])under++}
      }
      assert.ok(st.done,y.name+' '+late+' ends at '+st.l+' '+st.s);assert.ok(under===0,y.name+' '+late);assert.ok(late>20||st.n===1)
    }
  }
})
test('after a push it finds its way on from where it stands; a way round something keeps to the same road',()=>{
  const y=yard('kuivastu','VK'),trip=R.tripOf(y,next(y)),c=trip.cars[0],t=c.load+3,is=R.planned(trip,c,t),st={l:2,n:0,m:0,p:null,o:null,s:is.s,v:0,t},q=R.poseOf(trip,c,st,t,{})
  st.p=R.kept(trip,st,t,{x:q.x+1.2,z:q.z,a:q.a+.5});st.s=0;const from=R.poseOf(trip,c,st,t,{});assert.ok(Math.hypot(from.x-q.x-1.2,from.z-q.z)<.02)
  const end=R.wayFor(trip,c,2,st),a=end.pose(end.S,{}),plan=R.wayFor(trip,c,2),b=plan.pose(plan.S,{});assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.6)
  st.o=[3,16,0];const round=R.wayFor(trip,c,2,st);assert.ok(round.S>10)
})
test('the word: small, only of a car there can be, and no more of them than there is room for',()=>{
  const y=yards[0],c=R.tripOf(y,next(y)).cars[0],key=R.wordKey(c),t=1.8e9,w={l:2,s:3.5,v:0,t,g:0};assert.ok(R.validWord(key,w))
  assert.ok(R.validWord(key,{...w,c:4.2})&&!R.validWord(key,{...w,c:-1})&&R.validWord(key,{...w,n:1,p:[y.at[0],y.at[1],1],o:[2.6,15,0]})&&R.validWord(key,{...w,e:1}))
  for(const bad of [{...w,l:4},{...w,s:-1},{...w,t:'x'},{...w,g:2},{...w,p:[0,0,0]},{...w,zz:1},{...w,n:1.5},null,[1],{...w,p:[y.at[0],y.at[1]]}])assert.ok(!R.validWord(key,bad),JSON.stringify(bad))
  assert.ok(!R.validWord('fc:7',w)&&!R.validWord('fc:x',w));assert.ok(JSON.stringify(w).length<120)
  const state={};for(let k=0;k<R.MOST;k++)state['fc:'+(c.n+k*yards.length*32)]=w;assert.ok(validState('city',state));state['fc:'+(c.n+R.MOST*yards.length*32)]=w;assert.ok(!validState('city',state))
  assert.ok(!R.wordOver(w,t+60)&&R.wordOver(w,t+R.KEEP+1))
})
test('a word goes past the room\'s revision, so that nobody else\'s change is refused for it, and only what is new is sent',()=>{
  const y=yards[0],key=R.wordKey(R.tripOf(y,next(y)).cars[0]),t=1.8e9,word={l:2,s:3.5,v:0,t,g:0},out=[],room={rev:7,values:{'ride:x':{type:'Car'}}},w={room:()=>room,inRoom:(k,o)=>out.push([k,o])},c={credits:9},p={room:'city'}
  room.values={};world.fc({fc:{[key]:word}},{p,c,w});assert.equal(room.rev,7);assert.deepEqual(room.values,{[key]:word});assert.deepEqual(out,[['city',{fc:{[key]:word}}]]);assert.equal(c.credits,8)
  world.fc({fc:{[key]:null}},{p,c,w});assert.deepEqual(room.values,{});assert.equal(out.length,2)
  for(const bad of [{},null,5,{'ride:traffic:1':null},{[key]:{...word,l:9}},{[key]:word,'heli':null}])world.fc({fc:bad},{p,c,w})
  world.fc({fc:{[key]:word}},{p:{room:'arena'},c,w});assert.deepEqual(room.values,{});assert.equal(out.length,2)
  // A handler the server's order of fields does not name is never called.
  assert.match(readFileSync(new URL('../server.mjs',import.meta.url),'utf8'),/const fieldOrder=\[[^\]]*'fc'/)
})
test('who goes ashore or aboard on foot walks beside the cars, and passes the bar only while it is up',()=>{
  for(const y of yards){
    const time=next(y),h=hours(y.q),inn=time-y.q.dock-y.q.sail,trips=[R.tripOf(y,time),R.tripOf(R.other(y),inn)],k=departures(y.q,y.berth.end,time-1,1)[0].k,was=new Map();let n=0
    for(let t=time-y.q.dock+.5;t<time;t+=.5){
      const folk=atBerth(ferry(y.q,k,t),t),since=t-time+y.q.dock;about.n=0
      for(const trip of trips)for(const c of trip.cars){const q=stood(trip,c,t);if(q&&about.n<46&&Math.hypot(q.x-y.berth.x,q.z-y.berth.z)<120)box(q.x,q.z,q.a,size(c)[1]/2,size(c)[0]/2)}
      for(const f of folk){
        if(touches(f.x,f.z,f.a,.15,.2))n++
        const {u,v}=quayFrame(y,f.x,f.z),b=was.get(f.id);if(b!==undefined&&(b<11)!==(u<11)&&Math.abs(v)<4.6)assert.ok(since>h.off-3&&since<h.shut,y.name+': through the bar at '+since);was.set(f.id,u)
      }
    }
    assert.ok(n<=4,y.name+' '+n)
    // None is there all at once but at the two doors, and each of those who wait gets aboard.
    const seen=new Map();for(let t=time-y.q.dock+.25;t<time-raise;t+=.25){
      const folk=atBerth(ferry(y.q,k,t),t);for(const f of folk){const b=seen.get(f.id),{u}=quayFrame(y,f.x,f.z);if(b)assert.ok(Math.hypot(f.x-b.x,f.z-b.z)<1,y.name+' '+f.id+' jumps');else assert.ok(f.id.includes(':on:')?Math.hypot(f.x-y.walk.at(-1)[0],f.z-y.walk.at(-1)[1])<1.2:u<-10,y.name+' '+f.id+' appears');seen.set(f.id,{...f,t})}
    }
    const on=[...seen.values()].filter(f=>f.id.includes(':on:'));assert.ok(on.length===8&&on.every(f=>quayFrame(y,f.x,f.z).u<-10),y.name+' aboard')
  }
})
test('the keeper writes nothing over what the rules keep on a car',()=>{
  const code=readFileSync(new URL('../public/ferry-queue.js',import.meta.url),'utf8'),c=R.tripOf(yards[0],next(yards[0])).cars[0],set=new Set([...code.matchAll(/\bc\.(\w+)\s*(?:\?\?)?=(?!=)/g)].map(m=>m[1]))
  assert.ok(set.size>20);for(const k of [...Object.keys(c),'own'])assert.ok(!set.has(k),k)
})
