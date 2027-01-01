// 01.01.2027: a page that had built its first streets before the server told it the time saw its clock jump by 1.8e9 s. A car drove that as one picture,
// and the search for its neighbours went over millions of squares: the page stood still for good.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wheel,place,drive} from '../public/traffic-drive.js'
import {nearbyTraffic} from '../public/spacing.js'
const straight={on(m,out){out.x=0;out.z=-m;out.dx=0;out.dz=-1;out.pace=1;return out}}
test('one picture of any length takes a car of the traffic no further than two seconds do',()=>{
  const w=wheel('Car');place(w,0,0,0,7);drive(w,straight,1.8e9,7,0,Infinity,1)
  assert.ok(Math.hypot(w.b[0],w.b[1])<30&&Math.abs(w.off)<3,[...w.b].join())
})
test('whoever asks for its neighbours from far outside the world has its answer at once',()=>{
  const all=Array.from({length:117},(_,i)=>({x:i*3,y:0,z:5})),t=performance.now()
  for(const far of [1e8,Infinity])nearbyTraffic(all,{x:-far,z:far},{x:far,z:-far},[])
  assert.ok(performance.now()-t<500)
  assert.equal(nearbyTraffic(all,{x:30,z:5},{x:30,z:5},[]).length,9)
})
test('a car or a walker whose clock jumped begins anew where the clock has it',()=>{
  assert.match(readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8'),/if\(last!==null&&Math\.abs\(time-last\)>JUMP\)\{last=null;if\(!walk\)wheels4\.on=false\}/)
})
