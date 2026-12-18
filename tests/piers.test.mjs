import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,bridges} from '../public/grades.js'
import {terrain,datum} from '../public/streets.js'
import {deckPieces,abutmentShift,apart} from '../public/piers.js'
import {data} from '../server/geo.mjs'

// Whether a footprint `w` across and `l` along a piece touches a road's carriageway, checked on its own.
const touches=(p,w,l,road)=>{
  const ux=Math.sin(p.a),uz=Math.cos(p.a)
  for(let i=0;i<=8;i++)for(const e of [-l/2,0,l/2]){const o=-w/2+w*i/8;if(apart(road.line,p.x-uz*o+ux*e,p.z+ux*o+uz*e)<road.width/2)return true}
  return false
}
const flat=(x,z,grades,h)=>({x,z,grid:Array(289).fill(h),grades:prepare(grades,datum)})

// B1532: a viaduct along z = 0 from x 450 to 750 over flat ground at 8 m, its deck 16 m between x 550 and 650, two
// carriageways across it at x 578 and 610, where the piers due every 32 m along the line (s 128, 160) would stand,
// and a road under its low ramp at x 520.
test('no pier or ramp wall stands on a lane under a deck, and the deck over a lane leaves 4.5 m',()=>{
  const roads=[{line:[[578,-60],[578,60]],width:8},{line:[[610,-60],[610,60]],width:8},{line:[[520,-60],[520,60]],width:7}]
  const t={...flat(600,0,[{kind:'deck',width:10,blend:[0,0],line:[[450,0,8],[550,0,16],[650,0,16],[750,0,8]]}],8),ways:roads}
  const pieces=deckPieces(t,t.grades[0],(x,z)=>terrain(t,x,z))
  const piers=pieces.filter(p=>p.pier)
  assert.deepEqual(piers.map(p=>p.x),[528,548,588,620,644,676],'s 128 and 160 move on to the next pieces off the lanes, x 588 and 620')
  for(const p of piers)for(const r of roads)assert.ok(!touches(p,2.2,1.4,r),'pier at x '+p.x.toFixed(1)+' on the road at x '+r.line[0][0])
  for(const p of pieces.filter(p=>p.wall))for(const r of roads)assert.ok(!touches(p,9,p.long,r),'wall at x '+p.x.toFixed(1))
  const over=pieces.filter(p=>roads.some(r=>Math.abs(p.x-r.line[0][0])<2.5))
  assert.ok(over.length>=3)
  for(const p of over)assert.ok(!p.wall&&p.gap-p.slab>=4.5-1e-9||p.gap<4.8,'open over the road at x '+p.x.toFixed(1)+': gap '+p.gap.toFixed(2))
  assert.ok(pieces.some(p=>p.wall&&p.x<520),'the ramp still stands on a wall away from the road')
  assert.ok(pieces.some(p=>p.x>519&&p.x<521&&!p.wall),'the low ramp over the road at x 520 stays open')
})

// The Ülemiste link over Tartu mnt (grades.json ulemiste-rail-bridge, game x 3008 z 1673), the deck Karl found on
// the carriageway, with the ground at Tartu mnt's height (37.4 m) and cut down along its measured lines.
test('the Ülemiste link stands on no lane of Tartu mnt and clears it by 4.5 m',async()=>{
  const tile=await data('tile',10,6),t={...flat(3000,1800,tile.grades,37.4),ways:tile.ways,rails:tile.rails}
  const link=t.grades.find(g=>g.name==='Ülemiste link over Tartu mnt')
  const roads=[...tile.ways.filter(w=>w.name==='Tartu mnt'),...t.grades.filter(g=>g.kind==='road')]
  assert.ok(roads.length>=4)
  const pieces=deckPieces(t,link,(x,z)=>terrain(t,x,z),(x,z)=>Math.abs(x-3010)<60)
  assert.ok(pieces.length>20)
  let over=0
  for(const p of pieces){
    for(const r of roads){
      assert.ok(!p.wall||!touches(p,link.width-1.6,p.long-1,r),'wall on '+(r.name||'Tartu mnt')+' at x '+p.x.toFixed(1))
      assert.ok(!p.pier||!touches(p,2.2,1.4,r),'pier on Tartu mnt at x '+p.x.toFixed(1))
    }
    if(roads.some(r=>apart(r.line,p.x,p.z)<r.width/2)){over++;assert.ok(p.gap-p.slab>=4.5-1e-9,'clearance at x '+p.x.toFixed(1)+': '+(p.gap-p.slab).toFixed(2))}
  }
  assert.ok(over>=4,'pieces over Tartu mnt '+over)
})

// The rail bridge over Paldiski mnt: its measured southern end stood on the carriageway of the road under it.
test('a rail bridge abutment moves off the lanes under it, one clear of them stays',async()=>{
  const tile=await data('tile',-2,1),t={...tile,x:-600,z:300,grades:prepare(tile.grades,datum)}
  const b=bridges(t.grades).find(b=>b.id==='paldiski-mnt-rail-bridge')
  const [e0,e1]=abutmentShift(t,b)
  assert.ok(e0===0&&e1>0&&e1<=12,'shift '+[e0,e1])
  const ulemiste=await data('tile',10,6),u={...ulemiste,x:3000,z:1800,grades:prepare(ulemiste.grades,datum)}
  assert.deepEqual(abutmentShift(u,bridges(u.grades).find(b=>b.id==='ulemiste-rail-bridge')),[0,0])
  // Synthetic: a bridge along z from -20 to 20 with a road along z = 22, past its north end.
  const s={x:0,z:0,grades:[],ways:[{line:[[-50,22],[50,22]],width:7}]},shift=abutmentShift(s,{from:[0,-20],to:[0,20],y:6,width:10})
  assert.equal(shift[0],0)
  assert.ok(20+.6+shift[1]-.6>22+3.5,'north abutment past the road: '+shift[1])
})
