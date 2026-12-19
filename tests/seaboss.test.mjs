import test from 'node:test'
import assert from 'node:assert/strict'
import {boss,nextStart,runningSince,bossAt,fresh,hit,damage,split,finish,settle,targets,view,bay,meet} from '../public/seaboss-rules.js'
import {seaBoss} from '../server/seaboss.mjs'

const H=3600000,day=Date.UTC(2026,11,17)
test('schedule: every two hours at :30, a run lasts eight minutes',()=>{
  assert.equal(nextStart(day),day+30*60000)
  assert.equal(nextStart(day+30*60000),day+30*60000)
  assert.equal(nextStart(day+30*60000+1),day+2*H+30*60000)
  assert.equal(nextStart(day+H),day+2*H+30*60000)
  assert.equal(runningSince(day+34*60000),day+30*60000)
  assert.equal(runningSince(day+39*60000),null)
  assert.equal(boss.len,8*60000)
})
test('path: in from the north, then round the bay, same for everyone',()=>{
  const s=day,a=bossAt(s,s),b=bossAt(s,s+bay.come*1000),c=bossAt(s,s+300000)
  assert.ok(a.z<b.z-2000,'comes from the north')
  for(const q of [b,c])assert.ok(Math.hypot(q.x-bay.x,q.z-bay.z)<bay.r*1.2)
  assert.deepEqual(bossAt(s,s+123456),bossAt(s,s+123456))
  assert.ok(Math.hypot(c.x-meet.x,c.z-meet.z)>1000,'out at sea, away from the quay')
})
const sailor=(s,t,o={})=>{const at=bossAt(s.start,t);return {id:1,name:'Mari',x:at.x+5,z:at.z,boat:'kala',...o}}
test('hits: the server picks the damage, checks boat, calm, range and cooldown',()=>{
  const s=fresh(day),t=day+90000
  assert.equal(hit(s,sailor(s,t),'gun',t),boss.gun.dmg)
  assert.equal(hit(s,sailor(s,t),'gun',t+10),'Too soon')
  assert.equal(hit(s,sailor(s,t,{id:2}),'ram',t),boss.ram.dmg)
  assert.equal(hit(s,sailor(s,t,{id:3,boat:undefined}),'gun',t),'Not on a boat')
  assert.equal(hit(s,sailor(s,t,{id:3,chill:true}),'gun',t),'Calm')
  assert.equal(hit(s,{...sailor(s,t,{id:3}),x:meet.x,z:meet.z},'gun',t),'Too far')
  assert.equal(hit(s,sailor(s,t,{id:3}),'pool',t),'Bad hit')
  assert.equal(s.hp,boss.hp-boss.gun.dmg-boss.ram.dmg)
  assert.deepEqual(s.hits,{mari:boss.gun.dmg+boss.ram.dmg})
})
test('HP adds up per name, the last hit catches him and the pool is split once',()=>{
  const s=fresh(day)
  damage(s,'Mari',2000,day+1);damage(s,'JAAN',600,day+2);damage(s,'jaan',900,day+3)
  assert.equal(s.hp,0);assert.equal(s.result,'caught')
  assert.deepEqual(s.hits,{mari:2000,jaan:1000})
  assert.deepEqual(s.rewards,{mari:450,jaan:450})
  assert.equal(damage(s,'Mari',10,day+4),0,'no hits after the end')
  assert.equal(finish(s,day+5),'caught');assert.deepEqual(view(s).rewards,{mari:450,jaan:450})
  assert.deepEqual(split(1000,{a:1,b:2,c:0,d:5}),{a:333,b:333,d:333})
  assert.deepEqual(split(900,{}),{})
})
test('time runs out: he escapes and nobody is paid',()=>{
  const s=fresh(day);damage(s,'Mari',100,day+1)
  assert.equal(settle(s,day+boss.len-1),null)
  assert.equal(settle(s,day+boss.len),'escaped')
  assert.deepEqual(s.rewards,{})
})
test('his cannon aims only at non-calm, unprotected sailors in range',()=>{
  const s=fresh(day),t=day+90000,at=bossAt(day,t)
  const q=(id,o)=>({id,room:'city',x:at.x+10*id,z:at.z,boat:'jaht',...o})
  const list=[q(1),q(2,{chill:true}),q(3,{safe:t+5000}),q(4,{boat:undefined}),q(5,{x:at.x+900}),q(6,{room:'bar'})]
  assert.deepEqual(targets(s,list,t).map(q=>q.id),[1])
  assert.deepEqual(targets(s,list,t,true).map(q=>q.id),[1,4,5])
})
test('server run: scheduled start, shots, shared view, ending, back to prison',()=>{
  const t0=day+20*60000,b=seaBoss(t0)
  assert.deepEqual(b.tick(t0,[]),[])
  const start=day+30*60000,out=b.tick(start,[])
  assert.equal(out[0].start.hp,boss.hp)
  const at=bossAt(start,start+boss.shot.gap)
  const shots=b.tick(start+boss.shot.gap,[{id:7,room:'city',x:at.x,z:at.z,boat:'kala'},{id:8,room:'city',x:at.x,z:at.z,boat:'kala',chill:true}])
  assert.deepEqual(shots.map(o=>o.shot.to),[7])
  assert.equal(b.damage('Mari',boss.hp,start+5000),boss.hp)
  const end=b.tick(start+5250,[])
  assert.equal(end[0].view.result,'caught');assert.deepEqual(end[0].view.rewards,{mari:boss.pool})
  assert.deepEqual(b.tick(start+5500,[]),[],'the ending goes out once')
  const back=b.tick(start+5250+boss.show,[])
  assert.equal(back[0].idle,true);assert.equal(back[0].next,start+2*H)
  assert.equal(b.view(),null)
  // A forced run that times out.
  b.start(start+H);b.timeout(start+H+1000)
  assert.equal(b.tick(start+H+1250,[])[0].view.result,'escaped')
})
// B1622: hits are counted by identity, so two players called Mari are two catchers with a share each; the view names
// nobody's identity and the server gives each identity only its own share.
test('two players with the same name are two hitters, each with its own share',()=>{
  const start=day+30*60000,b=seaBoss(start-1000);b.tick(start,[])
  const mari=o=>{const q={id:o.id,name:'Mari',room:'city'};Object.defineProperty(q,'uid',{value:o.uid});return q}
  const one=mari({id:1,uid:'aaaaaaaaaaaa'}),two=mari({id:2,uid:'bbbbbbbbbbbb'}),nameless={id:3,name:'Mari'}
  b.damage(one,1000,start+1);b.damage(two,1000,start+2);b.damage(nameless,boss.hp,start+3)
  const v=b.tick(start+250,[])[0].view
  assert.equal(v.crew,3);assert.equal(v.shares,true)
  assert.deepEqual(v.rewards,{mari:boss.pool/3}) // what a page from before looks up by name
  assert.ok(!JSON.stringify(v).includes('aaaa'),'no identities on the wire')
  assert.deepEqual(b.shares(),{aaaaaaaaaaaa:boss.pool/3,bbbbbbbbbbbb:boss.pool/3})
  assert.equal(b.state.names['id:aaaaaaaaaaaa'],'Mari')
})
