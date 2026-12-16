import test from 'node:test'
import assert from 'node:assert/strict'
import {muzzles,hand,firstShell} from '../public/guns.js'
import {handLead} from '../public/grenade.js'
import {weapons} from '../public/weapons.js'

test('every weapon has a muzzle down the arm, past the hand, longer guns further',()=>{
  assert.equal(muzzles.length,weapons.length)
  const reach=muzzles.map(([,y])=>-y)
  for(const r of reach)assert.ok(r>.25&&r<1.2)
  assert.ok(reach.every((r,i)=>!i||r>reach[i-1]))
  // The pistol's muzzle stays within a short reach of the hand (gun grip sits .37 down the forearm).
  assert.ok(Math.hypot(muzzles[0][1]-.37-hand[1],muzzles[0][2]-.1-hand[2])<.4)
})
test('a shot clanks on the first car it enters, not the shooter’s own ride',()=>{
  const near={type:'Car',x:0,y:0,z:-10,a:0},far={type:'Van',x:0,y:0,z:-20,a:Math.PI/2},own={type:'SUV',x:0,y:0,z:0,a:0}
  const ray=[0,1.25,0,0,1.25,-40]
  assert.equal(firstShell([far,own,near],ray).z,-10)
  assert.ok(Math.abs(firstShell([far,own,near],ray).t*40-(10-1.35-.733/2))<.01)
  assert.equal(firstShell([own],ray),null)
  assert.equal(firstShell([near],[3,1.25,0,3,1.25,-40]),null)
})
test('a thrown grenade eases from the hand onto its path',()=>{
  assert.equal(handLead(0),1)
  assert.ok(handLead(.15)<.3&&handLead(.15)>0)
  assert.equal(handLead(.3),0);assert.equal(handLead(2),0)
})
