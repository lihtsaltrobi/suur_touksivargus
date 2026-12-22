// B1807: how the police take being driven into: by speed, by who gave the blow, and the level the server counts.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {browser} from './helpers/browser.mjs'
import {verdict,counts,coming,official,minds,words,say,again,nag} from '../public/police-ram-rules.js'
import {crimes,violent} from '../public/chase.js'
import {raise,none,keyOf,starsOf} from '../public/wanted-rules.js'
import {wantedKeeper} from '../server/wanted.mjs'
import {nearestPatrol} from '../public/police.js'
browser()
const {drive,lastHit}=await import('../public/physics.js')
const kmh=v=>v/3.6

test('by speed: a touch gets a shout, from 10 km/h they stop, from 30 it is a crime, from 60 twice',()=>{
  assert.equal(verdict(kmh(.5)),null)
  assert.equal(verdict(kmh(5)),'shout')
  assert.equal(verdict(kmh(9.9)),'shout')
  assert.equal(verdict(kmh(10.1)),'stop')
  assert.equal(verdict(kmh(20)),'stop')
  assert.equal(verdict(kmh(30.1)),'ram')
  assert.deepEqual([5,20,50,70].map(v=>counts(kmh(v))),[0,0,1,2])
})
test('by direction: the speed they meet with counts, and the one who gave the blow',()=>{
  assert.equal(verdict(kmh(50),kmh(-45)),'shout','caught up with it slowly')
  assert.equal(verdict(kmh(50),kmh(-15)),'ram')
  assert.equal(verdict(0,kmh(50)),null,'they drove into a standing player')
  assert.equal(verdict(kmh(-10),kmh(40)),null,'they caught up with the player')
  assert.equal(verdict(kmh(20),kmh(40)),null,'head-on, they faster')
  assert.equal(verdict(kmh(40),kmh(20)),'ram','head-on, the player faster')
  assert.equal(counts(0,kmh(90)),0)
  // Heading 0 drives along -z: towards a player at its nose (n from it to them is -z), away from one behind.
  assert.ok(Math.abs(coming(10,0,0,-1)-10)<1e-9&&Math.abs(coming(10,0,0,1)+10)<1e-9)
  assert.ok(Math.abs(coming(10,Math.PI/2,0,1))<1e-9,'one going across does not come nearer')
})
test('all police cars, but not another player\'s',()=>{
  assert.ok(official({car:{police:true}})&&official({car:{mupo:true}})&&official({type:'Van',police:true}))
  assert.ok(!official({car:{taxi:true}})&&!official(null)&&!official({ride:'Car',police:true}))
})
test('one blow is minded once, a worse one at once',()=>{
  assert.ok(minds(null,'shout',0))
  assert.ok(!minds({kind:'ram',at:0},'ram',again-.1)&&minds({kind:'ram',at:0},'ram',again))
  assert.ok(minds({kind:'shout',at:0},'ram',.1)&&!minds({kind:'shout',at:0},'shout',nag-.1))
  for(const k of Object.keys(words))for(let i=0;i<6;i++)assert.ok(words[k].includes(say(k,i)))
})
// The player's car (heading 0, along -z) behind a police car: what drive() says of the blow.
const run=(speed,q,type='Car')=>{
  const p={ride:type,x:0,y:0,z:0,a:0,speed}
  const n=lastHit.n
  for(let i=0;i<120&&lastHit.n===n;i++)drive(p,0,1/60,[],[{type:'Car',y:0,a:0,speed:0,...q,car:{police:true}}],{shove:()=>false})
  return lastHit.n>n?lastHit:null
}
test('drive() tells whose blow it was, for a car and for a scooter',()=>{
  for(const type of ['Car','Bolt']){
    const h=run(8,{x:0,z:-6},type)
    assert.ok(h?.met?.car.police,type);assert.ok(h.mine>7&&Math.abs(h.theirs)<1e-9,type+' '+h.mine)
    assert.equal(verdict(h.mine,h.theirs),'stop')
  }
  const away=run(14,{x:0,z:-6,speed:10})
  assert.equal(verdict(away.mine,away.theirs),'stop','rear-ended a driving one: 4 m/s')
  const into=run(1,{x:0,z:-4.6,a:Math.PI,speed:12})
  assert.ok(into.theirs>11);assert.equal(verdict(into.mine,into.theirs),null)
})
test('the server knows the crime and gives the level: a star, a little more for a hard one; they do not shoot',()=>{
  assert.equal(keyOf(crimes.ram),'ram');assert.ok(!violent.has(crimes.ram))
  const one=raise(none(),'ram','seen')
  assert.equal(starsOf(one.lv),1);assert.equal(one.armed,false)
  assert.equal(starsOf(raise(one,'ram','seen').lv),2)
  const k=wantedKeeper({mode:'on'}),p={id:1,room:'city',x:0,z:0}
  k.hello(p,true,0)
  assert.ok(k.crime(p,{k:'ram',how:'seen'},100))
  assert.equal(k.level(p,100).stars,1)
  assert.equal(k.report(p,10,'seen',0,200),1,'the stars the others see')
})
test('a police car that was hit is not the one sent after somebody',()=>{
  const at=(x,o)=>({police:true,actor:{parent:{},position:{x,z:0}},...o}),b=at(50)
  assert.equal(nearestPatrol([at(5,{crash:{}}),b],{x:0,z:0}),b)
})
