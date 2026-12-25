// B1231: the cobbles' joints look deep (public/cobble-rules.js, winter.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {DEEP,depthAt,slideOf,meets,cobbleGLSL} from '../public/cobble-rules.js'

// A place between two stones, their middles a stone apart along x; y its distance to the joint's middle.
const between=x=>[[-x,0],[1-x,0]].sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
const seen=(x,way)=>{const s=slideOf(way);return x+s[0]*meets(between(x),s)}

test('straight down nothing moves, and the top of a stone stays where it is from any side',()=>{
  for(let x=.02;x<1;x+=.07)assert.equal(seen(x,[0,0]),x)
  for(const way of [[.5,0],[2,0],[-3,1],[40,0]])for(const x of [.1,.2,.25,.75,.9])assert.equal(seen(x,way),x,x+' '+way)
})
test('from the side the joint\'s floor moves against the stones\' edges, the more the flatter the look, up to a limit',()=>{
  assert.ok(depthAt(0)===1&&depthAt(DEEP.round)===0&&depthAt(.1)<1&&depthAt(.1)>0)
  const at=way=>seen(.45,way)-.45
  assert.ok(at([.3,0])>.02&&at([1,0])>at([.3,0])&&at([-1,0])<0)
  assert.ok(at([1,0])<=DEEP.depth+1e-9)
  // However flat, never past the limit, so the nearest stones are still the nearest.
  for(let x=.01;x<1;x+=.01)for(const w of [5,100,1e4])assert.ok(Math.abs(seen(x,[w,0])-x)<=DEEP.most+1e-9)
})
test('no holes or folds: neighbouring pixels see neighbouring places, in order, and what is seen lies in the surface',()=>{
  for(const w of [.4,1,3,-2]){
    let last=null
    for(let x=.02;x<.98;x+=.002){
      const q=seen(x,[w,0]);if(last!==null)assert.ok(q>=last-.02,`${w} ${x} ${last} ${q}`);last=q
      const s=slideOf([w,0]),t=meets(between(x),s),d=depthAt(Math.abs(q-.5))
      if(t>0&&t<1)assert.ok(Math.abs(t-d)<.12,`${w} ${x} ${t} ${d}`)
    }
  }
})
test('where three stones meet the look goes down to the floor of the corner, not past the third stone',()=>{
  const corner=[[-.5,-.29],[.5,-.29],[0,.58]]
  assert.ok(meets(corner,slideOf([0,2]))<=1&&meets(corner,slideOf([0,2]))>.4)
  // On the third stone's side the joint of the other two is not seen: that stone's top is there.
  assert.equal(meets(corner.map(([x,z])=>[x,z-.45]),slideOf([2,0])),0)
})
test('the shader has the same numbers, one search for the stones and no texture',()=>{
  assert.ok(cobbleGLSL.includes(DEEP.depth.toFixed(4))&&cobbleGLSL.includes(DEEP.most.toFixed(4))&&cobbleGLSL.includes(`i<=${DEEP.steps}`))
  assert.equal(cobbleGLSL.match(/for\(int i=-1/g).length,1);assert.doesNotMatch(cobbleGLSL,/texture|dFd|fwidth/)
})
