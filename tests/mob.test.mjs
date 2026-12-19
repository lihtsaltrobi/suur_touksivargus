// B880: the masked gang and Don Kilu, a shared enemy with one final fight for everyone and the reward split.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mob,lads,den,nextStart,runningSince,at,fresh,hit,damage,split,settle,targets,view,standing,bossHp} from '../public/mob-rules.js'
import {mobRun} from '../server/mob.mjs'
import {mobField} from '../server/msg/mob.mjs'

const H=3600000,day=Date.UTC(2026,11,19),B=lads.length
const fighter=(s,i,t,o={})=>{const q=at(s.start,i,t);return {id:1,name:'Mari',room:'city',x:q.x+1,z:q.z,...o}}

test('B880 schedule: every two hours at :00, half an hour apart from the sea boss, twelve minutes long',()=>{
  assert.equal(nextStart(day),day);assert.equal(nextStart(day+1),day+2*H)
  assert.equal(runningSince(day+11*60000),day);assert.equal(runningSince(day+13*60000),null)
})

test('B880 the lads pace round the den facing out, the boss in the middle, the same on every screen',()=>{
  for(let i=0;i<B;i++){const q=at(day,i,day+77777),d=Math.hypot(q.x-den.x,q.z-den.z);assert.ok(d>5&&d<11)
    assert.ok((-Math.sin(q.a))*(q.x-den.x)+(-Math.cos(q.a))*(q.z-den.z)>0,'facing out')}
  const b=at(day,B,day+5000);assert.ok(Math.hypot(b.x-den.x,b.z-den.z)<3);assert.deepEqual(at(day,3,day+999),at(day,3,day+999))
})

test('B880 hits: the server picks the damage and checks town, calm, name, range, phase and cooldown',()=>{
  const s=fresh(day),t=day+60000
  assert.equal(hit(s,fighter(s,0,t),0,'blow',t),mob.kinds.blow.dmg)
  assert.equal(hit(s,fighter(s,0,t),0,'blow',t+10),'Too soon')
  assert.equal(hit(s,fighter(s,1,t,{id:2}),1,'shot',t),mob.kinds.shot.dmg)
  assert.equal(hit(s,fighter(s,1,t,{id:3,chill:true}),1,'shot',t),'Calm')
  assert.equal(hit(s,fighter(s,1,t,{id:3,room:'office'}),1,'shot',t),'Not in town')
  assert.equal(hit(s,{...fighter(s,1,t,{id:3}),x:den.x+200},1,'blow',t),'Too far')
  assert.equal(hit(s,fighter(s,B,t,{id:3}),B,'blow',t),'Not there','the boss is not out yet')
  assert.equal(hit(s,fighter(s,1,t,{id:3}),1,'laser',t),'Bad hit')
  assert.deepEqual(s.hits,{mari:mob.kinds.blow.dmg+mob.kinds.shot.dmg})
})

test('B880 when the last lad drops the boss comes out, tougher for more fighters; his fall splits the pool once',()=>{
  const s=fresh(day)
  for(let i=0;i<B;i++)damage(s,i%2?'Mari':'Jaan',i,mob.hp,day+i)
  assert.equal(standing(s),0);assert.equal(s.phase,'boss');assert.equal(s.boss.max,bossHp(2));assert.equal(bossHp(99),mob.boss.most)
  assert.equal(damage(s,'Mari',0,5,day+9),0,'a lad down takes no more')
  damage(s,'Ott',B,s.boss.hp,day+10)
  assert.equal(s.result,'won');assert.deepEqual(s.rewards,split(mob.pool,s.hits));assert.equal(s.rewards.ott,Math.floor(mob.pool/3))
  assert.equal(damage(s,'Mari',B,5,day+11),0)
})

test('B880 out of time Don Kilu gets away and nobody is paid',()=>{
  const s=fresh(day);damage(s,'Mari',0,30,day+1)
  assert.equal(settle(s,day+mob.len),'escaped');assert.deepEqual(s.rewards,{})
})

test('B880 they shoot at the nearest fair player in range, one shot each, never the calm, protected or down',()=>{
  const s=fresh(day),t=day+1000,o=at(day,0,t)
  const near=(id,d,x={})=>({id,name:'P'+id,room:'city',x:o.x+d,z:o.z,...x})
  const shots=targets(s,[near(1,3),near(2,1,{chill:true}),near(3,2,{safe:t+5000}),near(4,2.5,{dead:1}),near(5,300)],t)
  assert.ok(shots.length>=1&&shots.length<=mob.fire.max);assert.ok(shots.every(q=>q.to===1));assert.equal(shots[0].dmg,mob.fire.lad.dmg)
  s.phase='boss';s.boss={hp:10,max:10}
  const b=at(day,B,t),boss=targets(s,[{id:7,name:'X',room:'city',x:b.x+10,z:b.z}],t)
  assert.equal(boss.length,1);assert.equal(boss[0].dmg,mob.fire.chief.dmg)
})

test('B880 the server run starts on time, pays each share to the identity that hit, and goes idle after the show',()=>{
  const g=mobRun(day-1000)
  assert.equal(g.tick(day-500,[]).length,0)
  const t=day+1000,[first]=g.tick(t,[]);assert.ok(first.start)
  const mari={id:1,name:'Mari',room:'city'},jaan={id:2,name:'Jaan',room:'city'}
  Object.defineProperty(mari,'uid',{value:'u-mari'});Object.defineProperty(jaan,'uid',{value:'u-jaan'})
  g.damage(mari,0,mob.hp,t);g.down(jaan,t)
  assert.equal(g.state.phase,'boss')
  g.damage(jaan,B,g.state.boss.hp,t+1)
  const out=g.tick(t+500,[]),end=out.find(o=>o.ended)
  assert.equal(end.view.result,'won');assert.ok(!('hits' in end.view)&&!JSON.stringify(end).includes('u-'),'no identities on the wire')
  assert.deepEqual(g.payouts(),{'u-mari':mob.pool/2,'u-jaan':mob.pool/2})
  assert.equal(g.tick(t+600,[]).filter(o=>o.ended).length,0,'paid once')
  assert.ok(g.tick(t+1+mob.show,[]).some(o=>o.idle))
})

test('B880 the handler judges hits from the server copy and answers errors only to the sender',()=>{
  const sent=[],g=mobRun(day),w={gang:g,send:(s,o)=>sent.push(o),all:o=>sent.push({all:o})}
  g.tick(day+1,[])
  const p={id:1,name:'Mari',room:'city',...at(day,0,day+2000)}
  mobField.mob({mob:{hit:{i:0,k:'blow'}}},{s:1,p,now:day+2000,w})
  assert.equal(g.state.lads[0],mob.hp-mob.kinds.blow.dmg);assert.equal(sent.length,0)
  mobField.mob({mob:{hit:{i:B,k:'blow'}}},{s:1,p,now:day+3000,w});assert.deepEqual(sent.pop(),{mob:{error:'Not there'}})
  mobField.mob({mob:{test:'start'}},{s:1,p,now:day+4000,w});assert.equal(sent.length,0,'no test hooks without a test clock')
})

test('B880 the server wires the run, the field, its first state and the pay; the client registers the module',()=>{
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  for(const s of ["const gang=mobRun()","...mobField,","'seaboss','mob',","send(s,{mob:{view:gang.view(),next:gang.next()}})","const state=money.earn(uid,n,now)"])assert.ok(server.includes(s),s)
  assert.ok(readFileSync(new URL('../public/features.js',import.meta.url),'utf8').includes("import './mob.js' // B880"))
  assert.ok(readFileSync(new URL('../public/net.js',import.meta.url),'utf8').includes('if(m.mob)net.onMob?'))
})

test('B1622 two players with the same name are two fighters, each paid into its own purse',()=>{
  const g=mobRun(day-1000),t=day+1000;g.tick(t,[])
  const mari=uid=>{const q={id:uid.length,name:'Mari',room:'city'};Object.defineProperty(q,'uid',{value:uid});return q}
  const one=mari('aaaaaaaaaaaa'),two=mari('bbbbbbbbbbbb')
  g.damage(one,0,mob.hp,t);g.down(two,t)
  g.damage(two,B,g.state.boss.hp,t+1)
  const end=g.tick(t+500,[]).find(o=>o.ended)
  assert.equal(end.view.crew,2);assert.deepEqual(end.view.rewards,{mari:mob.pool/2})
  assert.deepEqual(g.payouts(),{aaaaaaaaaaaa:mob.pool/2,bbbbbbbbbbbb:mob.pool/2})
})
