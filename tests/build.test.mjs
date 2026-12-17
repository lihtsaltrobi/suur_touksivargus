import test from 'node:test'
import assert from 'node:assert/strict'
import {site,plots,trees,stages,done,totalLogs,chop,freshGrove,reviveGrove,standing,treeNear,fell,afford,pay,next,stageName,reviveDeed,canClaim,canStep} from '../public/build-rules.js'
import {buildBoard} from '../server/build.mjs'
import {revive} from '../public/cotton-rules.js'

const now=1_800_000_000_000
const at=(q,name,id)=>({id,name,uid:(name.toLowerCase()+'_'.repeat(12)).slice(0,12),room:'city',x:q.x,z:q.z})

test('plots and grove stand apart inside the cleared site', () => {
  for(const q of plots)assert.ok(Math.hypot(q.x-site.x,q.z-site.z)<site.r-6)
  for(const t of trees){
    assert.ok(Math.hypot(t.x-site.x,t.z-site.z)<site.r)
    for(const q of plots)assert.ok(Math.abs(t.z-q.z)>8,'a tree on a plot')
  }
  for(let i=0;i<trees.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(trees[i].x-trees[j].x,trees[i].z-trees[j].z)>4)
})

test('stage costs, names and paying logs once', () => {
  assert.deepEqual(stages.map(s=>s.id),['vundament','seinad','katus','aknad'])
  assert.equal(done,4);assert.equal(totalLogs,30)
  assert.equal(stageName(0),'Tühi krunt');assert.equal(stageName(2),'Seinad');assert.equal(stageName(4),'Valmis')
  assert.equal(next(4),null);assert.equal(next(0).logs,6)
  assert.match(afford(0,{palk:5},100).error,/Vaja 6 palki · sul 5/)
  assert.match(afford(0,{palk:6},9).error,/€10/)
  assert.equal(afford(4,{palk:99},999).error,'Maja on valmis')
  assert.ok(afford(1,{palk:12},20).ok)
  const have={palk:12}
  assert.ok(pay(1,have));assert.deepEqual(have,{})
  assert.equal(pay(1,have),false)
})

test('chopping: two logs a tree, regrows per player, capped stores', () => {
  const g=freshGrove(),have={}
  const i=treeNear({x:trees[3].x+1,z:trees[3].z})
  assert.equal(i,3);assert.equal(treeNear({x:site.x,z:site.z-40}),-1)
  assert.equal(fell(g,have,i,now),chop.logs);assert.equal(have.palk,2)
  assert.equal(fell(g,have,i,now+1000),0);assert.ok(!standing(g,i,now+1000))
  assert.ok(standing(g,i,now+chop.regrow))
  assert.equal(fell(g,{palk:98},0,now),1)
  assert.equal(fell(g,{palk:99},1,now),0)
  assert.deepEqual(reviveGrove([5,'x',null]).slice(0,3),[5,0,0])
  // Logs live in the shared stores and survive the cotton module's revive.
  assert.deepEqual(revive({have:{palk:7,kivi:3}}).have,{palk:7})
})

test('the saved deed is cleaned', () => {
  assert.equal(reviveDeed({plot:'mars',stage:1}),null)
  assert.deepEqual(reviveDeed({plot:'rapla2',stage:9}),{plot:'rapla2',stage:4})
  assert.deepEqual(reviveDeed({plot:'rapla1',stage:'2'}),{plot:'rapla1',stage:0})
})

test('server: one plot per identity, unique owner, stages only up by one', () => {
  const [q1,q2]=plots,board=buildBoard()
  const A=at(q1,'Anu',1),B=at(q1,'Bert',2)
  assert.equal(canClaim([],{...A,name:''},q1.id),'Pick a name first')
  assert.equal(board.claim({...A,x:0,z:0},q1.id,now),'Too far')
  assert.equal(board.claim(A,'x',now),'Unknown plot')
  assert.equal(board.claim(A,q1.id,now),null)
  assert.equal(board.claim(B,q1.id,now),'Plot taken')
  assert.equal(board.claim({...A,name:'Another',x:q2.x,z:q2.z},q2.id,now),'One plot each') // a rename is the same identity
  assert.equal(board.step(B,q1.id,1,now),'Not your plot')
  assert.equal(board.step({...B,name:'Anu'},q1.id,1,now),'Not your plot','the owner\'s name is not enough')
  assert.equal(board.step({...A,uid:undefined},q1.id,1,now),'Not signed in')
  assert.equal(board.step(A,q1.id,2,now),'One stage at a time')
  assert.equal(board.step(A,q1.id,1,now),null)
  assert.equal(board.step(A,q1.id,1,now),'One stage at a time')
  for(const s of [2,3,4])assert.equal(board.step(A,q1.id,s,now),null)
  assert.equal(board.step(A,q1.id,5,now),'One stage at a time')
  assert.equal(board.claim(at(q2,'Bert',2),q2.id,now),null)
  assert.deepEqual(board.view().list,[{plot:'rapla1',owner:'Anu',stage:4,by:'anu_________'},{plot:'rapla2',owner:'Bert',stage:0,by:'bert________'}])
  assert.equal(canStep(board.view().list,{...B,x:0,z:0},q2.id,1),'Too far')
  board.close()
})
