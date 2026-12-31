import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {spot,along,frame,owns} from '../public/venues.js'
import {rim} from '../public/minimap.js'
import {local,inside,distance} from '../public/city.js'
import {data} from '../server/geo.mjs'
import {covers} from '../public/fuel.js'
import {covered} from '../public/balta.js'
import {inBay} from '../public/sea.js'

const ids=readdirSync(new URL('../public/plugins',import.meta.url))
const games=await Promise.all(ids.map(async id=>({id,...await import('../public/plugins/'+id+'/index.js')})))
// A door marker (Korter) opens inside the office; the rest stand out in the city.
const outdoor=games.filter(g=>!g.manifest.door)

test('office frame and turned frames convert both ways',()=>{
  for(const [x,z] of [[0,0],[1021,125],[-305,-169],[186,-1476]]){
    const p=spot(along(x,z));assert.ok(Math.hypot(p.x-x,p.z-z)<.01)
    const q=local(...along(x,z));assert.ok(Math.hypot(q.x-x,q.z-z)<.01)
  }
  const f=frame(100,-50,1.2),w=f.world(3,-4),back=f.local(w.x,w.z)
  assert.ok(Math.abs(back.x-3)+Math.abs(back.z+4)<1e-9)
  // A group turned by a = π/2 puts its +z axis along world +x.
  const e=frame(0,0,Math.PI/2).world(0,1);assert.ok(Math.abs(e.x-1)+Math.abs(e.z)<1e-9)
  assert.ok(owns(0,-600,140,-576)&&!owns(0,-600,140,-449))
})
test('the big map pulls far venues onto its rim',()=>{
  const out={}
  assert.deepEqual(rim(10,-20,100,50,out),{x:10,y:-20,inside:true})
  rim(400,100,100,50,out);assert.equal(out.inside,false);assert.equal(out.x,100);assert.equal(out.y,25)
  rim(0,-300,100,50,out);assert.equal(out.y,-50);assert.equal(out.x,0)
})
// B2064: behind a shop door in a house wall the mark stands on the pavement at that door. B2088: such a door may be nearer to another place.
const atDoor=new Set(['maakler','kohvik','nurk','kasiino','velg'])
test('venues are spread over the play area with names and icons',()=>{
  for(const g of games)assert.ok(g.manifest.icon,g.id)
  // Venues in other rail cities (manifest.city) stand far from the office on purpose.
  const at=outdoor.filter(g=>!g.manifest.city).map(g=>({...spot(g.manifest.at),g}))
  for(const a of at){
    const d=Math.hypot(a.x,a.z)
    assert.ok(d>150&&d<(['duel','laulupidu'].includes(a.g.id)?4500:2500),a.g.id+' '+d)
    for(const b of at)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>(atDoor.has(a.g.id)||atDoor.has(b.g.id)?30:100),a.g.id+' near '+b.g.id)
  }
})
test('every marker stands on open ground: off roads, buildings, forecourts, stops, tracks and the sea',async()=>{
  for(const g of outdoor){
    const {x,z}=spot(g.manifest.at),t=await data('tile',Math.round(x/300),Math.round(z/300))
    t.x=Math.round(x/300)*300;t.z=Math.round(z/300)*300
    assert.ok(!inBay(t,x,z),g.id+' in the sea')
    assert.ok(!covered(x,z,2),g.id+' in Balti jaam')
    for(const f of t.fuel||[])assert.ok(!covers(f,x,z)&&Math.hypot(f[0]-x,f[1]-z)>20,g.id+' at a petrol station')
    for(const s of t.stops||[])assert.ok(Math.hypot(s[0]-x,s[1]-z)>12,g.id+' at stop '+s[2])
    for(const l of t.trams||[])assert.ok(distance(l,x,z)>6,g.id+' on a tram track')
    for(const l of t.rails||[])assert.ok(distance(l,x,z)>6,g.id+' on a railway')
    for(const b of t.blocks||[])assert.ok(!inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},x,z,atDoor.has(g.id)?.9:2),g.id+' in a building')
    for(const w of t.ways)if(w.width>=4)assert.ok(distance(w.line,x,z)>w.width/2+(atDoor.has(g.id)?1:3.5),g.id+' on '+(w.name||'a road'))
    // B924: the bundled data has no island roads, so the Prangli house stands on open ground.
    // B898: nor roads in the country tiles round the Ida-Virumaa sites; the works bus reaches those (bus).
    if(!g.manifest.island&&!g.manifest.bus)assert.ok(t.ways.some(w=>distance(w.line,x,z)<w.width/2+10),g.id+' is far from any street or path')
  }
})
test('Viis miinust sits on the Vana-Kalamaja court with its hoop inside',()=>{
  const {court,manifest}=games.find(g=>g.id==='horse')
  // OSM way 26904027 corners, projected.
  const line=[[156.85,-582.82],[127.25,-588.41],[123.77,-570.28],[153.56,-564.25],[156.85,-582.82]]
  const box={line,minX:123,maxX:157,minZ:-589,maxZ:-564}
  const door=spot(manifest.at),hoop=court.world(0,-6),far=court.world(0,20.8)
  for(const p of [hoop,far])assert.ok(inside(box,p.x,p.z,0))
  // The marker waits at the side fence gap, two metres off the court edge.
  assert.ok(!inside(box,door.x,door.z,0)&&inside(box,door.x,door.z,2.5))
  const there=court.local(door.x,door.z);assert.ok(Math.abs(there.x+11.2)+Math.abs(there.z-7.4)<.02)
})
