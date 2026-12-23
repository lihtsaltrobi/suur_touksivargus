// B1110 (M028): the arms do one thing while the legs do another. Walking or running with a drink the steps go on as they
// would without it, the drink is in the hand, and a fall stops both. sync.js draws the player and the others the same way.
import './helpers/page.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const {T}=await import('../public/art.js')
const {person}=await import('../public/person-art.js')
const {serveHand}=await import('../public/snack.js')
const game=await import('../public/game.js')
const {foodOf}=await import('../public/foods.js')
const {bitesIn}=await import('../public/bite-rules.js')

const net={now:()=>performance.now()+1e7}
game.share({net})
const drink='buss:kohv',food=foodOf(drink)
const legs=j=>[...j.legs,...j.shins].map(l=>+l.rotation.x.toFixed(5))
const body=()=>person(new T.Group(),1,{})
const held=b=>({food:{k:drink,left:bitesIn(food),b:b??net.now()-1e6}})

for(const [name,reach] of [['walking',1],['sprinting',1.6]])test('B1110 '+name+' with a drink: the legs step as without it, the hand has a pose of its own',()=>{
  assert.ok(food?.drink)
  const plain=body(),o={body:body()},q=held(),seen=new Set(),a=plain.userData.joints,b=o.body.userData.joints
  for(let i=0;i<20;i++){
    // It stops for a moment half way and goes on.
    const moving=i<9||i>11
    for(const one of [plain,o.body])one.userData.animate(i*.05,moving,undefined,undefined,undefined,reach)
    serveHand(o,q)
    assert.deepEqual(legs(b),legs(a));seen.add(legs(b).join())
    assert.ok(b.arms[1].rotation.x>.45,'the hand stays up')
    assert.equal(b.arms[0].rotation.x,a.arms[0].rotation.x,'the other arm swings on')
  }
  assert.ok(seen.size>8,'the steps go on')
  let up=o.snack.g;while(up&&up!==b.forearms[1])up=up.parent
  assert.ok(up,'what is drunk hangs on the forearm and goes where it goes')
})
test('B1110 a sip lifts the hand while the steps go on; a fall ends both at once',()=>{
  const o={body:body()},j=o.body.userData.joints,arm=[],step=new Set()
  for(let ms=0;ms<1500;ms+=50){
    o.body.userData.animate(ms/1000,true);serveHand(o,held(net.now()-ms))
    arm.push(j.arms[1].rotation.x);step.add(legs(j).join())
  }
  assert.ok(Math.max(...arm)>Math.min(...arm)+.2,'up to the mouth');assert.ok(step.size>15)
  o.pose=1;serveHand(o,held());assert.equal(o.snack,null,'nothing in the hand of one who falls')
})
