// B1535: during a foreign state visit buses, trolleybuses and trams fly the guest's and Estonia's flags.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dayMs,cityEpoch,cityMinutes} from '../public/clock.js'
import {estonia,guests,welcome,pick,visit,arrive,leave,cityDay,pinned,mounts,flutter} from '../public/flags-rules.js'
import {flags,flagOf} from '../public/motorcade-rules.js'

const at=(day,minutes)=>cityEpoch+(day-.5)*dayMs+minutes*dayMs/1440
test('the guest is in town from 07:00 to 21:00 of a city day and gone at night',()=>{
  for(const day of [1,2,7,300]){
    assert.equal(Math.round(cityMinutes(at(day,arrive))),arrive)
    assert.equal(cityDay(at(day,arrive)),day)
    assert.equal(visit(at(day,arrive-1)),null)
    assert.ok(visit(at(day,arrive+1)))
    assert.ok(visit(at(day,leave-1)))
    assert.equal(visit(at(day,leave+1)),null)
    assert.equal(visit(at(day,23*60)),null)
  }
})
test('one guest for the whole day, the same for everyone, and the motorcade flies the same flags',()=>{
  const v=visit(at(5,9*60))
  assert.equal(visit(at(5,20*60)).guest,v.guest)
  assert.equal(v.guest,pick(5))
  assert.ok(flags.includes(v.guest))
  assert.equal(flagOf(5),v.guest)
})
test('Russia is never the guest, whatever the list or the seed',()=>{
  const russia=['Venemaa','h',['#ffffff','#0039a6','#d52b1e'],'RU']
  assert.equal(welcome(russia),false)
  assert.equal(welcome(['Russia','h',['#ffffff'],'XX']),false)
  assert.equal(welcome(['Muu','h',['#ffffff'],'RU']),false)
  assert.ok(!guests.some(f=>f[3]==='RU'||f[0]==='Venemaa'))
  for(let seed=-50;seed<500;seed++){
    assert.notEqual(pick(seed,[russia,...guests])[3],'RU')
    assert.equal(pick(seed,[russia]),null)
  }
  for(let day=0;day<400;day++)assert.notEqual(visit(at(day,12*60)).guest[3],'RU')
  pinned.guest=russia
  try{assert.equal(visit(at(3,12*60)),null)}finally{pinned.guest=undefined}
})
test('a pinned guest or a pinned empty city overrides the clock',()=>{
  const ua=guests.find(f=>f[3]==='UA')
  try{
    pinned.guest=ua;assert.equal(visit(at(2,2*60)).guest,ua)
    pinned.guest=false;assert.equal(visit(at(2,12*60)),null)
  }finally{pinned.guest=undefined}
})
test('the Estonian flag is blue, black and white, flown on the driver side opposite the guest',()=>{
  assert.deepEqual(estonia.slice(0,2),['Eesti','h'])
  assert.deepEqual(estonia[2],['#0072ce','#000000','#ffffff'])
  assert.equal(welcome(estonia),false) // never its own guest
  const ua=guests.find(f=>f[3]==='UA')
  assert.deepEqual(ua[2],['#0057b7','#ffd700'])
  assert.deepEqual(mounts(ua),[{flag:ua,side:1},{flag:estonia,side:-1}])
})
test('the flags droop at a stop and stand out and ripple faster at speed',()=>{
  const out={},still=flutter(0,out)
  assert.equal(still,out)
  const {droop,amp,rate}=still,fast=flutter(12)
  assert.ok(droop>1&&fast.droop<.2)
  assert.ok(fast.amp>amp&&fast.rate>rate)
})
