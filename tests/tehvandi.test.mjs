import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,press,step,gap,target,leaders,hill,windAt} from '../public/plugins/tehvandi/rules.js'

function jump(aim,wind=0,hz=60){
  const j=fresh(wind)
  press(j)
  for(let i=0;i<20*hz&&j.stage!=='done';i++){
    if(aim&&j.stage==='run'&&j.s>-2.4)press(j)
    if(aim&&j.stage==='air'&&j.s>20&&gap(j)<3)press(j)
    step(j,1/hz,aim?Math.sign(target(j)-j.lean):0)
    assert.ok(j.y>=0)
  }
  assert.equal(j.stage,'done')
  assert.equal(j.y,hill(j.s))
  return j.result
}
test('timed takeoff and a controlled flight reach the K point with a telemark',()=>{
  const best=jump(true),miss=jump(false)
  assert.ok(best.metres>85&&best.metres<105)
  assert.ok(best.points>miss.points)
  assert.equal(best.telemark,true)
  assert.equal(miss.telemark,false)
  assert.ok(Math.abs(jump(true,0,120).metres-best.metres)<3)
})
test('wind changes the glide and is shared during a starting window',()=>{
  assert.equal(windAt(33000),windAt(59000))
  assert.ok(jump(true,2).metres>jump(true,-2).metres)
})
test('room rankings keep only the best jump per player',()=>{
  const rows=leaders([{name:'Mägi',points:80,metres:70},{name:'Rada',points:95,metres:85}],{name:'Mägi',points:100,metres:88})
  assert.deepEqual(rows.map(r=>r.points),[100,95])
})