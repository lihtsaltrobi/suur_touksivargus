// B1638: people get off and on buses, trams, coaches, regional trains and ferries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {atStop,stopsOf,doorsAt,atBerth,early} from '../public/transit-folk-rules.js'
import {shapeOf} from '../public/transit-kinds-rules.js'
import {route,timetable,start,wait,DOORS} from '../public/transit.js'
import {fleet,lines,toLocal} from '../public/ferry-rules.js'

// A straight line east along z = 0, 600 m, stops every 150 m.
const line=(mode,o={})=>Object.assign(route([mode,'5','Test',[0,0,600,0],[20,170,320,470,590],o]),{index:7})

test('doors are on the right of travel, on the kerb side', () => {
  for(const mode of [1,2,4,8]){
    const r=line(mode),ds=doorsAt(r,2),b=shapeOf(r)
    assert.equal(ds.length,b.doors.flat().length,'mode '+mode)
    // Travel is +x, so the right is +z.
    for(const d of ds){assert.ok(d.z>b.side+1,'door at z '+d.z);assert.ok(d.oz>d.z)}
  }
  const train=Object.assign(line(32),{sides:[1,-1,1,-1,1]})
  assert.ok(doorsAt(train,1).every(d=>d.z<-1),'a train opens on its platform side')
})

test('people get off once the doors open and the waiting ones are in before they shut', () => {
  const r=line(1),{arrive}=timetable(r)
  let off=0,on=0,still=0
  for(let k=0;k<40;k++)for(const i of [1,2,3]){
    const came=start(r,k)+arrive[i],stay=wait(r,i)
    for(let t=came-early-5;t<came+stay+40;t+=.25)for(const q of atStop(r,k,i,t)){
      assert.ok(q.z>1,'never in the traffic lane: '+q.z.toFixed(2)+' '+q.id)
      if(q.way==='off'){off++;assert.ok(t>=came+DOORS,'out before the doors open')}
      else if(q.still){still++;assert.ok(t<came+stay)}
      else{on++;assert.ok(t>=came+DOORS&&t<=came+stay-DOORS+.01,'boarding at '+(t-came).toFixed(2)+' of '+stay)}
    }
  }
  assert.ok(off>500&&on>100&&still>500,`off ${off}, on ${on}, waiting ${still}`)
})

test('nobody gets on at the end of the line or off at its start', () => {
  const r=line(4),{arrive}=timetable(r),n=r.stops.length
  for(let k=0;k<30;k++){
    for(let t=-early;t<60;t+=1){
      assert.ok(atStop(r,k,0,start(r,k)+t).every(q=>q.way==='on'))
      assert.ok(atStop(r,k,n-1,start(r,k)+arrive[n-1]+t).every(q=>q.way==='off'))
    }
  }
})

test('every player sees the same people', () => {
  const r=line(2),t=start(r,3)+timetable(r).arrive[2]+4
  assert.deepEqual(atStop(r,3,2,t),atStop(r,3,2,t))
  assert.deepEqual(stopsOf({state:'wait',next:3}),[1,2,3])
  assert.deepEqual(stopsOf({state:'drive',next:3}),[2,3,4])
})

test('ferry passengers walk between the passenger house and the quay over the lowered ramp', () => {
  let off=0,on=0
  for(let t=0;t<8000;t+=3)for(const s of fleet(t)){
    const list=atBerth(s,t)
    if(s.doing!=='kai'){assert.equal(list.length,0);continue}
    const q=lines[s.line],since=q.dock-s.leaves,ramp=s.ramps[s.at]
    for(const p of list){
      if(p.still)continue
      // Walking over the ramp only while it is all the way down.
      const {u,v}=toLocal(s,p.x,p.z),overRamp=Math.abs(u)>s.length/2-1&&Math.abs(u)<s.length/2+7
      if(overRamp)assert.ok(ramp>=1,'on the ramp while it moves, '+since.toFixed(0)+' s in')
      if(Math.abs(u)<s.length/2)assert.ok(Math.abs(v)<s.beam/2,'off the side of the deck')
      if(p.way==='off')off++;else on++
    }
  }
  assert.ok(off>100&&on>100,`off ${off}, on ${on}`)
})

test('the people are drawn', () => {
  const src=readFileSync(fileURLToPath(new URL('../public/features.js',import.meta.url)),'utf8')
  assert.match(src,/import '\.\/transit-folk\.js'/)
})
