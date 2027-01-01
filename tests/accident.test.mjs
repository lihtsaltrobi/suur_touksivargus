// B1193 (M126): the rules of the traffic's reaction to an accident (accident-rules.js) and the server's check of it.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {accident,HIT,HARD,clearTime,clearing,EARLY,AWAY,stage,OUT,LOOK,SHOUT,CALL,CALLING,CALM,blink,smoke,calls,NEAR,report,
  passSpeed,SLOW,relative,queued,past,hornGap,onlooker,LOOKERS,WATCH,line,lines,follow,offset,leaveSpeed,LEAVE,validCrash,MOST,hash} from '../public/accident-rules.js'
import {encode} from '../public/topple-rules.js'
import {maxWanted} from '../public/chase.js'
import {validState} from '../server/state.mjs'
import {readFileSync} from 'node:fs'

test('only a hit hard enough is an accident, and a harder one smokes',()=>{
  assert.equal(accident(HIT-.1),null)
  assert.deepEqual(accident(HIT),{hard:false})
  assert.deepEqual(accident(HARD),{hard:true})
  assert.equal(accident(NaN),null)
  assert.equal(smoke(false,5),0)
  assert.ok(smoke(true,5)>smoke(true,50)&&smoke(true,80)===0)
})

test('it is cleared after 60 to 90 s, or after 30 s once nobody is near',()=>{
  const ids=Array.from({length:300},(_,i)=>`300,-600,${i}`),times=ids.map(clearTime)
  assert.ok(times.every(s=>Number.isInteger(s)&&s>=60&&s<=90))
  assert.ok(new Set(times).size>20)
  assert.equal(clearTime('1,2,3'),clearTime('1,2,3'))
  assert.equal(clearing(59,75,10),false)
  assert.equal(clearing(75,75,10),true)
  assert.equal(clearing(EARLY-1,75,AWAY+50),false)
  assert.equal(clearing(EARLY,75,AWAY+1),true)
  assert.equal(clearing(EARLY,75,AWAY),false)
})

test('the driver gets out, looks, shouts, calls if it was called, then waits',()=>{
  assert.equal(stage(0),'stunned');assert.equal(stage(OUT-.01),'stunned')
  assert.equal(stage(OUT),'out');assert.equal(stage(LOOK),'look');assert.equal(stage(SHOUT),'shout')
  assert.equal(stage(CALL),'shout');assert.equal(stage(CALL,true),'call');assert.equal(stage(CALL+CALLING,true),'shout')
  assert.equal(stage(CALM),'wait');assert.equal(stage(CALM+60,true),'wait')
  assert.equal(blink(.5),false)
  const on=Array.from({length:60},(_,i)=>blink(1+i/20)).filter(Boolean).length
  assert.ok(on>20&&on<40,'about half of the time on')
  for(const kind of Object.keys(lines))assert.ok(lines[kind].includes(line('5,5,5',kind)))
})

test('the police are called only on a player close by, two in three times, and it costs a little',()=>{
  const ids=Array.from({length:300},(_,i)=>'0,0,'+i)
  assert.ok(ids.every(id=>!calls(id,NEAR+.1)))
  const n=ids.filter(id=>calls(id,5)).length
  assert.ok(n>170&&n<230,n)
  assert.equal(report(0),8)
  assert.equal(report(20),24)
  assert.equal(report(maxWanted),maxWanted)
})

test('traffic slows past it, queues behind it in its lane and counts as past once beyond',()=>{
  assert.equal(passSpeed(SLOW),Infinity)
  assert.equal(passSpeed(0),2)
  assert.ok(passSpeed(15)>2&&passSpeed(15)<7)
  // A car facing -z (rotation 0), the wreck 20 m ahead of it.
  const wreck={x:0,z:-20}
  const r=relative({x:0,z:0},0,wreck)
  assert.ok(Math.abs(r.ahead-20)<1e-9&&r.side<1e-9)
  assert.equal(queued(r,0),true)
  assert.equal(queued(r,5),false,'still moving')
  assert.equal(queued(relative({x:3.5,z:0},0,wreck),0),false,'the next lane')
  assert.equal(queued(relative({x:-3.4,z:-60},Math.PI,wreck),0),false,'oncoming, in the other lane')
  assert.equal(queued(relative({x:0,z:30},0,wreck),0),false,'too far back')
  assert.equal(past(relative({x:-2.5,z:-26},0,wreck)),true)
  assert.equal(past(relative({x:-2.5,z:-18},0,wreck)),false)
  const gaps=Array.from({length:40},(_,i)=>hornGap(i))
  assert.ok(gaps.every(g=>g>=3&&g<=6)&&new Set(gaps).size===4)
})

test('some passers-by close by stop to look, some take a photo',()=>{
  const ids=Array.from({length:400},(_,i)=>'1,1,'+i),looks=ids.map(id=>onlooker(id,10,5))
  const stopped=looks.filter(Boolean)
  assert.ok(stopped.length>250&&stopped.length<350,stopped.length)
  assert.ok(stopped.every(l=>l.look>=6&&l.look<=14))
  const photos=stopped.filter(l=>l.photo).length
  assert.ok(photos>60&&photos<150,photos)
  assert.ok(ids.every(id=>onlooker(id,LOOKERS+1,5)===null&&onlooker(id,5,WATCH+1)===null))
  assert.deepEqual(onlooker(ids[3],10,5),onlooker(ids[3],20,30))
})

test('cleared, the car keeps to its side of the street and drives off slowly',()=>{
  const street=[[[0,100],[0,-100]]]
  // Facing -z along the line, 1.5 m to its right: the right of -z is +x (traffic.js beside()).
  const keep=offset(street,1.5,0,0,-1)
  assert.ok(Math.abs(keep-1.5)<1e-9)
  const way=follow(street,1.5,0,0,-1,keep)
  assert.ok(Math.abs(way.dx)<1e-9&&Math.abs(way.dz+1)<1e-9)
  // Drifted off its side, it steers back.
  assert.ok(follow(street,.5,0,0,-1,keep).dx>0)
  assert.equal(follow(street,40,0,0,-1),null,'no street near')
  let v=0
  for(let i=0;i<20;i++)v=leaveSpeed(v,.5,false)
  assert.equal(v,LEAVE)
  assert.equal(leaveSpeed(v,.5,true),0)
})

test('the server keeps an accident in the city state, a few at a time, and clears it with null',()=>{
  const o={id:'300,-600,12',type:'Coupe',x:310,z:-590,a:1.2,at:1e12,until:1e12+75000,hard:false,by:3,color:0xd61f26}
  assert.ok(validCrash('crash:'+o.id,o))
  assert.ok(validState('city',{['crash:'+o.id]:o}))
  assert.ok(validState('city',{['crash:'+o.id]:{...o,called:14.2}}))
  assert.ok(!validState('city',{['crash:x']:o}),'the key names the car')
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,until:o.at+600000}}),'not for long')
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,x:NaN}}))
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,hard:1}}))
  // B2329: how it was struck and its whole tumble.
  const home={x:o.x,y:2,z:o.z},way=encode([[0,o.x,2,o.z,0,0,0,1,0,0],[1,o.x+3,2,o.z,0,0,1,0,1,2]],home),fell={at:o.at,from:[o.x,2,o.z],way}
  assert.ok(validState('city',{['crash:'+o.id]:{...o,v:[8,-3,1.5]}}))
  assert.ok(validState('city',{['crash:'+o.id]:{...o,x:o.x+3,v:[8,-3,1.5],fell}}))
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,v:[90,0,0]}}))
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,v:[1,0]}}))
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,fell:{...fell,way:'!'}}}))
  assert.ok(!validState('city',{['crash:'+o.id]:{...o,x:o.x+60,fell}}),'it does not lie far from where it tumbled')
  const many=Object.fromEntries(Array.from({length:MOST+1},(_,i)=>['crash:0,0,'+i,{...o,id:'0,0,'+i}]))
  assert.ok(!validState('city',many))
  delete many['crash:0,0,0']
  assert.ok(validState('city',many))
  assert.match(readFileSync(new URL('../server/msg/world.mjs',import.meta.url),'utf8'),/key\.startsWith\('crash:'\)/)
  assert.equal(hash('a'),hash('a'))
})

test('the traffic is wired to it: a wreck is a hard obstacle, waiting cars honk more often, slowed cars slow',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('spacing.js'),/car\.flow=!crash;if\(crash\)car\.hard=true/)
  const art=read('road-art.js')
  assert.match(art,/if\(car\.crash\)\{last=null;wheels4\.on=false;return\}/)
  assert.match(art,/honkAt=time\+\(car\.jam\|\|11\)/)
  assert.match(art,/if\(car\.slow\)due=Math\.min\(due,car\.slow\)/)
  assert.match(read('features.js'),/import '\.\/accident\.js'/)
})
