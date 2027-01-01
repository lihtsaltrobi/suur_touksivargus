// B1210, B1221, B1226: street lamps and lit signs light what stands round them (near-light-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {ShaderChunk} from '../public/vendor/three.shaders.min.js'
import {LAMP,LAMPS,SIGNS,lampsFor,lampOn,nearest,shareAt,packLamp,shineOf,patchChunks} from '../public/near-light-rules.js'

const lamp={x:0,y:5,z:0,reach:LAMP.reach,foot:0,hood:true}
const facing=(q,at)=>{const v=[q.x-at.x,q.y-at.y,q.z-at.z],d=Math.hypot(...v);return lampOn(q,at,{x:v[0]/d,y:v[1]/d,z:v[2]/d})}

test('twice as far from the lamp there is about a quarter of its light, and none at its reach',()=>{
  // Right below the lamp, high over any ground.
  const high={...lamp,foot:-1e3}
  for(const d of [2.5,3.5]){
    const k=facing(high,{x:0,y:5-d,z:0})/facing(high,{x:0,y:5-2*d,z:0})
    assert.ok(k>3.3&&k<4.6,d+' m: '+k)
  }
  let last=Infinity
  for(let d=1;d<=LAMP.reach;d+=.5){const l=facing(high,{x:d*.8,y:5-d*.6,z:0});assert.ok(l<last,'less and less');last=l}
  assert.ok(facing(lamp,{x:LAMP.reach-.3,y:3,z:0})<1e-4,'a soft end')
  assert.equal(facing(lamp,{x:LAMP.reach+1,y:3,z:0}),0)
})
test('a face turned away gets nothing; above the hood it darkens; a bare sign shines upwards too',()=>{
  const at={x:4,y:2,z:0}
  assert.ok(lampOn(lamp,at,{x:-1,y:0,z:0})>0);assert.equal(lampOn(lamp,at,{x:1,y:0,z:0}),0)
  const over={x:3,y:12,z:0},n={x:-1,y:0,z:0}
  assert.ok(lampOn(lamp,over,n)<lampOn({...lamp,hood:false},over,n)*.4)
})
test('the ground keeps its pool: it takes a share only, a car\'s roof, a person\'s shoulders and a sign\'s pavement all',()=>{
  const up={x:0,y:1,z:0},at=y=>({x:2,y,z:0}),bare=y=>lampOn({...lamp,foot:-1e3},at(y),up)
  assert.ok(Math.abs(lampOn(lamp,at(0),up)/bare(0)-LAMP.ground)<.01)
  assert.equal(lampOn(lamp,at(1.4),up),bare(1.4))
  assert.equal(lampOn(lamp,at(0),{x:-1,y:0,z:0}),lampOn({...lamp,foot:-1e3},at(0),{x:-1,y:0,z:0}),'the foot of a wall')
})
// The lamps of a street 28 m apart on both sides, seen from x.
const seen=(x,most=LAMPS,side=9)=>{
  const near=nearest();near.start(most)
  for(let i=-10;i<=30;i++)for(const z of [-side,side]){
    const X=i*28+(z>0?11:0),d=Math.hypot(X-x,z*.8),q=near.offer(d)
    if(q)Object.assign(q,{x:X,y:5,z,r:1,g:1,b:1,reach:19,foot:0,hood:true})
  }
  return near
}
test('driving down a street no lamp pops: each comes in and goes out at nothing and changes by little on the way',()=>{
  for(const most of LAMP.most){
    let was=null
    for(let x=0;x<200;x+=25/60){
      const near=seen(x,most),now=new Map()
      assert.equal(near.count,most)
      for(let i=0;i<near.count;i++){const q=near.list[i];now.set(q.x+' '+q.z,shareAt(q.d,near.cut))}
      if(was)for(const k of new Set([...was.keys(),...now.keys()]))assert.ok(Math.abs((was.get(k)||0)-(now.get(k)||0))<.07,`${most} at ${x}: ${k}`)
      assert.ok([...now.values()].some(v=>v>.99),'the nearest shine in full')
      was=now
    }
  }
})
test('a lamp near the camera lights a wall the same wherever the camera stands',()=>{
  const out=new Float32Array(12),read=x=>{const near=seen(x);for(let i=0;i<near.count;i++){const q=near.list[i];if(q.x===56){packLamp(out,0,q,shareAt(q.d,near.cut));return [...out]}}}
  assert.deepEqual(read(56),read(50));assert.deepEqual(read(56),read(63))
})
test('the nearest are taken in whatever order they are offered, and the list makes no new records',()=>{
  const near=nearest(),all=new Set(near.list),d=[40,12,70,3,55,8,90,21,33,60,14,47]
  near.start(5);for(const v of d){const q=near.offer(v);if(q)q.x=v}
  assert.deepEqual(near.list.slice(0,5).map(q=>q.x),[3,8,12,14,21]);assert.equal(near.cut,33);assert.equal(near.count,5)
  assert.ok(near.list.every(q=>all.has(q)))
  near.start(8);near.offer(9);assert.equal(near.count,1);assert.equal(near.cut,LAMP.far)
  near.start(0);assert.equal(near.offer(1),null);assert.equal(near.count,0)
})
test('the first three tiers have lamps, the poorer ones none, and never more than the shader has room for',()=>{
  assert.ok([0,1,2].every(t=>lampsFor(t)>=4&&lampsFor(t)<=LAMPS))
  for(const t of [3,4,5])assert.equal(lampsFor(t),0)
  assert.equal(lampsFor(undefined),lampsFor(0))
})
test('a sign lights the wall beside it with its own colour, not a farther one, and less than a lamp does',()=>{
  const [r,g,b]=shineOf([.9,.05,.3]);assert.ok(r===1&&r>b&&b>g&&g>0)
  const dark=shineOf([.01,.02,.09]);assert.ok(dark[2]===1&&dark[0]<.4,'a dark blue board shines blue')
  assert.deepEqual(shineOf([0,0,0]),[1,1,1])
  for(const kind of ['letters','box','neon','light','shelter','screen','big']){
    const s=SIGNS[kind],q={x:0,y:4,z:SIGNS.out,reach:s.reach,foot:0,hood:false},wall={x:0,y:0,z:1}
    assert.ok(s.power<LAMP.power,kind)
    assert.ok(lampOn(q,{x:1,y:4,z:0},wall)>0);assert.equal(lampOn(q,{x:s.reach+1,y:4,z:0},wall),0)
    assert.equal(lampOn(q,{x:1,y:4,z:-.3},{x:0,y:0,z:-1}),0,'nor the wall\'s other side')
  }
})
test('no number of a light left out reaches the shader, whose loop stops at the count and passes over the rooms',()=>{
  const c=patchChunks(ShaderChunk,'',13),all=Object.values(c).join('\n')
  assert.match(all,/>= nearLights\[ 0 \]\.x \) break/);assert.match(all,/roomIn < 1\.0/);assert.match(all,/nearLights\[ 14 \+ i \* 3 \]/)
  assert.ok(!/undefined|NaN/.test(all))
})
