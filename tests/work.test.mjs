import test from 'node:test'
import assert from 'node:assert/strict'
import {jobs,byId,tiers,effect,payFor,payText,perkLine,fresh,revive,buy,next,wait,rested,done,courierJob,begin,step,count,status,ring} from '../public/work-rules.js'
import {routeFor} from '../public/jobs.js'
import {reward} from '../public/care-rules.js'

test('4–6 jobs at different places, each with pay, cooldown and two upgrade tiers',()=>{
  assert.ok(jobs.length>=4&&jobs.length<=6)
  assert.equal(new Set(jobs.map(j=>j.where)).size,jobs.length)
  for(const j of jobs){
    assert.ok(j.pay[0]>0&&j.cool>=0&&j.ups.length===2)
    assert.ok(j.ups[0].cost<j.ups[1].cost)
    assert.match(payText(j.id,0),/^€\d/)
  }
})
test('pay with upgrades rises tier by tier',()=>{
  assert.equal(payFor('courier',100,0),100)
  assert.equal(payFor('courier',100,1),115)
  assert.equal(payFor('courier',100,2),130)
  assert.equal(payFor('care',6,1),9)
  assert.equal(payText('courier',0),'€45–€110')
  assert.equal(payText('courier',1),'€52–€126')
  assert.equal(perkLine('courier',0),'')
  assert.equal(perkLine('courier',1),' · Uuendus: Suurem kott (+30 s, +15%)')
})
test('buying: next tier only, once per tier, never on too little money',()=>{
  let s=fresh()
  assert.match(buy(s,'windows',59).error,/maksab €60/)
  assert.match(buy(s,'windows',NaN).error,/maksab/)
  const a=buy(s,'windows',60)
  assert.equal(a.cost,60);assert.equal(a.state.tiers.windows,1);assert.equal(s.tiers.windows,undefined)
  s=a.state
  assert.equal(next(s,'windows').name,'Teleskoopvarras')
  s=buy(s,'windows',1000).state
  assert.equal(s.tiers.windows,2)
  assert.match(buy(s,'windows',1e6).error,/juba ostetud/)
  assert.ok(buy(s,'nope',100).error)
})
test('saved board is validated',()=>{
  assert.deepEqual(revive({tiers:{courier:2,taxi:9,care:-1,windows:1.5,x:1},until:{leaflets:5,windows:'a'}}),{tiers:{courier:2},until:{leaflets:5}})
  assert.deepEqual(revive(null),fresh())
})
test('cooldown after a round, per job',()=>{
  let s=done(fresh(),'windows',1000)
  assert.equal(wait(s,'windows',1000),180)
  assert.equal(rested(s,'windows',1000+179e3),false)
  assert.equal(rested(s,'windows',1000+180e3),true)
  assert.equal(rested(s,'leaflets',1000),true)
})
test('courier bag adds time and pay; taxi and care read the live tiers',()=>{
  const base=routeFor(0)
  assert.deepEqual(courierJob(base,0),base)
  const j=courierJob(base,2)
  assert.equal(j.seconds,base.seconds+60);assert.equal(j.pay,Math.round(base.pay*1.3))
  const t={need:{pay:6},goal:null}
  assert.equal(reward(t),6)
  tiers.care=2
  try{assert.equal(reward(t),12)}finally{delete tiers.care}
})
test('windows wipe faster with the squeegee; leaflets get more time',()=>{
  const pts=[{x:0,z:0},{x:10,z:0}]
  const secs=tier=>{
    let r=begin('windows',pts,tier),t=0,q={x:0,z:0}
    while(r.phase==='go'&&t<30){if(r.got[0]>=1)q={x:10,z:0};r=step(r,q,.1);t+=.1}
    assert.equal(r.phase,'done');return t
  }
  assert.ok(secs(1)<secs(0)*.7&&secs(2)<secs(1))
  assert.equal(begin('windows',pts,1).pay,33)
  assert.equal(begin('leaflets',pts,0).left,70)
  assert.equal(begin('leaflets',pts,2).left,120)
  let r=begin('leaflets',pts,0)
  r=step(r,{x:0,z:0},1);assert.equal(count(r),1)
  r=step(r,{x:50,z:50},70);assert.equal(r.phase,'late')
  assert.match(status(begin('windows',pts,1),{x:5,z:5}),/Uuendus: Kummilabidas \(1\.8 s\/aken, \+10%\)/)
})
test('ring gives spaced points and skips blocked spots',()=>{
  const pts=ring({x:0,z:0},5,18,60,x=>x>-1000)
  assert.equal(pts.length,5)
  for(const a of pts){const d=Math.hypot(a.x,a.z);assert.ok(d>=17.9&&d<=60.1)}
  assert.equal(ring({x:0,z:0},5,18,60,()=>false).length,0)
  assert.ok(byId.leaflets.n<=5)
})
