// B2328: a player who was thrown against a wall lies beside it, not in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {solid,inside} from '../public/shapes.js'
import {outOf,tipsOf,wallsBy} from '../public/fall-wall-rules.js'
// Somebody on their back, the head at −z of their own frame: every part level at .15 m.
const s=Math.SQRT1_2,lying=[[0,.15,-1.2,-s,0,0,s],...[-1,1].flatMap(k=>[[k*.12,.15,-.7,-s,0,0,s],[k*.12,.15,-.25,-s,0,0,s],[k*.27,.15,-1.3,-s,0,0,s],[k*.27,.15,-.97,-s,0,0,s]])]
const world=(x,z,a,out,k=1)=>tipsOf(lying).map(([u,v,r])=>[x+out.x+(u*Math.cos(a)+v*Math.sin(a))*k,z+out.z+(v*Math.cos(a)-u*Math.sin(a))*k,r*k])
const line=pts=>({line:pts,h:9,minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[1])),maxZ:Math.max(...pts.map(p=>p[1]))})
test('the head is where the test means it to be',()=>assert.ok(tipsOf(lying)[0][1]<-1.7))
test('in the open nobody is moved',()=>assert.deepEqual(outOf(lying,0,0,1,1,[solid(9,9,4,4,9)]),{x:0,z:0}))
for(const [name,wall] of [['a box',solid(0,-3.35,12,6,9,0)],['a turned box',solid(0,-3.8,12,6,9,.12)],['a house',line([[-20,-.4],[20,-.4],[20,-14],[-20,-14]])]])
  test('against '+name+' the whole figure is before it, whichever way they fell',()=>{
    for(let a=-1.4;a<=1.4;a+=.2){
      const out=outOf(lying,0,0,a,.9,[wall]);assert.ok(Math.hypot(out.x,out.z)<2.2)
      for(const [x,z,r] of world(0,0,a,out,.9))assert.ok(!inside(wall,x,z,r-.03),name+' '+a.toFixed(1)+' '+x.toFixed(2)+' '+z.toFixed(2))
    }
  })
test('in a corner both walls count',()=>{
  const walls=[solid(0,-3.4,12,6,9),solid(3.4,0,6,12,9)],out=outOf(lying,0,0,-.7,.9,walls)
  for(const [x,z,r] of world(0,0,-.7,out,.9))for(const b of walls)assert.ok(!inside(b,x,z,r-.05))
})
test('a low edge and a far wall are not asked',()=>assert.equal(wallsBy([solid(0,-1,4,1,.3),solid(0,40,4,4,9),solid(0,-3,4,4,9)],0,0,0).length,1))
