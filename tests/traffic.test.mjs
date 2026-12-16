import test from 'node:test'
import assert from 'node:assert/strict'
import {lap} from '../public/traffic.js'

const length=60,lane=1.52,speed=7,step=1/60

function heading({dir:[along,side]}){return Math.atan2(side,along)}
function turnOf(a,b){
  const d=Math.abs(a-b)%(2*Math.PI)
  return Math.min(d,2*Math.PI-d)
}

test('a car moves and turns continuously through a whole lap',()=>{
  const car=lap(length,lane,speed)
  const total=2*(length/speed+Math.PI*lane/(speed*.45))
  let previous=car(0)
  for(let t=step;t<=total+step;t+=step){
    const current=car(t)
    const moved=Math.hypot(current.d-previous.d,current.side-previous.side)
    assert.ok(moved<speed*step*1.05,'jumped '+moved+' at '+t)
    assert.ok(turnOf(heading(current),heading(previous))<.1,'spun at '+t)
    previous=current
  }
})

test('the lanes are driven in opposite directions and the turns stay at the ends',()=>{
  const car=lap(length,lane,speed)
  const out=car(length/speed/2),back=car(length/speed*1.5+Math.PI*lane/(speed*.45))
  assert.equal(out.side,lane);assert.deepEqual(out.dir,[1,0])
  assert.equal(back.side,-lane);assert.deepEqual(back.dir,[-1,0])
  const total=2*(length/speed+Math.PI*lane/(speed*.45))
  for(let t=0;t<total;t+=step){
    const {d,side}=car(t)
    assert.ok(d>=-lane-1e-9&&d<=length+lane+1e-9,'left the segment at '+t)
    assert.ok(Math.abs(side)<=lane+1e-9,'left the lanes at '+t)
  }
})

function assertSamePlace(actual,expected){
  assert.ok(Math.abs(actual.d-expected.d)<1e-9,'d '+actual.d+' vs '+expected.d)
  assert.ok(Math.abs(actual.side-expected.side)<1e-9,'side '+actual.side+' vs '+expected.side)
  assert.ok(turnOf(heading(actual),heading(expected))<1e-9,'heading differs')
}

test('a negative or late time wraps onto the same lap',()=>{
  const car=lap(length,lane,speed)
  const total=2*(length/speed+Math.PI*lane/(speed*.45))
  assertSamePlace(car(-step),car(total-step))
  assertSamePlace(car(3*total+1),car(1))
})
