import test from 'node:test'
import assert from 'node:assert/strict'
import {weapons,grenade,armory,arm,roundsOf,buyRounds,buyWeapon,buyGrenade,cycle,confiscate,hitDamage,blastDamage} from '../public/weapons.js'
import {stepGrenade,lob,pick,reach} from '../public/grenade.js'
import {spots} from '../public/spots.js'
import {validShots,allowGrenade} from '../server/state.mjs'

const fresh=money=>arm({health:100,money,ammo:90})
test('a weapon is bought once, comes with rounds and needs the money',()=>{
  const s=fresh(1000)
  assert.equal(buyRounds(s,1),false)
  assert.ok(buyWeapon(s,3));assert.equal(s.money,100);assert.equal(roundsOf(s,3),10)
  assert.equal(buyWeapon(s,3),false);assert.equal(buyWeapon(s,1),false)
  assert.ok(buyRounds(s,3));assert.equal(roundsOf(s,3),20);assert.equal(s.money,70)
  assert.ok(buyRounds(s,0));assert.equal(s.ammo,120)
})
test('the wheel goes round the owned weapons only',()=>{
  const s=fresh(5000);buyWeapon(s,3);buyWeapon(s,1)
  assert.deepEqual(s.owned,[0,1,3])
  assert.equal(cycle(s,1,1),3);assert.equal(cycle(s,3,1),0);assert.equal(cycle(s,0,-1),3)
  assert.equal(cycle(fresh(0),0,1),0)
})
test('five grenades at most, and an arrest takes the ammunition but not the weapons',()=>{
  const s=fresh(5000);buyWeapon(s,2)
  for(let i=0;i<9;i++)buyGrenade(s)
  assert.equal(s.grenades,grenade.max)
  confiscate(s)
  assert.deepEqual([s.ammo,s.rounds,s.grenades,s.owned],[0,[0,0,0,0],0,[0,2]])
})
test('damage comes from the table whatever a message claims',()=>{
  assert.equal(hitDamage(0,1,true),25)
  assert.equal(hitDamage(undefined,undefined,false),25)
  assert.equal(hitDamage('x',999,false),25)
  for(const index of ['map','length','1',-1,9,1.5,null])assert.equal(hitDamage(index,1,false),25)
  assert.equal(hitDamage(1,50,false),12)
  assert.equal(hitDamage(2,8,false),88);assert.equal(hitDamage(2,500,false),88)
  assert.equal(hitDamage(3,1,false),80);assert.equal(hitDamage(3,1,true),100)
  assert.ok(blastDamage(0)>blastDamage(3)&&blastDamage(grenade.radius)===0)
})
test('a grenade lands some metres ahead, stays above ground and bounces off a wall',()=>{
  const g={x:0,y:1.5,z:0,vx:0,vy:5,vz:-13},open={...g}
  for(let i=0;i<grenade.fuse*60;i++){stepGrenade(open,1/60,()=>0,()=>false);assert.ok(open.y>=.1)}
  assert.ok(open.z<-grenade.radius&&open.z>-25,String(open.z))
  for(let i=0;i<grenade.fuse*60;i++){stepGrenade(g,1/60,()=>0,(x,y,z)=>z<-5);assert.ok(g.z>=-5)}
})
test('the server passes on well-formed shots and grenades only',()=>{
  const six=[1,2,3,4,5,6]
  for(const e of [{},{trace:six},{trace:six,traces:Array(7).fill(six)},{grenade:six},{boom:[1,2,3]}])assert.ok(validShots(e))
  for(const e of [{trace:[1]},{traces:[six]},{trace:six,traces:Array(9).fill(six)},{trace:six,traces:[[1]]},{trace:six,traces:'x'},{grenade:[1,2]},{boom:[1,2,'3']},{trace:six,w:'map'},{hit:2,w:4},{hit:2,w:-1}])assert.equal(validShots(e),false)
})
test('the shop door is where the marker says',()=>{
  const at=spots([]).find(s=>s.name==='Relvapood')
  assert.ok(Math.hypot(at.x-armory.x,at.z-armory.z)<1e-6)
  assert.equal(weapons.length,4)
})
test('a blast needs an earlier throw by the same player',()=>{
  const me={x:0,z:0},list=[],toss={grenade:[0,1.5,0,0,5,-13]},boom={boom:[0,.1,-16]}
  assert.equal(allowGrenade(list,boom,me,0),false)
  assert.ok(allowGrenade(list,toss,me,1000))
  assert.equal(allowGrenade(list,toss,me,1100),false)
  assert.equal(allowGrenade(list,boom,me,1500),false)
  assert.equal(allowGrenade(list,{boom:[0,.1,-90]},me,3300),false)
  assert.ok(allowGrenade(list,boom,me,3300))
  assert.equal(allowGrenade(list,boom,me,3400),false)
  assert.equal(allowGrenade(list,{grenade:[500,1,0,0,0,0]},me,9000),false)
  assert.ok(allowGrenade(list,{trace:[1,2,3,4,5,6]},me,9000))
})

test('B1066: a grenade comes to rest by the one it was thrown at, well inside the blast',()=>{
  for(const d of [3,6,10,15,21])for(const [gy,to] of [[0,0],[0,-2],[0,1.2]]){
    const at={x:d*.6,y:to,z:-d*.8},[x,y,z,vx,vy,vz]=lob({x:0,y:1.5+gy,z:0},at),g={x,y,z,vx,vy,vz}
    for(let i=0;i<grenade.fuse*60;i++)stepGrenade(g,1/60,(x,z)=>Math.hypot(x,z)>d*.5?to:0,()=>false)
    const miss=Math.hypot(g.x-at.x,g.z-at.z)
    assert.ok(miss<1.8,`${d} m, drop ${to}: ${miss.toFixed(2)} m off`);assert.ok(blastDamage(miss)>=60)
    assert.ok(Math.hypot(vx,vz)<25)
  }
})
test('B1066: the throw is for whoever stands ahead, not behind, aside or out of reach',()=>{
  const me={x:0,y:0,z:0},ahead={x:.4,y:0,z:-7},far={x:0,y:0,z:-14},behind={x:0,y:0,z:4},aside={x:6,y:0,z:-5},gone={x:0,y:0,z:-reach[1]-1}
  assert.equal(pick(me,0,[behind,far,ahead,aside,gone]),ahead);assert.equal(pick(me,0,[behind,aside,gone]),null)
  assert.equal(pick(me,Math.PI,[ahead,behind]),behind);assert.equal(pick(me,0,[{x:0,y:20,z:-5}]),null)
})
