import test from 'node:test'
import assert from 'node:assert/strict'
import {rests,restTurns,RESTFAR,RESTS,SLOWREST,REST} from '../public/lod-rules.js'
import {turns,seat,myTurn} from '../public/traffic-turns.js'

const far=(RESTFAR+1)**2
// 240 cars out of the picture, all come out at once, as after joining: how many move in each picture, and how long they wait.
function play(ms,uneven,shared){
  const t=turns(()=>{}),cars=Array.from({length:240},()=>({seat:seat('test'),last:0,skipped:0})),moved=[];let now=0,longest=0,seed=5
  for(let f=0;f<600;f++){
    seed=seed*16807%2147483647;const step=(ms+(seed/2147483647-.5)*uneven)/1000
    now+=step;t.next(ms);let n=0
    for(const c of cars){
      if(rests(0,true,far,now-c.last,c.skipped,false,shared?myTurn(c.seat):undefined)){c.skipped++;continue}
      longest=Math.max(longest,now-c.last);c.last=now;c.skipped=0;n++
    }
    if(f>100)moved.push(n)
  }
  moved.sort((a,b)=>a-b)
  return {mean:moved.reduce((a,b)=>a+b)/moved.length,p95:moved[Math.floor(moved.length*.95)],longest}
}
test('B1982: those out of the picture take turns: every picture moves as many, none waits longer than before',()=>{
  for(const [ms,uneven] of [[16.7,1],[18,4],[20.5,6],[24,6],[33,8]]){
    const old=play(ms,uneven,false),now=play(ms,uneven,true)
    assert.ok(now.p95<=now.mean*1.25,ms+' ms: '+JSON.stringify(now))
    assert.ok(old.p95>old.mean*1.5,'they had come to move together')
    assert.ok(now.mean<=old.mean*1.15,'no more work in all: '+now.mean+' was '+old.mean)
    assert.ok(now.longest<=old.longest+.004,ms+' ms: waits '+now.longest+' was '+old.longest) // chance steps differ by a few ms
  }
})
test('B1982: one in the picture, near or without turns goes by the old rule',()=>{
  assert.equal(rests(0,false,far,.02,0,false,false),false);assert.equal(rests(0,true,100,.02,0,false,false),false)
  assert.equal(rests(0,true,far,.02,0,false,true),false);assert.equal(rests(0,true,far,SLOWREST,0,false,false),false);assert.equal(rests(0,true,far,.02,RESTS,false,false),false)
  assert.equal(rests(0,true,far,REST[0]-.001),true);assert.equal(rests(0,true,far,REST[0]),false)
  assert.equal(restTurns(16.7),5);assert.equal(restTurns(24),3);assert.equal(restTurns(200),1)
  assert.equal(restTurns(23.5,4),3);assert.equal(restTurns(23.2,3),3,'a pace on the edge does not go to and fro');assert.equal(restTurns(16.7,3),5)
})
test('B1982: all figures are looked at for swinging hair and cloth within a dozen frames',async()=>{
  const {portion}=await import('../public/loose-rules.js')
  for(const n of [0,1,15,16,100,191,192,500,3000]){assert.ok(portion(n)*12>=n+1,n+'');assert.ok(portion(n)<=Math.max(16,n/12+2))}
})
