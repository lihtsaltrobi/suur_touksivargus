// B1982: work the frame hooks spare: each must answer just what the plain way did.
import test from 'node:test'
import assert from 'node:assert/strict'
import {browser} from './helpers/browser.mjs'
import {recent} from '../public/standing.js'
import {turns} from '../public/traffic-turns.js'

browser()
const {T}=await import('../public/art.js'),{share,G}=await import('../public/game.js')
const {lie,keeper}=await import('../public/lamps.js'),{RELAY,GRID}=await import('../public/lamp-rules.js')
const {nearby}=await import('../public/shoulder.js')

let seed=7
const random=()=>(seed=(seed*16807)%2147483647)/2147483647

test('a height is worked out once for a spot and a height it is asked from, until the ground is another',()=>{
  let asked=0,ground=1,tilt=.1
  const real=(x,z,y)=>x*tilt+z*.2+(y===undefined?0:y>5?6:0),height=recent((x,z,y)=>{asked++;return real(x,z,y)},()=>ground)
  assert.equal(height(3,4),real(3,4));assert.equal(height(3,4),real(3,4));assert.equal(asked,1)
  assert.equal(height(3,4,9),real(3,4,9));assert.equal(height(3,4,1),real(3,4,1));assert.equal(asked,3)
  assert.equal(height(3,4),real(3,4));assert.equal(asked,3)
  tilt=.3;ground++;assert.equal(height(3,4),real(3,4));assert.equal(asked,4)
  tilt=.5;height.forget();assert.equal(height(3,4),real(3,4));assert.equal(asked,5)
  // Far more spots than it keeps, asked again in another order: never another spot's answer.
  const spots=Array.from({length:6000},()=>[(random()-.5)*4000,(random()-.5)*4000,random()<.5?undefined:random()*12])
  for(let k=0;k<2;k++){for(const q of spots)assert.equal(height(...q),real(...q));spots.reverse()}
})

test('the walls near a point by the grid are those of a plain look, in the same order, with this frame\'s own behind',()=>{
  const kept=Array.from({length:1500},(_,i)=>{
    const x=(random()-.5)*900,z=(random()-.5)*900,w=random()*(i%50?20:400),d=random()*14
    return i%3?{x,z,w,d,i}:{line:[],minX:x,maxX:x+w,minZ:z,maxZ:z+d,i}
  })
  const plain=[...kept,{x:3,z:3,w:2,d:2,i:-1}],walls=[...plain];walls.kept=kept
  for(let k=0;k<600;k++){
    const x=(random()-.5)*1000,z=(random()-.5)*1000,r=[0,.5,4,12,40,64,121][k%7]
    assert.deepEqual(nearby(walls,x,z,r).map(b=>b.i),nearby(plain,x,z,r).map(b=>b.i))
  }
  assert.ok(nearby(walls,0,0,12).some(b=>b.i===-1))
  // A wall more: the grid is made anew.
  kept.push({x:0,z:0,w:3,d:3,i:9999});walls.splice(kept.length-1,0,kept.at(-1))
  for(let k=0;k<40;k++)assert.ok(nearby(walls,0,0,5).some(b=>b.i===9999))
})

test('a pool with a record of its own is laid as one without, moving, standing and when the ground changes',()=>{
  let clock=5e6,bump=0
  const town={ground:50,height:(x,z)=>Math.sin(x*.4)*.3+Math.cos(z*.3)*.2+bump},real=performance.now
  share({town,p:{room:'city'}})
  const mesh=()=>({userData:{lies:Array.from({length:GRID+1},()=>({array:new Float32Array(8)}))}}),one=mesh(),two=mesh(),keep=keeper()
  let far=0
  const turn=new T.Quaternion(),m=new T.Matrix4(),read=q=>q.userData.lies.map(a=>[...a.array])
  performance.now=()=>clock
  try{
    for(let f=0;f<400;f++){
      clock+=16;G.elapsed+=.016
      const x=f<200?f*.2:40,yaw=f<200?f*.01:2
      turn.setFromEuler(new T.Euler(-Math.PI/2,yaw,0,'YXZ'));m.compose(new T.Vector3(x,0,x*.5),turn,new T.Vector3(10,20,1))
      keep.fixed=f>210
      if(f===300){bump=.25;town.ground++;clock+=6000}
      lie(one,1,m,.13);lie(two,1,m,.13,undefined,keep)
      // (A moving one reads the ground between its points, so that its light does not jump from metre to metre: B2410.)
      if(f<300||f>300+RELAY){const a=read(two).flat(),b=read(one).flat();a.forEach((v,i)=>{far=Math.max(far,Math.abs(v-b[i]))})}
    }
    assert.ok(Math.abs(two.userData.lies[0].array[4]-.13)>.01);assert.ok(far<.15,'apart '+far)
  }finally{performance.now=real}
})

test('who has been put off the map is left out of its list, but not a car a chase or an accident has taken',()=>{
  const at=(y,o)=>({actor:{position:{x:0,y,z:0}},...o})
  const walkers=[at(0),at(-60,{hid:true}),at(-60)],cars=[at(0),at(-60,{off:true}),at(0,{off:true,pursuit:{}}),at(0,{off:true,crash:{}})]
  const seated=(walks,list)=>list.map(is=>Object.assign(()=>{},{seated:{is,walks,actor:is.actor,seat:0}}))
  const list={walkers:[],cars:[]},run=turns(assert.fail);run.next(0,list);run.run({traffic:[...seated(true,walkers),...seated(false,cars)]},0,0,0,[],null,[],[],list)
  assert.deepEqual(list.walkers,[walkers[0]]);assert.deepEqual(list.cars,[cars[0],cars[2],cars[3]])
})
