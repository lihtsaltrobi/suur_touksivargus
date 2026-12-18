// B1560: the ticket inspector of the 1st class car (conductor-rules.js) and how the game wires her in.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {firstCar,intruder,cheek,pace,plan,at,held,say,resist,fight,squad} from '../public/conductor-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('the front car is 1st class, and a 2nd class ticket or none there is an intruder', () => {
  assert.equal(firstCar,0)
  assert.ok(intruder(2,0)&&intruder(0,0));assert.ok(!intruder(1,0)&&!intruder(2,1))
  assert.deepEqual(cheek.map(c=>c[1]),['punch','beer','back'])
})

test('she comes from the nearest door, stops beside you and walks you back to that door', () => {
  const q=plan([-4.3,4.3],{x:.2,z:2})
  assert.equal(q.door,4.3);assert.equal(q.dir,-1);assert.ok(Math.abs(q.meet-(2+pace.gap))<1e-9)
  assert.ok(0<q.come&&q.come<q.grab&&q.grab<q.drag&&q.drag<q.out)
  assert.equal(at(q,0).lady.z,4.3);assert.equal(at(q,0).phase,'come')
  assert.ok(Math.abs(at(q,q.come-1e-6).lady.z-q.meet)<1e-3)
  assert.equal(at(q,q.come+.1).phase,'grab');assert.deepEqual(at(q,q.come+.1).you,{x:.2,z:2})
  // No jump when she starts to walk you off, and at the door you are just behind her.
  const a=at(q,q.grab-1e-6).you,b=at(q,q.grab+1e-6).you
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-3)
  const end=at(q,q.drag+.01);assert.equal(end.phase,'door');assert.equal(end.lady.z,4.3);assert.ok(Math.abs(end.you.z-(4.3-pace.gap))<1e-9)
  assert.equal(at(q,q.out+.01).phase,'out')
  const back=plan([-4.3,4.3],{x:0,z:-3});assert.equal(back.door,-4.3);assert.equal(back.dir,1)
})

test('you are held from her grip until you are out, and fighting back gets you nowhere', () => {
  const q=plan([-6.2,5.4],{x:0,z:0})
  assert.ok(!held(q,q.come-.01)&&held(q,q.come+.01)&&held(q,q.out-.01)&&!held(q,q.out+.01))
  assert.deepEqual([0,1,2,3].map(fight),resist);assert.equal(fight(resist.length),resist[0])
  for(const k of ['come','grab','door','out'])assert.ok(say[k].length>20,k)
  assert.ok(Math.hypot(squad.x,squad.z)>5,'the police wait a few steps off, not on top of you')
})

test('the game calls her from the 1st class car and puts you out to the police', () => {
  assert.match(read('features.js'),/import '\.\/conductor\.js' \/\/ B1560\r?\n/)
  const ride=read('trainride.js'),me=read('conductor.js')
  assert.ok(ride.includes('const first=i===firstCar')&&ride.includes('if(cheeky())return offerCheek()')&&ride.includes('call(v,g,i)'))
  assert.ok(read('buswalk.js').includes('export const hold=at=>{held=at}')&&read('busride.js').includes('export function hurry(v)'))
  assert.ok(me.includes('offend(crimes.assault,true)')&&me.includes('spawnSquad(p.x+squad.x,p.z+squad.z)')&&me.includes('v.dest=upcoming(v);hurry(v)'))
})
