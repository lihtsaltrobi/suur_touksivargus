// B1183 (M115): passers-by in company walk side by side away from the road, in file where it is narrow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {joins,company,outward,pull,share,side,behind,catchUp} from '../public/company-rules.js'
import {swerve} from '../public/give-way-rules.js'
import {sampler} from '../public/traffic.js'
import {note} from '../public/traffic-turns.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1183 a later walker of a stretch often joins the one before, a third now and then, never a fourth', () => {
  let a=0,b=0
  for(let i=0;i<2000;i++){if(joins('t,'+i,1))a++;if(joins('t,'+i,2))b++;assert.equal(joins('t,'+i,3),false)}
  assert.ok(a>2000*(share-.1)&&a<2000*(share+.1),String(a));assert.ok(b>200&&b<a,String(b))
  assert.equal(joins('t,7',1),joins('t,7',1))
})

test('B1183 beside the leader away from the road, a third behind between them, in file where it is narrow', () => {
  // A way of 40 s and back at 1 m/s along +x, the free side at +z, with no room between 10 and 20 m.
  let asked=0
  const make=place=>company(80,1,place,(t,o)=>{asked++;const x=t<40?t:80-t;o.x=0;o.z=x>10&&x<20?0:side})
  const at=(f,t)=>{const {x,z,back}=f(t),u=((t-back)%80+80)%80;return {x:(u<40?u:80-u)+x,z,back}},one=make(1),third=make(2)
  assert.ok(Math.abs(at(one,5).x-5)<1e-6&&Math.abs(one(5).z-side)<1e-6)
  assert.ok(Math.abs(one(16).back-behind)<1e-6&&one(16).z===0);assert.ok(Math.abs(third(5).back-behind)<1e-6&&Math.abs(third(5).z-side/2)<1e-6);assert.ok(Math.abs(third(17).back-2*behind)<1e-6)
  assert.ok(Math.abs(at(one,39.9).z-side)<1e-6&&Math.abs(at(one,40.1).z-side)<1e-6,'where the way turns back they turn on the spot, no side is changed')
  // Never where there is no room, never a jump, and the same whoever asked for what before.
  let was=at(one,0)
  for(let t=.05;t<200;t+=.05){
    const q=at(one,t);assert.ok(t>90||Math.hypot(q.x-was.x,q.z-was.z)<.1,t+'');if(q.x>10.6&&q.x<19.4)assert.ok(q.z<.01,q.x+' '+q.z);was=q
    const other=at(make(1),t);assert.ok(Math.abs(other.x-q.x)+Math.abs(other.z-q.z)<1e-9)
    if(t>90)t+=1.7
  }
  asked=0;const f=make(1);for(let t=0;t<800;t+=.05)f(t);assert.ok(asked<=82,'each place is looked at once: '+asked)
  // A leg along +x: one at z=1.5 going +x (heading pi/2) has the road on its left, so away is its right.
  const legs=[{from:[0,0],to:[10,0]},{from:[10,0],to:[10,30]}]
  assert.equal(outward(legs,5,1.5,1,0),1);assert.equal(outward(legs,5,-1.5,1,0),-1);assert.equal(outward(legs,5,1.5,-1,0),-1)
  assert.equal(outward(legs,11.5,20,0,1),-1,'the nearest leg counts')
})

test('B1183 catching up is gradual', () => {
  assert.equal(pull(0,10,.1),catchUp*.1);assert.equal(pull(5,5.01,.1),5.01)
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
    "pass=swerve(X,Z,up,hx,hz,nearbyPeople(obstacles,X,Z,roadBeside,neighbors),actor.position,rec.crew)","if(rec.mate&&!fright&&!rec.talking&&!still&&held===heldWas&&prev!==null)held=companyPull(held,rec.mate.lag(),",
    "besideAt=path&&rec.mate?companyOf(path.seconds,speed,matePlace,","s=awayFromRoad(legs,x,z,hx,hz)*companySide","if(by){X+=by.x;Z+=by.z;"])assert.ok(r.includes(s),s)
  assert.ok(!/(const|let|function)\s+(joinsGroup|awayFromRoad|companyOf|companyPull|companySide)\b|[,{]\s*(joinsGroup|awayFromRoad|companyOf|companyPull|companySide)\s*=/.test(r),'not shadowed')
})

test('B2173 one beside another goes on as they went only till the way turns, and not by a way over a corner', () => {
  const way=sampler([[0,0],[10,0],[10.2,.01],[10.2,8],[10.2,0],[10,0],[0,0]],1);way.now(5)
  assert.equal(way.straight(),Infinity);way.now(9.8);way.peek(3);assert.ok(Math.abs(way.straight()-.4)<.02,way.straight()+'');way.now(18.1);assert.ok(way.straight()<.15)
  const o={actor:{position:{x:0,y:0,z:0},rotation:{y:0}},till:1.1},go=(t,x,z,till)=>{o.actor.position.x=x;o.actor.position.z=z;o.till=till;note(o,t);return o.go}
  note(o,1);assert.equal(go(1.2,.1,.1,9).known,false);assert.equal(go(1.4,.1,.3,9).known,true);assert.ok(Math.abs(o.go.vz-1)<1e-9)
})
