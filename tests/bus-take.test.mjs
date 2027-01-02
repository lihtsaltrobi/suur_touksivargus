// B2443: taking a city bus: who may be taken, its people, what the server allows, and the departure that is gone for everybody.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as B from '../public/bus-take-rules.js'
import {crosses,toLocal,toWorld,act} from '../public/carjack-rules.js'
import {lines,start,vehicleId,arrivals,running,board,trip,point} from '../public/transit.js'
import {tripAt,goners,gones} from '../public/transit-late.js'
import {validState} from '../server/state.mjs'
import {world} from '../server/msg/world.mjs'


const make=(mode=1,ref='9')=>lines([[mode,ref,'Lõpp',[0,0,1000,0,1000,0,1000,0],[20,500,1200,1900,2980]]])[0]
const r=make(),ids=Array.from({length:300},(_,i)=>(i%40)+':'+(70000+i*7))

test('a city bus and a trolleybus of one section are taken, nothing else',()=>{
  assert.ok(B.takeable(make(1)));assert.ok(B.takeable(make(2)));assert.equal(B.typeOf(make(2)),'Troll')
  for(const q of [make(4),make(8),make(16),make(1,'67'),{...r,special:true},{...r,fare:3},{...r,free:true},null])assert.ok(!B.takeable(q),JSON.stringify(q?.ref))
  assert.ok(B.atFront({x:1.9,z:-4.6}));for(const q of [{x:1.9,z:0},{x:1.9,z:4.6},{x:-1.9,z:-4.6},{x:4,z:-4.6}])assert.ok(!B.atFront(q))
})
test('the same people for everybody: a driver, four to ten riders, one of whom films, an old one and one who stays',()=>{
  const sizes=new Set(),moods=new Set()
  for(const id of ids){
    const l=B.riders(id);assert.deepEqual(l,B.riders(id));sizes.add(l.length);moods.add(B.moodOf(id));assert.ok(l.length>=4&&l.length<=10)
    for(const m of ['films','old','stays'])assert.equal(l.filter(q=>q.mood===m).length,1,id+' '+m)
    const d=B.driverOf(id);assert.ok(d.n>=0&&d.n<256&&(d.n&7)===0)
  }
  assert.equal(sizes.size,7);assert.ok(moods.has('scared')&&moods.has('holds')&&!moods.has('fights'))
})
test('on the way through the doors nobody is in another, and all keep inside the doorways',()=>{
  for(const id of ids)for(const shut of [false,true]){
    const way=B.wayFrom({x:3,z:-1}),T=B.times(B.moodOf(id),B.walkOf(way),shut),out=B.exits(id,T)
    assert.equal(out.filter(q=>q.at===null).length,1);assert.ok(out.some(q=>q.dir>0)&&out.some(q=>q.dir<0));assert.ok(B.clearAt(out)<16,'over in '+B.clearAt(out))
    for(let t=0;t<B.clearAt(out);t+=.05){
      const here=[];if(t<T.end)here.push(['taker',B.taker(t,T,way)]);if(t>=T.pull&&t<=T.out)here.push(['driver',B.driver(t,T)])
      for(const q of out)if(q.at!==null&&t>=q.at&&t<=q.at+q.lasts)here.push([q.i,B.exitAt(q,(t-q.at)/q.lasts)])
      for(let i=0;i<here.length;i++){
        const [a,p]=here[i]
        if(Math.abs(p.x-B.HALF)<.28)assert.ok(B.DOORS.some(z=>Math.abs(z-p.z)<.42),a+' through the side at '+p.z)
        for(let j=0;j<i;j++){const [b,q]=here[j],far=Math.hypot(p.x-q.x,p.z-q.z);assert.ok(far>.38,id+' '+a+' in '+b+' at '+t.toFixed(2)+': '+far.toFixed(2)+' '+JSON.stringify([p.x,p.z,q.x,q.z])+JSON.stringify(T))}
      }
    }
  }
})
test('on the pavement they go round the bus and each other, and all get somewhere',()=>{
  const car={x:100,z:50,a:.7},size=B.SIZE
  for(const id of ids.slice(0,60)){
    const T=B.times(B.moodOf(id),1),out=B.exits(id,T).filter(q=>q.at!==null).map(q=>({...q,end:q.at+q.lasts}));out.push({i:'driver',mood:B.moodOf(id),end:T.out,dir:-1,p:B.driver(T.out,T)})
    const all=[],gone=14;let close=9
    for(let t=0;t<75;t+=1/30){
      for(const q of out)if(!q.m&&t>=q.end){
        const l=q.p||B.exitAt(q,1),at=toWorld(car,l),W=(x,z)=>toWorld(car,{x,z})
        q.m={...at,a:0,i:0,since:0,steps:B.story(q.mood,{at,car,kerb:W(l.x+1.6,l.z),away:W(l.x+1.6,l.z+q.dir*15),off:W(l.x+1.6,l.z+q.dir*50)})};all.push(q)
      }
      for(const q of all){
        const free=(x,z)=>all.every(o=>o===q||Math.hypot(o.m.x-x,o.m.z-z)>.5||Math.hypot(o.m.x-q.m.x,o.m.z-q.m.z)<Math.hypot(o.m.x-x,o.m.z-z)+1e-9)
        q.did=act(q.m,1/30,{car,size,gone:t>gone,free});const l=toLocal(car,q.m)
        assert.ok(t>gone||Math.abs(l.x)>size[0]/2+.05||Math.abs(l.z)>size[1]/2+.05,id+' '+q.i+' in the bus at '+t.toFixed(1))
        for(const o of all)if(o!==q)close=Math.min(close,Math.hypot(o.m.x-q.m.x,o.m.z-q.m.z))
      }
    }
    assert.ok(close>.3,id+' as close as '+close.toFixed(2))
    for(const q of all)assert.ok(Math.hypot(q.m.x-car.x,q.m.z-car.z)>9,id+' '+q.mood+' still at it: '+q.m.i+' '+JSON.stringify(toLocal(car,q.m)))
  }
})
test('whoever waits steps back from the bus',()=>{
  const car={x:0,z:0,a:0},[go]=B.backOff(car,{x:1.9,z:2},()=>true);assert.ok(go.go.x>B.HALF+1.4&&go.back);assert.equal(B.backOff(car,{x:1.9,z:2},()=>false)[0].do,'look')
})

// ---- The server.
const t0=(()=>{for(let k=3e6;;k++){const s=start(r,k);for(let t=s+60;t<s+200;t++){const q=trip(r,t-s);if(q?.state==='wait'&&q.next>1)return {k,t}}}})(),now=t0.t*1000
const id=vehicleId(r,t0.k).replace(/^[^:]+/,'0'),at=point(r,trip(r,t0.t-start(r,t0.k)).d),me={id:7,room:'city',x:at.x+3,z:at.z},rec={id,at:now,by:7,x:at.x,z:at.z,a:1}
const key='bus:'+id,ride={type:'Bus',id:'bus:'+id,x:at.x,z:at.z,a:1,owner:7},only=i=>i===0?r:null
const word=(change,values={},p=me,t=now)=>B.judge(change,values,p,t,only)
test('the server: only one who stands at a bus that runs, and a ride only from a bus just taken',()=>{
  assert.equal(word({[key]:{...rec}}),'');assert.equal(word({[key]:{...rec}},{},{...me,x:at.x+60}),'far');assert.equal(word({[key]:{...rec,by:8}}),'shape')
  assert.equal(word({[key]:{...rec,id:'5:'+t0.k}}),'shape');assert.equal(word({['bus:5:'+t0.k]:{...rec,id:'5:'+t0.k}}),'trip')
  assert.equal(word({[key]:{...rec}},{},me,now+864e5),'trip')
  assert.equal(word({[key]:{...rec}},{[key]:{...rec,by:8}}),'had');assert.equal(word({[key]:{...rec}},{[key]:{...rec,by:8,at:now-2e4}}),'')
  const done={...rec,taken:now+9e3,until:1}
  assert.equal(word({[key]:{...done}}),'order');assert.equal(word({[key]:{...done}},{[key]:rec}),'order')
  const c={[key]:{...done},['ride:bus:'+id]:ride};assert.equal(word(c,{[key]:rec}),'');assert.equal(c[key].until,B.over(r,t0.k))
  assert.equal(word({['ride:bus:'+id]:ride},{[key]:rec}),'ride');assert.equal(word({['ride:bus:'+id]:{...ride,x:5}},{['ride:bus:'+id]:ride}),'')
  assert.equal(word({[key]:null},{[key]:rec}),'');assert.equal(word({[key]:null},{[key]:c[key]}),'gone');assert.equal(word({[key]:null},{[key]:c[key]},me,c[key].until+1),'')
  assert.deepEqual(B.spent({[key]:c[key],a:1},now),[]);assert.deepEqual(B.spent({[key]:c[key]},c[key].until+1),[key])
  assert.ok(validState('city',{[key]:rec}));assert.ok(!validState('city',{['bus:1:1']:rec}))
})
test('through the message itself: the two words, and a false one comes back',()=>{
  const state={values:{},rev:0},sent=[],w={line:only,room:()=>state,peers:new Map(),send:(s,m)=>sent.push(m),inRoom:(k,m)=>sent.push(m),all:()=>{}},c={credits:99}
  const say=(change,p=me)=>world.change({change,rev:state.rev,seq:1},{s:{},p:{...p,ride:''},id:p.id,c,w,now})
  say({[key]:rec},{...me,x:at.x+90});assert.equal(state.rev,0);assert.equal(sent.at(-1).retry,1)
  say({[key]:rec});assert.equal(state.rev,1);assert.ok(state.values[key])
  say({[key]:null});assert.ok(!(key in state.values))
})

// ---- The departure is gone.
test('a bus driven off with is on no trip any more, and the board says so; the next one comes at its time',()=>{
  const k=3e6,s=start(r,k),i=2,come=arrivals(r,i,s+50,3)
  const first=come[0],kk=Number(first.id.split(':')[1]),t=Math.max(s+50,start(r,kk)+1)
  const at=point(r,r.stops[i],4),before=board([r],at.x,at.z,t)[0]
  goners([first.id])
  const after=board([r],at.x,at.z,t)[0]
  assert.ok(!running(r,t).includes(kk));assert.equal(tripAt(r,kk,t),null);assert.ok(!arrivals(r,i,t,5).some(a=>a.id===first.id))
  assert.ok(Math.abs(after.etas[0]-before.etas[1])<1e-6);assert.ok(Math.abs(after.lost[0]-before.etas[0])<1e-6);assert.equal(before.lost,undefined)
  assert.deepEqual(B.goneOf({['bus:'+first.id]:{id:first.id,taken:1,until:5},'bus:9:1':{id:'9:1'}}),[[first.id,.005]])
  goners([]);assert.equal(gones.size,0);assert.ok(tripAt(r,kk,t))
})
