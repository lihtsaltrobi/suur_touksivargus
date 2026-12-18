// B1334: talking pairs on the pavements (chats-rules.js) and the Estonian and Russian voices (tourists-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spots,members,talker,pitch,level,dull,closed,heard,voices,most,every,span,from,to} from '../public/chats-rules.js'
import {phrase,random} from '../public/tourists-rules.js'

// A straight east-west street through the tile, 12 m wide, with pavements on both sides unless told otherwise.
const street=(extra={})=>({x:0,z:0,ways:[{width:12,line:[[-150,0],[150,0]],...extra}]})
const both=()=>12,left=()=>8,none=()=>0

test('pairs stand on the pavement beside the street, the same for everybody', () => {
  const list=spots(street(),both)
  assert.ok(list.length>=1&&list.length<=300/every)
  for(const s of list){
    assert.ok(Math.abs(Math.abs(s.z)-(6+1.15))<1e-9,'a metre past the kerb')
    assert.ok(Math.abs(s.x)<=150&&s.dx===1&&s.dz===0)
    // road points from the pair back to the street.
    assert.equal(Math.sign(s.road[1]),-Math.sign(s.z))
    assert.ok(['et','ru'].includes(s.lang))
  }
  assert.deepEqual(spots(street(),both),list)
  // Only on a side with a pavement drawn, and not on bridges or narrow paths.
  assert.ok(spots(street(),left).every(s=>s.z<0))
  assert.equal(spots(street(),none).length,0)
  assert.equal(spots(street({bridge:true}),both).length,0)
  assert.equal(spots({x:0,z:0,ways:[{width:3,line:[[-150,0],[150,0]]}]},both).length,0)
  // Over many streets about a third of the spots hold a pair, and most of them speak Estonian. B1475: out of the
  // busy centre (throng-rules.js), which has more (throng.test.mjs).
  const many=Array.from({length:200},(_,i)=>spots({x:-6000,z:i*7,ways:[{width:10,line:[[-6150,i*7],[-5850,i*7]]}]},both)).flat()
  const per=many.length/(200*Math.floor((300-25)/every+1))
  assert.ok(per>.25&&per<.42,'share '+per)
  const ru=many.filter(s=>s.lang==='ru').length/many.length
  assert.ok(ru>.15&&ru<.4,'Russian '+ru)
})

test('the two face each other a metre apart', () => {
  const s={x:10,z:5,dx:.6,dz:.8}
  const [a,b]=members(s)
  assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-1)<1e-9)
  // A figure faces -z turned by a: forward is (-sin a, -cos a).
  for(const [m,o] of [[a,b],[b,a]]){
    const fx=-Math.sin(m.a),fz=-Math.cos(m.a)
    assert.ok(fx*(o.x-m.x)+fz*(o.z-m.z)>.99)
  }
})

test('they take turns, the same for every player, and the voice keeps to the turn', () => {
  let turns=0,last=null,nods=0
  for(let t=0;t<400;t+=span){
    const q=talker(12345,t+1)
    assert.deepEqual(q,talker(12345,t+1))
    assert.ok(q.talking&&!talker(12345,t+from-.1).talking&&!talker(12345,t+to+.1).talking)
    if(last!==null&&q.who!==last)turns++
    last=q.who;nods+=q.nod
  }
  assert.ok(turns>25&&turns<75,'turns '+turns)
  assert.ok(nods>15&&nods<55,'nods '+nods)
  // Women sound higher, and a pair keeps its voices.
  assert.ok(pitch(7,0,true)>185&&pitch(7,0,false)<140&&pitch(7,1,true)===pitch(7,1,true))
})

test('the talk is heard close by only, a few pairs at a time, and dull behind a car window', () => {
  assert.ok(level(1,false)===1&&level(10,false)<.5&&level(10,false)>.15&&level(heard,false)===0&&level(heard+20,false)===0)
  for(let m=0;m<heard;m+=3)assert.ok(level(m+3,false)<=level(m,false))
  assert.ok(level(3,true)<level(3,false)/2&&dull(3,true)<=1100&&dull(3,false)>4000&&dull(30,false)<dull(3,false))
  assert.ok(closed('Car')&&closed('Van')&&closed('Bus')&&!closed('Bolt')&&!closed('Bike')&&!closed('Ski')&&!closed(''))
  assert.ok(voices<=3&&most<=8)
})

test('Estonian stresses the first syllable of a word, Russian reduces the vowels around the stress', () => {
  const et=[],ru=[]
  for(let i=0;i<200;i++){et.push(phrase('et',random(i),120));ru.push(phrase('ru',random(i),120))}
  // Every Estonian phrase starts on a stressed syllable; no two stressed ones end it unless a word is one long.
  assert.ok(et.every(p=>p.syllables[0].level===1))
  const share=(list,f)=>{const all=list.flatMap(p=>p.syllables);return all.filter(f).length/all.length}
  assert.ok(share(et,s=>s.c==='ch')===0&&share(ru,s=>s.c==='sh'||s.c==='ch')>share(et,s=>s.c==='sh'||s.c==='ch'))
  assert.ok(share(ru,s=>s.v[0]===500&&s.v[1]===1450)>.2&&share(et,s=>s.v[0]===500&&s.v[1]===1450)<.1)
  // Estonian has its overlong syllables: some stressed ones are much longer than the longest plain one.
  assert.ok(et.flatMap(p=>p.syllables).some(s=>s.level===1&&s.d>.3))
  for(const p of [...et,...ru])for(const s of p.syllables)assert.ok(s.d>.06&&s.f0.every(f=>f>60&&f<220))
  assert.deepEqual(phrase('et',random(3),110),phrase('et',random(3),110))
})

test('B1583: hit, the other runs off along the pavement away from the hit, facing the run, and the pair comes back unseen',async()=>{
  const {flee,back,away,runFor,runSpeed,cries}=await import('../public/chats-rules.js')
  const s={x:0,z:7,dx:1,dz:0},m=members(s)
  for(const [from,way] of [[{x:-3,z:7},1],[{x:4,z:9},-1],[null,1]])for(const k of [0,1]){
    const a=flee(m[k],s,from,0),b=flee(m[k],s,from,1)
    assert.deepEqual([a.x,a.z],[m[k].x,m[k].z])
    assert.ok(Math.abs(b.x-m[k].x-way*runSpeed)<1e-9&&b.z===m[k].z)
    // A figure looks along its -z: (-sin a, -cos a).
    assert.ok(Math.abs(-Math.sin(b.a)-way)<1e-9)
    assert.ok(!b.gone&&flee(m[k],s,from,runFor).gone)
  }
  // Far along it stops: the run is runFor seconds long.
  assert.equal(flee(m[0],s,null,runFor+20).x,flee(m[0],s,null,runFor).x)
  assert.ok(!back(away-1,200,-1),'not before the time is up')
  assert.ok(!back(away+1,20,.9),'not while the player looks at the spot from near')
  assert.ok(back(away+1,80,.9)&&back(away+1,10,-.5))
  assert.ok(cries.length&&cries.every(c=>/[!?]$/.test(c)))
})
