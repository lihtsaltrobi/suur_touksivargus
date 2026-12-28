// B1183 (M115): passers-by in company walk side by side away from the road, in file where it is narrow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {joins,spot,outward,pull,towards,swing,share,side,behind,catchUp,turn} from '../public/company-rules.js'
import {swerve} from '../public/give-way-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1183 a later walker of a stretch often joins the one before, a third now and then, never a fourth', () => {
  let a=0,b=0
  for(let i=0;i<2000;i++){if(joins('t,'+i,1))a++;if(joins('t,'+i,2))b++;assert.equal(joins('t,'+i,3),false)}
  assert.ok(a>2000*(share-.1)&&a<2000*(share+.1),String(a));assert.ok(b>200&&b<a,String(b))
  assert.equal(joins('t,7',1),joins('t,7',1))
})

test('B1183 beside the leader away from the road, a third behind between them, in file where it is narrow', () => {
  assert.deepEqual(spot(1,true,1),{across:side,back:0});assert.deepEqual(spot(1,true,-1),{across:-side,back:0})
  assert.deepEqual(spot(2,true,1),{across:side/2,back:behind})
  assert.deepEqual(spot(1,false,1),{across:0,back:behind});assert.deepEqual(spot(2,false,-1),{across:0,back:2*behind})
  // A leg along +x: one at z=1.5 going +x (heading pi/2) has the road on its left, so away is its right.
  const legs=[{from:[0,0],to:[10,0]},{from:[10,0],to:[10,30]}]
  assert.equal(outward(legs,5,1.5,1,0),1);assert.equal(outward(legs,5,-1.5,1,0),-1);assert.equal(outward(legs,5,1.5,-1,0),-1)
  assert.equal(outward(legs,11.5,20,0,1),-1,'the nearest leg counts')
})

test('B1183 catching up, moving over and turning round are all gradual', () => {
  assert.equal(pull(0,10,.1),catchUp*.1);assert.equal(pull(5,5.01,.1),5.01)
  assert.equal(towards(0,.65,.1),.09000000000000001);assert.equal(towards(.6,.65,.1),.65)
  assert.ok(Math.abs(swing(0,Math.PI-.1,.1)-turn*.1)<1e-9);assert.ok(Math.abs(swing(3,-2.5,.1)-(3+turn*.1))<1e-9,'the short way round')
  assert.ok(Math.abs(swing(1,1.05,.1)-1.05)<1e-9)
})

test('B1183 walkers do not step round their own company', () => {
  const mate={x:0,y:0,z:1.1},self={x:0,y:0,z:0}
  assert.ok(swerve(0,0,0,0,1,[mate],self));assert.equal(swerve(0,0,0,0,1,[mate],self,[self,mate]),null)
})

test('B1183 road-art.js gives a mate its leader\'s route, place, pace, habit and need, and walks it beside', () => {
  const r=read('road-art.js')
  for(const s of ["const mate=walk&&!officer&&!coder&&!wheels&&company&&joinsGroup(id,company.members)?company:null",
    "...(mate?mate.need:need)!=null&&{need:mate?mate.need:need,spot:busy}","const offset=mate?(index++,mate.offset):index++*29,speed=mate?mate.speed:",
    "legs=walk&&(mate?mate.legs:route(","const hurry=mate?mate.hurry:walk?keen(id):0","const habit=mate?mate.habit:walk?walkerHabit(id):null",
    "pass=swerve(X,Z,up,hx,hz,nearbyPeople(obstacles,X,Z,giveLook+.1,neighbors),actor.position,rec.crew)","if(rec.mate&&!fright&&!rec.talking&&!still&&held===heldWas&&prev!==null)held=companyPull(held,rec.mate.lag(),",
    "mateOut=awayFromRoad(legs,X,Z,hx,hz)","mateYaw=mateYaw==null?heading:companySwing(mateYaw,heading,g)"])assert.ok(r.includes(s),s)
  assert.ok(!/(const|let|function)\s+(joinsGroup|awayFromRoad|companySwing|companySpot|companyPull|companyEase|companyEvery)\b|[,{]\s*(joinsGroup|awayFromRoad|companySwing|companySpot|companyPull|companyEase|companyEvery)\s*=/.test(r),'not shadowed')
})
