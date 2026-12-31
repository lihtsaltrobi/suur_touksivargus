// B2327: what lies about and is pushed on by feet and bumpers, who gets a thing two take at once, and the server's look at it all.
import test from 'node:test'
import assert from 'node:assert/strict'
import {solid,inside} from '../public/shapes.js'
import {kick,bump,gapTo,loses,footing,rule} from '../public/push-rules.js'
import {thingsFair,movesFair,far} from '../server/thing-check.mjs'
import {yawed,encode} from '../public/topple-rules.js'

const cone=(x,z,q=[0,0,0,1])=>({p:[x,.2,z],q,half:[.2,.35,.2]})
test('a walker kicks what is before his feet the way he goes, the lighter the faster; not what is beside, behind, far or heavy',()=>{
  const me={x:0,y:0,z:0,vx:0,vz:-4}
  const k=kick(cone(0,-.4),4,me)
  assert.ok(k&&Math.abs(k.angle)<1e-9&&k.speed>4)
  assert.ok(kick(cone(0,-.4),40,me).speed<k.speed)
  assert.ok(kick(cone(.2,-.35),4,me).angle<0,'off to the side it lies on')
  assert.equal(kick(cone(0,.4),4,me),null)
  assert.equal(kick(cone(0,-.4),4,{...me,vz:-.3}),null)
  assert.equal(kick(cone(0,-1.2),4,me),null)
  assert.equal(kick(cone(0,-.4),rule.heaviest+1,me),null)
  assert.equal(kick({...cone(0,-.4),p:[0,1.6,-.4]},4,me),null,'over his head on a pile')
})
test('the gap goes by the box as it is turned',()=>{
  const long={p:[0,.2,0],q:[0,0,0,1],half:[1,.1,.1]}
  assert.ok(gapTo(long,1.2,0)<.21&&gapTo(long,0,1.2)>1)
  long.q=yawed(Math.PI/2)
  assert.ok(gapTo(long,1.2,0)>1&&gapTo(long,0,1.2)<.21)
})
test('a bumper sends it ahead and to its side, and loses a little speed; backwards too, and nothing it has passed',()=>{
  const car={x:0,y:0,z:0,a:0,speed:10,kg:1300}
  const b=bump(cone(0,-2),30,car,1.8,4.2)
  assert.ok(Math.abs(b.angle)<1e-9&&b.speed>=10&&b.left<1&&b.left>.95)
  assert.ok(bump(cone(.7,-2),30,car,1.8,4.2).angle<0)
  assert.equal(bump(cone(0,1.9),30,car,1.8,4.2),null)
  assert.ok(Math.abs(Math.abs(bump(cone(0,1.9),30,{...car,speed:-5},1.8,4.2).angle)-Math.PI)<1e-9)
  assert.equal(bump(cone(0,-3),30,car,1.8,4.2),null)
  assert.equal(bump(cone(0,-2),30,{...car,speed:.4},1.8,4.2),null)
})
test('a crate that lies level carries one, as it is turned; one on its edge does not, and what one stands on is not kicked',()=>{
  const b={p:[5,1.2,7],q:yawed(.6),half:[.6,.2,.3]},f=footing(b),s=solid(5,7,f.w,f.d,f.h,f.a)
  assert.ok(Math.abs(f.h-1.4)<1e-6&&Math.abs(f.base-1)<1e-6)
  // The far end of its long side is on it, the same way across is not.
  const x=Math.cos(.6),z=-Math.sin(.6)
  assert.ok(inside(s,5+x*.55,7+z*.55,0)&&!inside(s,5-z*.55,7+x*.55,0))
  assert.equal(footing({...b,q:[Math.sin(.4),0,0,Math.cos(.4)]}),null)
  const side=footing({...b,q:[Math.SQRT1_2,0,0,Math.SQRT1_2]});assert.ok(Math.abs(side.h-1.5)<1e-6)
  assert.equal(kick({p:[0,1.2,-.1],q:[0,0,0,1],half:[.3,.2,.3]},9,{x:0,y:1.4,z:0,vx:0,vz:-3}),null)
})
test('of two who take it in one moment exactly one has it, and nobody loses what he has long held',()=>{
  assert.notEqual(loses(3,7,.2),loses(7,3,.2))
  assert.equal(loses(7,3,5),false);assert.equal(loses(3,undefined,.1),false)
})
test('the server passes on what happens near its player and nothing else',()=>{
  const p={x:100,z:100},toss={k:'cone',x:90,z:90,X:101,Y:1,Z:100,a:0,v:6,u:2,r:.4},way=encode([[0,0,0,0,0,0,0,1,0,0]],{x:0,y:0,z:0})
  assert.ok(thingsFair({toss},p)&&thingsFair({other:1},p))
  assert.ok(!thingsFair({toss:{...toss,X:100+far.toss+1}},p)&&!thingsFair({toss:{...toss,v:40}},p)&&!thingsFair({toss:null},p))
  assert.ok(thingsFair({broke:{k:'cone',x:120,z:90}},p)&&!thingsFair({broke:{k:'cone',x:9000,z:90}},p)&&!thingsFair({broke:null},p))
  assert.ok(thingsFair({pushed:[['cone',90,90,0,way]]},p)&&thingsFair({pushed:[['cone',90,90,0,way,[101,2,100]]]},p))
  assert.ok(!thingsFair({pushed:[['cone',90,90,0,way,[9000,2,100]]]},p)&&!thingsFair({pushed:[['cone',90,90,0,way,[1,2]]]},p))
  assert.ok(movesFair({'moved:cone:90:90':{X:110,Z:100},'crate1':{x:9000}},p)&&movesFair({'moved:cone:90:90':null},p)&&!movesFair({'moved:cone:90:90':{X:900,Z:100}},p))
})
