// B1598: Valge daam in the Haapsalu castle yard: her shared path, when she is there, the server's catch (once per
// identity per city day, €50 through money.earn) and her voiced lines.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {cityEpoch,dayMs,cityMinutes} from '../public/clock.js'
import {WALK,SPRINT} from '../public/boost.js'
import {voiceId} from '../public/voice-rules.js'
import {spoken,collect} from '../tools/voice-lines.mjs'
import {castle,yard,ruins,over,boxGap,loop,path,speed,present,night,dayOf,caught,reach,serverReach,pay,respawn,dodge,
  dodgeAt,low,voiced,spits,haunts,taunts,already} from '../public/daam-rules.js'
import {daamRun} from '../server/daam.mjs'
import {daam as handler} from '../server/msg/daam.mjs'
import {moneyStore,start} from '../server/money.mjs'

// A moment in the city day: day d, at HH:MM city time (noon at the epoch; a city day is 45 real minutes).
const at=(d,minutes)=>cityEpoch+d*dayMs+((minutes-720+1440)%1440)*dayMs/1440
const lap=[...Array(loop.lap*20)].map((_,i)=>path(i/20))

test('she glides round the castle yard in Haapsalu, clear of the cathedral and the castle', () => {
  const [x,z]=project([23.5371,58.9467]) // the row's rough point for the castle
  assert.ok(Math.hypot(castle.x-x,castle.z-z)<160,'the castle is the one in Haapsalu')
  assert.ok(Math.hypot(yard.x-castle.x,yard.z-castle.z)<110,'the yard is beside the castle')
  for(const q of lap){
    assert.ok(Math.hypot(q.x-yard.x,q.z-yard.z)<75,'she stays in the yard')
    for(const b of ruins)assert.ok(boxGap(b,q.x,q.z)>4,'clear of the castle walls')
    for(const b of over)if(boxGap(b,q.x,q.z)===0)assert.ok(q.y>b.h,'over the low house, not through it')
    assert.ok(q.y>0&&q.y<8)
  }
})

test('she floats a few metres up and swoops low twice a lap, slow enough there to catch on foot', () => {
  const lows=lap.filter(q=>q.low)
  assert.ok(lap.filter(q=>q.y>2.5).length>lap.length*.7,'mostly a few metres up')
  assert.ok(lows.length/20>4&&lows.length/20<12,'a few seconds low each lap: '+lows.length/20)
  // Two separate swoops: one at the south of the loop, one at the north.
  assert.ok(lows.some(q=>q.z>yard.z+40)&&lows.some(q=>q.z<yard.z-40))
  let fastest=0,slowLow=Infinity
  for(let t=0;t<loop.lap;t+=.1){const s=speed(t);fastest=Math.max(fastest,s);if(path(t).low)slowLow=Math.min(slowLow,s)}
  assert.ok(fastest<SPRINT,'a running player can keep up: '+fastest)
  assert.ok(slowLow<WALK/2,'slow at the swoop')
  // The same for everyone: the path is the clock's alone.
  assert.deepEqual(path(12345.6),path(12345.6))
})

test('she rises from a hand, except at the bottom of a swoop, where she only swerves', () => {
  const highUp=lap.find(q=>!q.dip),bottom=lap.find(q=>q.dip===1)
  assert.deepEqual(dodge(dodgeAt+1,highUp),{up:0,aside:0})
  assert.ok(dodge(1,highUp).up>1.5)
  assert.equal(dodge(1,bottom).up,0);assert.ok(dodge(1,bottom).aside<=1.2)
  assert.ok(serverReach>=reach+1.2+2,'the server allows for the swerve and lag')
})

test('every night she is there; by day only sometimes, more often in August', () => {
  for(let d=0;d<40;d++)for(const m of [0,90,180,1380])assert.ok(night(at(d,m))&&present(at(d,m)),'night '+d+' '+m)
  assert.ok(!night(at(3,720)))
  const days=(from,n)=>{let on=0,all=0;for(let d=from;d<from+n;d++)for(let m=420;m<1200;m+=120){all++;if(present(at(d,m)))on++}return on/all}
  const dec=Math.ceil((Date.UTC(2026,11,5)-cityEpoch)/dayMs),aug=Math.ceil((Date.UTC(2026,7,3)-cityEpoch)/dayMs)
  const winter=days(dec,30),summer=days(aug,30)
  assert.ok(winter>.05&&winter<.4,'December days: '+winter)
  assert.ok(summer>winter&&summer>.3,'August days: '+summer)
  assert.equal(Math.round(cityMinutes(at(5,90))),90)
})

test('the server catch: close and low, once per identity a city day, then she is gone for a while', () => {
  const r=daamRun({rand:()=>.5})
  const t=at(2,60),q=path(t/1000)
  // A moment she is low and one she is high, this night.
  let tLow=t;while(!path(tLow/1000).low)tLow+=250
  let tHigh=tLow;while(path(tHigh/1000).y<2.5)tHigh+=250
  const lowAt=path(tLow/1000),highAt=path(tHigh/1000)
  const who=(x,z,o={})=>({uid:'uid-a',name:'Mari',room:'city',x,z,...o})
  assert.match(r.catch(who(lowAt.x,lowAt.z,{uid:''}),tLow),/Oota/)
  assert.match(r.catch(who(lowAt.x+20,lowAt.z),tLow),/kaugel/)
  assert.match(r.catch(who(lowAt.x,lowAt.z,{room:'shop-x'}),tLow),/kaugel/)
  assert.match(r.catch(who(highAt.x,highAt.z),tHigh+1500),/kaugel/,'not while she floats up high')
  assert.ok(caught(lowAt.x+1,lowAt.z,tLow+500),'lag: where she was half a second ago counts')
  assert.deepEqual(r.catch(who(lowAt.x+1,lowAt.z),tLow),{pay,line:1})
  assert.equal(r.view(tLow).gone,tLow+respawn(.5));assert.equal(r.view(tLow).by,'Mari')
  assert.match(r.catch(who(lowAt.x,lowAt.z,{uid:'uid-b'}),tLow+1000),/pole praegu/,'gone for everyone')
  assert.ok(respawn(0)>=4*60000&&respawn(1)<=8*60000)
  // Back later, but the same identity is paid once a city day.
  const later=tLow+respawn(.5)+1
  assert.equal(r.view(later).gone,0)
  assert.equal(r.catch(who(0,0),later,true),'already')
  assert.deepEqual(r.catch(who(0,0,{uid:'uid-b'}),later,true),{pay,line:2})
  const tomorrow=at(dayOf(later)+1,60)
  assert.deepEqual(r.catch(who(0,0),tomorrow,true),{pay,line:3})
  r.prune(tomorrow+1)
  assert.equal(q.y>0,true)
})

test('the message handler pays €50 into the purse and tells everyone she is gone', () => {
  const money=moneyStore(':memory:',{}),ladies=daamRun({rand:()=>0}),sent=[]
  const me={},other={},peers=new Map([[me,{uid:'uid-a'}],[other,{uid:'uid-b'}]])
  const w={ladies,money,peers,testClock:true,send:(s,m)=>sent.push([s,m])}
  const now=at(4,60),p={uid:'uid-a',name:'Mari',room:'city',x:0,z:0}
  money.open('uid-a','tab-aaaaaaaa',now)
  handler.daam({daam:{catch:true}},{s:me,p,now,c:{},w})
  assert.equal(sent.at(-1)[1].daam.error,'Daam on liiga kaugel')
  assert.equal(money.state('uid-a',now).cash,start)
  sent.length=0
  handler.daam({daam:{catch:true,test:true}},{s:me,p,now,c:{},w})
  assert.equal(money.state('uid-a',now).cash,start+pay)
  const mine=sent.find(([s,m])=>s===me&&m.daam)[1].daam,theirs=sent.find(([s])=>s===other)[1].daam
  assert.equal(mine.paid,pay);assert.equal(mine.mine,true);assert.ok(mine.gone>now)
  assert.equal(theirs.gone,mine.gone);assert.equal(theirs.paid,undefined)
  // Not on a live server, and not twice in a second.
  const live={...w,testClock:false},c={}
  handler.daam({daam:{catch:true,test:true}},{s:me,p:{...p,uid:'uid-c'},now:now+9e5,c,w:live})
  assert.match(sent.at(-1)[1].daam.error,/kaugel|siin/)
  const n=sent.length
  handler.daam({daam:{catch:true,test:true}},{s:me,p:{...p,uid:'uid-c'},now:now+9e5+10,c,w:live})
  assert.equal(sent.length,n)
  for(const bad of [null,1,'x',{},{catch:1}])handler.daam({daam:bad},{s:me,p,now,c:{},w})
  money.close()
})

test('her lines are short Estonian, she spits when caught, and each is listed for a woman\'s voice', () => {
  assert.ok(spits.every(l=>/^Ptüi!/.test(l)))
  for(const l of voiced){assert.ok(spoken(l),l);assert.ok(l.length<=60,l);assert.doesNotMatch(l,/€|\d/)}
  assert.equal(voiced.length,haunts.length+taunts.length+spits.length+1);assert.ok(voiced.includes(already))
  const all=collect()
  for(const l of voiced){const r=all.find(r=>r.id===voiceId(l));assert.ok(r,l);assert.equal(r.voice,'w',l)}
  assert.ok(low<1.5)
})
