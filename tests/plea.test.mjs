import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T,person,dispose,group,bakedGeometry} from '../public/art.js'
import {kinds} from '../public/chores-rules.js'
import {folk} from '../public/chores-folk.js'
import * as A from '../public/chores-art.js'
import * as R from '../public/plea-rules.js'
import {posed} from '../public/plea-pose.js'

const drawn=fn=>{const g=new T.Group();fn(g);g.updateMatrixWorld(true);return {g,n:(()=>{let n=0;g.traverse(o=>{n+=!!o.isMesh});return n})(),box:new T.Box3().setFromObject(g)}}
const size=q=>Math.max(-q.box.min.x,q.box.max.x,-q.box.min.z,q.box.max.z)
const faces=q=>bakedGeometry([q.g]).attributes.position.count

test('every chore has its scene: a person, what stands there and what it is filled with',()=>{
  for(const [kind,k] of Object.entries(kinds)){
    const f=folk[kind],set=drawn(A.sets[kind])
    assert.ok(f&&set.n>8,kind+' is drawn')
    assert.ok(size(set)<k.r+.35,kind+' stays within its '+k.r+' m: '+size(set).toFixed(2))
    assert.ok(Math.hypot(...f.at)<k.r,kind+': the giver stands in it')
    assert.ok(set.box.min.y<.03&&set.box.min.y>-.4,kind+' stands on the ground: '+set.box.min.y.toFixed(2))
    for(const s of A.solids[kind])assert.ok(s.length===5&&Math.abs(s[0])<k.r&&Math.abs(s[1])<k.r,kind)
    // What is brought shows: each one more than the one before.
    const n=k.mode==='collect'||k.mode==='goals'?k.n:0
    for(let i=1;i<=n;i++)assert.ok(faces(drawn(g=>A.stocks[kind](g,i)))>(i>1?faces(drawn(g=>A.stocks[kind](g,i-1))):0),kind+' fills with the '+i+'th')
    if(k.mode==='carry')for(const list of ['ends','given','carried','endSolids'])assert.ok(A[list][kind],kind+' '+list)
    if(k.mode==='carry')assert.ok(folk[kind].end.look&&size(drawn(A.ends[kind]))<2,kind+': somebody waits at the door')
    if(k.mode==='visit'||k.mode==='goals')assert.ok(A.spots[kind]&&A.spotSolids[kind],kind+': something stands at its points')
  }
})
test('a scene stays within 16 draws, with everything out and the work going on (docs/draws.md)',()=>{
  for(const [kind,k] of Object.entries(kinds)){
    // the person, the set, what was brought; the things or boards, a picture on each; the ball, the bell; the other end; the shine and the hands, the lanterns
    const n=1+1+(A.stocks[kind]?1:0)+(k.mode==='collect'||k.mode==='visit'?k.n:k.mode==='goals'?1:0)+(A.done[kind]?k.n:0)+(kind==='goals'||kind==='bell'?1:0)+(k.mode==='carry'?3:0)+2+(k.mode==='carry'?2:1)
    assert.ok(n<=16,kind+': '+n)
  }
})
test('nobody stands inside what stands there',()=>{
  for(const [kind,f] of Object.entries(folk))for(const [q,solids] of [[f,A.solids[kind]],...f.end?[[f.end,A.endSolids[kind]]]:[]])if(!q.sits)
    for(const [u,v,w,d] of solids)assert.ok(Math.abs(q.at[0]-u)>w/2+.12||Math.abs(q.at[1]-v)>d/2+.12,kind+': '+[q.at,u,v])
})
test('the lines: three of each, short, every one its own; the gestures exist',()=>{
  const all=[]
  for(const [kind,f] of Object.entries(folk)){
    assert.equal(f.says.length,3,kind)
    const lines=[...f.says,f.go,f.thanks||f.end.thanks];all.push(...lines)
    for(const l of lines)assert.ok(l.length>8&&l.length<66&&/[.!?]$/.test(l),kind+': '+l)
    for(const d of [...f.does,...f.end?.does||[]])assert.ok(R.gestures[d],kind+' '+d)
  }
  assert.equal(new Set(all).size,all.length)
})
test('the hands go where the gesture says',()=>{
  const o=person(new T.Group(),0,{model:0}),j=o.userData.joints,v=new T.Vector3()
  const hand=(name,i,t=.4)=>{const q=R.gestures[name](t);assert.equal(q.length,R.SIZE,name);posed(j,q,0);o.updateMatrixWorld(true);return j.forearms[i].localToWorld(v.set(0,-.36,-.06)).divideScalar(.9).toArray()}
  const near=(a,b,r,say)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<r,say+' '+a.map(n=>n.toFixed(2)))
  for(const i of [0,1])near(hand('call',i),[i?.1:-.1,1.62,-.27],.12,'both hands at the mouth')
  near(hand('scratch',1),[.17,1.86,0],.12,'on the head');near(hand('back',1),[.08,1,.27],.14,'at the back')
  near(hand('thanks',1),[.02,1.34,-.27],.3,'on the heart');near(hand('look',1),[.09,1.83,-.24],.12,'over the eyes')
  assert.ok(hand('wave',1)[1]>1.9,'up to wave');assert.ok(hand('point',1)[2]<-.6,'out to point')
  // One pose goes into the next without a jump.
  const now=R.gestures.stand(0);let most=0
  for(let i=0;i<120;i++){const was=[...now];R.blend(now,R.gestures.wave(i/60),1/60);most=Math.max(most,...now.map((a,k)=>Math.abs(a-was[k])))}
  assert.ok(most<.35,'no jump: '+most);assert.ok(Math.abs(now[2]-2.5)<.35)
  dispose(o)
})
test('they notice at 25 m, wave, and say one line near by, then keep quiet a while',()=>{
  const s=R.mind()
  assert.deepEqual(R.notice(s,40,1),{face:false,does:null,says:false})
  assert.deepEqual(R.notice(s,24,2),{face:true,does:'wave',says:false})
  assert.equal(R.notice(s,24,2+R.WAVE+2).does,null,'then shows what is wrong')
  assert.equal(R.notice(s,24,2+R.WAVE+7.6).does,'wave','and waves again')
  assert.equal(R.notice(s,7,10).says,true);const a=R.line(s,['a b','c d'],10)
  assert.equal(R.notice(s,7,11).says,false);assert.equal(R.notice(s,7,10+R.SAY(a)+R.QUIET+.1).says,true)
  assert.notEqual(R.line(s,['a b','c d'],40),a,'another line the next time')
  R.notice(s,30,50);assert.equal(s.seen,null,'gone out of sight: noticed anew')
  assert.equal(R.inView({x:0,z:0},0,0,-40),true);assert.equal(R.inView({x:0,z:0},0,0,40),false)
})
test('no sign floats over the chores any more',()=>{
  for(const f of ['chores.js','chores-art.js','plea.js','task-art.js'])assert.ok(!/sign\(/.test(readFileSync(new URL('../public/'+f,import.meta.url),'utf8')),f)
})
