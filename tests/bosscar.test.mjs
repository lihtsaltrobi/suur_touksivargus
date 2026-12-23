// B1479: the boss's Põrsas Tšilli in front of the office, and losing the job for taking it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {office} from '../public/office-lot.js'
import {bossCar,home,fresh,revive,employed,fire,left,rehire,wait,fires,astray,parked,blocked} from '../public/bosscar-rules.js'
import {vehicles} from '../public/motion.js'
import {cars} from '../public/parody-names.js'
import {along} from '../public/venues.js'
import {fakeCanvas} from './helpers/canvas.mjs'

function lot(){
  const drawn=[]
  globalThis.document=fakeCanvas(t=>drawn.push(t))
  try{
    const t={g:new T.Group(),dynamic:new T.Group(),addresses:[],blocks:[],solids:[],rides:[],lamps:[],traffic:[],props:[],things:[],height:()=>0}
    office(t,[]);return {t,drawn}
  }finally{delete globalThis.document}
}
test('the Põrsas Tšilli stands in its own bay under the house, with ÜLEMUS signs',()=>{
  const {t,drawn}=lot(),car=t.rides.filter(v=>v.id===bossCar.id)
  assert.equal(car.length,1)
  assert.equal(cars[car[0].type],'Põrsas Tšilli');assert.ok(vehicles[car[0].type])
  assert.ok(Math.hypot(car[0].x-home.x,car[0].z-home.z)<.01&&car[0].a===home.a)
  // The place nearest the entrance (office frame u 7.6, v 0) of the car park under the columns.
  const door=v=>Math.hypot(...along(v.x,v.z).map((q,i)=>q-[7.6,0][i])),parkedCars=t.rides.filter(v=>['Car','Van','Sport','Crossover'].includes(v.type))
  assert.equal(parkedCars.length,5);assert.equal(parkedCars.sort((a,b)=>door(a)-door(b))[0],car[0]);assert.ok(door(car[0])<25)
  assert.ok(drawn.filter(s=>s==='ÜLEMUS').length>=2)
})
test('getting into the boss car fires, other cars and staying in do not',()=>{
  assert.equal(fires('',bossCar.id),true)
  assert.equal(fires('v16.71:-2.7',bossCar.id),true)
  for(const [a,b] of [['','v16.71:-2.7'],['','traffic:12'],['','p1.0:2.0'],[bossCar.id,bossCar.id],[bossCar.id,'']])assert.equal(fires(a,b),false,a+'→'+b)
})
test('fired, the job waits before one can apply again',()=>{
  const s=fresh(),now=1e12
  assert.ok(employed(s))
  const f=fire(s,now)
  assert.ok(!employed(f));assert.equal(f.times,1);assert.equal(left(f,now),wait)
  assert.equal(fire(f,now+5),f) // already fired
  assert.equal(rehire(f,now+wait-1),f)
  const back=rehire(f,now+wait);assert.ok(employed(back));assert.equal(back.times,1)
  assert.deepEqual(revive(JSON.parse(JSON.stringify(f))),f)
  assert.deepEqual(revive({fired:'x',times:-1}),fresh())
})
test('the car goes back to its bay once it is left elsewhere or damaged, not while driven',()=>{
  const at=parked()
  assert.equal(astray(undefined,false),false);assert.equal(astray(at,false),false)
  const moved={...at,x:at.x+40}
  assert.equal(astray(moved,true),false);assert.equal(astray(moved,false),true)
  assert.equal(astray({...at,wear:3},false),true);assert.equal(astray({...at,sank:5},false),true)
  assert.deepEqual(Object.keys(at).sort(),['a','color','id','type','x','z'])
})

test('B1479: the boss car waits while another car stands in its bay', () => {
  assert.equal(blocked([{x:home.x+1,z:home.z-1}]),true)
  assert.equal(blocked([{x:home.x+20,z:home.z}]),false)
  assert.equal(blocked([null,{}]),false)
})
