import test from 'node:test'
import assert from 'node:assert/strict'
import {wish,decide,leapt,limits} from '../public/between-rules.js'
import {room,asleep,again,wake} from '../public/draw-list-rules.js'
import {rests} from '../public/shadow-rules.js'

test('B1982: a console halves its frames by itself, others only when asked to',()=>{
  assert.equal(wish(null,'','Mozilla/5.0 (Windows NT 10.0; Xbox; Xbox Series X)'),'auto')
  assert.equal(wish(null,'?few','Mozilla/5.0 (Windows NT 10.0)'),'auto')
  assert.equal(wish(null,'','Mozilla/5.0 (Windows NT 10.0)'),'off')
  assert.equal(wish('off','','Xbox'),'off')
  assert.equal(wish('on','',''),'on')
})
test('B1982: halved while a whole frame is more than the screen gives, whole again only when there is plenty',()=>{
  const s={on:false};let t=0
  const run=(work,ms)=>{for(const end=t+ms;t<end;t+=16)decide(s,work,t,'auto');return s.on}
  assert.equal(run(25,16),true,'from the first frame: judged first, a console went through its first seconds with 15 pictures a second')
  assert.equal(run(25,5000),true)
  assert.equal(run((limits.from+limits.to)/2,30000),true,'in between it stays as it is')
  assert.equal(run(6,20000),false,'a computer that has plenty draws every picture')
  assert.equal(run((limits.from+limits.to)/2,30000),false)
  assert.equal(decide({on:false},99,0,'off'),false)
})
test('B1982: nothing is made up between two places',()=>{
  assert.equal(leapt(.5,.05,1),false)
  assert.equal(leapt(40,0,0),true)
  assert.equal(leapt(0,2,0),true)
  assert.equal(leapt(NaN,0,0),true)
})
test('B1982: a far mover naps out of the picture only, and moving shadows rest on the lowest tiers only',()=>{
  assert.ok(room(2)>2);assert.equal(asleep(50),false);assert.equal(asleep(200),true)
  assert.ok(wake<again)
  assert.equal(rests(2,1),false);assert.equal(rests(4,1),true);assert.equal(rests(4,2),false)
})
