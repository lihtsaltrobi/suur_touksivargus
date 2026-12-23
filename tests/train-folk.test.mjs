// B1637: people get off arriving trains at Balti jaam and get on departing ones.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {passengers,doors,concourse,opens,closes} from '../public/train-folk-rules.js'
import {trains,cycle} from '../public/trains-rules.js'
import {frames,local,platforms} from '../public/balta.js'

const standing=()=>{const seen=new Map();for(let t=0;t<cycle*2;t+=5)for(const tr of trains(t))if(tr.standing&&!seen.has(tr.track))seen.set(tr.track,tr);return [...seen.values()]}

test('every standing train opens its doors on one side, onto a platform beside it', () => {
  const list=standing()
  assert.equal(list.length,5) // B1875: the third track is the Vikerrong trains'
  for(const tr of list){
    const ds=doors(tr)
    assert.ok(ds.length>=5,'track '+tr.track+' has '+ds.length+' doors')
    assert.equal(new Set(ds.map(d=>d.side)).size,1,'track '+tr.track)
    for(const d of ds){
      const gap=(d.edge-d.v)*d.side
      assert.ok(gap>1.3&&gap<3.5,'edge '+gap.toFixed(2)+' m from the rail on track '+tr.track)
    }
  }
})

test('people walk on the platforms and the concourse, never across another track', () => {
  let off=0,on=0
  for(let t=0;t<cycle;t+=2)for(const q of passengers(t)){
    const [u,v]=local(frames.jaam,q.x,q.z)
    assert.ok(u<=concourse+.01,'past the concourse at '+u)
    // The door step: from a metre inside the car across the gap to the platform edge.
    const deck=platforms.some(([u0,u1,v0,v1])=>u>u0-1&&u<u1+12&&v>v0-1.2&&v<v1+1.2)
    assert.ok(deck||u>40,'off the platform at u '+u.toFixed(1)+' v '+v.toFixed(1)+' ('+q.id+')')
    if(q.way==='off')off++;else on++
  }
  assert.ok(off>200&&on>100,`off ${off}, on ${on}`)
})

test('they get off after the train stands and are all in before it leaves', () => {
  for(let t=0;t<cycle;t+=1)for(const q of passengers(t)){
    const [track]=q.id.split(':').map(Number),tr=trains(t).find(x=>x.id===q.id.split(':').slice(0,2).join(':'))
    assert.ok(tr?.standing,'train of '+q.id+' on track '+track+' is standing')
    if(q.way==='off')assert.ok(tr.since>=opens,'out before the doors open')
    else assert.ok(tr.leaves>=closes-.01,'still boarding '+tr.leaves.toFixed(1)+' s before leaving')
  }
})

test('every player sees the same people at the same time', () => {
  assert.deepEqual(passengers(1234.5),passengers(1234.5))
  assert.ok(passengers(1234.5).length>0)
})

test('the people are drawn near the station', () => {
  const src=readFileSync(fileURLToPath(new URL('../public/features.js',import.meta.url)),'utf8')
  assert.match(src,/import '\.\/train-folk\.js'/)
})
