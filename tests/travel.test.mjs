// B2222: the way gone by each kind of moving (public/travel-rules.js) and its place in the statistics' book.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wayOf,meter,far,reviveFar} from '../public/travel-rules.js'
import {fresh,revive,saved,travel,record} from '../public/stats-rules.js'

test('each kind of moving has its own count; a room, a scene and standing on a ship have none',()=>{
  assert.equal(wayOf({moving:true}),'jala');assert.equal(wayOf({}),'')
  assert.equal(wayOf({moving:true,swimming:true}),'ujudes')
  assert.equal(wayOf({ride:'Bolt'}),'ratas');assert.equal(wayOf({ride:'Moto'}),'auto');assert.equal(wayOf({seat:'Car'}),'auto')
  assert.equal(wayOf({ride:'Car',cab:true}),'uhis');assert.equal(wayOf({passenger:{}}),'uhis')
  assert.equal(wayOf({boat:{}}),'paat');assert.equal(wayOf({heli:{}}),'ohk')
  assert.equal(wayOf({ride:'Car',out:true}),'');assert.equal(wayOf({moving:true,still:true}),'');assert.equal(wayOf({moving:true,deck:{}}),'')
})
test('a kilometre on foot and one by car are a kilometre each, a teleport and getting in are nothing',()=>{
  const go=meter();let foot=0,car=0,x=0
  for(let i=0;i<=5000;i++){foot+=go('jala',x,0,1/60);if(i<5000)x+=.2}
  assert.ok(Math.abs(foot-1000)<.01,foot)
  assert.equal(go('jala',x+900,0,1/60),0)
  x+=900;car+=go('auto',x+2,0,1/60);assert.equal(car,0);x+=2
  for(let i=0;i<2000;i++){x+=.5;car+=go('auto',x,0,1/60)}
  assert.ok(Math.abs(car-1000)<.01,car)
  assert.equal(go('',x,0,1/60),0);assert.equal(go('auto',x+5000,0,1/60),0)
  assert.ok(go('auto',x+5012,0,.4)>11.9) // a long picture at 30 m/s still counts
})
test('the book keeps whole metres in all and since the page was opened, and only the first is saved',()=>{
  const b=fresh(),gone={jala:12.7,auto:.4}
  assert.equal(travel(b,gone),true);assert.deepEqual(b.far,{jala:12});assert.ok(Math.abs(gone.jala-.7)<1e-9);assert.equal(gone.auto,.4)
  assert.equal(travel(b,{jala:.5}),false)
  record(b,'npc',{},1)
  const again=revive(JSON.parse(JSON.stringify(saved(b))))
  assert.deepEqual(again.far,{jala:12});assert.deepEqual(again.now,{});assert.equal(again.all.npc,1)
  assert.ok(!('far' in saved(fresh())))
  assert.deepEqual(reviveFar({jala:-4,auto:1.5,paat:3,muu:9,ohk:1e11}),{paat:3})
})
test('metres until the first kilometre, then kilometres in Estonian',()=>{
  assert.deepEqual([0,999.4,1000,12340,99999,1234567].map(far),['0 m','999 m','1,0 km','12,3 km','99,9 km','1 234 km'])
})
