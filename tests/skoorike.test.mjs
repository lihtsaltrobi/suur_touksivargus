import test from 'node:test'
import assert from 'node:assert/strict'
import {site,profiles,average,rate,top,nextProfile,duel,pick,visit,ownAverage,readSave,avatar,thank,visitChance} from '../public/skoorike-rules.js'

// B1589: Skoorike.ee, the made-up 2005 rating site on the office computer.
const seq=(...v)=>{let i=0;return ()=>v[i++%v.length]}

test('a made-up site with made-up profiles, never the real one',()=>{
  assert.equal(site,'Skoorike.ee')
  assert.ok(profiles.length>=12)
  assert.equal(new Set(profiles.map(p=>p.nick)).size,profiles.length)
  for(const p of profiles){
    assert.ok(p.age>=18&&p.age<=30&&p.town&&p.status,p.nick)
    assert.doesNotMatch(p.nick+p.status,/rate\.ee/i)
    const a=average(p)
    assert.ok(a.avg>=1&&a.avg<=10&&a.votes>0,p.nick)
  }
})

test('a score 1–10 counts once per profile and gets a line; anything else is refused',()=>{
  const p=profiles[2]
  let r=rate({},2,10)
  assert.equal(r.votes[2],10);assert.match(r.said,/KÜMME/);assert.ok(r.said.includes(p.nick))
  const before=average(p).votes
  assert.equal(average(p,r.votes).votes,before+1)
  r=rate(r.votes,2,1)
  assert.equal(r.votes[2],1);assert.equal(average(p,r.votes).votes,before+1)
  for(const bad of [0,11,5.5,'7',null])assert.equal(rate({},2,bad).said,null)
  assert.equal(rate({},999,5).said,null)
  assert.match(thank(p,5),/kartulisalat/)
})

test('the top list follows the scores, and the next profile is a fresh one',()=>{
  const votes={}
  const list=top(votes,profiles.length)
  for(let i=1;i<list.length;i++)assert.ok(list[i-1].avg>=list[i].avg)
  assert.equal(top(votes).length,5)
  const all=Object.fromEntries(profiles.slice(1).map(p=>[p.id,5]))
  assert.equal(nextProfile(all,5,()=>.5),0)
  for(let i=0;i<20;i++)assert.notEqual(nextProfile({},3,Math.random),3)
})

test('VV: two different profiles, the picked one stays on its side and a new challenger comes',()=>{
  let round=duel(seq(0,0))
  assert.notEqual(round.left,round.right)
  const keep=round.left
  let r=pick(round,'left',seq(0))
  assert.equal(r.round.left,keep);assert.equal(r.win,keep)
  assert.notEqual(r.round.right,keep);assert.notEqual(r.round.right,r.lose)
  assert.equal(r.round.streak,1);assert.ok(r.said.includes(profiles[keep].nick))
  r=pick(r.round,'left',seq(0));r=pick(r.round,'left',seq(0))
  assert.equal(r.round.streak,3);assert.match(r.said,/3 korda järjest/)
  r=pick(r.round,'right',seq(0))
  assert.equal(r.round.streak,1)
  assert.equal(pick(round,'middle').said,null)
  // A long game runs through everyone and goes on without repeating the pair on screen.
  round=duel(Math.random)
  for(let i=0;i<60;i++){r=pick(round,i%3?'left':'right',Math.random);round=r.round;assert.notEqual(round.left,round.right)}
})

test('visitors score your own profile now and then',()=>{
  let own={sum:0,votes:0,last:[]}
  assert.equal(visit(own,()=>visitChance+.01).visitor,null)
  const v=visit(own,seq(0,.95,0))
  assert.equal(v.visitor.score,10);assert.match(v.visitor.line,/<3/)
  own=v.own;assert.equal(ownAverage(own),10);assert.equal(ownAverage({sum:0,votes:0}),null)
  for(let i=0;i<5;i++)own=visit(own,seq(0,0,0)).own
  assert.equal(own.last.length,3);assert.equal(own.votes,6)
})

test('the save is checked on the way in',()=>{
  const ok=readSave(JSON.stringify({votes:{1:7,2:11,99:5,3:'x'},own:{sum:20,votes:3,last:[{who:'tibuke_88',score:7,line:'„lahe“'},{who:'keegi',score:5,line:'x'}]},best:4}))
  assert.deepEqual(ok.votes,{1:7});assert.equal(ok.own.votes,3);assert.equal(ok.own.last.length,1);assert.equal(ok.best,4)
  assert.deepEqual(readSave('nonsense'),{votes:{},own:{sum:0,votes:0,last:[]},best:0})
  assert.equal(readSave(JSON.stringify({own:{sum:99,votes:2}})).own.votes,0)
})

test('every avatar is 12×12 colours, the same each time, with eyes',()=>{
  for(const p of profiles){
    const a=avatar(p)
    assert.equal(a.length,12);assert.ok(a.every(r=>r.length===12&&r.every(c=>/^#[0-9a-f]{6}$/i.test(c))))
    assert.deepEqual(avatar(p),a)
    assert.equal(a[4][4],'#1b1b1b')
  }
  assert.notDeepEqual(avatar(profiles[0]),avatar(profiles[1]))
})
