// B1153 (M084): from walking to driving without a jump: the camera glides from where it was in the world, and the
// figure turns from where it faced to the door.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mode,boardTime,boarded,time} from '../public/camera-blend-rules.js'
import {boarding,lengths} from '../public/acts.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1153 only a change of the driven ride glides from the world, and as long as climbing in', () => {
  const foot=mode({}),car=mode({ride:'Car'}),eyes=mode({first:true}),boat=mode({boat:true})
  assert.ok(boarded(foot,car)&&boarded(car,foot)&&boarded(mode({ride:'Car'}),mode({ride:'Van'})))
  assert.ok(!boarded(foot,eyes)&&!boarded(foot,boat)&&!boarded(car,mode({ride:'Car',first:true})))
  assert.ok(boardTime>time&&boardTime<=lengths.enter)
})

test('B1153 the figure getting in starts facing where the player faced and turns to the door', () => {
  const start={x:2.3,z:.4}
  for(const heading of [2.4,-2.9,0,Math.PI/2]){
    const first=boarding('enter',0,start,1,-.3,heading),later=boarding('enter',.25,start,1,-.3,heading),end=boarding('enter',lengths.enter,start,1,-.3,heading)
    const off=a=>Math.abs(a-2*Math.PI*Math.round(a/(2*Math.PI)))
    assert.ok(off(first.turn-heading)<1e-9,'starts where it faced');assert.ok(Math.abs(later.turn-Math.PI/2)<1e-9,'at the door');assert.equal(end.turn,0)
    let worst=0,prev=first.turn;for(let t=.02;t<=.3;t+=.02){const b=boarding('enter',t,start,1,-.3,heading);worst=Math.max(worst,Math.abs(b.turn-prev));prev=b.turn}
    assert.ok(worst<.45,String(worst))
  }
  assert.equal(boarding('enter',0,start,1,-.3).turn,Math.PI/2,'without a heading as before')
})

test('B1153 camera-blend.js starts a boarding glide from the camera place in the world, acts.js passes the heading', () => {
  const c=read('camera-blend.js');assert.ok(c.includes('from.world=board?new T.Vector3(last.x,last.y,last.z).add(last.at):null;from.time=board?boardTime:time'))
  assert.ok(c.includes('if(from.world)mid.copy(from.world)')&&c.includes('t=Math.min(1,t+dt/from.time)'))
  const a=read('acts.js');assert.ok(a.includes('heading:Number.isFinite(before.a)?before.a-q.a:undefined')&&a.includes('b=boarding(kind,age,from,side,seat,heading,o.act.low)'))
})
