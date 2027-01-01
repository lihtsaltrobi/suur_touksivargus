// B2369: how the traffic's lorries with trailers take a corner, and who waits for whom there.
import test from 'node:test'
import assert from 'node:assert/strict'
import {longTurn,sweep} from '../public/long-turn-rules.js'
import {turnsOf,goLong,claims,letGo,onGround,clearOfTurn} from '../public/long-turn.js'
import {lanePath} from '../public/lane-path.js'
import {onWay} from '../public/traffic.js'
import {clearance,roomAt} from '../public/spacing.js'

const street=(w,o)=>({right:w/2-o,left:w/2+o,middle:o,half:1.75})
const corner=(a,b,t)=>({t,before:30,after:30,in:street(a,1.52),out:street(b,1.52)})
// The corner every car took: 4.5 m before it to 4.5 m behind.
function easy(t){
  const out=[[-30,0]]
  for(let k=0;k<=6;k++){const f=k/6,g=1-f;out.push([-4.5*g*g+4.5*f*f*Math.cos(t),4.5*f*f*Math.sin(t)])}
  return [...out,[30*Math.cos(t),30*Math.sin(t)]]
}
const on=(p,t)=>[...p,[30*Math.cos(t),30*Math.sin(t)]]

test('B2369: a trailer goes less over the kerb than behind the easy corner, and never much over it where that did well',()=>{
  for(const type of ['Rig','Timber'])for(const [a,b] of [[7,7],[8,7],[10,8]])for(const t of [Math.PI/2,-Math.PI/2,.9,-.9]){
    const w=corner(a,b,t),was={},now={},p=longTurn(type,w)
    assert.ok(p,type+a+b+t)
    sweep(type,w,easy(t),was);sweep(type,w,on(p,t),now)
    assert.ok((now.kerb||0)<=Math.max(was.kerb||0,.5)+.1,[type,a,b,t,was.kerb,now.kerb].join())
  }
  const was={},now={},w=corner(7,7,-Math.PI/2)
  sweep('Timber',w,easy(w.t),was);sweep('Timber',w,on(longTurn('Timber',w),w.t),now)
  assert.ok(was.kerb>2&&now.kerb<1,was.kerb+' -> '+now.kerb)
})

test('B2369: the line of a long turn begins and ends in the lane and has no sideways jump',()=>{
  for(const t of [Math.PI/2,-Math.PI/2,.9,-.9]){
    const p=longTurn('Rig',corner(8,8,t)),[x,y]=p.at(-1)
    assert.ok(Math.abs(p[0][1])<.01,'from its lane')
    assert.ok(Math.abs(-x*Math.sin(t)+y*Math.cos(t))<.01,'back in its lane')
    for(let i=2;i<p.length;i++){
      const a=Math.atan2(p[i-1][1]-p[i-2][1],p[i-1][0]-p[i-2][0]),b=Math.atan2(p[i][1]-p[i-1][1],p[i][0]-p[i-1][0])
      assert.ok(Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))<.6,'at '+i)
    }
  }
})

const leg=(from,to)=>({from,to,len:Math.hypot(to[0]-from[0],to[1]-from[1]),width:8})
const legs=[leg([0,0],[60,0]),leg([60,0],[60,60])]
test('B2369: only a lorry with a trailer swings out',()=>{
  const car=lanePath(legs,()=>1.52),rig=lanePath(legs,()=>1.52,false,'Rig')
  const out=l=>Math.min(...l.filter(p=>p[0]<57).map(p=>p[1]))
  assert.ok(Math.abs(out(car)-1.52)<.01)
  assert.ok(out(rig)<1.2,'out to the left before a turn to the right: '+out(rig))
})

const lorry=(seat=1)=>turnsOf(onWay({line:lanePath(legs,()=>1.52,false,'Rig'),closed:false},6),'Rig',6,seat)
const at={x:40,y:0,z:1.5},yaw=-Math.PI/2
const car=(x,z,a=0,v=0)=>({ride:true,x,y:0,z,a,v,seat:9})
test('B2369: it waits before the turn while somebody is on the ground it needs, and not for ever',()=>{
  const me=lorry(),turn=me.list[0]
  assert.ok(turn&&turn.ground.length>10)
  const u=turn.from-.5,there=[car(58.5,8)]
  assert.ok(onGround(turn.ground,58.5,8,0,2.4))
  assert.ok(goLong(me,u,100,there,at,yaw,false)<4)
  assert.ok(goLong(me,u,105,there,at,yaw,false)<4)
  assert.equal(goLong(me,u,121,there,at,yaw,false),Infinity);assert.equal(me.on,null)
  letGo(me)
  assert.equal(goLong(me,u,130,[],at,yaw,false),Infinity);assert.equal(me.on,turn)
  const other=lorry(2)
  assert.ok(goLong(other,u,130,[],at,yaw,false)<4,'two do not turn on the same ground')
  goLong(me,turn.to+.1,131,[],at,yaw,false);assert.equal(me.on,null)
  assert.equal(goLong(other,u,131,[],at,yaw,false),Infinity);letGo(other)
})
test('B2369: a lorry held up in its turn gives the ground back',()=>{
  const me=lorry(),turn=me.list[0],u=turn.from+1
  goLong(me,turn.from-.5,10,[],at,yaw,false)
  for(let t=10.1;t<18;t+=.1)goLong(me,u,t,[],at,yaw,false)
  assert.equal(me.on,null);const out=[];claims(me,0,out);assert.equal(out.length,0)
})
test('B2369: the others stay off the ground of a turn, and who is on it drives on',()=>{
  const me=lorry(),turn=me.list[0],out=[]
  goLong(me,turn.from-.5,10,[],at,yaw,false);claims(me,0,out)
  assert.ok(out.length>10)
  const bend=seat=>({seat,on:false,tows:false,x1:.5,z1:.5,x2:.5,z2:.5})
  // Down the other street towards the corner from above.
  const g=turn.ground.reduce((a,b)=>b.z>a.z?b:a)
  assert.ok(clearance({x:g.x,y:0,z:g.z+8},0,false,out,false,1,bend(5))<7)
  assert.equal(clearance({x:g.x,y:0,z:g.z+8},0,false,out,false,1,bend(1)),Infinity,'not itself')
  assert.equal(clearance({x:g.x,y:0,z:g.z-4},0,false,out,false,1,bend(5)),Infinity,'on it already')
  letGo(me)
})
test('B2369: a lorry comes into sight with room for its trailer and not in a turn',()=>{
  const me=lorry(),{from,to}=me.list[0]
  assert.equal(clearOfTurn(me,(from+to)/2),false);assert.equal(clearOfTurn(me,0),true)
  assert.equal(roomAt([car(0,-12)],0,0,1000),true)
  assert.equal(roomAt([car(0,-12)],0,0,2000,[0,1]),false)
})
