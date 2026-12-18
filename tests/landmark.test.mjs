import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse,entry,replaces,covers,bays,spots,near,distance} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {keep} from '../public/parody-names.js'
import {data,landmarks} from '../server/geo.mjs'

const json=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
const mini=more=>({h:10,outline:sq(0,0,20),...more})

test('B1414: landmarks.json parses, Kristiine keskus first, every wall feature outside on its wall',()=>{
  const list=parse(json)
  assert.equal(list.length,landmarks.length)
  const k=list.find(e=>e.id==='osm:way/26866303')
  assert.equal(k.name,'Kristiine keskus');assert.equal(k.ehr,'101019759')
  assert.ok(k.h>=11&&k.h<=13&&k.parts.every(p=>p.h>k.h&&p.h<17))
  assert.ok(Math.abs(k.middle[0]+561)<15&&Math.abs(k.middle[1]-1326)<15)
  assert.equal(k.entrances.filter(d=>d.main).length,2)
  for(const e of list)for(const f of [...e.entrances,...e.signs,...e.docks]){
    assert.ok(!within(e.outline,f.x+f.nx,f.z+f.nz)&&within(e.outline,f.x-f.nx,f.z-f.nz),e.id+' '+(f.text||f.sign||'dock'))
    assert.ok(Math.abs(Math.hypot(f.nx,f.nz)-1)<1e-9)
  }
  // The building keeps its own name (parody-names keep list); the shops inside have made-up names only.
  assert.ok(keep.includes('Kristiine keskus'))
  assert.ok(k.signs.every(s=>s.text==='KRISTIINE KESKUS'||!/kristiine|apollo|prisma|rimi|selver|jysk|coop|olympic/i.test(s.text)))
  // The debug list: one row per entry, looking at the building from outside it.
  const [[label,x,z,a]]=spots([k])
  assert.match(label,/^Kristiine keskus/)
  assert.ok(!within(k.outline,x,z)&&distance(k.outline,x,z)>20)
  const ax=x-Math.sin(a)*40,az=z-Math.cos(a)*40
  assert.ok(Math.hypot(ax-k.entrances[0].x,az-k.entrances[0].z)<Math.hypot(x-k.entrances[0].x,z-k.entrances[0].z))
})
test('B1414: a broken entry is refused with its id',()=>{
  assert.throws(()=>entry('kristiine',mini()),/osm:way/)
  assert.throws(()=>entry('osm:way/1',mini({wall:'grey'})),/colour/)
  assert.throws(()=>entry('osm:way/1',mini({parts:[{h:8,line:sq(0,0,5)}]})),/rise above/)
  assert.throws(()=>entry('osm:way/1',mini({signs:[{at:[200,0],text:'X'}]})),/not by a wall/)
  assert.throws(()=>entry('ehr:1',mini({facades:[{at:[20,0],glass:2}]})),/share/)
  assert.throws(()=>entry('ehr:1',mini({outline:[[0,0],[1,1]]})),/no ring/)
  // An open ring is closed; a sign is no wider than its wall.
  const e=entry('ehr:1',mini({outline:sq(0,0,20).slice(0,4),signs:[{at:[0,21],text:'PIKK PIKK PIKK PIKK NIMI',size:3}]}))
  assert.deepEqual(e.outline.at(-1),e.outline[0])
  assert.ok(e.signs[0].w<=39&&e.signs[0].nz===1)
  assert.deepEqual(parse({_about:'x'}),[])
})
test('B1414: Kristiine keskus replaces the generic box on its lot, its neighbours stand',async()=>{
  const list=parse(json),tile=await data('tile',-2,4)
  // The tile carries the entry, and so do the tiles its car park and walls reach into; a far one does not.
  assert.ok(tile.landmarks['osm:way/26866303'])
  for(const [i,j] of [[-2,5],[-1,4],[-1,5]])assert.ok((await data('tile',i,j)).landmarks?.['osm:way/26866303'],i+','+j)
  assert.equal(near(json,list,3000,-3000),null)
  // The archived OSM block (19 m, apartment windows) gives way; Endla 43 next door stays.
  const mall=tile.blocks.filter(b=>replaces(list,b.line))
  assert.equal(mall.length,1);assert.equal(mall[0].h,19)
  const endla43=tile.blocks.find(b=>b.line.some(([x,z])=>Math.abs(x+560)<25&&Math.abs(z-1225)<12)&&b.h<10)
  assert.ok(endla43&&!replaces(list,endla43.line))
  // LoD2 steps (B1413) whose middles are inside go too, wherever they start.
  for(const [x,z] of [[-576,1307],[-643,1270],[-494,1364]])assert.ok(replaces(list,sq(x,z,8)))
  // Its ground: no trees or stand-in houses on the footprint and the car park, the street outside is free.
  assert.ok(covers(list,-561,1326)&&covers(list,-470,1460))
  assert.ok(!covers(list,-600,1180))
})
test('B1414: cars stand in the bays beside the aisles, inside the lot, the same each time',()=>{
  const k=parse(json)[0]
  for(const lot of k.parking){
    const cars=bays(lot,7)
    assert.ok(cars.length>20)
    assert.deepEqual(cars,bays(lot,7))
    for(const c of cars){
      assert.ok(within(lot.line,c.x,c.z))
      assert.ok(lot.aisles.every(a=>distance(a,c.x,c.z)>=4.6))
      assert.ok(cars.every(o=>o===c||Math.hypot(o.x-c.x,o.z-c.z)>=2.5))
    }
  }
})
