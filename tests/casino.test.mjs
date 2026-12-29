// B2084: the casino's rooms: the plan, the ways, the people's hours, the list for the games, what the rooms weigh.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}},configurable:true});globalThis.location??={search:''}
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>/^create.*Gradient$/.test(String(k))?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):()=>{},set:()=>true}),width:0,height:0})}
const {L,low,high,house,floorAt,lidOver,onDeck,onStairs,stairs,zoneOf,spawn,machines}=await import('../public/plugins/kasiino/plan.js')
const {places,placeOf,reach,games,addGame}=await import('../public/plugins/kasiino/places.js')
const {way,route,routes,guests,whereIs,walkable,staff,sets,setNow,nextSet,cast,onStage,SET,MOST,FEW,spots}=await import('../public/plugins/kasiino/folk-rules.js')
const {drinks,shop,soon,roles,said}=await import('../public/plugins/kasiino/lines.js')
const {inside}=await import('../public/shapes.js')
const {foodOf}=await import('../public/foods.js')
const front=await import('../public/plugins/kasiino/front-rules.js')

test('the list of places is whole: numbers, ids, seats, a dealer at every table, a camera that sees the cloth',()=>{
  const n=k=>places.filter(p=>p.kind===k).length
  assert.deepEqual(['rulett','blackjack','pokker','automaat','onneratas'].map(n),[2,4,3,28,1])
  assert.equal(new Set(places.map(p=>p.id)).size,places.length)
  for(const p of places){
    assert.ok(p.seats.length&&p.name&&soon[p.kind]||said[p.kind],p.id)
    assert.equal(placeOf(p.id),p)
    const table=['rulett','blackjack','pokker'].includes(p.kind);assert.equal(!!p.dealer,table,p.id);assert.equal(!!p.chips,table,p.id)
    const {from,to}=p.camera;assert.ok((from[1]>p.y||p.kind==='onneratas')&&Math.hypot(from[0]-to[0],from[2]-to[2])>.5&&Math.hypot(to[0]-p.x,to[2]-p.z)<.6,p.id)
    if(table)for(const q of [p.chips,p.bets])assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<1.2,p.id+' on the cloth')
    // Whoever sits there looks at the place.
    for(const s of p.seats){const d=Math.hypot(p.x-s.x,p.z-s.z);assert.ok((-Math.sin(s.a)*(p.x-s.x)-Math.cos(s.a)*(p.z-s.z))/d>.3,p.id+' looks at it')}
  }
})
test('no two seats, dealers or tables stand in each other',()=>{
  const seats=places.flatMap(p=>p.seats.map(s=>({...s,id:p.id})))
  for(let i=0;i<seats.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(seats[i].x-seats[j].x,seats[i].z-seats[j].z)>.6,seats[i].id+' and '+seats[j].id)
  const tables=places.filter(p=>p.dealer);for(const a of tables)for(const b of tables)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>4,a.id+' '+b.id)
})
test('one walks to every seat of every place, the bar, the stage, the doors, and back out',()=>{
  const from={x:spawn.x,z:spawn.z};assert.ok(walkable(from.x,from.z,false))
  for(const p of places)for(const s of [p.seats[0],p.seats.at(-1)]){const w=way(from,s,false,.33);assert.ok(w,p.id);const e=w.at(-2);assert.ok(walkable(s.x,s.z,false)||Math.hypot(e.x-s.x,e.z-s.z)<1.3,p.id+' '+Math.hypot(e.x-s.x,e.z-s.z))}
  for(const [x,z] of [[0,4.9],[0,-7.6],[L.staff.x,-9.4],[L.lift.x+2,L.lift.z],[-14,-20],[0,26.4]])assert.ok(way(from,{x,z},false,.33),x+','+z)
})
test('up by the stairs on both sides, along both galleries, to the ropes and the lift; not through them',()=>{
  for(const s of [-1,1]){
    let y=0;for(let u=stairs.x0-.4;u<stairs.x1+.6;u+=.05){const h=floorAt(s*u,-9.2,y);assert.ok(h-y<.32&&h-y>=-.001,'step at '+u);y=h}
    assert.equal(y,L.deck)
    assert.ok(route({x:0,z:12,up:false},{x:s*13,z:13.8,up:true},.36),'gallery '+s)
    assert.ok(route({x:0,z:12,up:false},{x:s*13.9,z:-12.9,up:true},.36),'ropes '+s)
    assert.ok(!walkable(s*13.9,-14.4,true),'behind the rope '+s);assert.ok(!walkable(s*(L.rail-.5),3,true),'over the rail '+s)
  }
  assert.ok(route({x:0,z:12,up:false},{x:L.lift.x+2,z:L.lift.z,up:true},.36))
  assert.equal(floorAt(0,0,0),0);assert.equal(floorAt(-13,3,0),0);assert.equal(floorAt(-13,3,L.deck),L.deck)
  assert.ok(onStairs(8,-9)&&!onStairs(8,-7)&&onDeck(13,0)&&!onDeck(0,0))
  assert.equal(lidOver(13,0,0),L.under);assert.equal(lidOver(13,0,L.deck),L.H);assert.equal(zoneOf(0,20),'fuajee');assert.equal(zoneOf(-14,-14,0),'pokker');assert.equal(zoneOf(-14,-14,L.deck),'saal')
})
test('tables, bar, columns, walls and railings are solid',()=>{
  const hit=(list,x,z,y=0)=>list.some(b=>b.h>y+.32&&inside(b,x,z,.1))
  for(const p of places)assert.ok(hit(low,p.x,p.z),p.id)
  for(const [x,z] of [[0,0],[L.edge,2.3],[-L.edge,2.3],[16.2,0],[-16.2,0],[0,-10],[8.2,20],[0,27.5],[L.staff.x,L.back-.2]])assert.ok(hit(low,x,z),x+','+z)
  for(const [x,z] of [[L.rail,0],[-L.rail,0],[16.2,0],[L.edge,2.3]])assert.ok(hit(high,x,z,L.deck),'up '+x+','+z)
})
test('guests: a round each, nobody sits on another, everybody at the same place for the same second',()=>{
  for(const _ of routes(MOST));assert.ok(FEW<MOST&&MOST+staff.length<=52)
  const all=new Set();for(const g of guests)for(const s of g.stays){const k=s.x.toFixed(2)+','+s.z.toFixed(2)+s.up;assert.ok(!all.has(k),k);all.add(k)}
  const a={},b={};for(const g of guests){assert.ok(g.round>60&&g.legs.every(l=>l.l>0));whereIs(g,12345.6,a);whereIs(g,12345.6,b);for(const k of ['x','y','z','how'])assert.equal(a[k],b[k])
    let was=null;for(let t=0;t<g.round;t+=.5){whereIs(g,t,a);if(was)assert.ok(Math.hypot(a.x-was.x,a.z-was.z)<1.3,'no jump '+g.i);was={x:a.x,z:a.z}}}
  // The hall is never empty: at any time some play and some are at the bar or rest.
  for(let t=0;t<4000;t+=317){const how=guests.map(g=>whereIs(g,t,{}).how);assert.ok(how.filter(h=>h==='sit'||h==='play').length>8,'players at '+t)}
  assert.ok(Object.values(spots).every(l=>l.length))
})
test('the stage has its hours, and both performers walk on and off',()=>{
  assert.equal(setNow(sets[2].at+10).name,sets[2].name);assert.equal(setNow(sets[3].at+SET-1)?.name,sets[3].name);assert.equal(setNow(11*60),null);assert.equal(nextSet(11*60).at,sets[0].at);assert.equal(nextSet(23.9*60).at,sets[0].at)
  for(const c of cast){const o={};assert.ok(onStage(c,40,o)&&o.how===c.how);assert.ok(onStage(c,.2,o)&&o.how==='walk');assert.equal(onStage(c,SET+1,o),false)}
})
test('the drinks are made up, have no alcohol and can be drunk; every role has words',()=>{
  assert.ok(drinks.length>=4);for(const d of drinks){const f=foodOf('kasiino:'+d.id);assert.ok(f?.drink&&d.price>0,d.id)}
  assert.equal(shop.id,'kasiino');for(const s of staff)assert.ok(roles[s.role]&&said[s.role].length,s.role)
})
test('a game adds itself to a kind; until then the tables only say that they open soon',()=>{
  assert.equal(games.size,0);const s=places[0].seats[2],q=reach(s.x,s.z);assert.equal(q.place.id,'rulett-1');assert.equal(q.seat,2);assert.equal(reach(0,12.5),null)
  const g={label:'x',start(){}};addGame('rulett',g);assert.equal(games.get('rulett'),g);games.delete('rulett')
})
test('the lift is the shared one, with a level for each floor',async()=>{
  const {lifts}=await import('../public/lift-rules.js');assert.deepEqual(lifts.kasiino.floors.map(f=>f.y),[0,L.deck]);assert.equal(house.levels.length,2)
})
test('the rooms keep to their budget and are made in short steps',async()=>{
  const {rooms}=await import('../public/plugins/kasiino/room.js')
  for(const [phone,most] of [[false,600e3],[true,200e3]]){
    const A=rooms({phone});let steps=0;while(!A.steps.next().done)steps++
    const hall=Object.entries(A.stats.parts).filter(([k])=>k.startsWith('saal')||k.startsWith('fuajee')).reduce((s,[,n])=>s+n,0),folk=(staff.filter(s=>s.role!=='pokker').length+cast.length+(phone?FEW:MOST))*2400 // the poker room is shut off
    assert.ok(hall+A.stats.mirror+folk<most,phone+' '+(hall+A.stats.mirror+folk));assert.ok(steps>1000,'steps '+steps);assert.equal(!!A.stats.mirror,!phone)
    let meshes=0;A.root.traverse(o=>{if(o.isMesh)meshes++});assert.ok(meshes<40,'meshes '+meshes);A.free()
  }
})
test('outside: the door is in the house\'s wall, and the night club of the map data is gone from there',()=>{
  const {faces,entrance,marker,oldPlace,spot}=front;assert.ok(faces.includes(entrance)&&entrance.w>7)
  assert.ok(Math.hypot(marker.x-entrance.x,marker.z-entrance.z)>2);const q=spot(entrance,0,1);assert.ok(q.z<entrance.z)
  const list=JSON.parse(gunzipSync(readFileSync(new URL('../server/places.json.gz',import.meta.url))));assert.ok(list.some(p=>p.id===oldPlace))
  assert.match(readFileSync(new URL('../server/geo.mjs',import.meta.url),'utf8'),/real\.id===casinoPlace/)
})
