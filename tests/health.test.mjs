import {logged} from './helpers/inbox.mjs' // B1832
// B1627 (doc step 8): health and death on the server (server/health.mjs, public/health-rules.js, server/msg/hits.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shotHurt,blastHurt,taken,enclosed,koHealth,modeOf,shield,strikeDamage} from '../public/health-rules.js'
import {healthKeeper,tol,foodMax,atHospital} from '../server/health.mjs'
import {weapons,hitDamage,blastDamage,grenade} from '../public/weapons.js'
import {moves,knock,guard} from '../public/fists.js'
import {soak,items} from '../public/pickup-rules.js'
import {vehicles} from '../public/motion.js'
import {kinds} from '../public/powers-rules.js'
import {hospitals,wake} from '../public/hospital-rules.js'
import {startKit} from '../public/gear-rules.js'

// The page's own rule before B1627 (wounds.js damage): soak(stats,amount) then times the toughness.
const before=(amount,armour,tough)=>{const s={armour};const left=soak(s,amount)*(tough??1);return {dmg:left,armour:s.armour}}

test('damage rules: the server\'s numbers are the page\'s for every gun, head, pellet count, vest, Kilbinahk and blast distance',()=>{
  for(let w=0;w<weapons.length;w++)for(const head of [false,true])for(let n=1;n<=(weapons[w].pellets||1);n++){
    assert.equal(shotHurt(w,n,head),hitDamage(w,n,head))
    assert.equal(shotHurt(w,n,head),Math.min(100,(head&&weapons[w].head||weapons[w].damage)*n))
  }
  assert.equal(shotHurt(3,1,true),100);assert.equal(shotHurt(0,1,true),25);assert.equal(shotHurt(2,8,false),88)
  // A message cannot ask for more: odd counts and guns fall back as the page's table does.
  assert.equal(shotHurt(0,50,false),25);assert.equal(shotHurt(9,1,false),25);assert.equal(shotHurt(2,99,false),88)
  for(const armour of [0,1,7,15,50,100])for(const amount of [1,5,11,12,25,30,80,88,100])for(const tough of [undefined,shield])
    assert.deepEqual(taken(amount,armour,tough),before(amount,armour,tough),amount+' on '+armour+' '+tough)
  assert.deepEqual(taken(25,50),{dmg:10,armour:35})
  assert.equal(shield,kinds.shield.take)
  for(let d=0;d<=grenade.radius+1;d+=.25)for(const ride of ['',...Object.keys(vehicles)]){
    const closed=Object.hasOwn(vehicles,ride)&&!!vehicles[ride].mass,h=blastDamage(d)
    assert.equal(blastHurt(d,ride),closed?Math.ceil(h/2):h)
    assert.equal(enclosed(ride),closed)
  }
  assert.equal(blastHurt(0,''),90);assert.equal(blastHurt(grenade.radius,''),0)
  for(const k of Object.keys(moves))for(const b of [false,true])assert.equal(strikeDamage(k,b),Math.round(b?moves[k].damage*guard.share:moves[k].damage))
  assert.equal(koHealth(100),knock.health);assert.equal(koHealth(4),4);assert.equal(koHealth(0),1)
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(undefined),modeOf('enforce')],['on','off','shadow','shadow'])
})

// The keeper on its own, with plain player objects.
function rig(mode='on',{gear=null}={}){
  const sent=[],feeds=[],log=[]
  const k=healthKeeper({mode,send:(p,o)=>sent.push([p.id,o]),feed:(p,f)=>feeds.push([p.id,f]),gearOf:()=>gear,wear:(p,n)=>(gear={...gear,armour:n}),
    diffLog:{hit:(...a)=>{log.push(a);return true}}})
  const at=(id,x=0,z=0)=>({id,room:'city',x,y:0,z,a:0,name:'P'+id})
  return {k,sent,feeds,log,at,get gear(){return gear}}
}
const door=wake(hospitals[0])

test('health store: lower reports taken, higher ones only within the heal rules; the fight, food, known heals and the grace',()=>{
  const {k,sent,log,at}=rig('on')
  const a=at(1),b=at(2,0,-10)
  assert.deepEqual(k.hello(b,true,0),{on:true,hp:100})
  // A lower report (a fall) is taken.
  assert.deepEqual(k.report(b,90,undefined,1000),{hp:90,dead:undefined})
  // A shot: 25 off, sent to the victim.
  k.shot(a,b,{hit:2,w:0,n:1},2000)
  assert.deepEqual(sent.at(-1),[2,{hurt:{by:1,dmg:25,hp:65,armour:0,kind:'shot'}}])
  // Its report from before it heard: inside the grace, held without a word.
  const n=sent.length
  assert.equal(k.report(b,90,undefined,2000+tol.grace-1).hp,65);assert.equal(sent.length,n)
  // Later, in the fight: a rise up to the food bucket is taken (a burger), the rest held and the page told.
  assert.equal(k.report(b,65+30,undefined,5000).hp,95)
  assert.equal(k.report(b,100,undefined,5100).hp,100) // 35 more is still within the bucket's foodMax
  k.shot(a,b,{hit:2,w:3,n:1},6000) // the Snaiper: 80
  assert.equal(k.hp(b).hp,20)
  // The bucket refills foodMax per tol.food.refill: 65 less 30 at 5000, less 5 at 5100, refilling all along.
  const fill=ms=>ms*foodMax/tol.food.refill,room=Math.min(foodMax,foodMax-30+fill(100)-5+fill(6000+tol.grace-5100))
  assert.equal(k.report(b,100,undefined,6000+tol.grace).hp,Math.round(20+room))
  assert.deepEqual(sent.at(-1)[1],{health:{hp:Math.round((20+room)*100)/100}})
  assert.ok(k.counts.held>=1&&log.some(l=>l[1]==='hp-diff'))
  // A medkit the server handed over is a known heal, taken in full.
  const c=at(3),r=rig('on'),q=r.at(4)
  r.k.hello(q,true,0);r.k.shot(c,q,{hit:4,w:3,n:1},0) // 20 left
  r.k.heal(q,items.medkit.heal,3000)
  assert.equal(r.k.report(q,80,undefined,3000).hp,80)
  assert.equal(r.k.counts.heals.known,1)
  // Out of the fight any rise is taken and counted (the sauna).
  r.k.report(q,20,undefined,4000)
  assert.equal(r.k.report(q,100,undefined,tol.calm+1).hp,100)
  assert.equal(r.k.counts.heals.free,1)
  assert.equal(foodMax,65)
})

test('health store: the vest and Kilbinahk soak as on the page; the record is worn down when on',()=>{
  const r=rig('on',{gear:{...startKit(),armour:50}})
  const a=r.at(1),b=r.at(2)
  r.k.hello(b,true,0)
  assert.deepEqual(r.k.shot(a,b,{hit:2,w:0,n:1},0),{by:1,dmg:10,hp:90,armour:35,kind:'shot'})
  assert.equal(r.gear.armour,35)
  r.k.power(b,'shield',0)
  // 25 on 35 armour: 15 stopped, 10 times .4.
  assert.equal(r.k.shot(a,b,{hit:2,w:0,n:1},1000).dmg,4)
  assert.equal(r.gear.armour,20)
  // Shadow mode keeps its own count of the armour and never writes the record.
  const s=rig('shadow',{gear:{...startKit(),armour:50}}),q=s.at(3)
  s.k.hello(q,true,0);s.k.shot(a,q,{hit:3,w:0,n:1},0);s.k.shot(a,q,{hit:3,w:0,n:1},10)
  assert.equal(s.gear.armour,50);assert.equal(s.k.hp(q).armour,20);assert.equal(s.k.hp(q).hp,80)
  assert.equal(s.sent.length,0)
})

test('health store: death decided once, the dead cannot act, respawn only at a hospital; a reload keeps the fight\'s health',()=>{
  const {k,sent,feeds,at}=rig('on')
  const a=at(1),b=at(2)
  k.hello(b,true,0)
  for(let i=0;i<4;i++)k.shot(a,b,{hit:2,w:0,n:1},i*200)
  assert.equal(k.hp(b).hp,0);assert.ok(k.ghost(b))
  assert.deepEqual(feeds,[[2,{by:1,head:false,fists:false}]])
  assert.equal(sent.filter(([,o])=>o.hurt?.dead).length,1)
  // More shots on the body: nothing.
  assert.equal(k.shot(a,b,{hit:2,w:0,n:1},1000),null);assert.equal(feeds.length,1)
  // The page says it lives on where it fell: still dead to everyone.
  const t=600
  assert.deepEqual(k.report(b,100,undefined,t+tol.respawn+10),{hp:0,dead:t})
  assert.deepEqual(k.report(b,100,undefined,t+tol.answer*4+10),{hp:0,dead:t})
  assert.equal(k.counts.ghosts,1)
  // Up at the hospital's door: 100 again.
  Object.assign(b,{x:door.x,z:door.z})
  assert.ok(atHospital(b))
  assert.deepEqual(k.report(b,100,undefined,t+7000),{hp:100,dead:undefined})
  assert.equal(k.ghost(b),false)
  // A page that never goes to a hospital is let up after tol.ghost, counted.
  const c=at(3);k.hello(c,true,0);k.shot(a,c,{hit:3,w:3,n:1,head:true},10)
  assert.equal(k.report(c,100,undefined,10+tol.ghost-1).hp,0)
  assert.equal(k.report(c,100,undefined,10+tol.ghost).hp,100);assert.equal(k.counts.late,1)
  // The page's own death (a fall) is taken; it gets up at a hospital as well.
  const d=at(4);k.hello(d,true,0)
  assert.deepEqual(k.report(d,0,500,500),{hp:0,dead:500})
  // A reload in a fight: the next connection of the identity starts with the health it had.
  const e=at(5);Object.defineProperty(e,'uid',{value:'u5'});k.hello(e,true,0);k.shot(a,e,{hit:5,w:0,n:1},100)
  k.leave(e,200)
  const e2=at(6);Object.defineProperty(e2,'uid',{value:'u5'})
  assert.deepEqual(k.hello(e2,true,300),{on:true,hp:75})
  // Long after, or out of the fight, a new connection starts at 100.
  const e3=at(7);Object.defineProperty(e3,'uid',{value:'u5'})
  assert.deepEqual(k.hello(e3,true,tol.memory+400),{on:true,hp:100})
})

test('health store: a punch waits for the answer; a dodge or parry the server can see is taken, one it cannot is refused',()=>{
  const {k,sent,at}=rig('on')
  const a=at(1,0,0),b=at(2,0,-1) // a faces -z (a: 0), b stands a metre ahead facing it
  b.a=Math.PI
  k.hello(b,true,0)
  assert.equal(k.blow(a,b,'punch',0),null)
  assert.equal(sent.length,0)
  assert.equal(k.answer(b,{by:1,k:'blow',how:'took'},100),true)
  assert.deepEqual(sent.at(-1)[1].hurt,{by:1,dmg:12,hp:88,armour:0,kind:'blow',k:'punch'})
  // A dodge the server does not see (still in reach, no step): refused, the blow lands.
  k.blow(a,b,'kick',1000);k.answer(b,{by:1,k:'blow',how:'dodged'},1100)
  assert.equal(k.hp(b).hp,66);assert.equal(k.counts.refused.dodged,1)
  // A real step back out of reach: no damage.
  k.blow(a,b,'punch',2000);b.z=-3;k.answer(b,{by:1,k:'blow',how:'dodged'},2100)
  assert.equal(k.hp(b).hp,66);b.z=-1
  // A parry facing the attacker: no damage. One with the back turned: refused.
  k.blow(a,b,'punch',3000);k.answer(b,{by:1,k:'blow',how:'parry'},3100)
  assert.equal(k.hp(b).hp,66)
  b.a=0;k.blow(a,b,'punch',4000);k.answer(b,{by:1,k:'blow',how:'parry'},4100)
  assert.equal(k.hp(b).hp,54);assert.equal(k.counts.refused.parry,1)
  // A guard up towards the attacker lets guard.share through.
  b.a=Math.PI;b.act={k:'block'};k.blow(a,b,'kick',5000);k.answer(b,{by:1,k:'blow',how:'took'},5050)
  assert.equal(k.hp(b).hp,54-strikeDamage('kick',true));b.act=undefined
  // No answer: applied when due.
  k.blow(a,b,'punch',6000);k.due(6000+tol.answer-1);assert.equal(k.hp(b).hp,47);k.due(6000+tol.answer)
  assert.equal(k.hp(b).hp,35);assert.equal(k.counts.answers.timeout,1)
  // A Nokauthaak leaves at most knock.health.
  k.ko(a,b,'ko',7000);assert.equal(k.hp(b).hp,knock.health)
})

test('health store: a blast hurts those near by distance, not the thrower; a wall claim is taken and counted',()=>{
  const {k,sent,log,at}=rig('on')
  const a=at(1,0,0),b=at(2,0,-3),c=at(3,0,-20),d=at(4,0,-2)
  for(const q of [a,b,c,d])k.hello(q,true,0)
  d.ride='Car'
  k.blast(a,[0,0,-1],[a,b,c,d],0)
  k.answer(b,{by:1,k:'blast',how:'took'},100)
  k.answer(d,{by:1,k:'blast',how:'took'},100)
  assert.equal(k.hp(b).hp,100-blastDamage(2))
  assert.equal(k.hp(d).hp,100-Math.ceil(blastDamage(1)/2))
  assert.equal(k.hp(a).hp,100);assert.equal(k.hp(c).hp,100)
  k.blast(a,[0,0,-1],[a,b],1000);k.answer(b,{by:1,k:'blast',how:'shelter'},1100)
  assert.equal(k.hp(b).hp,100-blastDamage(2));assert.equal(k.counts.answers.shelter,1)
  assert.ok(log.some(l=>l[1]==='hp-shelter'))
  assert.equal(sent.filter(([id])=>id===2).length,1)
})

test('health store: shadow mode works it out and logs the difference only; a page from before is kept in shadow',()=>{
  const {k,sent,feeds,log,at}=rig('shadow')
  const a=at(1),b=at(2)
  assert.equal(k.hello(b,true,0),null)
  k.shot(a,b,{hit:2,w:0,n:1},0)
  // The page took it too: agreement, no line.
  assert.equal(k.report(b,75,undefined,500),null)
  k.shot(a,b,{hit:2,w:0,n:1},1000);k.shot(a,b,{hit:2,w:0,n:1},1100)
  // The page did not (a cheat, a parry, a wall): counted as a difference once the grace is over (and past what food
  // could give back), then its number taken.
  assert.equal(k.report(b,75,undefined,1100+tol.grace-1),null);assert.equal(k.counts.diffs.shot,undefined)
  assert.equal(k.report(b,100,undefined,1100+tol.grace),null)
  assert.equal(k.counts.diffs.shot,1);assert.equal(k.hp(b).hp,100)
  assert.ok(log.some(l=>l[1]==='hp-diff'&&l[2].mode==='shadow'))
  // A shadow death the page never took: counted as 'alive'.
  for(let i=0;i<2;i++)k.shot(a,b,{hit:2,w:3,n:1},5000+i)
  assert.equal(k.ghost(b),false)
  k.report(b,75,undefined,5000+tol.grace+tol.respawn)
  assert.equal(k.counts.diffs.alive,1)
  assert.equal(sent.length,0);assert.equal(feeds.length,0)
  // 'on' with a page that did not say hurt:1: the same shadow handling.
  const on=rig('on'),q=on.at(5)
  assert.equal(on.k.hello(q,false,0),null)
  on.k.shot(a,q,{hit:5,w:3,n:1,head:true},0)
  assert.equal(on.sent.length,0);assert.equal(on.feeds.length,0);assert.equal(on.k.ghost(q),false)
  assert.equal(on.k.report(q,100,undefined,10),null)
})

// Over the socket: a test server (OFFLINE, :memory:).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  let n=0
  const open=async(x,z,{hurt=1,a=0}={})=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send(hurt?{who:null,hurt}:{who:null});await box.next(m=>m.who)
    const me={s,box,id,send,sync,x,z,a,health:100}
    me.pos=(o={})=>send({pos:{room:'city',x:me.x,y:0,z:me.z,a:me.a,look:0,name:'P'+id,health:me.health,t:Date.now(),...o}})
    me.pos();await sync()
    return me
  }
  const ask=async(a,test)=>{a.send({health:{test}});return (await a.box.next(m=>m.health&&('counts' in m.health||'of' in m.health))).health}
  return {open,ask,get err(){return err}}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const shot=(a,b,o={})=>({trace:[a.x+.25,1.25,a.z,b.x,1.25,b.z],w:0,hit:b.id,n:1,...o})

test('over the socket (HEALTH_SERVER=on): a shot hurts by the right amount, the vest soaks, death is told once, a higher claim is held',{timeout:30000},async t=>{
  const r=await server(t,{HEALTH_SERVER:'on'})
  const a=await r.open(100,100),b=await r.open(100,80)
  assert.deepEqual((await b.box.next(m=>m.health?.on)).health,{on:true,hp:100})
  b.send({gear:{have:{...startKit(),armour:50}}});await b.sync()
  a.send({event:shot(a,b)})
  assert.deepEqual((await b.box.next(m=>m.hurt)).hurt,{by:a.id,dmg:10,hp:90,armour:35,kind:'shot'})
  // The Snaiper (35 armour left stop 35 of 80) and another pistol shot: 45, then 20.
  a.send({event:shot(a,b,{w:3})})
  assert.equal((await b.box.next(m=>m.hurt)).hurt.hp,45)
  await sleep(250);a.send({event:shot(a,b)})
  assert.equal((await b.box.next(m=>m.hurt)).hurt.hp,20)
  // The page claims full health in the fight, past the grace: the food bucket (65) is taken, the rest held and told.
  await sleep(tol.grace+50)
  b.pos();await b.sync()
  const fix=await b.box.next(m=>m.health&&'hp' in m.health&&!m.health.on)
  assert.equal(fix.health.hp,20+foodMax)
  // Everyone sees the server's number.
  await sleep(150);a.box.queue.length=0
  const row=(await a.box.next(m=>m.players?.some(q=>q.id===b.id))).players.find(q=>q.id===b.id)
  assert.equal(row.health,20+foodMax)
  // Pistol shots until B goes down: one dead hurt, one kill line to A, nothing after.
  for(let i=0;i<5;i++){a.send({event:shot(a,b)});await sleep(250)}
  await a.sync();await b.sync()
  assert.equal(b.box.queue.filter(m=>m.hurt?.dead).length,1)
  const kill=await a.box.next(m=>m.event?.feed&&m.by===b.id)
  assert.deepEqual(kill.event.feed,{by:a.id,head:false,fists:false})
  assert.equal(a.box.queue.filter(m=>m.event?.feed).length,0)
  assert.equal((await r.ask(a,{id:b.id})).hp,0)
  // B's own kill line (an old page would send one) is not relayed; nor is a shot from the dead B.
  b.send({event:{feed:{by:a.id,head:false}}})
  b.send({event:shot(b,a)})
  await sleep(200);await a.sync()
  assert.equal(a.box.queue.filter(m=>m.event?.feed||m.event?.hit===a.id||m.hurt).length,0)
  const n=await r.ask(a,'counts')
  assert.equal(n.counts.deaths,1);assert.equal(n.counts.mode,'on');assert.ok(n.counts.held>=1)
  assert.match(r.err,/"event":"hp-diff"/)
})

test('over the socket (HEALTH_SERVER=on): a punch is held for the answer, then hurts; a page from before is left alone',{timeout:30000},async t=>{
  const r=await server(t,{HEALTH_SERVER:'on'})
  const a=await r.open(200,200),b=await r.open(200,199,{a:Math.PI})
  a.send({pos:{room:'city',x:a.x,y:0,z:a.z,a:0,look:0,name:'A',t:Date.now()},strike:{id:b.id,k:'punch'}})
  const s=await b.box.next(m=>m.strike)
  assert.equal(s.strike.by,a.id)
  await sleep(100);assert.equal(b.box.queue.filter(m=>m.hurt).length,0) // waits for the answer
  b.send({pos:{room:'city',x:b.x,y:0,z:b.z,a:Math.PI,look:0,name:'B',t:Date.now()},ward:{by:a.id,k:'blow',how:'took'}})
  assert.deepEqual((await b.box.next(m=>m.hurt)).hurt,{by:a.id,dmg:moves.punch.damage,hp:100-moves.punch.damage,armour:0,kind:'blow',k:'punch'})
  // A page from before (no hurt:1) on the same server: no hello, no hurt; it applies the hit itself.
  const old=await r.open(200,180,{hurt:0})
  a.send({event:shot(a,old)})
  await old.box.next(m=>m.event?.hit===old.id)
  await sleep(200)
  assert.equal(old.box.queue.filter(m=>m.hurt||m.health).length,0)
})

test('over the socket: shadow (the default) sends nothing and logs the difference; HEALTH_SERVER=off is as before',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open(300,300),b=await r.open(300,280)
  a.send({event:shot(a,b,{w:3})})
  await b.box.next(m=>m.event?.hit===b.id)
  await sleep(tol.grace+100)
  b.pos();await b.sync() // the page says 100 (it ignored the hit)
  const n=await r.ask(a,'counts')
  assert.equal(n.counts.mode,'shadow');assert.equal(n.counts.hurts.shot,1);assert.equal(n.counts.diffs.shot,1)
  assert.equal(b.box.queue.filter(m=>m.hurt||m.health).length,0)
  const row=(await a.box.next(m=>m.players?.some(q=>q.id===b.id))).players.find(q=>q.id===b.id)
  assert.equal(row.health,100)
  await logged(()=>r.err,/"event":"hp-diff".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
  const off=await server(t,{HEALTH_SERVER:'off'})
  const x=await off.open(300,300),y=await off.open(300,280)
  x.send({event:shot(x,y,{w:3})})
  await y.box.next(m=>m.event?.hit===y.id)
  assert.equal((await off.ask(x,'counts')).counts,null)
  assert.equal(y.box.queue.filter(m=>m.hurt||m.health).length,0)
})

test('health store: the page\'s own kill line goes out only right after a death it reported itself, once',()=>{
  const {k,at}=rig('on')
  const a=at(1),b=at(2),c=at(3)
  k.hello(b,true,0);k.hello(c,true,0)
  // A forged line from a living player, or one after a death the server decided, is not let through.
  assert.equal(k.mayTell(b,10),false)
  k.shot(a,c,{hit:3,w:3,n:1,head:true},20)
  assert.equal(k.mayTell(c,30),false)
  // A pump blast by another player: the page reports 0 and dead, then its line.
  k.report(b,0,100,100)
  assert.equal(k.mayTell(b,150),true)
  assert.equal(k.mayTell(b,160),false)
})

test('B1664: health comes back slowly on its own out of a fight, and the server takes that rise without calling it a free heal', async () => {
  const {regen,regained,regenAllowed}=await import('../public/health-rules.js')
  assert.equal(regained(50,regen.after-1,10),50,'not right after a hurt')
  assert.ok(Math.abs(regained(50,regen.after,3)-51)<1e-9,'a point in three seconds')
  assert.equal(regained(99.9,1e9,10),100,'never past the top');assert.equal(regained(0,1e9,10),0,'not when down')
  let hp=1,t=0;while(hp<100&&t<1000){hp=regained(hp,1e9,1);t++}
  assert.ok(t>=240&&t<=330,'0 to full in about five minutes: '+t+' s')
  assert.equal(regenAllowed(0,10000,0),0,'nothing within regen.after of the last hurt')
  assert.ok(Math.abs(regenAllowed(30000,33000,0)-1)<1e-9)
  const src=readFileSync(new URL('../server/health.mjs',import.meta.url),'utf8')
  assert.ok(/regenAllowed\(from,now,r\.at\)/.test(src)&&/counts\.heals\.regen\+\+/.test(src))
  const wounds=readFileSync(new URL('../public/wounds.js',import.meta.url),'utf8')
  assert.ok(/regained\(stats\.health,performance\.now\(\)-hurtAt/.test(wounds)&&(wounds.match(/hurtAt=performance\.now\(\)/g)||[]).length===2,'both the page\'s and the server\'s hurts reset the wait')
})
test('B1664: the store takes a page\'s slow regen out of a fight, not more and not in one', () => {
  const {k,at}=rig('on'),a=at(1),b=at(2,0,-10)
  k.hello(b,true,0);k.shot(a,b,{hit:2,w:0,n:1},0) // 75 left
  assert.equal(k.report(b,75,undefined,1000).hp,75)
  const before=k.counts.heals.regen;k.report(b,76,undefined,10000)
  assert.equal(k.counts.heals.regen,before,'in the fight nothing counts as coming back on its own (a rise there is food at most)')
  k.report(b,75,undefined,30000)
  const free=k.counts.heals.free
  assert.equal(k.report(b,76,undefined,33000).hp,76,'a point in three seconds is taken')
  assert.equal(k.counts.heals.free,free,'and not counted as a free heal');assert.ok(k.counts.heals.regen>=1)
})
