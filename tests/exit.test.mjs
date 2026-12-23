// B1152 (M083): out of a vehicle on the side with room, never into a wall and never left inside the body.
// B1154 (M085): the next vehicle starts without the lean, slide and gearbox of the last one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exitSpot,doorSide} from '../public/exit-rules.js'
import {toLocal} from '../public/acts.js'
import {vehicles} from '../public/motion.js'
import {drive} from '../public/physics.js'

const at=(v,q)=>toLocal(v,q),wall=(v,...sides)=>(x,z)=>{const q=at(v,{x,z});return !sides.some(s=>s==='left'?q.x<-.95:s==='right'?q.x>.95:s==='behind'?q.z>2.3:q.z<-2.3)}
test('B1152 the driver\'s side first, then the other one, then behind and in front',()=>{
  for(const a of [0,.7,2.5,-1.9]){
    const v={x:40,z:-12,a},out=(...s)=>exitSpot(v,1.5,2.9,wall(v,...s))
    assert.equal(out().side,-1);assert.ok(Math.abs(at(v,out()).x+1.5)<1e-9)
    assert.equal(out('left').side,1);assert.ok(at(v,out('left')).x>1.4)
    assert.ok(at(v,out('left','right')).z>2.8,'behind it');assert.equal(out('left','right').side,0)
    assert.ok(at(v,out('left','right','behind')).z<-2.8,'in front')
    assert.equal(out('left','right','behind','ahead'),null)
  }
  assert.equal(exitSpot({x:0,z:0,a:0},1.5,2,()=>true,1).side,1,'a saddle is left to the right')
})
test('B1152 a thin fence against the door is not climbed through',()=>{
  const v={x:0,z:0,a:0},fence=(x,z)=>Math.abs(x+1.22)>.05
  assert.equal(exitSpot(v,1.5,2.9,fence).side,1)
})
test('B1152 in by the door one stands at, by the other when that one is against a wall',()=>{
  assert.equal(doorSide(-1),-1);assert.equal(doorSide(.2),1)
  assert.equal(doorSide(-.3,s=>s===1),1);assert.equal(doorSide(.3,s=>s===-1),-1)
  assert.equal(doorSide(-.3,()=>false),-1,'no room at all: as one stands')
})
test('B1154 every value the moves keep for the next frame is cleared on getting off',()=>{
  const p={x:0,y:0,z:0,a:0,ride:'Car',speed:26,wear:1,tyres:1}
  for(let i=0;i<150;i++)drive(p,i<60?1:-1,1/60,[],[],{steer:i<60?.9:-1,brake:i>100,hold:.5})
  p.ride='Moto';p.speed=18;for(let i=0;i<60;i++)drive(p,1,1/60,[],[],{steer:1})
  const rides=readFileSync(new URL('../public/rides.js',import.meta.url),'utf8'),off=rides.slice(rides.indexOf('export function unseat'),rides.indexOf('export function dismount'))
  for(const k of Object.keys(p))if(!['x','y','z','a','ride'].includes(k))assert.ok(new RegExp('p\\.'+k+'\\b').test(off),k+' stays from the last vehicle')
  assert.ok(vehicles.Moto)
})
