import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import * as T from '../public/vendor/three.core.min.js'
import {moves,reach,guarded,strikeDamage,validAct,judge,fightPose,lagSlack,dodge,dodgeTurn,doubleTap,evading} from '../public/fists.js'

// Facing a=0 looks along -z.
const me={x:0,y:0,z:0,a:0}
test('a punch reaches 1.6 m straight ahead and a kick a bit further',()=>{
  assert.equal(reach(me,{x:0,y:0,z:-1.5},'punch'),true)
  assert.equal(reach(me,{x:0,y:0,z:-1.8},'punch'),false)
  assert.equal(reach(me,{x:0,y:0,z:-1.8},'kick'),true)
  assert.equal(reach(me,{x:0,y:0,z:-2.3},'kick'),false)
  assert.equal(reach(me,{x:0,y:0,z:-2.3},'kick',lagSlack),true)
})
test('strikes miss behind, to the side and on another floor',()=>{
  assert.equal(reach(me,{x:0,y:0,z:1},'punch'),false)
  assert.equal(reach(me,{x:1.2,y:0,z:0},'punch'),false)
  assert.equal(reach(me,{x:.6,y:0,z:-1},'punch'),true)
  assert.equal(reach(me,{x:0,y:2,z:-1},'punch'),false)
  assert.equal(reach({...me,a:Math.PI/2},{x:-1,y:0,z:0},'punch'),true)
  assert.equal(reach(me,{x:0,y:0,z:-1},'shoot'),false)
  assert.equal(reach(me,{x:NaN,y:0,z:-1},'punch'),false)
})
test('a guard from the front cuts damage, from behind it does not',()=>{
  const victim={x:0,y:0,z:-1,a:Math.PI,act:{k:'block'}}
  assert.equal(guarded(victim,me),true)
  assert.equal(guarded({...victim,a:0},me),false)
  assert.equal(guarded({...victim,act:undefined},me),false)
  assert.equal(strikeDamage('punch',false),moves.punch.damage)
  assert.ok(strikeDamage('kick',true)<strikeDamage('kick',false)/2)
  assert.ok(strikeDamage('kick',false)>strikeDamage('punch',false))
  assert.equal(strikeDamage('nope',false),0)
})
test('the act snapshot field is bounded',()=>{
  const now=1e12
  assert.deepEqual(validAct({k:'punch',t:now-100.4,x:'junk'},now),{k:'punch',t:now-100})
  assert.deepEqual(validAct({k:'block',t:'whatever'},now),{k:'block'})
  assert.equal(validAct({k:'punch',t:now-5000},now),undefined)
  assert.equal(validAct({k:'fireball',t:now},now),undefined)
  assert.equal(validAct('punch',now),undefined)
  assert.equal(validAct(null,now),undefined)
})
test('a dodge needs two quick taps of the same key, and three taps are one dodge',()=>{
  const tap=doubleTap()
  assert.deepEqual([tap('KeyA',0),tap('KeyA',200),tap('KeyA',350)],[false,true,false])
  assert.deepEqual([tap('KeyD',1000),tap('KeyA',1100),tap('KeyA',1100+dodge.tap)],[false,false,false])
  assert.equal(dodgeTurn('KeyW'),undefined)
  // Turned left of a=0 (along -z) is -x.
  assert.ok(-Math.sin(dodgeTurn('KeyA'))<-.99&&-Math.sin(dodgeTurn('KeyD'))>.99&&-Math.cos(dodgeTurn('KeyS'))>.99)
})
test('a dodge protects for a moment only and reaches others with its direction',()=>{
  const act={k:'dodge',t:1000,d:-1}
  assert.deepEqual([evading(act,1000),evading(act,1000+dodge.safe),evading(act,900),evading({k:'block'},1000),evading(undefined,1000)],[true,false,false,false,false])
  assert.deepEqual(validAct({...act,x:'y'},1100),act)
  assert.equal(validAct({...act,d:7},1100),undefined);assert.equal(validAct({...act,t:'1'},1100),undefined)
  assert.ok(dodge.safe<dodge.cooldown/2)
})
test('the server rules out strikes from afar, too soon, on riders and on fallen players',()=>{
  const now=1e6,a={...me,room:'city'},b={x:0,y:0,z:-1.4,room:'city',health:100}
  assert.equal(judge(a,b,'punch',now,0),'hit')
  assert.equal(judge(a,{...b,z:-5},'punch',now,0),'miss')
  assert.equal(judge(a,b,'punch',now,now-100),'cooldown')
  assert.equal(judge(a,b,'kick',now,now-400),'cooldown')
  assert.equal(judge(a,{...b,ride:'Car'},'punch',now,0),'invalid')
  assert.equal(judge({...a,ride:'Bolt'},b,'punch',now,0),'invalid')
  assert.equal(judge(a,{...b,room:'arena'},'punch',now,0),'invalid')
  assert.equal(judge(a,undefined,'punch',now,0),'invalid')
  assert.equal(judge(a,{...b,fall:now-500},'punch',now,0),'down')
  assert.equal(judge(a,b,'headbutt',now,0),'invalid')
})
test('poses raise the guard, throw a jab and chamber a kick',()=>{
  const joint=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}})
  const make=()=>({body:joint(),legs:[joint(),joint()],shins:[joint(),joint()],arms:[joint(),joint()],forearms:[joint(),joint()]})
  let j=make()
  assert.equal(fightPose(j,{k:'block'},0),true)
  assert.ok(j.arms.every(a=>a.rotation.x>1.2)&&j.forearms.every(f=>f.rotation.x>1.2))
  j=make()
  fightPose(j,{k:'punch',t:1},.15)
  assert.ok(j.arms[1].rotation.x>1.4&&j.arms[0].rotation.x>1)
  j=make()
  fightPose(j,{k:'kick',t:0},.25)
  assert.ok(j.legs[1].rotation.x>1&&j.shins[1].rotation.x<-1)
  assert.equal(fightPose(make(),{k:'kick',t:0},2),false)
})
// B854: the shoulder, elbow and hand offsets of an art.js person, in its body frame.
function fists(act,age){
  const body=new T.Object3D(),arms=[],forearms=[],hands=[]
  for(const d of [-1,1]){
    const arm=new T.Object3D(),fore=new T.Object3D(),hand=new T.Object3D()
    arm.position.set(d*.268,1.455,0);fore.position.set(0,-.31,0);hand.position.set(0,-.342,-.065)
    body.add(arm);arm.add(fore);fore.add(hand);arms.push(arm);forearms.push(fore);hands.push(hand)
  }
  fightPose({body,legs:[new T.Object3D(),new T.Object3D()],shins:[new T.Object3D(),new T.Object3D()],arms,forearms},act,age)
  body.rotation.x=0;body.rotation.y=0;body.updateMatrixWorld(true)
  return hands.map(h=>h.getWorldPosition(new T.Vector3()))
}
test('the guard holds both fists just in front of the chin, not the belly',()=>{
  // Chin about 1.62, eyes 1.73; the face's front is at z -.175 and forward is -z.
  for(const [side,h] of fists({k:'block'},0).entries()){
    assert.ok(h.y>1.6&&h.y<1.76,'fist height '+h.y)
    assert.ok(h.z<-.25&&h.z>-.4,'just in front of the face '+h.z)
    assert.ok(Math.abs(h.x)<.14&&Math.sign(h.x)===(side?1:-1),'each fist on its own side of the face '+h.x)
  }
  // A jab leaves the guard, reaches out and comes back to it.
  const out=fists({k:'punch',t:1},.15)[1],guardFist=fists({k:'block'},0)[1]
  assert.ok(out.z<-.6,'the jab reaches out '+out.z)
  assert.ok(fists({k:'punch',t:1},0)[1].distanceTo(guardFist)<.01)
  assert.ok(fists({k:'punch',t:1},moves.punch.show/1000-.001)[1].distanceTo(guardFist)<.02)
  assert.ok(fists({k:'punch',t:1},.15)[0].distanceTo(fists({k:'block'},0)[0])<.01,'the other fist stays up')
})

test('server relays a punch in reach once and drops spam and far strikes',{timeout:15000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const connect=async()=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),seen=[]
    t.after(()=>s.terminate())
    s.on('message',raw=>seen.push(JSON.parse(raw)))
    await once(s,'open')
    while(!seen.length)await once(s,'message')
    return {s,seen,id:seen[0].id}
  }
  const a=await connect(),b=await connect()
  const pos=(x,z,extra={})=>({x,y:0,z,a:0,look:0,room:'city',...extra})
  b.s.send(JSON.stringify({pos:pos(0,-1.3)}))
  await new Promise(r=>setTimeout(r,150))
  const strike=(x,z)=>a.s.send(JSON.stringify({pos:pos(x,z,{act:{k:'punch',t:Date.now()}}),strike:{id:b.id,k:'punch'}}))
  strike(0,0);strike(0,0);strike(0,0)
  await new Promise(r=>setTimeout(r,400))
  strike(0,8)
  await new Promise(r=>setTimeout(r,300))
  const hits=b.seen.filter(m=>m.strike)
  assert.equal(hits.length,1)
  assert.equal(hits[0].strike.by,a.id)
  assert.equal(hits[0].strike.k,'punch')
  assert.ok(b.seen.some(m=>m.players?.some(q=>q.id===a.id&&q.act?.k==='punch')))
})
test('B907: a guard raised just before a blow parries it once, and mashing the key never does',async()=>{
  const {parry,parryTimer}=await import('../public/fists.js')
  const {validParry}=await import('../server/state.mjs')
  let t=parryTimer();t.raise(1000)
  assert.deepEqual([t.take(1000+parry.window),t.take(1000+parry.window)],[true,false])
  t=parryTimer();t.raise(1000)
  assert.equal(t.take(1001+parry.window),false,'too late is a plain block')
  t=parryTimer();t.raise(1000);assert.equal(t.take(990),false,'a blow before the press')
  t=parryTimer();t.raise(1000);t.raise(1000+parry.cooldown-1)
  assert.equal(t.take(1000+parry.cooldown+50),false,'a second press inside the cooldown is disarmed')
  t.raise(1000+2*parry.cooldown+10);assert.equal(t.take(1000+2*parry.cooldown+100),true)
  assert.ok(parry.stagger>=moves.punch.cooldown&&parry.window<parry.cooldown)
  const struck={by:7,at:1000}
  assert.equal(validParry({to:7,k:'punch'},struck,1200),true)
  assert.deepEqual([validParry({to:8,k:'punch'},struck,1200),validParry({to:7,k:'slap'},struck,1200),validParry({to:7,k:'kick'},struck,1000+parry.after),
    validParry({to:7,k:'kick'},null,1200),validParry(7,struck,1200),validParry({to:'7',k:'kick'},struck,1200)],[false,false,false,false,false,false])
  const now=1e12
  assert.deepEqual(validAct({k:'stagger',t:now-10},now),{k:'stagger',t:now-10})
})
test('B881: the Tuulerattalöök needs a full meter, whiffs on calm or protected players and is no knockout',async()=>{
  const {special,judgeSpecial,charge}=await import('../public/fists.js')
  const now=1e12,a={x:0,y:0,z:0,a:0,room:'city'},b={x:0,y:0,z:-2,a:Math.PI,room:'city',health:100}
  // Two of three blows landed: refused; three: a hit, a bit further than a kick reaches.
  assert.equal(judgeSpecial(a,b,now,0,special.need-1),'empty')
  assert.equal(judgeSpecial(a,b,now,0,special.need),'hit')
  assert.equal(judgeSpecial(a,{...b,z:-2.3-lagSlack},now,0,special.need),'hit')
  assert.equal(judgeSpecial(a,{...b,z:-3.2},now,0,special.need),'miss')
  assert.equal(judgeSpecial(a,b,now,now-100,special.need),'cooldown')
  assert.equal(judgeSpecial(a,{...b,chill:true},now,0,special.need),'shielded')
  assert.equal(judgeSpecial(a,{...b,safe:now+3000},now,0,special.need),'shielded')
  assert.equal(judgeSpecial(a,{...b,safe:now-1},now,0,special.need),'hit')
  assert.equal(judgeSpecial(a,{...b,health:0},now,0,special.need),'down')
  assert.equal(judgeSpecial(a,undefined,now,0,special.need),'invalid')
  // Landed punches and kicks fill the meter up to need; misses do not; any use empties it.
  let m=0
  for(const [k,r] of [['punch','hit'],['punch','miss'],['kick','hit'],['punch','hit'],['punch','hit']])m=charge(m,k,r)
  assert.equal(m,special.need)
  for(const r of ['hit','miss','shielded','invalid','down'])assert.equal(charge(special.need,'spin',r),0)
  for(const r of ['empty','cooldown'])assert.equal(charge(2,'spin',r),2)
  // Harder than a kick, a guard takes most of it, and a full health bar survives it.
  assert.ok(strikeDamage('spin',false)>strikeDamage('kick',false)&&strikeDamage('spin',false)<50)
  assert.ok(strikeDamage('spin',true)<strikeDamage('punch',false))
  assert.ok(moves.spin.push>moves.kick.push&&moves.spin.windup>=350&&moves.spin.windup<=450)
  assert.deepEqual(validAct({k:'spin',t:now-10},now),{k:'spin',t:now-10})
  // The pose coils during the wind-up and turns the body with the leg out after it.
  const joint=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}})
  const j={body:joint(),legs:[joint(),joint()],shins:[joint(),joint()],arms:[joint(),joint()],forearms:[joint(),joint()]}
  assert.equal(fightPose(j,{k:'spin',t:0},.3),true);assert.ok(j.body.rotation.y<-.5)
  fightPose(j,{k:'spin',t:0},.62);assert.ok(j.legs[1].rotation.z>1&&j.body.rotation.y>1)
  assert.equal(fightPose(j,{k:'spin',t:0},2),false)
})
test('B869: Nokauthaak only right after a parry, at the parried fighter; guard, dodge and calm stop the knockout',async()=>{
  const {knock,knocked,judgeKnockout,fallAge,charge,parry}=await import('../public/fists.js')
  const now=1e12,a={x:0,y:0,z:0,a:0,room:'city'},b={id:7,x:0,y:0,z:-1.2,a:Math.PI,room:'city',health:100},c={on:7,until:now+500}
  assert.equal(judgeKnockout(a,b,now,0,c),'ko')
  // No parry, a parry of someone else, or a chance that ran out: refused.
  for(const counter of [null,{on:8,until:now+500},{on:7,until:now-1}])assert.equal(judgeKnockout(a,b,now,0,counter),'unready')
  assert.equal(judgeKnockout(a,{...b,z:-1.7-lagSlack-.1},now,0,c),'miss')
  assert.equal(judgeKnockout(a,b,now,now-100,c),'cooldown')
  assert.equal(judgeKnockout(a,{...b,chill:true},now,0,c),'shielded')
  assert.equal(judgeKnockout(a,{...b,safe:now+3000},now,0,c),'shielded')
  assert.equal(judgeKnockout(a,{...b,chill:true},now,0,null),'shielded')
  assert.equal(judgeKnockout(a,{...b,act:{k:'dodge',t:now-100,d:1}},now,0,c),'dodged')
  assert.equal(judgeKnockout(a,{...b,act:{k:'block'}},now,0,c),'blocked')
  // A guard turned away does not cover it; someone already knocked out cannot be hit again.
  assert.equal(judgeKnockout(a,{...b,a:0,act:{k:'block'}},now,0,c),'ko')
  assert.equal(judgeKnockout(a,{...b,ko:now-1000},now,0,c),'down')
  assert.equal(judge(a,{...b,ko:now-1000},'punch',now,0),'down')
  assert.equal(judge({...a,ko:now-1000},b,'punch',now,0),'down')
  // The same for every character: the ruling reads no look or profile.
  assert.equal(judgeKnockout(a,{...b,look:2,profile:{model:1}},now,0,c),'ko')
  assert.deepEqual([knocked({ko:now-10},now),knocked({ko:now-knock.down},now),knocked({},now)],[true,false,false])
  assert.ok(knock.health>0&&knock.health<50&&knock.down>=3000&&knock.window>parry.stagger)
  // It neither charges nor spends the Tuulerattalöök meter; a guard lets little through.
  assert.equal(charge(2,'upper','ko'),2)
  assert.ok(strikeDamage('upper',true)<knock.health)
  assert.deepEqual(validAct({k:'upper',t:now-10},now),{k:'upper',t:now-10})
  // The fall pose: tumble as usual, lie still, recover over the last half second.
  assert.deepEqual([fallAge(.5,4),fallAge(2,4),fallAge(4,4)],[.5,1.1,1.65])
  const joint=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}})
  const j={body:joint(),legs:[joint(),joint()],shins:[joint(),joint()],arms:[joint(),joint()],forearms:[joint(),joint()]}
  assert.equal(fightPose(j,{k:'upper',t:0},.3),true);assert.ok(j.arms[1].rotation.x>1.5)
  assert.equal(fightPose(j,{k:'upper',t:0},1),false)
})

test('B1554: the aim help turns to a person just outside the arc or reach, not to one behind',async()=>{
  const {aimAt,reach}=await import('../public/fists.js')
  const me={x:0,y:0,z:0,a:0} // facing -z
  const side={x:1.2,y:0,z:-.9} // about 53° off, 1.5 m: outside the punch's arc
  assert.equal(reach(me,side,'punch'),false)
  const a=aimAt(me,[side,{x:0,y:0,z:1.2}],'punch')
  assert.ok(a!=null)
  assert.ok(reach({...me,a},side,'punch'))
  assert.equal(aimAt(me,[{x:0,y:0,z:1.2}],'punch'),null)
  assert.equal(aimAt(me,[{x:0,y:0,z:-2.6}],'punch'),null)
})
