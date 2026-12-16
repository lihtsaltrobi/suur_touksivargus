import test from 'node:test'
import assert from 'node:assert/strict'
import {WALK,SPRINT,BOOSTED,DRINKS,moveSpeed,drinkUntil,boostLeft} from '../public/boost.js'

test('a drink speeds up sprinting only, and only until it wears off', ()=>{
  const until=drinkUntil(0,1000,'coffee')
  assert.equal(until,1000+DRINKS.coffee.seconds*1000)
  assert.equal(moveSpeed(true,until,2000),BOOSTED)
  assert.equal(moveSpeed(false,until,2000),WALK,'walking stays the same')
  assert.equal(moveSpeed(true,until,until),SPRINT,'back to the normal sprint')
  assert.ok(BOOSTED>SPRINT&&SPRINT>WALK)
})

test('drinks stack up to a limit and the HUD counts whole seconds', ()=>{
  let until=drinkUntil(0,0,'energy')
  until=drinkUntil(until,10000,'coffee')
  assert.equal(until,(DRINKS.energy.seconds+DRINKS.coffee.seconds)*1000)
  for(let i=0;i<5;i++)until=drinkUntil(until,10000,'energy')
  assert.equal(until,10000+90000,'at most 90 s ahead')
  assert.equal(boostLeft(until,until-1500),2)
  assert.equal(boostLeft(until,until),0)
  assert.equal(boostLeft(0,5000),0)
})
