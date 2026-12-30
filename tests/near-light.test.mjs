// B1222 + B1203: the rooms' own light (near-light-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LIGHT,ROOMS,PER_ROOM,lightRoom,lampsAt,insideAt,dayAt,spillAt,openness,moodOf,lampsOf,pack,patchChunks,roomGlsl} from '../public/near-light-rules.js'
import {frameOf,facade,room,budget} from '../public/interior-rules.js'
import {sizes,types} from '../public/shop-room-rules.js'
import {tone} from '../public/light-rules.js'

const up={x:0,y:1,z:0},door={x:100,z:-40,a:.7}
const make=(size=null,h=7,place={kind:'pood'})=>lightRoom({f:frameOf(door,size||undefined),y0:3,h,place,size})
const all=[make(),...sizes.map(s=>make(s,5)),make(types.keskus.sizes[0]),make(null,room.low)]
const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b

test('the city sun and sky reach no wall of a room, so no strip through a gap between two roofs can',()=>{
  for(const q of all)for(let y=.1;y<q.h;y+=.5){
    for(let z=q.back;z<room.front-.36;z+=.4)for(const x of [-q.half,q.half,-1.5,1.5])assert.equal(insideAt(q,{x,y,z}),1)
    for(let x=-q.half;x<=q.half;x+=.3)assert.equal(insideAt(q,{x,y,z:q.back+.4}),1,'the back wall')
    // The house's own face to the street keeps the street's light.
    for(let x=-q.half;x<=q.half;x+=.3)assert.equal(insideAt(q,{x,y,z:facade}),0)
  }
})
test('a separate room has no street before it: all of it is lit by its lamps',()=>{
  const q=lightRoom({place:{kind:'toitlustus'},closed:true})
  for(const z of [-7,0,7.3])assert.equal(insideAt(q,{x:0,y:1,z}),1)
  assert.equal(dayAt(q,{x:0,y:1,z:7},up),0);assert.equal(spillAt(q,{x:0,y:1,z:8},up),0)
})
test('rooms of every size are equally bright in the middle, and white walls do not burn out',()=>{
  for(const q of all){
    assert.ok(Math.abs(lampsAt(q,{x:0,y:0,z:(q.back+room.front)/2},up)-LIGHT.floor)<.05)
    for(let y=.3;y<Math.min(3.5,q.h-1);y+=.4)for(let z=q.back+.5;z<7;z+=.7)for(const s of [-1,1]){
      const e=lampsAt(q,{x:s*q.X,y,z},{x:-s,y:0,z:0})
      assert.ok(e/Math.PI*.9*tone.exposure<tone.start+.1,`${e} at ${y},${z} of ${q.half}`)
      assert.ok(e>.8,'nor are they dark: '+e)
    }
  }
})
test('it gets darker towards the corners',()=>{
  const q=make(),at=(x,z)=>lampsAt(q,{x,y:0,z},up)
  assert.ok(at(6.7,-7.2)<.72*at(0,0));assert.ok(at(6.7,0)<at(3,0));assert.ok(at(0,-7.2)<at(0,-3))
})
test('daylight comes in through the open door and is lost further in, without a step',()=>{
  const q=make();q.open=1
  let last=Infinity
  for(let z=7;z>-7;z-=.1){const v=dayAt(q,{x:0,y:1.2,z},{x:0,y:0,z:1});assert.ok(v<=last);if(last<9)assert.ok(last-v<.08);last=v}
  assert.ok(last<.02)
  q.open=0;assert.equal(dayAt(q,{x:0,y:1,z:5},up),0)
})
test('walking through the door the light changes step by step, by night and by day',()=>{
  const q=make();q.open=1
  for(const street of [.35,3]){
    let last=null
    for(let z=4;z<facade+3;z+=.05){
      const l={x:0,y:1.2,z},n={x:0,y:.7,z:-.7},k=insideAt(q,l)
      const e=street*(1-k+k*dayAt(q,l,n))+k*lampsAt(q,l,n)+(1-k)*spillAt(q,l,n)
      if(last!==null)assert.ok(Math.abs(e-last)<.45,`${last} -> ${e} at ${z}`)
      last=e
    }
  }
})
test('an open shop lights the pavement before its door and the people there, not the wall beside it',()=>{
  const q=make();q.open=1
  const ground=(x,out)=>spillAt(q,{x,y:0,z:facade+out},up)
  assert.ok(ground(0,1.5)>.6);assert.ok(ground(0,1.5)>3*ground(5,1.5));assert.ok(ground(0,4)<ground(0,1.5));assert.equal(ground(0,7),0)
  assert.ok(spillAt(q,{x:0,y:1.4,z:facade+2},{x:0,y:0,z:-1})>.8,'a face towards the door')
  for(const x of [-3,-1.5,1.5,3])assert.ok(spillAt(q,{x,y:1.5,z:facade},{x:0,y:0,z:1})<.05,'the facade')
  assert.equal(spillAt(q,{x:0,y:1.5,z:0},up),0)
  // Shut, only the glass of an open shop; nothing once it is closed for the night.
  q.open=openness(0,true);assert.ok(ground(0,1.5)>0&&ground(0,1.5)<.5);assert.equal(openness(0,false),0);assert.equal(openness(.6,false),.6)
})
test('the mood goes by the kind of place, and colours stay true in all but a night club',()=>{
  const red=p=>{const [r,,b]=lampsOf(p);return r/b}
  assert.ok(red({kind:'toitlustus'})>red({shop:'riided',kind:'pood'}));assert.ok(red({shop:'riided'})>red({kind:'apteek'}))
  assert.ok(lum(lampsOf({kind:'toitlustus'}))<lum(lampsOf({shop:'toit'})))
  for(const k of Object.keys(types))assert.ok(red({shop:k,kind:'pood'})<1.9&&red({shop:k,kind:'pood'})>.85,k)
  assert.equal(moodOf({kind:'ooklubi'}),'club');assert.equal(moodOf(null),'hall')
})
test('the shader gets as many rooms as are built at once, each in its own numbers',()=>{
  assert.equal(ROOMS,budget.most)
  const out=new Float32Array(ROOMS*PER_ROOM*4),q=make();q.open=.5
  pack(out,PER_ROOM,q)
  assert.ok(out.slice(0,16).every(v=>v===0));assert.ok(Math.abs(out[16]-q.f.x)<.01);assert.equal(out[17],3);assert.equal(out[19],.5)
  pack(out,0,lightRoom({closed:true}));assert.equal(out[3],-1)
  assert.match(roomGlsl(1),/nearLights\[1\+i\*4\]/)
})
test('a three.js whose light chunks have changed is told at once',()=>{
  const lib=readFileSync(new URL('../public/vendor/three.shaders.min.js',import.meta.url),'utf8')
  for(const s of ['IncidentLight directLight;','getDirectionalLightInfo( directionalLight, directLight );'])assert.ok(lib.includes(s),s)
  assert.throws(()=>patchChunks({lights_pars_begin:'',lights_fragment_begin:'',lights_fragment_maps:''},''),/three\.js/)
})
