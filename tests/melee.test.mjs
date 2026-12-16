import test from 'node:test'
import assert from 'node:assert/strict'
import {moves,reached,outcome,doubleTap,fists} from '../public/melee.js'

const at=(x,z,a=0,more={})=>({x,y:0,z,a,...more})

test('a blow reaches the nearest person in front, not behind, above or too far away',()=>{
  const p=at(0,0),near=at(0,-1),far=at(.2,-1.4)
  assert.equal(reached(p,[far,near],'jab'),near)
  assert.equal(reached(p,[at(0,1)],'jab'),undefined)
  assert.equal(reached(p,[at(1.2,-.2)],'jab'),undefined)
  assert.equal(reached(p,[{...near,y:3}],'jab'),undefined)
  assert.equal(reached(p,[at(0,-1.8)],'jab'),undefined)
  assert.ok(reached(p,[at(0,-1.8)],'kick'))
  // Turned a quarter to the left the player faces -x.
  assert.ok(reached(at(0,0,Math.PI/2),[at(-1,0)],'jab'))
})

test('blocking works from the front only and a dodge avoids the blow',()=>{
  const from=at(0,0)
  // a=PI faces +z, so a victim at z=-1 facing +z looks at the attacker.
  const guard=at(0,-1,Math.PI,{stance:2}),turned=at(0,-1,0,{stance:2}),open=at(0,-1,Math.PI,{stance:1})
  assert.deepEqual(outcome('kick',from,open,false),{result:'Hit',damage:19,push:1.1})
  assert.equal(outcome('kick',from,turned,false).result,'Hit')
  const blocked=outcome('kick',from,guard,false)
  assert.equal(blocked.result,'Blocked')
  assert.ok(blocked.damage===4&&blocked.push<.4)
  assert.equal(outcome('kick',from,open,true).damage,0)
  assert.equal(outcome('jab',from,at(0,-4),false).damage,0)
})

test('double tap needs the same key twice in quick succession',()=>{
  const twice=doubleTap()
  assert.equal(twice('KeyA',1),false)
  assert.equal(twice('KeyA',1.2),true)
  assert.equal(twice('KeyA',1.3),false)
  assert.equal(twice('KeyD',1.35),false)
  assert.equal(twice('KeyD',1.9),false)
})

// Two players whose events reach each other at once, on a shared clock.
function ring(){
  let time=10
  const sides=[]
  for(const id of [1,2]){
    const p=id===1?at(0,0):at(0,-1,Math.PI)
    const s={p,health:100,toasts:[],shoves:[],out:[],up:true}
    s.brawl=fists({p,net:{id,emit:e=>sides[2-id]?.brawl.receive(e,id)},now:()=>time,thud(){},toast:t=>s.toasts.push(t),name:n=>'P'+n,
      free:()=>s.up,exposed:()=>s.up,player:n=>({...sides[n-1].p,id:n}),targets:()=>[{...sides[2-id].p,id:3-id}],hitOfficer(){},
      damage(n){s.health-=n},shove:(...args)=>s.shoves.push(args)})
    sides.push(s)
  }
  const step=(seconds,guard=[])=>{for(let t=0;t<seconds;t+=.02){time+=.02;sides.forEach((s,i)=>s.brawl.update(!!guard[i]))}}
  return {a:sides[0],b:sides[1],step}
}

test('jab, cross and kick land once each with their own damage',()=>{
  const {a,b,step}=ring()
  a.brawl.strike();step(.5)
  assert.equal(b.health,100,'nothing happens before fists are selected')
  a.brawl.arm(true);step(.1)
  a.brawl.strike();a.brawl.strike();step(.4)
  assert.equal(b.health,92)
  a.brawl.strike();step(.5)
  assert.equal(b.health,81)
  a.brawl.strike(true);step(.2)
  assert.equal(b.health,81,'a kick takes time to connect')
  step(.7)
  assert.equal(b.health,62)
  assert.equal(b.shoves.at(-1)[1],moves.kick.push)
})

test('a raised guard and a well timed dodge protect, and the attacker hears about it',()=>{
  const {a,b,step}=ring()
  a.brawl.arm(true);b.brawl.arm(true);step(.1,[0,1])
  assert.equal(b.p.stance,2)
  a.brawl.strike(true);step(.8,[0,1])
  assert.equal(b.health,96)
  assert.ok(a.toasts.includes('Blocked · P2'))
  step(.1);a.brawl.strike();step(.06)
  b.brawl.tap('KeyD');b.brawl.tap('KeyD');step(.4)
  assert.equal(b.health,96)
  assert.ok(a.toasts.includes('Dodged · P2'))
  b.brawl.strike();assert.equal(a.health,100)
})

test('a fallen player neither hits nor gets hit, and junk events are ignored',()=>{
  const {a,b,step}=ring()
  a.brawl.arm(true);step(.1)
  b.up=false;a.brawl.strike();step(.4)
  assert.equal(b.health,100)
  b.up=true
  for(const e of [{},{strike:{id:2,move:'constructor'}},{strike:{id:2}},{swing:{}},{parry:{id:2,result:'<b>'}}])b.brawl.receive(e,1)
  assert.equal(b.health,100);assert.deepEqual(b.toasts,[])
  a.brawl.strike();a.up=false;step(.4)
  assert.equal(b.health,100,'a blow stops when the attacker goes down')
})
