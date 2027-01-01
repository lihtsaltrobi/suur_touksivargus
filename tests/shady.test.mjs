// B868: shady street types and what MUPO does (tickets, inspections, scooters on the pavement).
import test from 'node:test'
import assert from 'node:assert/strict'
import {loiters,rate,every,eastOf,kinds,kindOf,answers,outcome,fine,calls} from '../public/shady-rules.js'
import {ticket,fare,inspect,checkedIn,check,inspectors,onPavement} from '../public/mupo-rules.js'
import {distance} from '../public/shapes.js'
import {HOUSES,NEAR,streetSpots} from '../public/street-events-rules.js'

test('shady types are thicker in Lasnamäe, Kopli and Ida-Virumaa, rare in other towns and absent in the country',()=>{
  assert.equal(rate(['Harju maakond','Tallinn','Lasnamäe linnaosa','Seli asum']),every.hot)
  assert.equal(rate(['Harju maakond','Tallinn','Põhja-Tallinna linnaosa','Kopli asum']),every.hot)
  assert.equal(rate(['Ida-Viru maakond','','',''],eastOf+5000),every.hot)
  assert.equal(rate(['Harju maakond','Tallinn','Kesklinna linnaosa','Vanalinna asum']),every.town)
  assert.equal(rate(['Harju maakond','','','']),0)
  assert.ok(every.hot<every.town)
})
test('every kind has a call and three answers, one of them running off',()=>{
  for(const k of kinds){
    assert.equal(calls[k].length,3);assert.equal(answers[k].length,3)
    assert.ok(answers[k].some(([,id])=>id==='run'))
  }
  assert.deepEqual(new Set([0,1,2,3,4,5].map(kindOf)),new Set(kinds))
})
test('no smoke brings the knife: money if you have it, a stab if not',()=>{
  assert.equal(outcome('suits','none',100,.9).money,fine.knife)
  const broke=outcome('suits','none',5,.9)
  assert.equal(broke.health,fine.stab);assert.equal(broke.money,5)
  assert.deepEqual([outcome('suits','none',100,.1).money,outcome('suits','none',100,.1).health],[0,0])
  assert.equal(outcome('suits','give',100).money,1)
  assert.equal(outcome('suits','give',0).money,0)
})
test('a quarrel, a parcel and running away',()=>{
  assert.equal(outcome('tüli','cheek',50,.1).health,fine.punch)
  assert.equal(outcome('tüli','cheek',50,.9).health,0)
  assert.equal(outcome('tüli','sorry',50,.1).health,0)
  assert.equal(outcome('kaup','buy',50).money,fine.parcel)
  assert.equal(outcome('kaup','buy',3).money,0)
  for(const k of kinds){const r=outcome(k,'run',100,.1);assert.deepEqual([r.money,r.health,r.leave],[0,0,true])}
})
test('a ticket passes the inspection, riding without one is fined what the rider has up to the fine',()=>{
  assert.equal(inspect(true,100).fine,0)
  assert.match(inspect(true,100).text,/pilet korras/)
  assert.equal(inspect(false,100).fine,fare)
  assert.equal(inspect(false,12).fine,12)
  assert.equal(inspect(false,-3).fine,0)
  assert.ok(ticket<fare)
  assert.equal(checkedIn(0),0);assert.ok(Math.abs(checkedIn(1)-check)<1e-9);assert.ok(checkedIn(10)>.85)
})
test('MUPO checks in Tallinn, the town inspectors elsewhere',()=>{
  assert.equal(inspectors(0,0),'MUPO')
  assert.equal(inspectors(150000,0),'Piletikontroll')
})
test('the pavement is beside a street, not on its carriageway or a crossing one',()=>{
  const street={line:[[-50,0],[50,0]],width:8},cross={line:[[0,-50],[0,50]],width:8}
  assert.equal(onPavement([street],10,5.5,distance),true)
  assert.equal(onPavement([street],10,2,distance),false)
  assert.equal(onPavement([street],10,12,distance),false)
  assert.equal(onPavement([street,cross],1,5.5,distance),false)
  assert.equal(onPavement([{line:[[-50,0],[50,0]],width:3}],10,2.5,distance),false)
})
test('one of them hangs about among houses by a slow street, never by a highway or in the open',()=>{
  const houses=(n,d=20)=>[Array.from({length:n},(_,i)=>({line:[[d,i*6],[d+8,i*6],[d+8,i*6+5]]}))],street={name:'Pae tänav',line:[[0,-50],[0,50]],width:7}
  assert.equal(loiters(street,houses(HOUSES),0,0),true)
  assert.equal(loiters(street,houses(HOUSES-1),0,0),false)
  assert.equal(loiters(street,houses(9,NEAR+5),0,0),false)
  for(const o of [{name:''},{ref:'9'},{link:1},{limits:[[0,50,90]]},{oneway:1,width:9}])assert.equal(loiters({...street,...o},houses(9),0,0),false,JSON.stringify(o))
})
test('no street scene by a highway: its spots are among houses on slow streets',()=>{
  const way={name:'Pae tänav',line:[[0,-120],[0,120]],width:7},homes=[Array.from({length:9},(_,i)=>({line:[[20,i*6]]}))]
  assert.ok(streetSpots([way],0,0,[],null,homes).length)
  assert.equal(streetSpots([way],0,0,[],null,[[]]).length,0)
  assert.equal(streetSpots([{...way,limits:[[0,240,90]]}],0,0,[],null,homes).length,0)
})
