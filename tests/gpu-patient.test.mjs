// B1674: how long a picture may spend on what it draws for the first time, and when the first one is ready (public/gpu-patient.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The module without the stand-ins, which need the game's page.
const src=readFileSync(new URL('../public/gpu-patient.js',import.meta.url),'utf8').replace("import {patience} from './patient-rules.js'",`import {patience} from '${new URL('../public/patient-rules.js',import.meta.url)}'`).replace("import {standIn,hasStandIn} from './stand-in.js'",'const standIn=()=>null,hasStandIn=()=>false')
const {firstPicture,firstRoom,FIRST,TIGHT,inTurn}=await import('data:text/javascript,'+encodeURIComponent(src))

test('the first picture is drawn until it asks for hardly a new pipeline and has them',async()=>{
  const m={count:0,waiting:0},q=firstPicture(m,3)
  assert.equal(q.ready(),false);assert.equal(q.draws(),true)
  m.count=49;m.waiting=49;assert.equal(q.draws(),false);assert.equal(q.ready(),false)
  m.waiting=0;assert.equal(q.ready(),false);assert.equal(q.draws(),true)
  m.count=51;m.waiting=2;assert.equal(q.ready(),true) // two more walked in: they come during play
  q.add();assert.equal(q.ready(),false);assert.equal(q.draws(),true);assert.equal(q.ready(),true);assert.equal(q.draws(),false)
})
test('B1982: first drawings get what a picture has to spare, less where it is full, and never nothing',async()=>{
  assert.equal(firstRoom(2,5,7),FIRST,'a light picture')
  assert.equal(firstRoom(9,6,14),TIGHT,'a full one')
  const some=firstRoom(6,6,10);assert.ok(some>TIGHT&&some<FIRST,'between them '+some)
  assert.ok(firstRoom(9,6,14,10)>TIGHT,'what has waited long gets more');assert.equal(firstRoom(9,6,14,1000),FIRST)
  assert.equal(firstRoom(9,9,18),1.5,'where every picture is over the goal: against what is usual there')
})
test('B2456 of what one picture asks for, the ground and the roads are made first and the rest in the order they came', () => {
  assert.deepEqual(inTurn([{n:1},{n:2,first:true},{n:3},{n:4,first:true}]).map(a=>a.n),[2,4,1,3])
})
