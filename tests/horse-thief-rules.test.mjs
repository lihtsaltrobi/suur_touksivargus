import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/horse-thief-rules.js'
import {caps} from '../public/earn-rules.js'
import {moneyStore} from '../server/money.mjs'
import {cleanText} from '../public/progress-rules.js'
import {gateOf} from '../public/herd-rules.js'
import {pace,wind} from '../public/riding-rules.js'

test('B1800: the theft from start to end, given up and begun again, and once more',()=>{
  const s=R.fresh();for(const w of ['take','mount','caught','mount','quit','take','quit','take','mount','deliver'])assert.ok(R.next(s,w),w+' from '+s.step)
  assert.deepEqual(s,{step:'idle',runs:1,own:true});assert.ok(!R.next(s,'deliver'));assert.ok(!R.next(s,'mount'));assert.equal(s.runs,1);assert.ok(R.next(s,'take'))
})
test('B1800: what is saved comes back clean, a ride begins again at the paddock',()=>{
  assert.deepEqual(R.revive({step:'ride',runs:2.7,own:'x',more:1}),{step:'go',runs:2,own:true});for(const bad of [null,5,'x',{step:'kuu',runs:-4}])assert.deepEqual(R.revive(bad),R.fresh())
  assert.equal(cleanText(R.store,{step:'ride',runs:1,own:true,cash:9}),JSON.stringify({step:'go',runs:1,own:true}))
})
test('B1800: walking by with the sausage given stays quiet, running wakes the house',()=>{
  const go=(v,fed,day)=>{const run=R.newRun();run.fed=fed;let t=0;for(let d=40;d>3;d-=v*.05,t+=.05)if(R.noise(run,.05,d,v,day))return 1;return run.noise}
  assert.equal(go(6.5,false),1);assert.ok(go(3.2,false)<.5);assert.ok(go(3.2,true)<.2);assert.ok(go(3.2,false,true)>go(3.2,false))
  const run=R.newRun();run.noise=go(3.2,false)+R.gateWays.slow.noise;assert.ok(run.noise<R.wake);assert.ok(go(3.2,false)+R.gateWays.fast.noise>.6);R.noise(run,2,99,3);assert.ok(run.noise<.6)
})
test('B1800: the tractor is faster than a trot and slower than a gallop, and the way is short enough for one breath',()=>{
  assert.ok(R.tractorPace(20)>pace.trot&&R.tractorPace(20)<pace.gallop*.8)
  const way=Math.hypot(R.paddock.x-R.client.x,R.paddock.z-R.client.z);assert.ok(way>250&&way<600);assert.ok(way/pace.gallop<wind.lasts*2)
})
test('B1800: the patrol asks for the inspection and each answer leads on',()=>{
  assert.match(R.question,/Dokumendid ja hobuse tehnoülevaatus, palun/);assert.equal(new Set(R.answers.map(a=>a.id)).size,3)
  assert.ok(R.answers.some(a=>a.tractor)&&R.answers.some(a=>!a.tractor)&&R.answers.some(a=>a.fine===R.fine)&&R.answers.some(a=>a.breath));for(const a of R.answers)assert.ok(a.reply.length<220&&a.say.length<60)
  // The patrol stands by the straight way from the gate to the client.
  const g=gateOf(R.paddock),l=Math.hypot(R.client.x-g.x,R.client.z-g.z),d=Math.abs((R.client.x-g.x)*(g.z-R.officer.z)-(g.x-R.officer.x)*(R.client.z-g.z))/l;assert.ok(d<R.halt,'off the way '+d)
  assert.ok(R.passed(1760,17810)&&!R.passed(1800,17800)&&!R.passed(1760,18000))
})
test('B1800: a small pay inside its caps',()=>{
  assert.ok(R.pay<=caps[R.reason].each&&caps[R.reason].hour<=3*R.pay);assert.equal(R.payFor({stopped:'hambad'}),R.pay);assert.equal(R.payFor({stopped:'läbi'}),R.feared)
})
test('B1800: the server pays for the horse, not more than its price at once and not for every ride in the hour',()=>{
  const m=moneyStore(':memory:',{}),T='tab-aaaaaaaa';m.open('me',T,0);const was=m.state('me',0).cash;let seq=0
  const pay=(d,now)=>m.change('me',T,++seq,d,now,{why:R.reason}).result
  assert.deepEqual(pay(R.pay+1,1000),{ok:false,why:'earn'});assert.ok(pay(R.pay,1000).ok);assert.equal(m.state('me',1000).cash,was+R.pay);assert.equal(m.log('me')[0].why,R.reason)
  let got=R.pay;for(let i=0;i<10;i++)if(pay(R.pay,2000).ok)got+=R.pay
  assert.ok(got<=caps[R.reason].hour,'in one go '+got);assert.ok(pay(R.pay,2000+36e5).ok);m.close()
})
test('B1983: the tractor catches one who stands still, from wherever it comes',async()=>{
  const {tractorPace,turnPace,catches}=await import('../public/horse-thief-rules.js')
  for(const [x,z,a0] of [[26,2,0],[5,0,0],[0,7,1.6],[-4,-4,3]]){
    let q={x,z},a=a0,v=6,near=0,t=0;const dt=1/30
    for(;t<40&&near<=catches.time;t+=dt){
      const d=Math.hypot(q.x,q.z),turn=Math.atan2(Math.sin(Math.atan2(q.x,q.z)-a),Math.cos(Math.atan2(q.x,q.z)-a)),want=Math.min(tractorPace(d),d>2.5?99:0)*turnPace(d,turn)
      v+=(want-v)*Math.min(1,(want<v?3:1.2)*dt);a+=Math.max(-1.1*dt,Math.min(1.1*dt,turn));q={x:q.x-Math.sin(a)*v*dt,z:q.z-Math.cos(a)*v*dt};near=d<catches.near?near+dt:0
    }
    assert.ok(t<20,'caught after '+t.toFixed(1)+' s from '+[x,z])
  }
})
