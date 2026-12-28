// B1837: the ground under the lamps' pools is asked for again only once it has changed, and then a few pools a frame.
import test from 'node:test'
import assert from 'node:assert/strict'
import {browser} from './helpers/browser.mjs'

browser()
const {T}=await import('../public/art.js'),{share,G}=await import('../public/game.js')
const {serials}=await import('../public/standing.js'),{drawnOut,pool,POOL,LAG}=await import('../public/wet-rules.js')
const {lie,keeper}=await import('../public/lamps.js'),{memory,RELAY,GRID}=await import('../public/lamp-rules.js')

test('a full memory drops only what nobody asks for any more',()=>{
  const m=memory(3)
  for(const k of ['a','b','c'])m.set(k,k)
  m.set('d','d');assert.equal(m.get('a'),'a') // asked for: it goes along
  m.set('e','e');m.set('f','f')
  assert.equal(m.get('a'),'a');assert.equal(m.get('b'),undefined)
  m.clear();assert.equal(m.get('a'),undefined)
})
test('standing pools ask for no ground; when it changes the first few a frame are laid anew and the rest wait their turn',()=>{
  let asked=0,high=0,clock=1e6
  const town={ground:1,height:()=>{asked++;return high}},real=performance.now
  share({town,p:{room:'city'}})
  const pools=12,mesh={userData:{lies:Array.from({length:GRID+1},()=>({array:new Float32Array(pools*4)}))}}
  const turn=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),at=Array.from({length:pools},(_,i)=>new T.Matrix4().compose(new T.Vector3(i*30,0,0),turn,new T.Vector3(12,12,1)))
  const frame=()=>{clock+=16;G.elapsed+=.016;asked=0;at.forEach((m,i)=>lie(mesh,i,m,.14));return at.filter((_,i)=>Math.abs(mesh.userData.lies[0].array[i*4]-.14-high)<1e-5).length}
  performance.now=()=>clock
  try{
    assert.equal(frame(),pools);assert.ok(asked>500)
    for(let i=0;i<1000;i++){frame();assert.equal(asked,0)} // some 16 s
    high=.1;town.ground++;clock+=6000
    for(let n=RELAY;n<=pools;n+=RELAY)assert.equal(frame(),n)
    frame();assert.equal(asked,0)
  }finally{performance.now=real}
})
// B1982
test('a new tile forgets its own ground only: the pools on it are laid anew, those of other tiles ask for nothing',()=>{
  let asked=0,high=0,clock=2e6
  const tiles=serials(),town={ground:5,height:()=>{asked++;return high}},real=performance.now,build=(x,z)=>{tiles.raise(x,z);town.ground++}
  share({town,p:{room:'city'}})
  const spots=[[0,0],[300,0],[149,0],[40,300]],mesh={userData:{lies:Array.from({length:GRID+1},()=>({array:new Float32Array(spots.length*4)}))}}
  const turn=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),at=spots.map(([x,z])=>new T.Matrix4().compose(new T.Vector3(x,0,z),turn,new T.Vector3(12,12,1))),keeps=spots.map(keeper)
  const frame=()=>{clock+=16;G.elapsed+=.016;asked=0;at.forEach((m,i)=>lie(mesh,i,m,.14,undefined,keeps[i]));return at.map((_,i)=>+(mesh.userData.lies[0].array[i*4]>.2))}
  performance.now=()=>clock
  try{
    frame();clock+=6000;frame()
    high=.1;build(300,0);clock+=6000
    assert.deepEqual(frame().slice(0,2),[0,1]);assert.ok(asked>0&&asked<400);frame();assert.equal(asked,0)
    build(900,900);clock+=6000;frame();assert.equal(asked,0) // far off: nobody's ground
    build(0,0);build(0,300);clock+=6000;assert.deepEqual(frame(),[1,1,1,1])
    high=.3;town.ground++;clock+=6000;frame();assert.ok(asked>100) // a count that says not where: all of it
  }finally{performance.now=real}
})
test('the strength a pool is laid by waits while it changes, and is the very one once it stands',()=>{
  const lay=drawnOut(),was=new Set()
  for(let i=0;i<=2000;i++){
    const a=pool(i/2000),b=lay(i/2000);was.add(b)
    assert.ok(Math.abs(a.shift-b.shift)<=POOL.shift*LAG+1e-9&&Math.abs(a.stretch-b.stretch)<=POOL.stretch*LAG+1e-9)
  }
  assert.ok(was.size<130,was.size)
  for(const [w,deep] of [[1,1],[1,.4],[.3,.77],[0,0]]){lay(w,deep);assert.deepEqual(lay(w,deep),pool(w,deep));assert.equal(lay(w,deep),lay(w,deep))}
})
