// B1837: the ground under the lamps' pools is asked for again only once it has changed, and then a few pools a frame.
import test from 'node:test'
import assert from 'node:assert/strict'
import {browser} from './helpers/browser.mjs'

browser()
const {T}=await import('../public/art.js'),{share,G}=await import('../public/game.js')
const {lie}=await import('../public/lamps.js'),{memory,RELAY,GRID}=await import('../public/lamp-rules.js')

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
