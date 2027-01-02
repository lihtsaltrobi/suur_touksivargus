// B2238: buses and trams held by somebody on the road, and how they catch up (transit-late.js, transit-halt-rules.js, server/msg/late.mjs)
import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,trip,start,running,point,vehicleId} from '../public/transit.js'
import * as L from '../public/transit-late.js'
import {lay,ahead,need,urgent,closing,onFoot,looks,vehicleAhead,share,onward,SPACE,FAR} from '../public/transit-halt-rules.js'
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
  const t=s+500;assert.ok(trip(r,t-s-L.CAP-6)?(L.tripAt(r,k,t)?.d??r.length)>=trip(r,t-s-L.CAP-6).d-1:true)
})
test('B2443: one that has waited to its cap for somebody in the road still stays for whoever takes it, and then it heeds nobody else',()=>{
  L.lates.clear();const k=3e6,s=start(r,k);let e=null,t=s+40
  const on=(t,more)=>L.next(r,k,e,{t:ms(t),on:true,until:ms(t)+8000,...more})
  for(;t<s+200;t+=.5){const rec=on(t);if(rec)e=L.put(r,k,rec);else if(e?.capped)break}
  assert.ok(e.capped);assert.equal(on(t),null,'not for a person any more')
  e=L.put(r,k,on(t,{car:2}));assert.equal(L.wire(e).car,2);assert.ok(L.holding(r,k,t+5))
  assert.equal(on(t+.5),null);assert.equal(on(t+.5,{to:.5,car:1}),null)
  for(let n=0;n<4;n++){t+=4;e=L.put(r,k,on(t,{car:2}));assert.ok(L.holding(r,k,t+5),'said again it stays')}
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
// B2388: a bus behind a car, as transit-halt.js drives it: a look every fifth of a second, a word for each change.
function behind(car,seconds,mode=1){
  L.lates.clear();const r=make(mode),k=3e6,s=start(r,k);let t=s+12,e=null,h=null,least=Infinity,words=0,last=null,jump=0,v=0
  const a=mode===4?L.BRAKE*L.RAILS:L.BRAKE,say=(on,to,hard)=>{const rec=L.next(r,k,e,{t:ms(t),on,until:on?ms(t)+8000:ms(t),to,hard,car:1});if(rec){e=L.put(r,k,rec);words++}}
  const d0=L.tripAt(r,k,t).d
  for(let n=0;n<seconds*20;n++,t+=.05){
    const q=L.tripAt(r,k,t),c=car(t-s-12),m=d0+c.d-q.d;least=Math.min(least,m)
    if(last!==null)jump=Math.max(jump,Math.abs(q.speed-v));last=q.d;v=q.speed
    if(n%4||m>FAR)continue
    const rate=L.speedShare(r,k,t)
    if(!h){const to=share(m,v,c.v,rate,a);if(to<1){say(true,to,m<v*v/2/a+v*.2);h={to,said:t,seen:t}}continue}
    const to=onward(m,v,c.v,rate,a)
    if(to<1)h.seen=t
    if(to<1&&(Math.abs(to-h.to)>.15&&t-h.said>(to<h.to?.2:.7)||t-h.said>=4)){say(true,to,to<h.to&&m<v*v/2/a+1);h.to=to;h.said=t}
    else if(to>=1&&t-h.seen>.8){say(false);h=null}
  }
  return {least,words,jump,lag:t-s-L.ownTime(r,k,t)}
}
test('B2388: a bus stops behind a car that stands, drives behind one that is slower, and never through it',()=>{
  for(const mode of [1,4]){
    const queue=behind(u=>u<40?{d:60,v:0}:{d:60+(u-40)*7,v:7},90,mode)
    assert.ok(queue.least>.8,mode+': '+queue.least);assert.ok(queue.lag>10)
    const slow=behind(u=>({d:25+u*4,v:4}),60,mode)
    assert.ok(slow.least>.8,mode+' behind a slow one: '+slow.least);assert.ok(slow.words<30,slow.words+' words')
    const brakes=behind(u=>u<12?{d:24+u*7,v:7}:{d:108+Math.min(24.5/4,(u-12)*7),v:0},50,mode)
    assert.ok(brakes.least>.3,mode+' behind one that stops: '+brakes.least)
    for(const q of [queue,slow,brakes])assert.ok(q.jump<.45,'its speed has no leap: '+q.jump)
  }
})
test('B2388: a bus sees a car in its lane, not one in the next or one that waits at the side',()=>{
  const r=make();lay(r,100,1.75,FAR);const on=(d,side)=>point(r,d,side),at=(d,side,a,h)=>{const q=on(d,side);return vehicleAhead(q.x,q.z,a,h)},way=(()=>{const q=on(100,0);return Math.atan2(-q.dx,-q.dz)})()
  assert.ok(Math.abs(at(115,1.75,way)-12.6)<.3);assert.equal(at(115,-1.75,way),Infinity,'one that comes the other way')
  assert.equal(at(115,5,way),Infinity);assert.ok(at(115,-2,way+Math.PI/2)<16,'one across its lane');assert.equal(at(115,6.3,way+Math.PI/2),Infinity,'one that waits to cross')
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
