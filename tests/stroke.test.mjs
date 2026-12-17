import test from 'node:test'
import assert from 'node:assert/strict'
import {length,down,hand,strip,standoff,lean,reach,palm,validPet,pause} from '../public/stroke-rules.js'

const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≠ '+b)
test('the arm joints put the palm where the fur is',()=>{
  for(const v of [{x:-.1,y:-.4,z:-.3},{x:.15,y:-.2,z:-.5},{x:-.2,y:-.55,z:-.05},{x:0,y:-.1,z:-.2}]){
    const q=palm(reach(v))
    for(const k of ['x','y','z'])close(q[k],v[k],1e-3)
  }
  // Too far away: the arm points at it, stretched.
  const q=palm(reach({x:0,y:-1,z:-1}))
  close(q.y,q.z,1e-3);assert.ok(Math.hypot(q.y,q.z)>.66)
})
test('the scene starts and ends standing with the hand at the side, and strokes more than twice',()=>{
  for(const t of [0,length]){close(down(t),0);close(hand(t).out,0)}
  close(down(length/2),1);close(hand(length/2).out,1)
  let strokes=0,was=0
  for(let t=.6;t<length-.7;t+=.01){const h=hand(t);if(h.along>.99&&was<=.99)strokes++;was=h.along;assert.ok(h.along>=0&&h.along<=1&&h.lift>=0)}
  assert.ok(strokes>=2,String(strokes))
})
const cat={x:10,y:1,z:5,a:0,back:.43,long:.5,wide:.25}
test('the player stops beside the animal, faces it and reaches for the near side of the back',()=>{
  const side=standoff(cat,{x:11.4,z:5})
  close(side.z,5);assert.ok(side.x-10>.55&&side.x-10<.75)
  // Facing -sin a, -cos a, so towards -x.
  close(-Math.sin(side.a),-1)
  const front=standoff(cat,{x:10,z:3.6})
  assert.ok(5-front.z>side.x-10)
  const [a,b]=strip(cat,front)
  close(a.y,1.43);assert.ok(a.z<5&&b.z>a.z&&b.z<5.05)
  assert.ok(Number.isFinite(standoff(cat,cat).x))
})
test('a taller animal needs less leaning, and a broken event is refused',()=>{
  assert.ok(lean(.43)>lean(.62)&&lean(.2)<=.72&&lean(1.5)>=.22)
  const e={kind:'dog',id:'1,2:0',x:1,y:2,z:3,a:0,held:4,last:99.95,until:100+length}
  assert.ok(validPet(e,100.2))
  for(const o of [{kind:'cow'},{x:'1'},{a:undefined},{held:-1},{last:90},{until:200},{until:90},{id:7}])assert.ok(!validPet({...e,...o},100.2),JSON.stringify(o))
  assert.ok(!validPet(null,0))
  // The sender's animal stopped with its step at 99.95; the copy here walked on until 100.2.
  close(pause(e,100.2),4.25)
})
