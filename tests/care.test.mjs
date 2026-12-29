import test from 'node:test'
import assert from 'node:assert/strict'
import {needs,needOf,begin,accept,cancel,follow,step,abandoned,reward,status,place,enter,keep,lead,lost,piggy,canCarry,shoulder,putDown} from '../public/care-rules.js'

import {names,ways as asking,lookOf} from '../public/helper-folk.js'
// B2258: an old man or woman of the list asks for it.
const who=(kind,sex='m')=>{const n=names.find(q=>q.age==='o'&&q.sex===sex),way=asking[kind].find(w=>w.sex===sex&&(!w.age||w.age.includes('o')));return {...n,title:'Härra',who:'Härra '+n.n,look:lookOf(n),way}}
const need=(k,sex)=>needOf(k,who(k,sex))
// One straight road along x at z=0, 10 m wide, and a short street across it.
const ways=[{line:[[-200,0],[200,0]],width:10},{line:[[0,-200],[0,200]],width:4}]
// Front doors along the road, their wall 12 m off it: a stairwell or a porch, and an office's lobby.
const doors=[-60,-20,100,140].map((x,i)=>({x,z:11.2,nx:0,nz:-1,kind:['stair','porch','stair','lobby'][i]}))
// The player walks a few metres ahead of the resident towards the goal.
function lead3(t){
  for(let i=0;i<4000&&t.phase==='help';i++){
    const dx=t.goal.x-t.at.x,dz=t.goal.z-t.at.z,g=Math.hypot(dx,dz)||1
    t=step(t,{x:t.at.x+dx/g*3,z:t.at.z+dz/g*3},.1)
  }
  return t
}

test('every need has a short talk, a thank-you, a neutral no and a pay',()=>{
  assert.deepEqual(needs.map(q=>[q.kind,q.pay]),[['cross',6],['home',10],['bags',5],['cat',8]])
  for(const {kind} of needs)for(const sex of ['m','w']){const q=need(kind,sex);assert.ok(q.lines.length===3&&q.thanks&&q.later&&q.pay>0&&q.who&&q.whose&&q.cat)}
})
test('a follower keeps its distance, stops when left behind and never outruns its pace',()=>{
  assert.deepEqual(follow({x:0,z:0},{x:1,z:0},1),{x:0,z:0})
  assert.deepEqual(follow({x:0,z:0},{x:lead+1,z:0},1),{x:0,z:0})
  const a=follow({x:0,z:0},{x:5,z:0},1,1.3);assert.ok(Math.abs(a.x-1.3)<1e-9&&a.z===0)
  const b=follow({x:0,z:0},{x:2,z:0},1,1.3);assert.ok(Math.abs(b.x-(2-keep))<1e-9)
})
test('walking someone across the road: only after accepting, done at the far verge',()=>{
  const spot=place(need('cross'),ways,30,0,()=>0,()=>true,5,20)
  assert.ok(spot&&Math.abs(spot.at.z)>5&&Math.sign(spot.goal.z)===-Math.sign(spot.at.z))
  let t=begin(need('cross'),spot.at,spot)
  assert.equal(step(t,spot.goal,1),t);assert.equal(status(t,spot.at),'')
  t=accept(t);assert.equal(t.phase,'help');assert.match(status(t,spot.at),/üle tee/)
  // Waiting on the far side, more than lead metres off, nobody follows.
  assert.deepEqual(step(t,{x:spot.goal.x,z:spot.goal.z*2},1).at,t.at)
  t=lead3(t)
  assert.equal(t.phase,'done');assert.equal(reward(t),6)
})
test('walking someone home pays more for a longer walk and gives up when left far behind',()=>{
  const spot=place(need('home'),ways,30,0,()=>.5,()=>true,12,45,doors)
  const d=Math.hypot(spot.goal.x-spot.at.x,spot.goal.z-spot.at.z)
  assert.ok(d>=50&&d<=160,String(d))
  let t=accept(begin(need('home'),spot.at,spot))
  assert.equal(reward(t),10+Math.floor(d/40))
  t=lead3(t)
  assert.equal(t.phase,'done')
  const u=accept(begin(need('home'),spot.at,spot))
  assert.ok(!abandoned(u,{x:spot.at.x+10,z:spot.at.z})&&abandoned(u,{x:spot.at.x+lost+1,z:spot.at.z}))
})
test('dropped things and the lost cat are found, then handed back beside the resident',()=>{
  const bags=place(need('bags'),ways,30,0,()=>0,()=>true,5,20)
  assert.equal(bags.spots.length,3)
  let t=accept(begin(need('bags'),bags.at,bags))
  assert.match(status(t,bags.at),/korja kokku 3 asja/)
  t=step(t,bags.spots[0],.1);assert.equal(t.carry,1)
  for(const s of bags.spots)t=step(t,s,.1)
  assert.equal(t.phase,'help');assert.match(status(t,{x:bags.at.x+20,z:bags.at.z}),/vii asjad/)
  t=step(t,bags.at,.1);assert.equal(t.phase,'done')
  const cat=place(need('cat'),ways,30,0,()=>0,()=>true,5,20)
  let c=accept(begin(need('cat'),cat.at,cat))
  const far=Math.hypot(cat.spots[0].x-cat.at.x,cat.spots[0].z-cat.at.z);assert.ok(far>=20&&far<=65)
  assert.equal(step(c,cat.at,.1).phase,'help')
  c=step(step(c,cat.spots[0],.1),cat.at,.1);assert.equal(c.phase,'done');assert.equal(reward(c),8)
})
test('giving up clears the task, and no spot is found inside buildings',()=>{
  const spot=place(need('bags'),ways,30,0,()=>0,()=>true,5,20)
  const t=cancel(accept(begin(need('bags'),spot.at,spot)))
  assert.equal(t.phase,'off');assert.equal(status(t,spot.at),'');assert.equal(step(t,spot.at,.1),t)
  assert.equal(place(need('cross'),ways,30,0,()=>0,()=>false),null)
  // The narrow street alone is no road to walk someone across.
  assert.equal(place(need('cross'),[ways[1]],0,30,()=>0,()=>true),null)
})

test('B1796: home is the front door of a dwelling, and he goes in there; no such house near, no task',()=>{
  const spot=place(need('home'),ways,30,0,()=>.5,()=>true,12,45,doors)
  assert.ok(doors.some(d=>Math.hypot(d.x-spot.goal.x,d.z-spot.goal.z)<1&&d.kind!=='lobby'))
  assert.equal(place(need('home'),ways,30,0,()=>.5,()=>true,12,45,[]),null)
  assert.equal(place(need('home'),ways,30,0,()=>.5,()=>true,12,45,doors.map(d=>({...d,kind:'lobby'}))),null)
  const home=spot.goal,from={x:home.x+home.nx*2,z:home.z+home.nz*2}
  assert.deepEqual(enter(from,home,0),from)
  const step=enter(from,home,1.2+2/1.1);assert.ok(Math.hypot(step.x-home.x,step.z-home.z)<.05)
  assert.equal(enter(from,home,8),null)
})

test('B1797: the lost one rides on the back to the door, is put down beside the player, and walks home briskly',()=>{
  const spot=place(need('home'),ways,30,0,()=>.5,()=>true,12,45,doors)
  const asked=begin(need('home'),spot.at,spot)
  assert.equal(canCarry(asked),false) // only once helping
  assert.equal(shoulder(accept(begin(need('cross'),spot.at,spot))).carried,undefined)
  let t=shoulder(accept(asked))
  assert.equal(t.carried,true)
  assert.match(status(t,spot.at),/kanna Härra \S+ koju .* E paneb maha/)
  // He is where the player is, however fast they go, and arrives with them.
  const half={x:(spot.at.x+spot.goal.x)/2,z:(spot.at.z+spot.goal.z)/2}
  t=step(t,half,.1)
  assert.deepEqual(t.at,half)
  assert.equal(abandoned(t,half),false)
  // Put down, he stands beside the player and the walk goes on from there.
  const set=putDown(t,half,0)
  assert.equal(set.carried,false)
  assert.ok(Math.hypot(set.at.x-half.x,set.at.z-half.z)<1)
  assert.equal(putDown(set,half),set)
  t=step(shoulder(set),spot.goal,.1)
  assert.equal(t.phase,'done')
  assert.equal(reward(t),reward(accept(asked))) // the same pay
  assert.ok(piggy.pace<1&&piggy.pace>.6)
})
test('B1797: on foot he keeps up a brisker walk, so 90 m does not drag',()=>{
  const a=follow({x:0,z:0},{x:5,z:0},1,piggy.walk)
  assert.ok(a.x>=1.8)
  const spot=place(need('home'),ways,30,0,()=>.5,()=>true,12,45,doors)
  let t=accept(begin(need('home'),spot.at,spot)),s=0
  for(;s<4000&&t.phase==='help';s++){const dx=t.goal.x-t.at.x,dz=t.goal.z-t.at.z,g=Math.hypot(dx,dz)||1;t=step(t,{x:t.at.x+dx/g*3,z:t.at.z+dz/g*3},.1)}
  const d=Math.hypot(spot.goal.x-spot.at.x,spot.goal.z-spot.at.z)
  assert.equal(t.phase,'done')
  assert.ok(s*.1<d/1.7,`${(s*.1).toFixed(0)} s for ${d.toFixed(0)} m`)
})
