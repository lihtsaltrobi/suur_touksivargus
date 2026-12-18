import test from 'node:test'
import assert from 'node:assert/strict'
import {shotSpread,heatUp,coolDown,recoil,settle,hitsBody,tilts,pull,level,restlessness,unrest,follow,kickOf,burstStep,sway} from '../public/aim.js'
import {weapons} from '../public/weapons.js'

test('aimed shots standing still are exact, hip shots stray more on the move and in a burst',()=>{
  assert.equal(shotSpread(0,.05,true),0)
  assert.ok(shotSpread(false,0)<shotSpread(true,0))
  let heat=0
  for(let i=0;i<20;i++)heat=heatUp(heat)
  assert.equal(heat,.05)
  assert.ok(shotSpread(true,heat)<.1)
  assert.ok(coolDown(heat,2)<.001)
})
test('a first standing shot at 20 m strays less than half a metre',()=>{
  assert.ok(Math.tan(shotSpread(false,0))*20<.5)
})
test('recoil settles back without overshooting',()=>{
  assert.ok(recoil(true)<recoil(false))
  let kick=.02,total=0
  for(let i=0;i<120;i++){const [left,back]=settle(kick,1/60);assert.ok(back>=0);kick=left;total+=back}
  assert.ok(kick<1e-6&&Math.abs(total-.02)<1e-6)
})
test('B1471: aiming and the binoculars look almost straight up and down, the open view does not',()=>{
  assert.deepEqual(tilts(0),[-.48,.84])
  for(const [up,down] of [tilts(1),tilts(0,true).map(v=>v-level)]){assert.ok(up<-1.5&&up>-Math.PI/2);assert.ok(down>1.5&&down<Math.PI/2)}
  // The limits close in step by step as the aim is let go.
  for(let z=.1;z<=1;z+=.1){assert.ok(tilts(z)[0]<tilts(z-.1)[0]);assert.ok(tilts(z)[1]>tilts(z-.1)[1])}
})
test('the camera keeps its distance within the usual angles and stays near beyond them',()=>{
  for(const pitch of [-1.08,-.5,0,.4,.84])assert.ok(Math.abs(pull(pitch)-1)<1e-9)
  for(let pitch=.84;pitch<1.52;pitch+=.02){const d=2.3*pull(pitch);assert.ok(d*Math.tan(pitch)<3.5&&d>0);assert.ok(pull(pitch+.02)<pull(pitch))}
})
test('a shot straight up hits whoever is overhead, a level one is as strict as before',()=>{
  assert.ok(hitsBody(.1,2,3.5,-8));assert.ok(!hitsBody(.1,2,9,-8));assert.ok(!hitsBody(.9,2,1,-8));assert.ok(!hitsBody(0,20,2.2,.4))
})
test('an aimed shot hits the body and misses beside, above and below it',()=>{
  assert.ok(hitsBody(.2,30,1));assert.ok(hitsBody(0,5,1.6))
  for(const [side,height] of [[.9,1],[0,2.2],[0,-.5]])assert.equal(hitsBody(side,20,height),false)
})
// B1165 (M097), B1167 (M099)
test('B1165 standing, walking, sprinting and the air are steps; a vehicle grows with its speed',()=>{
  const r=restlessness
  assert.equal(r(),0)
  assert.equal(r({moving:true}),unrest.walk)
  assert.equal(r({moving:true,sprint:true}),unrest.sprint)
  assert.equal(r({sprint:true}),0,'Shift held still is standing')
  assert.equal(r({air:true}),unrest.air)
  assert.ok(0<unrest.walk&&unrest.walk<unrest.sprint&&unrest.sprint<unrest.air)
  assert.equal(r({ride:true,speed:.5,air:true}),0,'a parked car steadies you')
  const kmh=v=>r({ride:true,speed:v/3.6})
  assert.ok(kmh(10)<kmh(30)&&kmh(30)<kmh(60)&&kmh(60)<=kmh(120))
  assert.ok(Math.abs(kmh(30)-unrest.walk)<.15)
  assert.equal(kmh(120),unrest.air)
  assert.equal(r({ride:true,speed:-12}),r({ride:true,speed:12}),'reversing counts the same')
})
test('B1165 the stray grows with each step, from the hip and aimed; aimed stays tighter',()=>{
  const steps=[0,unrest.walk,unrest.sprint,unrest.air]
  for(const steady of [false,true])for(let i=1;i<steps.length;i++)assert.ok(shotSpread(steps[i-1],0,steady)<shotSpread(steps[i],0,steady))
  for(const u of steps.slice(1))assert.ok(shotSpread(u,0,true)<shotSpread(u,0,false)/3)
  assert.equal(shotSpread(true,0),shotSpread(1,0),'a boolean still reads as a walk')
  assert.ok(Math.tan(shotSpread(unrest.air,0))*20>1.5,'a jumping hip shot at 20 m strays over a metre and a half')
})
test('B1167 the ring opens quickly and closes slower, and settles on the target',()=>{
  let open=0,shut=unrest.sprint
  for(let i=0;i<6;i++){open=follow(open,unrest.sprint,1/60);shut=follow(shut,0,1/60)}
  assert.ok(open/unrest.sprint>1-shut/unrest.sprint,'after 0.1 s it has opened more than closed')
  let v=0;for(let i=0;i<120;i++)v=follow(v,unrest.walk,1/60)
  assert.ok(Math.abs(v-unrest.walk)<1e-3)
  assert.equal(follow(1,1,.1),1)
  assert.ok(follow(0,2.4,.5)<=2.4,'never overshoots')
})
test('B1166 each gun kicks its own way: the pistol to the right, the sniper hardest, the automatic climbs',()=>{
  const [pistol,auto,shotgun,sniper]=weapons
  for(let r=0;r<=1;r+=.25)assert.ok(kickOf(pistol,false,0,r).side>0,'the pistol always turns right')
  assert.ok(kickOf(shotgun,false,0,0).side<0&&kickOf(shotgun,false,0,1).side>0,'the shotgun either way')
  assert.ok(kickOf(sniper,true).up>kickOf(shotgun,true).up&&kickOf(shotgun,true).up>kickOf(pistol,true).up&&kickOf(pistol,true).up>kickOf(auto,true).up)
  assert.ok(kickOf(auto,false,9).up>kickOf(auto,false,0).up*1.7,'a long burst climbs')
  assert.equal(kickOf(auto,false,20).up,kickOf(auto,false,10).up,'up to a limit')
  assert.deepEqual([0,1,2,3].map(n=>Math.sign(kickOf(auto,false,n,0).side)),[0,1,2,3].map(n=>Math.sign(sway[n])),'the same pattern every burst')
  assert.ok(kickOf(auto,false,0).back<kickOf(pistol,false,0).back,'the automatic settles slower')
  for(const g of weapons){const k=kickOf(g,false);assert.ok(k.keep>0&&k.keep<.5&&k.back>0&&k.shake<=.12)}
  assert.ok(kickOf(sniper,true).shake<kickOf(sniper,false).shake)
  const plain={kick:1},k=kickOf(plain,false)
  assert.deepEqual([k.up,k.side,k.keep,k.back],[recoil(false),0,.25,7],'a gun without a profile kicks as before')
})
test('B1166 quick shots carry a burst on, a pause starts a new one',()=>{
  assert.equal(burstStep(0,.1,.1),1);assert.equal(burstStep(4,.2,.1),5);assert.equal(burstStep(4,.3,.1),0)
  let kick=.05,n=0;for(;n<60&&kick>.001;n++)kick=settle(kick,1/60,3)[0]
  let fast=.05,m=0;for(;m<60&&fast>.001;m++)fast=settle(fast,1/60,9)[0]
  assert.ok(m<n,'a higher rate settles sooner')
})
