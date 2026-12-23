import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,entry,replaces} from '../public/landmark-rules.js'
import {hipped,inset,gableTop,piers} from '../public/townhouse-rules.js'
import {within} from '../public/roadway.js'
import {start} from '../public/run-rules.js'
import {loco} from '../public/loco.js'
import {data} from '../server/geo.mjs'

const json=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
const mid=l=>[0,1].map(k=>(Math.min(...l.map(p=>p[k]))+Math.max(...l.map(p=>p[k])))/2)
// Storeys (ground floor counted) and the roof's top over the ground per block, from Ehitisregister, the
// Maa- ja Ruumiamet LoD2 heights and the oblique photos of 2024.
const houses={
  'osm:way/26899162':{name:'Toompuiestee 24',blocks:[[3,13.9],[3,13.9]]},
  'osm:way/26899283':{name:'Toompuiestee 26',blocks:[[2,11.6]]},
  'osm:way/26886627':{name:'Toompuiestee 27',blocks:[[7,24.1],[2,7.4]]},
  'osm:way/218926634':{name:'Toompuiestee 29',blocks:[[4,19.9]]},
  'osm:way/26902767':{name:'Toompuiestee 30',blocks:[[3,18.5]]},
  'osm:way/26886699':{name:'Toompuiestee 33 ja 31',blocks:[[4,18.8],[5,16.7]]},
  'osm:way/26886752':{name:'Toompuiestee 33a',blocks:[[7,24.6],[1,6]]},
  'osm:way/26902587':{name:'Toompuiestee 37/1',blocks:[[7,21.8]]}
}

test('B1458: Toompuiestee 24–37/1 are street houses with their storeys, heights and doors',()=>{
  const list=parse(json)
  for(const [id,want] of Object.entries(houses)){
    const e=list.find(e=>e.id===id)
    assert.ok(e?.house,id);assert.equal(e.name,want.name)
    assert.equal(e.house.blocks.length,want.blocks.length,id)
    e.house.blocks.forEach((b,k)=>{
      const [floors,top]=want.blocks[k],roof=b.h+(b.hip?b.hip.top:0)
      assert.equal(b.floors,floors,id+' block '+k)
      assert.ok(b.storey>=2.8&&b.storey<=(b.floors>1?4.5:6.5)&&b.ground>=2.8&&b.ground<=(b.floors>1?5.5:6.5),id+' storey '+b.storey) // a one-storey hall is taller
      assert.ok(Math.abs(roof-top)<1,id+' block '+k+' roof '+roof+' not '+top)
      // A hipped roof reaches its full rise; every block stands inside the house's outline.
      if(b.roof==='hipped')assert.ok(b.hip&&Math.abs(b.hip.top-b.rise)<.05,id+' hip')
      assert.ok(within(e.outline,...mid(b.line))||e.outline.some(p=>within(b.line,...p)),id+' block '+k+' outside')
    })
    // Doors stand on a wall, facing out of their block.
    for(const d of e.house.doors){
      const b=e.house.blocks[d.block]
      assert.ok(d.e<1.5,id+' door off its wall')
      assert.ok(!within(b.line,d.x+d.nx,d.z+d.nz)&&within(b.line,d.x-d.nx,d.z-d.nz),id+' door faces in')
    }
  }
  // Toompuiestee 33 keeps its three staircase doors (OSM entrance nodes) and the gate to the yard.
  const k33=list.find(e=>e.id==='osm:way/26886699')
  assert.equal(k33.house.doors.filter(d=>!d.gate).length,3);assert.equal(k33.house.doors.filter(d=>d.gate).length,1)
})

test('B1458: the houses take the generic blocks on their own lots only; the office, the run arch and the loco stay',async()=>{
  const list=parse(json).filter(e=>e.house)
  for(const [i,j] of [[0,0],[0,1]]){
    const tile=await data('tile',i,j),gone=tile.blocks.filter(b=>replaces(list,b.line))
    // Each generic block that goes stands inside one of the new houses.
    for(const b of gone)assert.ok(list.some(e=>within(e.outline,...mid(b.line))),i+','+j)
    assert.ok(gone.length>=3,i+','+j+' replaced '+gone.length)
    // Toompuiestee 35 (the office, hand-built) and its plaza are untouched.
    for(const b of tile.blocks.filter(b=>within(b.line,0,0)||within(b.line,-3.24,-.74)))assert.ok(!replaces(list,b.line))
  }
  // The neighbours: 24a, 30/1, 31a, 33b, the Sügise and Tehnika houses, Toompuiestee 35 and the station stay.
  for(const [x,z] of [[51,268],[-9.7,159.5],[-103,185],[-121,183],[-126,227],[-131.4,247.9],[-138.7,234.5],[-144,204.3],[0,0],[13,10],[176,-172],[-6.5,38]])
    assert.ok(!replaces(list,sq(x,z,2)),x+','+z)
  // Game places nearby keep their ground: the run arch, the locomotive, the office door.
  for(const p of [start,loco,{x:-3.24,z:-.74}])assert.ok(!list.some(e=>within(e.outline,p.x,p.z)),p.x+','+p.z)
})

test('B1458: a hipped roof moves in to a ridge, drops a notch, and a broken plan is refused',()=>{
  // A 10 x 30 m house: the roof stops at the 5 m half width, one ridge.
  const box=[[0,0],[30,0],[30,10],[0,10],[0,0]],h=hipped(box,6)
  assert.ok(h.d>4.6&&h.d<5,String(h.d));assert.ok(Math.abs(h.top-h.d*h.k)<1e-9)
  // A small notch in a long wall does not stop it.
  const notched=[[0,0],[14,0],[14,1.5],[16,1.5],[16,0],[30,0],[30,10],[0,10],[0,0]]
  assert.ok(hipped(notched,3).d>3.4)
  assert.equal(inset(box,6),null)
  assert.equal(inset(box,1).length,5)
  const e=(house,more)=>entry('ehr:1',{h:12,outline:sq(0,0,10),house,...more})
  assert.throws(()=>e({floors:0}),/floors/)
  assert.throws(()=>e({floors:2,material:'marble'}),/material/)
  assert.throws(()=>e({floors:1}),/storey/)
  assert.throws(()=>e({floors:3,window:[4,1],bay:3}),/wider/)
  assert.throws(()=>e({floors:3,doors:[{at:[40,0]}]}),/not by a wall/)
  assert.throws(()=>e({floors:3,wall:'grey'}),/colour/)
  const ok=e({floors:4,plinth:.5,ground:3.4,roof:'hipped',rise:3,walls:[{at:[10.5,0],material:'glass'}],doors:[{at:[0,10.4],canopy:true}]})
  const [b]=ok.house.blocks
  assert.ok(Math.abs(b.storey-(12-.5-3.4)/3)<1e-9);assert.equal(b.walls.size,1)
  assert.equal(ok.house.doors[0].nz,1)
})

test('B1779: Marsi 6 is a white two-storey house with a tall arched middle; the Tondi barracks are brick, two storeys, no shops',()=>{
  const list=parse(json),marsi=list.find(e=>e.id==='osm:way/26888599')
  const [body,middle]=marsi.house.blocks
  assert.equal(body.floors,2);assert.equal(middle.floors,2)
  assert.ok(middle.arch&&middle.h>body.h&&!body.arch&&body.eyes)
  assert.equal(marsi.house.gables.length,2);assert.equal(marsi.house.doors.length,2)
  // The doors and the gables are on the middle's long sides, one on each.
  for(const k of ['gables','doors']){const [a,b]=marsi.house[k];assert.ok(a.block===1&&b.block===1&&a.nx*b.nx+a.nz*b.nz<-.99,k)}
  for(const id of ['26888859','116396680','26888575','116396684']){
    const e=list.find(e=>e.id==='osm:way/'+id)
    for(const b of e.house.blocks){assert.equal(b.material,'brick',id);assert.equal(b.floors,2,id);assert.ok(!b.shop,id)}
  }
})

test('B1779: a bent house takes the place of the blocks whose middle lies in its yard, not of the houses beside it',()=>{
  const list=parse(json),e=list.find(e=>e.id==='osm:way/26888859')
  // Its LoD2 part: the eastern wing and the one behind it, an L.
  const wing=[[-575.2,3533.6],[-649.5,3593.9],[-652.2,3598.7],[-623.4,3634.1],[-637.9,3645.9],[-673.2,3601.2],[-660.6,3590.9],[-669.2,3580.3],[-588.6,3517],[-575.2,3533.6]]
  assert.ok(!within(e.outline,...mid(wing)),'its middle is in the yard')
  assert.ok(replaces([e],wing))
  const [x,z]=mid(wing)
  assert.ok(!replaces([e],sq(x+25,z+15,6)))
})

test('B1779: gable tops and piers',()=>{
  assert.deepEqual(gableTop('pitch',10,2),[[-5,0],[0,2],[5,0]])
  const arc=gableTop('arc',10,2)
  assert.deepEqual([arc[0],arc[4],arc.at(-1)],[[-5,0],[0,2],[5,0]])
  assert.deepEqual(piers(1,11,5,2),[1,5,9,11]);assert.deepEqual(piers(1,11,5,0),[]);assert.deepEqual(piers(1,11,0,1),[])
})
