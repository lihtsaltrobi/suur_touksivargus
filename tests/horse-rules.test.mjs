// B1570: the "Viis miinust" throw and score, shared by the Vana-Kalamaja court room and Andrus at Varbola.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {power,maxPower,judge,after,offSpot,arc,aimAt,outAt} from '../public/plugins/horse/rules.js'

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
