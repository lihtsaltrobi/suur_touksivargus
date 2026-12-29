// B2238: buses and trams held by somebody on the road, and how they catch up (transit-late.js, transit-halt-rules.js, server/msg/late.mjs)
import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,trip,start,running,point,vehicleId} from '../public/transit.js'
import * as L from '../public/transit-late.js'
import {lay,ahead,need,urgent,closing,onFoot,looks,SPACE,FAR} from '../public/transit-halt-rules.js'
import {late} from '../server/msg/late.mjs'
import {drivenLine} from '../server/geo.mjs'

const make=(mode=1)=>lines([[mode,'9','Lõpp',[0,0,1000,0,1000,0,1000,0],[20,500,1200,1900,2980]]])[0]
const r=make()
const ms=t=>Math.round(t*1000)

test('a held bus brakes to a stand, waits, goes on and is on time again, without a jump',()=>{
  L.lates.clear()
  const k=3e6,s=start(r,k),dt=.05;let from=s;while(trip(r,from-s).speed<8&&from<s+100)from+=.1
  let e=L.put(r,k,L.next(r,k,null,{t:ms(from),on:true,until:ms(from)+8000}))
  let last=null,lastV=null,stood=0,most=0,end=0
  for(let t=from-1;t<from+400;t+=dt){
    const q=L.tripAt(r,k,t);if(!q)break
    if(last!==null){
      assert.ok(Math.abs((q.d-last)/dt-q.speed)<.5,'the speed it says is the speed it goes, at '+(t-from))
      assert.ok(q.d>=last-1e-6,'never backwards')
      assert.ok(lastV-q.speed<=L.BRAKE*dt*2.2+.05,'brakes no harder than it can')
    }
    const lag=t-s-L.ownTime(r,k,t);most=Math.max(most,lag);if(lag>.01)end=t-from
    if(L.holding(r,k,t)&&q.speed<.05)stood+=dt
    last=q.d;lastV=q.speed
  }
  assert.ok(stood>3,'stood '+stood);assert.ok(most>4&&most<L.CAP,'late '+most)
  assert.ok(end>10&&end<180,'on time after '+end)
  assert.equal(L.tripAt(r,k,from+399)?.d,trip(r,from+399-s)?.d)
  assert.ok(e)
})
test('whoever hears of it later has the bus at the same place',()=>{
  L.lates.clear();const k=3e6,s=start(r,k),t=s+60
  let rec=L.next(r,k,null,{t:ms(t),on:true,until:ms(t)+8000});let e=L.put(r,k,rec)
  rec=L.next(r,k,e,{t:ms(t+6),on:true,until:ms(t+6)+8000});e=L.put(r,k,rec);rec=L.next(r,k,e,{t:ms(t+9),on:false});e=L.put(r,k,rec)
  const wire=JSON.parse(JSON.stringify(L.wire(e))),was=[];for(let u=t+9;u<t+200;u+=1.7)was.push(L.tripAt(r,k,u).d)
  L.lates.clear();L.put(r,k,wire)
  let n=0;for(let u=t+9;u<t+200;u+=1.7)assert.ok(Math.abs(L.tripAt(r,k,u).d-was[n++])<.01)
})
test('never later than the cap: then it drives on, and the line does not stand still',()=>{
  L.lates.clear();const k=3e6,s=start(r,k);let e=null,most=0,refused=0,on=false
  for(let t=s+40;t<s+500;t+=.5){
    const rec=L.next(r,k,e,{t:ms(t),on:true,until:ms(t)+8000});if(rec){e=L.put(r,k,rec);on=true}else refused++
    most=Math.max(most,t-s-L.ownTime(r,k,t))
  }
  assert.ok(on&&refused>20);assert.ok(most>L.CAP-8&&most<=L.CAP+6,'late at most '+most)
  const t=s+500;assert.ok(trip(r,t-s-L.CAP-6)?L.tripAt(r,k,t).d>=trip(r,t-s-L.CAP-6).d-1:true)
})
test('late or not, the doors open long enough at a stop',()=>{
  L.lates.clear();const k=3e6,s=start(r,k)
  L.put(r,k,L.next(r,k,null,{t:ms(s+50),on:true,until:ms(s+50)+30000}))
  for(let i=1;i<r.stops.length-1;i++){const {came,leaves}=L.stopTimes(r,k,i);assert.ok(leaves-came>=2,i+': '+(leaves-came))}
})
test('who is in the way of a bus: on its lane before it, not beside it, behind it or in a car',()=>{
  lay(r,100,1.75,FAR);const at=point(r,112,1.75),by=point(r,112,4.2),back=point(r,95,1.75),over=point(r,112,-1.5)
  assert.ok(Math.abs(ahead(at.x,at.z)-12)<.2);assert.equal(ahead(by.x,by.z),Infinity,'at the kerb');assert.equal(ahead(back.x,back.z),Infinity);assert.equal(ahead(over.x,over.z),Infinity,'on the other lane')
  assert.ok(onFoot({x:0,z:0}));for(const o of [{ride:true},{ride:'Bolt'},{stop:3},{seat:{}},{claim:1}])assert.ok(!onFoot(o))
  for(const v of [3,6,9]){assert.ok(need(v)>v*v/4.8+SPACE);assert.ok(looks(v)>=Math.min(FAR,need(v)));assert.ok(urgent(v*v/9+v*.2,v));assert.ok(!urgent(need(v),v))}
  assert.ok(closing(3,8,0));assert.ok(!closing(30,8,8))
})
test('the server holds the bus for all in the city, only for who is near it, and only trusts sane words',()=>{
  L.lates.clear();const i=[...Array(400).keys()].find(i=>drivenLine(i)?.mode===1),line=drivenLine(i),now=1.8e12,sent=[],all=[]
  assert.ok(line);const k=running(line,now/1000).find(k=>trip(line,now/1000-start(line,k))?.state==='drive'),own=now/1000-start(line,k),q=trip(line,own)
  assert.ok(q);const at=point(line,q.d),id=vehicleId(line,k),p={id:1,room:'city',x:at.x+20,z:at.z},far={id:2,room:'city',x:at.x+900,z:at.z},s={},s2={},w={line:drivenLine,peers:new Map([[s,p],[s2,far]]),send:(o,m)=>sent.push([o,m]),some:(l,m)=>all.push([l.length,m])}
  const ask=(m,who=p,o=s,c={},t=now)=>late.late({late:m},{s:o,p:who,now:t,c,w})
  ask({id,t:now,on:1},far,s2);ask({id:'no',t:now,on:1});ask({id,t:'x',on:1});ask({id:'9000:4',t:now,on:1});ask(null)
  assert.equal(all.length,0)
  ask({id,t:now,on:1,hard:1});assert.equal(all.length,1);assert.equal(all[0][0],2);assert.equal(all[0][1].late[0][0],id)
  ask({id,t:now+2000,on:0},{...p,id:7},s,{},now+2000);assert.equal(all.length,1,'only who held it lets it go')
  ask({ask:1},far,s2);assert.equal(sent.at(-1)[1].late.length,1)
  ask({id,t:now+3000,on:0},p,s,{},now+3000);assert.equal(all.length,2)
  const c={};for(let n=0;n<60;n++)ask({ask:1},p,s,c);assert.ok(sent.length<20,'not without end')
})
