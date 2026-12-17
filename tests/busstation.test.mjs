import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {house,canopy,ground,bays,coachBay,within,walls,replaced} from '../public/busstation-rules.js'
import {route} from '../public/transit.js'
import {operator} from '../public/coach-rules.js'

test('Tallinna bussijaam stands on its OSM outline with the roof on the yard side and bays 2–13',()=>{
  // The roof's west tip and a few corners reach a little past the mapped station ground; the rest lies on it.
  const on=[...house,...canopy].filter(([x,z])=>within(ground,x,z)||ground.some(q=>Math.hypot(q[0]-x,q[1]-z)<1))
  assert.ok(on.length>=house.length+canopy.length-6,'off the station ground')
  assert.ok(walls(house).some(w=>w.l>75),'the long front on Odra')
  assert.deepEqual(bays.map(b=>b.n),[2,3,4,5,6,7,8,9,10,11,12,13])
  // Each bay post stands just off the yard road, on or by the platforms.
  for(const b of bays)assert.ok(b.length>15&&b.length<35,'bay '+b.n)
  // A generic block on the lot gives way; the neighbours do not.
  assert.equal(replaced(house),true)
  assert.equal(replaced([[2304,1200],[2312,1200],[2312,1215],[2304,1215]]),false)
})
test('the Kiirtigu coach leaves from bay 9 and comes back to it',()=>{
  const coach=JSON.parse(readFileSync(new URL('../server/coach.json',import.meta.url)))
  const [there,back]=coach.routes.map(route),b=bays.find(q=>q.n===coachBay)
  assert.ok(Math.hypot(there.line[0][0]-b.x,there.line[0][1]-b.z)<4)
  assert.ok(Math.hypot(back.line.at(-1)[0]-b.x,back.line.at(-1)[1]-b.z)<4)
  // B1404: Rannakajakas to Pärnu leaves from bay 8 next door and comes back to it.
  const [,,parnu,home]=coach.routes.map(route),b8=bays.find(q=>q.n===8)
  assert.ok(Math.hypot(parnu.line[0][0]-b8.x,parnu.line[0][1]-b8.z)<4)
  assert.ok(Math.hypot(home.line.at(-1)[0]-b8.x,home.line.at(-1)[1]-b8.z)<4)
  // B1406: Narva from 7, Haapsalu from 6, Rakvere from 5 and Viljandi from 4.
  for(const r of coach.routes.map(route)){
    const b=bays.find(q=>q.n===operator(r).bay),[x,z]=r.names[0]==='Tallinna bussijaam'?r.line[0]:r.line.at(-1)
    assert.ok(Math.hypot(x-b.x,z-b.z)<4,r.ref+' bay '+b.n)
  }
  // No pole shelter of its own at the bay: the platform roof is the shelter.
  assert.ok(coach.stops.filter(s=>s[2]==='Tallinna bussijaam').every(s=>s[4]===0))
})
