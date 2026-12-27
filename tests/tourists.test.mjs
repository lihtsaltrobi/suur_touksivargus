// B1470: tourist groups on Raekoja plats: where they walk and how their talk sounds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {loop,along,length,cycle,groups,groupAt,memberAt,phrase,random,tongues,tones,loudness,muffle,pan,behind,far,turn} from '../public/tourists-rules.js'
import {square,stalls} from '../public/market-rules.js'
import {T} from '../public/art.js'
import {share,runFrame,testObject} from '../public/game.js'
import '../public/tourists.js'

test('the loop keeps clear of the market stalls and the town hall', () => {
  for(let s=0;s<length;s+=.5){
    const q=along(s)
    assert.ok(Math.hypot(q.x-square.x,q.z-square.z)>13.5,'stalls at '+s)
    assert.ok(q.z<144,'town hall at '+s)
  }
  assert.equal(loop.filter(q=>q.stop).length,4)
})

test('the groups keep apart, and nobody stands in anybody else', () => {
  let apart=Infinity,close=Infinity
  for(let t=0;t<cycle;t+=1){
    const leads=groups.map((_,i)=>memberAt(i,0,t))
    for(let i=0;i<leads.length;i++)for(let j=i+1;j<leads.length;j++)apart=Math.min(apart,Math.hypot(leads[i].x-leads[j].x,leads[i].z-leads[j].z))
    groups.forEach((q,i)=>{
      const all=Array.from({length:q.size},(_,k)=>memberAt(i,k,t))
      for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++)close=Math.min(close,Math.hypot(all[a].x-all[b].x,all[a].z-all[b].z))
      for(const m of all)assert.ok(Math.hypot(m.x-square.x,m.z-square.z)>12.5&&m.z<145,'member in a stall or the town hall at '+t)
    })
  }
  assert.ok(apart>15,apart)
  assert.ok(close>.5,close)
})

test('they walk at a stroll and gather at the stops without jumping', () => {
  let fastest=0
  groups.forEach((q,i)=>{for(let k=0;k<q.size;k++)for(let t=0;t<cycle;t+=.5){
    const a=memberAt(i,k,t),b=memberAt(i,k,t+.5)
    fastest=Math.max(fastest,Math.hypot(a.x-b.x,a.z-b.z)/.5)
  }})
  assert.ok(fastest<2.2,fastest)
  // At a stop the guide faces the group and the group faces the guide.
  const t=1+[...Array(Math.ceil(cycle))].findIndex((_,t)=>groupAt(0,t).stop&&groupAt(0,t+12).stop)
  const g=memberAt(0,0,t+5),m=memberAt(0,3,t+5)
  assert.equal(groupAt(0,t+5).walk,0)
  assert.ok(g.dx*(m.x-g.x)+g.dz*(m.z-g.z)>0,'guide turned to the group')
  assert.ok(m.dx*(g.x-m.x)+m.dz*(g.z-m.z)>0,'member looks at the guide')
})

const many=(lang,n=200)=>{const rnd=random(5),out=[];for(let i=0;i<n;i++)out.push(...phrase(lang,rnd,120).syllables);return out}
test('each language has its own rhythm, sounds and tune', () => {
  const de=many('de'),zh=many('zh'),en=many('en')
  const spread=list=>{const d=list.map(s=>s.d),m=d.reduce((a,b)=>a+b)/d.length;return Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/d.length)/m}
  // Mandarin is even, German and English swing between long and short syllables.
  assert.ok(spread(zh)<.15&&spread(de)>.3&&spread(en)>.3,[spread(zh),spread(de),spread(en)].join())
  // Every Mandarin syllable carries one of the four tones.
  assert.ok(zh.every(s=>tones.some(t=>t.every((q,i)=>Math.abs(q*120-s.f0[i])<1e-9))))
  // German hisses and stops the most, only English has the r, reduced vowels and gliding vowels.
  const share=(list,f)=>list.filter(f).length/list.length
  assert.ok(share(de,s=>['s','sh','ch','p'].includes(s.c))>share(en,s=>['s','sh','ch','p'].includes(s.c)))
  assert.ok(share(en,s=>s.c==='r')>.08&&share(de,s=>s.c==='r')===0&&share(zh,s=>s.c==='r')===0)
  assert.ok(share(en,s=>s.v[0]===500&&s.v[1]===1450)>.3)
  assert.ok(share(en,s=>s.v!==s.v2)>.1&&share(de,s=>s.v!==s.v2)===0)
  for(const s of [...de,...zh,...en])assert.ok(s.d>.06&&s.f0.every(f=>f>60&&f<220))
  // The same seed says the same phrase.
  assert.deepEqual(phrase('de',random(9),110),phrase('de',random(9),110))
  // Estonian and Russian are for the talk on the pavements (B1334, chats-rules.js), Latvian for Valga's (B1519),
  // Finnish for Pärnu's (B1594).
  for(const lang of Object.keys(tongues).filter(l=>!['et','ru','lv','fi'].includes(l)))assert.ok(groups.some(g=>g.lang===lang))
})

test('the talk fades with distance, is muffled far off and comes from its side', () => {
  assert.equal(loudness(1),1);assert.equal(loudness(far),0);assert.equal(loudness(far+5),0)
  for(let m=0;m<far;m+=2)assert.ok(loudness(m+2)<=loudness(m)&&muffle(m+2)<muffle(m))
  // Looking north, a group to the east is on the right; looking south, on the left.
  assert.ok(pan(0,-1,10,0)>.8);assert.ok(pan(0,1,10,0)<-.8);assert.equal(pan(0,-1,0,-10),0)
  assert.equal(behind(0,-1,0,10),.8);assert.equal(behind(0,-1,0,-10),1)
  // A guide talks most at a stop, the tourists while walking.
  assert.ok(turn(true,false)>turn(false,false)&&turn(false,true)>turn(false,false))
})
test('B1982 the groups are made a step a picture and stand there all at once, or not at all',()=>{
  const outside=new T.Group(),p={room:'city',x:623+150,y:0,z:121},all=groups.reduce((n,q)=>n+q.size,0)
  share({p,outside,w:{},net:{now:()=>1e6,epoch:0},camera:new T.PerspectiveCamera(),town:{height:()=>0,ground:0,current:()=>null,tiles:new Map(),about:{walkers:[],cars:[]}}})
  const {tourists}=testObject();let pictures=0
  for(;pictures<5000&&!tourists.built;pictures++){assert.equal(outside.children.length,0,'none is seen before all are there');runFrame(.016)}
  assert.ok(tourists.built&&pictures>=all,'made in '+pictures+' pictures')
  assert.deepEqual(tourists.people.map(l=>l.length),groups.map(q=>q.size));assert.equal(outside.children.length,1)
  assert.ok(tourists.people.flat().every(q=>q.visible))
  p.x+=400;for(let i=0;i<400&&tourists.built;i++)runFrame(.016);assert.ok(!tourists.built);assert.equal(outside.children.length,0)
  // Gone again while they are made: nothing stays, and they are made anew the next time.
  p.x-=400;for(let i=0;i<9;i++)runFrame(.016);p.x+=400;for(let i=0;i<400;i++)runFrame(.016)
  assert.equal(outside.children.length,0);p.x-=400;for(let i=0;i<5000&&!tourists.built;i++)runFrame(.016);assert.equal(tourists.people.flat().length,all)
})
