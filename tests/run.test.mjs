import test from 'node:test'
import assert from 'node:assert/strict'
import {start,course,length,reach,notice,nextStart,classOf,timeText,valid,record,ranking,table} from '../public/run-rules.js'

const at=29e6*60e3
test('everyone who signs up in the same minute gets the same start, with time to get there',()=>{
  assert.equal(nextStart(at),at+60e3);assert.equal(nextStart(at+40e3),at+60e3);assert.equal(nextStart(at+40001),at+120e3)
  for(let t=0;t<120e3;t+=777)assert.ok(nextStart(at+t)-at-t>=notice&&nextStart(at+t)%60e3===0)
})
test('the course returns to the arch and its gates do not overlap',()=>{
  assert.deepEqual(course.at(-1),start);assert.ok(length>500&&length<700)
  course.forEach((q,i)=>assert.ok(Math.hypot(q.x-(course[i-1]||start).x,q.z-(course[i-1]||start).z)>2*reach+8))
})
test('a scooter moves the runner to the scooter class for good, anything else ends the run',()=>{
  assert.equal(classOf('run',''),'run');assert.equal(classOf('run',undefined),'run');assert.equal(classOf('run','Bolt'),'scooter')
  assert.equal(classOf('scooter',''),'scooter');for(const v of ['Car','Moto','passenger'])assert.equal(classOf('run',v),'')
})
test('times are shown in minutes, seconds and tenths',()=>{
  assert.equal(timeText(72340),'1:12,3');assert.equal(timeText(59960),'1:00,0');assert.equal(timeText(5000),'0:05,0')
})
test('only believable messages from other players count',()=>{
  const now=at+90e3,n=course.length
  for(const e of [[at,-1,'run',0],[at,-2,'run',0],[at,0,'scooter',0],[at,n,'run',80e3],[at+120e3,-1,'run',0]])assert.ok(valid(e,now),JSON.stringify(e))
  for(const e of [null,[at,0,'run'],[at+1,0,'run',0],[at+600e3,-1,'run',0],[at-30*60e3,1,'run',0],[at,n,'run',0],[at,n,'run',900],[at,3,'run',5e4],[at,n+1,'run',8e4],[at,1.5,'run',0],[at,0,'toString',0],[at,0,'car',0]])assert.equal(valid(e,now),false,JSON.stringify(e))
})
test('classes are ranked apart: finishers by time, then the others by gates',()=>{
  const r=new Map(),n=course.length
  record(r,1,'Anu',[at,n,'run',80e3]);record(r,2,'Karl',[at,3,'run',0]);record(r,3,'Mari',[at,n,'run',75e3]);record(r,4,'Jüri',[at,n,'scooter',40e3]);record(r,5,'Tiit',[at,5,'run',0])
  assert.deepEqual(ranking(r,'run').map(q=>q.name),['Mari','Anu','Tiit','Karl'])
  record(r,5,'Tiit',[at,-2,'run',0]);record(r,3,'Mari',[at,2,'run',0]);record(r,2,'Karl',[at,2,'run',0])
  assert.deepEqual(ranking(r,'run').map(q=>[q.name,q.gates]),[['Mari',n],['Anu',n],['Karl',3]])
  assert.equal(table(r,'run'),'1. Mari 1:15,0 · 2. Anu 1:20,0');assert.equal(table(r,'scooter'),'1. Jüri 0:40,0')
  record(r,2,'Karl',[at,3,'scooter',0]);assert.equal(ranking(r,'scooter').length,2)
})
