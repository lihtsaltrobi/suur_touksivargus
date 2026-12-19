// B1156 (M087): the prompt points at the nearest usable thing: priority, distance and facing, no wall between, held.
import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,score,visible,off,margin,range} from '../public/nearest-rules.js'

// Facing -z is a=0 (forward is -sin a, -cos a).
const me={x:0,z:0,a:0}
const wall=(x0,x1,z0,z1)=>(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1

test('facing: straight ahead is no turn, behind is pi',()=>{
  assert.equal(off(0,0,-2),0)
  assert.ok(Math.abs(Math.abs(off(0,0,2))-Math.PI)<1e-9)
  assert.ok(off(0,2,0)>0) // + is to the right
})

test('equal priority: the nearer of two wins',()=>{
  const a={key:'a',x:0,z:-1},b={key:'b',x:0,z:-2}
  assert.equal(choose([b,a],me).key,'a')
})

test('priority comes before distance',()=>{
  const a={key:'a',x:0,z:-1,prio:2},b={key:'b',x:0,z:-3,prio:1}
  assert.equal(choose([a,b],me).key,'b')
})

test('facing breaks a tie: the one in front wins over the one behind at the same distance',()=>{
  const front={key:'f',x:0,z:-1.5},back={key:'k',x:0,z:1.5}
  assert.equal(choose([back,front],me).key,'f')
  assert.equal(choose([back,front],{...me,a:Math.PI}).key,'k')
  // A little nearer behind still loses to the one in front.
  assert.equal(choose([{key:'k',x:0,z:1.2},front],me).key,'f')
  assert.ok(score(front,me)<score(back,me))
})

test('a wall between: the thing on the far side never wins, even when nearer',()=>{
  const far={key:'far',x:0,z:-1.5},near={key:'near',x:0,z:2.5}
  const hit=wall(-3,3,-.9,-.7) // a wall 0.8 m ahead
  assert.equal(visible(me,far,hit),false)
  assert.equal(visible(me,near,hit),true)
  assert.equal(choose([far,near],me,null,{hit}).key,'near')
  assert.equal(choose([far],me,null,{hit}),null)
  // Even when it was the one chosen before.
  assert.equal(choose([far,near],me,'far',{hit}).key,'near')
})

test('a thing standing against the wall on the player side is still seen',()=>{
  const hit=wall(-3,3,-2.2,-2) // the wall right behind the thing
  assert.equal(choose([{key:'w',x:0,z:-1.9}],me,null,{hit}).key,'w')
})

test('hysteresis: the current one keeps winning unless another is clearly better',()=>{
  const a={key:'a',x:-.6,z:-1.5},b={key:'b',x:.6,z:-1.5}
  // Walking slowly from a to b: the choice changes once, not back and forth.
  let prev=null,changes=0
  for(let i=0;i<=40;i++){
    const x=-1+i*.05
    for(const wob of [0,.03,-.03]){
      const c=choose([a,b],{x:x+wob,z:0,a:0},prev)
      if(prev&&c.key!==prev)changes++
      prev=c.key
    }
  }
  assert.equal(changes,1)
  assert.equal(prev,'b')
  // Slightly better is not enough, clearly better is.
  const at={x:.05,z:0,a:0}
  assert.ok(score(b,at)<score(a,at))
  assert.equal(choose([a,b],at,'a').key,'a')
  assert.equal(choose([a,b],{x:.6,z:0,a:0},'a').key,'b')
  assert.ok(margin>.3)
})

test('only things within range are looked at',()=>{
  assert.equal(choose([{x:0,z:-(range+.1)}],me),null)
})
