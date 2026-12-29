import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lines,arrivals} from '../public/transit.js'
import {operator} from '../public/coach-rules.js'
import {cityTime} from '../public/clock.js'
import {house,canopy,within,platform} from '../public/busstation-rules.js'
import {hall,street,gates,furniture,spots,spotAt,doorAt,free,board,departures,fromTallinn,bayStop,toWorld} from '../public/busstation-hall-rules.js'
import {shopOf,buy} from '../public/shop-rules.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/coach.json',import.meta.url))).routes)

test('B1407: the departures board lists the next real coaches out of Tallinn from the shared timetable',()=>{
  const now=1.8e9,list=departures(routes,now)
  assert.equal(list.length,9)
  assert.ok(list.every((d,i)=>!i||d.leaves>=list[i-1].leaves),'soonest first')
  assert.ok(list.every(d=>d.leaves>now-60&&d.to!=='Tallinn'),'only departures from here, none gone')
  // Each line's own next departure from bay 0 is on the board when it leaves within the board's span.
  const last=list.at(-1).leaves
  for(const r of routes.filter(fromTallinn)){
    const next=arrivals(r,0,now,1)[0]
    if(next.leaves<=last)assert.ok(list.some(d=>d.id===next.id&&d.time===cityTime(next.leaves)),r.ref)
  }
  // Tartu every half hour: two Kiirtigu rows 30 min apart; every row its made-up operator and bay.
  const kt=list.filter(d=>d.ref==='KT');assert.ok(kt.length>=2&&kt[1].leaves-kt[0].leaves===1800)
  for(const d of list){const o=operator({ref:d.ref});assert.equal(d.company,o.company);assert.equal(d.bay,o.bay);assert.ok(d.bay>=4&&d.bay<=9)}
  assert.ok(new Set(list.map(d=>d.to)).size>=4,'several destinations')
  assert.ok(list.every(d=>/^\d\d:\d\d$/.test(d.time)))
  assert.deepEqual(departures(undefined,now),[])
  // A coach standing at its bay boards now.
  const r=routes.find(fromTallinn),a=arrivals(r,0,now,1)[0],at=departures([r],a.at+1,1)[0]
  assert.equal(at.status,'PARDALE')
})
test('B1407: doors from the street and from the platforms lead in, and walking into them leads out',()=>{
  // The street door is on Odra outside the house, the gates on the platform under the roof.
  assert.ok(!within(house,street.at.x,street.at.z)&&!within(house,street.leave.x,street.leave.z))
  assert.equal(gates.length,3)
  for(const g of gates){
    assert.ok(!within(house,g.at.x,g.at.z)&&within(canopy,g.at.x,g.at.z),'gate '+g.s)
    assert.ok(within(canopy,g.leave.x,g.leave.z)&&g.s>0&&g.s<platform.l)
    assert.ok(g.bays.length===2&&g.bays.every(n=>n>=4&&n<=9))
    assert.equal(doorAt(g.x,hall.z0+.5),g);assert.equal(doorAt(g.inside.x,g.inside.z),null)
    // The room maps onto the house: a gate inside lies by its door outside.
    const q=toWorld(g.x,hall.z0);assert.ok(Math.hypot(q.x-g.at.x,q.z-g.at.z)<1.2)
  }
  assert.equal(doorAt(hall.x0+.5,0),street);assert.equal(doorAt(street.inside.x,street.inside.z),null)
  assert.equal(doorAt(0,0),null)
  // Coming in, the player lands on free floor.
  for(const d of [street,...gates])assert.ok(free(d.inside.x,d.inside.z),'free at '+d.inside.x)
  // Kassa sends the traveller out right by the bay.
  for(const n of [4,5,6,7,8,9]){const b=bayStop(n);assert.ok(b&&!within(house,b.x,b.z))}
})
test('B1407: the hall is walkable: every counter can be reached, the furniture stays inside and leaves aisles',()=>{
  for(const f of furniture)assert.ok(f.x-f.w/2>=hall.x0&&f.x+f.w/2<=hall.x1&&f.z-f.d/2>=hall.z0&&f.z+f.d/2<=hall.z1,f.kind)
  for(const s of spots){assert.ok(free(s.x,s.z),s.kind+' stands on free floor');assert.equal(spotAt(s.x,s.z),s)}
  for(const k of ['kassa','machine','kiosk','cafe','wc','board'])assert.ok(spots.some(s=>s.kind===k),k)
  // An aisle along the glass and one along the inner wall run the whole hall up to the café screen.
  for(let x=hall.x0+1;x<15;x+=.5){assert.ok(free(x,hall.z0+1.2),'glass aisle at '+x);assert.ok(free(x,3.6),'inner aisle at '+x)}
  // Into the café through the opening in its glass screen.
  for(let x=14;x<23.5;x+=.5)assert.ok(free(x,0),'café at '+x)
  assert.ok(!free(2,5.3)&&!free(-13.5,5.5),'counters are solid')
  assert.ok(board.w>4&&board.y-board.h/2>1.9,'board above head height')
})
test('B1407: Ootepaus serves at the kiosk and café inside the hall, with no front on the street',()=>{
  const s=shopOf('ootepaus');assert.ok(s&&s.inside==='busstation'&&!s.room)
  const stats={money:10,health:50},r=buy(stats,s,'kohv')
  assert.ok(r.ok&&r.food==='ootepaus:kohv'&&stats.money===8)
})
