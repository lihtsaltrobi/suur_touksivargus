import {test} from 'node:test'
import assert from 'node:assert/strict'
import {travel,wayAt,phases,gustAt,blow,LULL,MOSTLY,SPEED,GUSTS,hourly,strength,slant,setAir,air,bend,gust} from '../public/wind-rules.js'
import {breeze} from '../public/blaze-rules.js'
import {windOf} from '../public/sail-rules.js'
import {windAt} from '../public/glider-rules.js'
import {toomasTurn} from '../public/oldtown-rules.js'
import {drift} from '../public/volfog-rules.js'

const angle=(a,b)=>Math.abs(Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z))
test('B1258: the way of the wind turns slowly and wide, and is that of the air that carries the gusts',()=>{
  let widest=0
  for(let t=0;t<12000;t+=5){
    const a=wayAt(t),b=wayAt(t+1),p=travel(t),q=travel(t+.5),l=Math.hypot(q[0]-p[0],q[1]-p[1])
    assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-9)
    assert.ok(angle(a,b)<.006,'under a third of a degree a second')
    assert.ok(angle({x:(q[0]-p[0])/l,z:(q[1]-p[1])/l},a)<.005)
    widest=Math.max(widest,angle(a,MOSTLY))
  }
  assert.ok(widest>.8&&widest<1.1,String(widest))
  // Within ten minutes one sees that it has turned.
  assert.ok([0,1000,5000,9000].every(t=>{let m=0;for(let k=0;k<600;k+=20)m=Math.max(m,angle(wayAt(t),wayAt(t+k)));return m>.2}))
})
test('B1258: a gust runs downwind, comes and dies away smoothly, and no place jumps',()=>{
  const at=(x,z,t)=>gustAt(x,z,phases(t))
  // What blows here now blows a little later further on.
  for(const [x,z,t] of [[0,0,100],[-3000,1500,7777],[117000,115000,5e6]]){const a=travel(t),b=travel(t+4);assert.ok(Math.abs(at(x,z,t)-at(x+b[0]-a[0],z+b[1]-a[1],t+4))<1e-4)}
  let low=1,high=0,mean=0,step=0,n=0
  for(let t=0;t<3000;t+=.25){const v=at(400,200,t);low=Math.min(low,v);high=Math.max(high,v);mean+=v;n++;step=Math.max(step,Math.abs(at(400,200,t+1/60)-v))}
  assert.ok(low<.05&&high>.95&&mean/n>.4&&mean/n<.6,[low,high,mean/n].join())
  assert.ok(step<.02,'no jump between two frames: '+step)
  assert.ok(GUSTS.every(([l])=>l/SPEED>6&&l/SPEED<40),'seconds, not minutes')
  assert.ok(blow(0,0,phases(0))>=LULL&&blow(0,0,phases(0))<=1)
})
test('B1258: a crown answers the gust later than its leaves and the air do',()=>{
  // Late by a second it feels what blew here a second ago (the way hardly turns meanwhile).
  for(let t=50;t<400;t+=17)assert.ok(Math.abs(gustAt(300,90,phases(t),1)-gustAt(300,90,phases(t-1)))<.12)
  assert.ok(gust.includes('windWay')&&gust.includes('windGusts'))
  assert.equal(bend(3,4,1,10,2),0,'the trunk stands')
})
test('B1258: calm in the evening, fresh after noon, and a storm asks no hour',()=>{
  const clear={cloud:0,rain:0},storm={cloud:1,rain:1,name:'Äike'}
  assert.ok(strength(clear,21*60)<.35&&strength(clear,14*60)>.5)
  assert.ok(strength(storm,21*60)>1.9&&strength(storm,21*60)===strength(storm,14*60))
  assert.equal(strength(clear),.45,'without a clock as before');assert.equal(hourly(null),1)
  for(let m=0;m<1440;m++)assert.ok(Math.abs(hourly(m)-hourly(m+1))<.01)
})
test('B1258: smoke, sail, wing, mist, Vana Toomas and the rain follow the same wind',()=>{
  for(const t of [0,660,1320,2222]){
    setAir(t);const w=wayAt(t),same=(x,z)=>angle({x,z},w)<1e-6
    assert.ok(same(...breeze(1,50,60)));assert.ok(same(windOf(1,t).x,windOf(1,t).z));assert.ok(same(windAt(1,t).x,windAt(1,t).z))
    assert.ok(same(...drift([0,0],.1,1)))
    const a=toomasTurn(0,0);assert.ok(angle({x:Math.cos(a),z:-Math.sin(a)},w)<.01)
  }
  setAir(0);assert.ok(Math.abs(air.x*air.z)>0)
  assert.ok(slant(2,19)>slant(.45,19)&&slant(2,19)<.4&&slant(2,2.2)<=1.1)
})
