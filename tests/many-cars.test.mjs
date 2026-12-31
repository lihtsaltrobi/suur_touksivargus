// B2127: 65 kinds of cars, 49 of them made up (helpers/more-cars.mjs), over 10 km and over 30 km from the middle of Tallinn into the country and back, twice each: how
// many models are in at a time, what is fetched, and that what is let go is gone from the memory.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {moreCars} from './helpers/more-cars.mjs'

moreCars();setFlagsFromString('--expose-gc')
const gc=runInNewContext('gc')
const {cars}=await import('../public/car-types.js'),{T,vehicle,dispose,models}=await import('../public/art.js')
const {blender,late,letGo,bring,coming,isIn,isSome,present,counts}=await import('../public/sport-model.js')
const {standIns}=await import('../public/far-cars.js'),{closeUps,wholeShape,standing,styles}=await import('../public/parked-cars.js')
const {worn}=await import('../public/vehicles-art.js'),{kindsBy}=await import('../public/car-mix-rules.js'),{keeper,MOST,KEEP}=await import('../public/car-keep.js')
const {askFor,carsFor}=await import('../public/car-wait.js'),{tileJoin}=await import('../public/tile-join.js')

const size=file=>statSync(new URL('../public/models/'+file,import.meta.url)).size,of=Object.fromEntries(cars.map(c=>[c.type,c]))
const sleep=()=>new Promise(r=>setImmediate(r)),collected=async()=>{for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,5));gc()}}
// The buffers of all that is kept for the cars, each once.
const held=roots=>{const seen=new Set();let n=0;const add=g=>{for(const a of [g.index,...Object.values(g.attributes)])if(a&&!seen.has(a.array.buffer)){seen.add(a.array.buffer);n+=a.array.buffer.byteLength}}
  for(const parts of Object.values(blender))if(parts)for(const g of parts.values())add(g)
  for(const g of models.values())add(g);for(const root of roots)root.traverse(o=>{if(o.geometry)add(o.geometry);if(o.instanceMatrix)n+=o.instanceMatrix.array.byteLength});return n}

test('the start waits for two of the cars, not for all sixteen',()=>{
  const waited=cars.filter(c=>c.early).map(c=>c.type);assert.deepEqual(waited,['Car','Saloon'])
  // And with those of the place one starts at it fetches no more than the sixteen it had, of the 66.
  const real=cars.filter(c=>!/^M\d/.test(c.type)),sum=list=>list.reduce((n,c)=>n+size(c.file),0)
  for(const [x,z] of [[600,0],[-6000,3000],[96000,118000]]){
    const mine=new Set([...waited,...kindsBy(x,z,700,350)]);assert.ok(mine.size<=16,[...mine].join());assert.ok(sum([...mine].map(t=>of[t]))<.8*sum(cars),'much less than all of them')
  }
})
for(const [km,least] of [[10,11],[30,24]])test(km+' kilometres and back, twice, with 65 kinds',async t=>{
  assert.ok(cars.length>=65);assert.ok(styles.length>=63) // (B2132: 66 real ones)
  for(const type of late)letGo(type)
  const root=new T.Group(),far=standIns(128),near=closeUps(root,320),whole=closeUps(root,160,wholeShape,'terved'),join=tileJoin()
  counts.came=counts.went=counts.bytes=counts.most=0
  // The city about the player as the cars know it: nine tiles, each with a car of each of its kinds on the road and one that stands.
  const tiles=new Map(),used=()=>{const out=worn();for(const q of tiles.values())for(const c of q.cars)out.add(c.type);return out}
  const care=keeper(used,type=>{join.drop('car '+type);join.drop('car '+type+'~')}),gone=[],met=new Set(),rounds=[]
  let now=performance.now(),stood=0,sight=0,x=600,z=0
  // B2185: the drive has a clock of its own, that all of the game's code sees: half a second goes by from step to step and a hundredth
  // of a ms each time it is read. And what was asked for is there by the end of its half second, however busy the machine is with the files (a new tile waits for its own).
  const clock=performance.now;performance.now=()=>now+=.01;t.after(()=>{performance.now=clock;for(const q of tiles.values())dispose(q.g)})
  const arrived=async()=>{for(bring(2);coming();bring(2))await sleep()}
  async function tile(i,j){
    const at={x:i*300,z:j*300,g:new T.Group()};askFor(at);const ready=carsFor(at);while(!ready())await sleep()
    const list=at.carKinds;for(const type of list)met.add(type)
    at.cars=standing(at.g,list.map((type,k)=>({type,x:at.x+k*3,y:0,z:at.z,a:0,color:0x3a3f47})))
    for(const type of list){const o=vehicle(at.g,type,of[type].paints[(i+j&7)%of[type].paints.length]);if(o.children[0].geometry.userData.key.endsWith('~'))stood++}
    assert.ok(at.cars.every(q=>!q.mesh.userData.join.endsWith('~')))
    return at
  }
  async function pass(to,seconds){
    const [x0,z0]=[x,z],n=Math.ceil(seconds/.5)
    for(let k=1;k<=n;k++){
      x=x0+(to[0]-x0)*k/n;z=z0+(to[1]-z0)*k/n;now+=500
      care.look(x,z,(to[0]-x0)/seconds,(to[1]-z0)/seconds,[],now);bring(2);care.tidy(now)
      const i=Math.round(x/300),j=Math.round(z/300)
      for(const [key,q] of tiles)if(Math.abs(q.x/300-i)>1||Math.abs(q.z/300-j)>1){dispose(q.g);tiles.delete(key)}
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const key=[i+a,j+b].join();if(!tiles.has(key))tiles.set(key,await tile(i+a,j+b))}
      await arrived()
      near.fill([...tiles.values()].flatMap(q=>q.cars));near.fill([])
      const seen=new Set([...tiles.values()].flatMap(q=>q.cars.map(c=>c.type)));sight=Math.max(sight,seen.size)
      // What there is of a kind there is of all its shapes, and for no other kind.
      const own=type=>[!!blender[type],far.meshes.has(type),near.meshes.has(type),whole.meshes.has(type)]
      for(const type of late)if(isSome(type)&&of[type].street&&k%20===0&&!!blender[type]===isIn(type))assert.equal(new Set(own(type)).size,1,type+' '+own(type))
      if(k%20===0)for(const {type} of present())for(const g of [...blender[type].values()].slice(0,2))gone.push({type,ref:new WeakRef(g),at:counts.went})
    }
  }
  for(let round=0;round<2;round++){
    const was={...counts}
    await pass([600+km*710,km*710],km*40);await pass([600,0],km*40) // south-east at 90 km/h
    // Let the last ones of the way go, as after some minutes on the spot.
    for(let k=0;k<KEEP/250+60;k++){now+=500;care.look(x,z,0,0,[],now);await arrived();care.tidy(now)}
    await collected()
    rounds.push({in:present().length,came:counts.came-was.came,went:counts.went-was.went,bytes:counts.bytes-was.bytes,held:held([root,...far.meshes.values(),...[...tiles.values()].map(q=>q.g)]),buffers:process.memoryUsage().arrayBuffers,meshes:root.children.length+far.meshes.size})
  }
  t.diagnostic(JSON.stringify({met:met.size,sight,most:counts.most,rounds}))
  assert.equal(stood,0,'none stood in');assert.ok(met.size>=least,met.size+' kinds on the way');assert.ok(counts.most<=MOST+8,counts.most+' at once')
  const [a,b]=rounds;assert.equal(a.in,b.in);assert.equal(a.meshes,b.meshes);assert.ok(b.held<=a.held*1.01,a.held+' '+b.held)
  assert.ok(b.buffers<a.buffers+2e6,a.buffers+' '+b.buffers)
  // Nobody holds on to the parts of one that went.
  const left=gone.filter(q=>q.ref.deref()&&![...blender[q.type]?.values()??[]].includes(q.ref.deref()));assert.equal(left.length,0,left.map(q=>q.type).join())
  // B2185: the player far off, where other kinds drive: those the cars here still wear stay in, and go when the cars do.
  const rest=async()=>{for(let k=0;k<KEEP/250;k++){now+=500;care.look(96000,118000,0,0,[],now);await arrived();care.tidy(now)}}
  const here=[...used()].filter(isSome);await rest();assert.ok(here.some(type=>!care.kinds.has(type)));assert.deepEqual(here.filter(type=>!isIn(type)),[])
  for(const q of tiles.values())dispose(q.g);tiles.clear();await rest();assert.deepEqual(here.filter(type=>isIn(type)&&!care.kinds.has(type)),[])
})
