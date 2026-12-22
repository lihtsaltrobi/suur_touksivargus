// B1494: the Põlva–Võru gang war.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {inSoutheast,reasons,reasonOf,answers,outcome,estate,carRow,lineup,brawl,won,up} from '../public/gang-rules.js'

test('the war is in Põlva and Võru counties, not in Tallinn or Tartu',()=>{
  for(const p of [[27.07,58.06],[27.0,57.83],[27.27,57.72]])assert.ok(inSoutheast(...project(p)),String(p))
  for(const p of [[24.75,59.44],[26.72,58.38],[24.5,58.38]])assert.equal(inSoutheast(...project(p)),false,String(p))
})
test('every clash has a silly reason and four answers, one of them walking on',()=>{
  assert.ok(reasons.length>=6)
  assert.ok(reasons.includes(reasonOf(12345)))
  assert.deepEqual(answers.map(a=>a[1]),['polva','voru','peace','walk'])
})
test('backing a side pays and hurts a little; peace is a coin toss; walking on changes nothing',()=>{
  for(const side of ['polva','voru']){const r=outcome(side);assert.deepEqual([r.money,r.health,r.winner],[15,10,side])}
  assert.equal(outcome('peace',.2).winner,'peace')
  assert.equal(outcome('peace',.2).health,0)
  assert.equal(outcome('peace',.8).health,20)
  assert.deepEqual([outcome('walk').money,outcome('walk').health],[0,0])
})
test('the estate starts a row about the car',()=>{
  assert.ok(carRow.every(l=>l.includes(estate)))
})

// B1829: one whole fight with a small seeded dice, 60 steps a second.
function run(seed,hold=false,most=90){
  let s=seed
  const rand=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32,lads=lineup(),ev=[]
  let t=0,close=Infinity
  while(!won(lads)&&t<most){
    t+=1/60;ev.push(...brawl(lads,t,1/60,rand,hold))
    for(const q of lads)if(q.foe&&up(q)&&up(q.foe)){
      close=Math.min(close,Math.hypot(q.foe.x-q.x,q.foe.z-q.z))
      // Everybody looks at the one he fights: his front is -z.
      const dx=q.foe.x-q.x,dz=q.foe.z-q.z;assert.ok(-(Math.sin(q.a)*dx+Math.cos(q.a)*dz)>0,'faces his foe')
    }
  }
  return {lads,ev,t,close}
}
test('B1829: the two sides start face to face, close in, hit and one side ends on the ground',()=>{
  for(const q of lineup())assert.ok(-Math.sin(q.a)*-q.x>0,'looks at the other side')
  const wins=new Set()
  for(let seed=1;seed<=30;seed++){
    const {lads,ev,t,close}=run(seed),w=won(lads)
    wins.add(w)
    assert.ok(w&&t>5&&t<70,`seed ${seed}: ${w} after ${t.toFixed(1)} s`)
    assert.ok(close<1.35&&close>.3,'closed in: '+close)
    assert.ok(ev.filter(e=>e.kind==='hit').length>=6);assert.ok(ev.filter(e=>e.kind==='down').length>=3)
    assert.ok(lads.every(q=>Math.hypot(q.x,q.z)<8),'they stay on the spot')
  }
  assert.equal(wins.size,2,'either side can win')
})
test('B1829: nobody goes down while you are being asked',()=>{
  const {lads,ev}=run(3,true,40)
  assert.ok(lads.every(up));assert.ok(ev.some(e=>e.kind==='hit'))
})
