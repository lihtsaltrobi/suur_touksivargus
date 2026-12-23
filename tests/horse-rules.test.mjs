// B1570: the "Viis miinust" throw and score, shared by the Vana-Kalamaja court room and Andrus at Varbola.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {power,maxPower,judge,after,offSpot,arc,aimAt,outAt,slackAt,worth,winner,win,BOT} from '../public/plugins/horse/rules.js'
import {caps} from '../public/earn-rules.js'
import {validState} from '../server/state.mjs'

const hoop={x:0,z:-6}
test('B1570: the throw: power by hold time, in within 1.45 m and facing the hoop',()=>{
  assert.equal(power(850),10);assert.equal(power(1e5),maxPower);assert.equal(power(-5),0)
  const p={x:0,z:2,a:aimAt({x:0,z:2},hoop)}
  assert.equal(p.a,0) // facing -z
  assert.ok(judge(p,8,hoop).hit&&judge(p,9.4,hoop).hit&&!judge(p,9.5,hoop).hit&&!judge(p,6.5,hoop).hit)
  assert.ok(!judge({...p,a:.4},8,hoop).hit)
  const miss=judge(p,4,hoop);assert.deepEqual([miss.X,miss.Z],[0,-2])
  const hit=judge(p,8,hoop);assert.deepEqual([hit.X,hit.Z],[0,-6])
  const b=arc({x:0,z:2,X:0,Z:-6},1);assert.ok(Math.abs(b.y-3.05)<1e-9&&b.z===-6)
})
test('B1570: the minuses: only a missed match or a solo miss costs one, five is out',()=>{
  const ps=['a','b']
  assert.deepEqual(after({scores:{}},ps,'a',false),{scores:{},out:false,challenge:false,next:'b'})
  assert.deepEqual(after({scores:{}},ps,'a',true),{scores:{},out:false,challenge:true,next:'b'})
  assert.deepEqual(after({scores:{b:outAt-1},challenge:true},ps,'b',false),{scores:{b:outAt},out:true,challenge:false,next:'a'})
  assert.deepEqual(after({scores:{}},['a'],'a',false).scores,{a:1})
  assert.ok(offSpot({x:2,z:0},{x:0,z:0})&&!offSpot({x:1,z:0},{x:0,z:0}))
  // The room itself scores through these rules.
  const room=readFileSync(new URL('../public/plugins/horse/index.js',import.meta.url),'utf8')
  assert.match(room,/from '\.\/rules\.js'/);assert.match(room,/judge\(/);assert.match(room,/after\(/)
})
test('B968: in the room the green zone narrows with the distance, and a far basket costs the other two minuses',()=>{
  for(let d=2;d<18;d++)assert.ok(slackAt(d+1)<=slackAt(d))
  assert.ok(slackAt(4)>1.3&&slackAt(16)<.7)
  const far={x:0,z:10,a:0} // 16 m
  assert.ok(judge(far,17.2,hoop).hit&&!judge(far,17.2,hoop,slackAt(16)).hit&&judge(far,16.4,hoop,slackAt(16)).hit)
  assert.equal(worth(6.7),1);assert.equal(worth(6.8),2)
  const ps=[7,BOT],at={scores:{[BOT]:1},challenge:true,attempt:{worth:2}}
  assert.deepEqual(after(at,ps,BOT,false).scores,{[BOT]:3})
  assert.deepEqual(after({...at,attempt:{}},ps,BOT,false).scores,{[BOT]:2},'Varbola and Võsu as before')
  assert.deepEqual(after({scores:{},attempt:{worth:2}},ps,7,false).scores,{},'nothing to match, nothing lost')
  assert.ok(after({scores:{[BOT]:4},challenge:true,attempt:{worth:2}},ps,BOT,false).out)
})
test('B968: the win goes to the other player and pays once, within an hour cap below the old one',()=>{
  assert.equal(winner({7:2,[BOT]:5},[7,BOT],BOT),7);assert.equal(winner({1:3,2:1,3:5},[1,2,3],3),2)
  assert.ok(win<=caps.horse.each&&caps.horse.hour<400)
  assert.ok(validState('horse',{turn:BOT,challenge:true,scores:{7:1,[BOT]:2},attempt:{t:1,x:0,z:0,X:0,Z:-6,hit:true,out:false,by:BOT,worth:2}}))
  assert.ok(validState('horse',{turn:7,challenge:false,scores:{},owner:null,attempt:null}))
})
