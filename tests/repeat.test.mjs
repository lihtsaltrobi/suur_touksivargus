// B1287 (rob M231): neighbouring trees, benches, bins and parked cars do not look alike (public/repeat-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {hash,pick,apart,twins,tints,treeLook,treeJitter,treeReach,nudge,furnitureLook,benchLooks,binLooks,unlike,askew,carJitter} from '../public/repeat-rules.js'
import {rowsOf,places,parkedIn,parkedBeside,colorsOf} from '../public/car-parks-rules.js'
import {project} from '../public/projection.js'
import {data} from '../server/geo.mjs'

test('a pick passes over what the neighbours have, and is the same every time',()=>{
  assert.equal(hash(12.34,-5),hash(12.34,-5))
  assert.notEqual(hash(12.3,-5),hash(12.3,-5,1))
  const free=pick(5,3,4,0)
  assert.equal(pick(5,3,4,0),free)
  assert.notEqual(pick(5,3,4,0,[free]),free)
  assert.equal(pick(3,3,4,0,[0,1,2]),pick(3,3,4,0))
  // A dense row: no two within reach share a variant while there are enough.
  const row=Array.from({length:60},(_,i)=>[i*3,(i%3)*2])
  const v=apart(row,5,6)
  assert.deepEqual(apart(row,5,6),v)
  assert.deepEqual(twins(row,v,6),[0,twins(row,v,6)[1]])
  assert.ok(twins(row,v,6)[1]>=59,String(twins(row,v,6)))
})

test('each tree, bench, bin and car stays within its jitter',()=>{
  for(let i=0;i<500;i++){
    const x=i*7.3-900,z=i*-3.1+40
    for(const kind of Object.keys(tints)){
      const look=treeLook(x,z,kind,i)
      assert.ok(look.turn>=0&&look.turn<Math.PI*2)
      assert.ok(Math.abs(look.width-1)<=treeJitter.width&&Math.abs(look.bright-1)<=treeJitter.bright)
      assert.ok(tints[kind].includes(look.tint))
    }
    const [u,v]=nudge(x,z)
    assert.ok(Math.abs(u-x)<=treeJitter.nudge&&Math.abs(v-z)<=treeJitter.nudge)
    assert.equal(Math.floor((u+150)/150),Math.floor((x+150)/150))
    const bench=furnitureLook(1,x,z),bin=furnitureLook(2,x,z,[0,1,3]),lamp=furnitureLook(0,x,z)
    assert.ok(bench.look<benchLooks.length&&Math.abs(bench.turn)<=.06)
    assert.equal(bin.look,2);assert.ok(bin.look<binLooks.length)
    assert.deepEqual(lamp,{look:0,turn:0})
    const car=askew({x,z,a:1})
    assert.ok(Math.abs(car.a-1)<=carJitter.turn&&Math.hypot(car.x-x,car.z-z)<=carJitter.shift+1e-9)
  }
  const prev={type:'Car',color:0x2b2f36}
  assert.notEqual(unlike({x:1,z:2,type:'Car',color:0x2b2f36},prev,colorsOf('Car')).color,0x2b2f36)
  assert.equal(unlike({x:1,z:2,type:'SUV',color:0x2b2f36},prev,colorsOf('SUV')).color,0x2b2f36)
})

// The busy tiles measured for B1287 (Kesklinn by Vabaduse väljak, Kalamaja, Lasnamäe). Before: two tints a tree, set by
// sin(x+z), and the species from its rounded place; a car's paint by its own place only.
const spots=[[24.7470,59.4335],[24.7330,59.4460],[24.8350,59.4370]]
const tiles=await Promise.all(spots.map(async ll=>{
  const [x,z]=project(ll),i=Math.round(x/300),j=Math.round(z/300)
  return {...await data('tile',i,j),x:i*300,z:j*300}
}))
const species=(x,z)=>{const s=Math.abs(Math.round(x)*31+Math.round(z)*17)%11;return s===1||s===2?'spruce':s===3||s===6?'birch':'broadleaf'}

test('on the measured tiles, neighbouring trees of a species share a tint at least ten times less often',()=>{
  let before=[0,0],after=[0,0]
  for(const t of tiles){
    const trees=t.details.filter(d=>d[0]==='tree'&&!d[3]).map(([,x,z])=>[x,z])
    for(const kind of ['broadleaf','birch','spruce']){
      const own=trees.filter(([x,z])=>species(x,z)===kind)
      const old=own.map(([x,z])=>kind==='birch'?0:Math.sin(x+z)>0?0:1),now=apart(own,tints[kind].length,treeReach,kind.length)
      const a=twins(own,old,10),b=twins(own,now,10)
      before=[before[0]+a[0],before[1]+a[1]];after=[after[0]+b[0],after[1]+b[1]]
    }
  }
  // Measured 18.12.2026: 427 of 772 pairs within 10 m alike before (55 %), 33 after (4 %, where more than five
  // trees of a species stand within reach).
  assert.ok(before[1]>300,String(before))
  assert.ok(before[0]/before[1]>.3,String(before))
  assert.ok(after[0]*10<=before[0],before+' → '+after)
})

test('on the measured tiles, rows of trees are no longer evenly spaced',()=>{
  const even=list=>{
    let rows=0,ruled=0
    for(const a of list){
      const near=list.filter(b=>b!==a).map(b=>[b,Math.hypot(b[0]-a[0],b[1]-a[1])]).filter(e=>e[1]<14).sort((u,v)=>u[1]-v[1])
      if(near.length<2)continue
      const [[u,du],[v,dv]]=near,cos=((u[0]-a[0])*(v[0]-a[0])+(u[1]-a[1])*(v[1]-a[1]))/du/dv
      if(cos<-.97){rows++;if(Math.abs(du-dv)<.3)ruled++}
    }
    return [ruled,rows]
  }
  let before=[0,0],after=[0,0]
  for(const t of tiles){
    const trees=t.details.filter(d=>d[0]==='tree'&&!d[3]).map(([,x,z])=>[x,z])
    const a=even(trees),b=even(trees.map(([x,z])=>nudge(x,z)))
    before=[before[0]+a[0],before[1]+a[1]];after=[after[0]+b[0],after[1]+b[1]]
  }
  // A tree between two others at the same distance to ±0.3 m. Measured 18.12.2026: 32 of 90 row trees before, 7 of 91 after.
  assert.ok(before[0]>=20,String(before))
  assert.ok(after[0]*3<=before[0],before+' → '+after)
})

test('on the measured tiles, no car in a car park looks like the one in the bay before it',()=>{
  let before=0,after=0,cars=0
  for(const t of tiles)for(const r of rowsOf(t.parking,t.x,t.z)){
    let old=null,now=null
    for(const q of places(r)){
      const a=parkedIn(q),b=parkedBeside(q,now)
      if(a&&old&&a.type===old.type&&a.color===old.color)before++
      if(b&&now&&b.type===now.type&&b.color===now.color)after++
      if(b)cars++
      old=a;now=b
    }
  }
  assert.ok(cars>300,String(cars))
  // B1537's wider car palette leaves fewer chance repeats in the naive pick (3 of 357 measured 18.12.2026).
  assert.ok(before>=2,String(before))
  // Measured 18.12.2026: 5 of 357 cars before (3 after B1537's palette), none after.
  assert.equal(after,0)
})
