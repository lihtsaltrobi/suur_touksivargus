// B1494: the Põlva–Võru gang war.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {inSoutheast,reasons,reasonOf,answers,outcome,estate,carRow,lineup,brawl,won,up,every,seedOf,moods,moodOf,peaceChance,lastWords,shoves,depart,talked} from '../public/gang-rules.js'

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

// B1833: not every meeting is a fight.
test('B1833: about half the meetings end in a fight, each other way comes too, the same for the same id',()=>{
  const n=4000,count={}
  for(let i=0;i<n;i++){
    const at=(2e7+i)*every*1000,seed=seedOf(at),mood=moodOf(seed)
    assert.equal(moodOf(seedOf(at+every*400)),mood,'whoever meets them in the same window')
    count[mood]=(count[mood]||0)+1
  }
  for(const [mood,share] of moods)assert.ok(Math.abs(count[mood]/n-share)<.04,mood+' '+count[mood]/n)
  assert.ok(count.fight/n>.45&&count.fight/n<.55)
  assert.deepEqual(Object.keys(count).sort(),['fight','friends','shout','shove'])
  // No long run of one kind either: every ten meetings in a row have two kinds at least.
  for(let i=0;i<500;i++)assert.ok(new Set(Array.from({length:10},(_,k)=>moodOf(seedOf((2e7+i*10+k)*every*1000)))).size>1)
})
test('B1833: peace is easier while no fist has flown; every ending has its last words',()=>{
  assert.ok(peaceChance('fight')<.5&&peaceChance('shove')>.5&&peaceChance('friends')===1)
  assert.equal(outcome('peace',.6,peaceChance('shout')).winner,'peace');assert.equal(outcome('peace',.6,peaceChance('fight')).health,20)
  for(const kind of ['shout','shove','friends','police']){
    const said=new Set(Array.from({length:60},(_,i)=>lastWords(kind,seedOf(i*every*1000)).join()))
    assert.ok(said.size>=2,kind);assert.deepEqual(lastWords(kind,77),lastWords(kind,77))
  }
})
test('B1833: the side you back does not go down and wins',()=>{
  for(const side of ['polva','voru'])for(let seed=1;seed<=12;seed++){
    const {lads,t}=run(seed,side);assert.equal(won(lads),side);assert.ok(t<75,'after '+t);assert.ok(lads.every(q=>q.side!==side||up(q)))
  }
})
test('B1833: a shoving match pushes both ways and hurts nobody',()=>{
  const lads=lineup(),ev=[]
  let s=9;const rand=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32
  for(let t=0;t<7.5;t+=1/60)ev.push(...shoves(lads,t,1/60,rand))
  assert.ok(ev.length>=5&&ev.every(e=>e.kind==='shove'));assert.equal(new Set(ev.map(e=>e.who.side)).size,2)
  assert.ok(lads.every(q=>q.hp===lineup()[0].hp&&up(q)&&Math.hypot(q.x,q.z)<4))
})
test('B1833: they part each side its own way, friends go together, from the police they run',()=>{
  const end=how=>{const lads=lineup();for(let t=0;t<talked+6;t+=1/60)depart(lads,how,t,1/60);return lads}
  const mid=(lads,side)=>lads.filter(q=>q.side===side).reduce((s,q)=>s+q.z/3,0)
  const calm=end('calm'),peace=end('peace'),police=end('police')
  assert.ok(mid(calm,'polva')<-7&&mid(calm,'voru')>7)
  assert.ok(mid(peace,'polva')>7&&Math.abs(mid(peace,'polva')-mid(peace,'voru'))<.5,'side by side')
  assert.ok(peace.every(q=>peace.every(o=>o===q||Math.hypot(o.x-q.x,o.z-q.z)>.7)),'nobody in another')
  assert.ok(mid(police,'polva')<-25&&mid(police,'voru')>25)
  // The front (-z of a figure) goes ahead.
  for(const q of [...calm,...police])assert.ok(-Math.cos(q.a)*(q.side==='polva'?-1:1)>.99)
})
