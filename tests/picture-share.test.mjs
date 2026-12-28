// B1982: what does not come in every picture shares one allowance in each (picture-share.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {MOST,LEAST,WAIT,begin,spend,remains,sharer} from '../public/picture-share.js'

const fresh=()=>{begin();begin();begin();begin();begin();begin();begin();begin()} // the debt of an earlier test paid

test('without a page that counts its pictures nobody waits',()=>{
  const a=sharer(5);for(let k=0;k<9;k++){assert.equal(a.may(),true);a.done(9);assert.equal(a.part(8),8)}
})

test('what is in no hurry takes what the others have left of a picture',()=>{
  fresh();const a=sharer(),b=sharer()
  assert.equal(a.part(2),2);a.done(2)
  assert.equal(b.part(3),MOST-2);b.done(1.4)
  assert.equal(sharer().part(1),0,'nothing worth beginning is left')
})

test('the HUD tick that is coming is counted before the others ask',()=>{
  fresh();begin(MOST-1);assert.equal(remains(),1)
  const job=sharer(2);assert.equal(job.may(),false);assert.equal(job.part(3),1)
})

test('nobody waits for ever, and one that has waited begins to count anew',()=>{
  fresh();const job=sharer(1);let at=[]
  for(let k=0;k<4*(WAIT+1);k++){begin(MOST);if(job.may())at.push(k)}
  assert.deepEqual(at,[WAIT,2*WAIT+1,3*WAIT+2,4*WAIT+3])
  const steps=sharer();let ms=0;for(let k=0;k<2*(WAIT+1);k++){begin(MOST);ms+=steps.part(3)}
  assert.ok(Math.abs(ms-2*LEAST)<1e-9)
})

test('asked several times in one picture it has waited for one',()=>{
  fresh();const job=sharer(1);begin(MOST)
  for(let k=0;k<50;k++)assert.equal(job.may(),false)
})

test('a job longer than the whole allowance has a picture to itself, and the next one pays half of what was too much',()=>{
  fresh();const long=sharer(8);begin()
  assert.equal(long.may(),true);long.done(9);assert.ok(remains()<0)
  begin();assert.ok(remains()>0&&remains()<MOST);begin();assert.equal(remains(),MOST)
  spend(.6);assert.equal(long.may(),false,'something else was in this picture')
})

test('where pictures take long the allowance grows with them',()=>{
  fresh();begin(0,90);assert.equal(remains(),13.5);begin(0,16);assert.equal(remains(),MOST)
})
