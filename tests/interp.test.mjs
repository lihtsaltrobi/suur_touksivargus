import test from 'node:test'
import assert from 'node:assert/strict'
import {track} from '../public/interp.js'

const near=(u,v,e=1e-9)=>assert.ok(Math.abs(u-v)<=e,u+' vs '+v)

test('samples between snapshots, extrapolates a little past the newest and then holds',()=>{
  const k=track({lead:200})
  k.push({t:1000,x:0,y:0,z:0,a:0});k.push({t:1100,x:1,y:0,z:2,a:.2})
  near(k.sample(1050).x,.5);near(k.sample(1050).z,1);near(k.sample(1050).a,.1)
  near(k.sample(1150).x,1.5)
  near(k.sample(5000).x,3)
  near(k.sample(0).x,0)
})

test('ignores duplicates and packets older than the newest',()=>{
  const k=track()
  assert.ok(k.push({t:1000,x:0,y:0,z:0,a:0}))
  assert.ok(!k.push({t:1000,x:5,y:0,z:0,a:0}))
  assert.ok(k.push({t:1060,x:1,y:0,z:0,a:0}))
  assert.ok(!k.push({t:1030,x:9,y:0,z:0,a:0}))
  assert.ok(!k.push({t:NaN,x:9,y:0,z:0,a:0}))
  assert.equal(k.list.length,2)
})

test('turns the short way across ±π',()=>{
  const k=track()
  k.push({t:0,x:0,y:0,z:0,a:3.1});k.push({t:100,x:0,y:0,z:0,a:-3.1})
  assert.ok(Math.abs(k.sample(50).a)>3.1)
})

test('a teleport restarts the track and snaps the view',()=>{
  const k=track()
  k.push({t:0,x:0,y:0,z:0,a:0});k.step(0,.016)
  k.push({t:60,x:200,y:0,z:0,a:0})
  assert.equal(k.list.length,1)
  near(k.step(60,.016).x,200)
})

test('late and bunched packets never jump the view, and it settles on the path',()=>{
  // 10 m/s along x, a snapshot every 60 ms arriving in bursts, sampled at 60 fps.
  const k=track({behind:100}),speed=10
  let shown,worst=0,last
  const arrive=[]
  for(let t=0;t<=3000;t+=60)arrive.push({t,at:t+120+(t%240?0:90)})
  for(let now=0;now<3000;now+=1000/60){
    for(const s of arrive)if(s.at<=now&&!s.done){s.done=true;k.push({t:s.t,x:s.t/1000*speed,y:0,z:0,a:0})}
    shown=k.step(now-100,1/60)
    if(shown&&last!=null&&now>500)worst=Math.max(worst,Math.abs(shown.x-last))
    last=shown?.x
  }
  assert.ok(worst<speed/60*1.6,'worst step '+worst)
  near(shown.x,(3000-100-1000/60)/1000*speed,.3)
})

test('a sudden stop is corrected smoothly instead of snapping back',()=>{
  const k=track({behind:0})
  for(let t=0;t<=1000;t+=60)k.push({t,x:Math.min(t,600)/100,y:0,z:0,a:0})
  // Before the stop is known the view extrapolates past 6 m; afterwards it eases back.
  const k2=track({behind:0})
  for(let t=0;t<=600;t+=60)k2.push({t,x:t/100,y:0,z:0,a:0})
  let shown=k2.step(780,1/60),prev=shown.x
  assert.ok(prev>6.5)
  for(let t=660;t<=1000;t+=60)k2.push({t,x:6,y:0,z:0,a:0})
  let worst=0
  for(let n=1;n<120;n++){shown=k2.step(780+n*1000/60,1/60);worst=Math.max(worst,Math.abs(shown.x-prev));prev=shown.x}
  assert.ok(worst<.4,'worst step '+worst)
  near(shown.x,6,.01)
  near(k.sample(900).x,6)
})
