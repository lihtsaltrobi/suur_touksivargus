import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {lines,trip,start,running,pose,arrivals,timetable,reachAt,point} from '../public/transit.js'
import {plan,meets,overlap,zones} from '../server/transit-plan.mjs'
import {transit} from '../server/geo.mjs'

// Bodies as buses.js draws them: a bus 12 m, a tram three 9.6 m sections.
const kinds={1:[12,1,1.75],2:[12,1,1.75],4:[9.6,3,0],8:[13,1,1.75]}
const bodies=(r,d)=>{const [L,n,side]=kinds[r.mode],out=[];for(let i=0;i<n;i++){const c=pose(r,d-i*(L+.4)-L/2+3.5,7,side);out.push({x:c.x,z:c.z,a:c.a,hl:L/2,hw:1.25})}return out}
// Pairs of vehicles whose bodies overlap, summed over each second from t0 for span seconds.
function clashes(routes,t0,span){
  let n=0
  for(let s=0;s<span;s++){
    const now=t0+s,list=[]
    for(const r of routes)for(const k of running(r,now)){const v=trip(r,now-start(r,k));if(v)list.push({r,k,b:bodies(r,v.d)})}
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j]
      if(Math.abs(a.b[0].x-b.b[0].x)<40&&Math.abs(a.b[0].z-b.b[0].z)<40&&a.b.some(p=>b.b.some(q=>overlap(p,q))))n++
    }
  }
  return n
}
test('periodic spans meet for the seconds they share, every headway',()=>{
  assert.equal(meets(0,10,5,20),5)
  assert.equal(meets(0,10,605,620),5)
  assert.equal(meets(0,10,-595,-590),5)
  assert.equal(meets(0,10,20,30),0)
  assert.equal(meets(595,610,0,5),5)
  assert.ok(overlap({x:0,z:0,a:0,hl:6,hw:1.25},{x:2,z:3,a:Math.PI/2,hl:6,hw:1.25}))
  assert.ok(!overlap({x:0,z:0,a:0,hl:6,hw:1.25},{x:2.6,z:0,a:0,hl:6,hw:1.25}))
})
test('the inverse of a leg gives back the place the timetable puts the front',()=>{
  const [r]=lines([[1,'5','Sadam',[0,0,400,0],[0,30,300]]]),{arrive}=timetable(r)
  for(const x of [1,20,150,260,269.5]){const t=arrive[1]+10+reachAt(r,1,x);assert.ok(Math.abs(trip(r,t).d-30-x)<1e-6,String(x))}
})
// Two lines on the same minute: a bus north along x=0 and one east along z=0, crossing at the origin
// halfway between stops, plus a tram that shares the east-west street for a stretch.
const raw=()=>[
  [1,'N','Põhja',[0,600,0,-1200],[0,600,1200]],
  [1,'E','Ida',[-600,-1.75,1200,0],[0,600,1200]],
  [4,'T','Kopli',[-600,-400,0,300,500,100,500,0],[0,400,900]]
]
test('a crossing and a shared stretch are found where the lanes come close',()=>{
  const routes=lines(raw()),near=zones(routes)
  // The north-bound bus's lane at 600 m (the origin) is near the east-bound one's at 600 m.
  assert.ok(near[0][300].some(([o,a,b])=>o===1&&a<=600&&b>=600))
  assert.ok(!near[0][100].length)
})
test('planned holds and minutes keep vehicles that cross or share a street apart',()=>{
  const routes=lines(raw())
  for(const r of routes)r.offset=0
  assert.ok(clashes(routes,0,600)>0)
  const left=plan(routes)
  assert.equal(left,0)
  assert.equal(clashes(routes,0,1200),0)
  // Boards still show when a vehicle really stands at the stop.
  for(const r of routes){
    const a=arrivals(r,1,5000,1)[0],k=+a.id.split(':')[1],s=trip(r,a.at+1-start(r,k))
    assert.equal(s.d,r.stops[1]);assert.equal(s.state,'wait');assert.ok(Math.abs(a.leaves-a.at-r.waits[1])<1e-9)
  }
})
test('the bundled city lines carry their plan and barely meet in ten minutes',()=>{
  const all=lines(JSON.parse(gunzipSync(transit)).routes)
  const planned=all.filter(r=>r.waits&&!r.headway)
  assert.ok(planned.length>=180,planned.length)
  // Before B1035 about 9000 pair-seconds overlapped every ten minutes.
  const n=clashes(all.filter(r=>!r.headway),1765000000,600)
  assert.ok(n<200,n)
})
