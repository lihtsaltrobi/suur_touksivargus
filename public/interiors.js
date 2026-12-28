// B1529: the places of the map (places.js) open like the houses of a big open-world game: the room stands inside its
// own house in the city and one walks in through the door, with no loading, fade or move to a separate room. The
// player stays in the city (p.room 'city'), so those outside see them go in and can follow. Rooms are built only
// for the nearest doors (interior-rules.js budget) and released again further off, so far away nothing is spent.
//
// Not every place can: the room must fit in the houses behind the door (and under their roofs) on level enough
// ground, its door must be its own (not shared by several places) and the concert club keeps its old room. Those,
// and every place whose room is not built yet, keep E at the door (prompts.js).
import {group,box,orb,dispose,batch} from './art.js'
import {solid,inside,distance} from './city.js'
import {furnishing,extras} from './places.js'
import {begin} from './build-steps.js'
import {sharer} from './picture-share.js'
import {menuFor,atCounter,label} from './eatery.js'
import {clubId} from './concerts.js'
import {frameOf,zone,depth,floorOf,fits,level,plan,cutOf,overlaps,front,samples,budget,room,door as gap,facade,hurried} from './interior-rules.js'
import {setCuts} from './lit-windows.js'
import {sizes,typeOf} from './shop-room-rules.js'
import {doorways} from './occlusion.js'
import {cover as hideParts} from './door-parts.js' // B1160
import {G,onUi,onFrame,onPrompt,testApi,p,w,net,town,outside,witness,cover,seldom} from './game.js'

const live=new Map() // door (places.js entrances) -> the built room
// B1442: the built rooms, for the shops' tills (shop-rooms.js).
export const rooms=()=>[...live.values()]
let built=0,released=0

// Whether this door may get a room inside its house: one place of its own behind a real door.
const eligible=d=>!d.info&&d.places.length===1&&d.places[0].id!==clubId
// The houses that stand where the room would, and whether it fits there: once a door, kept on it (a rebuilt tile
// makes new doors, measured again). B1442: a shop tries its sizes from the largest down (shop-room-rules.js).
const shopOf=d=>!!typeOf(d.places[0])
// The ground another door's room takes: its own when measured, else the smallest a shop could take, else the plain room.
const sizesOf=d=>typeOf(d.places[0])?.sizes||sizes
const claim=o=>o.seam?.ok?o.seam.f:shopOf(o)?o.seam?null:frameOf(o,sizesOf(o).at(-1)):frameOf(o)
function measure(d){
  // A shop takes the largest size within one house first (no party wall of the city's showing inside), then the
  // largest across houses that stand together.
  let wide=null
  for(const size of shopOf(d)?sizesOf(d):[null]){
    const r=measureAt(d,size)
    if(r.ok&&(!size||r.houses.size===1))return r
    if(r.ok)wide??=r
  }
  return wide||{ok:false}
}
function measureAt(d,size){
  const f=frameOf(d,size||undefined),street=town.height(d.x,d.z),near=[]
  // Another place's room on the same ground: both keep their separate rooms (a shop's measured room keeps its ground).
  for(const t of town.tiles.values())for(const o of t.doors||[]){
    if(o===d||!eligible(o)||Math.hypot(o.x-d.x,o.z-d.z)>=45)continue
    const g=size||shopOf(o)?claim(o):frameOf(o)
    if(g&&overlaps(f,g))return {ok:false}
  }
  // B1442: the mall's gallery stands behind the landmark's own door (place.fixed): every solid of the landmark under it
  // (the walls, the raised parts and the glass porch the door is in) gives way inside, no fitting asked.
  if(typeOf(d.places[0])?.fixed)return fixed(d,f,street,size)
  const reach=Math.max(12,Math.hypot(f.r.half,f.r.back)+2)
  for(const t of town.tiles.values())for(const b of t.solids)
    if(b.line&&!b.base&&b.maxX>f.x-reach&&b.minX<f.x+reach&&b.maxZ>f.z-reach&&b.minZ<f.z+reach)near.push(b)
  const r=fits(f,near.map(b=>({line:b.line,holes:b.holes,top:b.h-street})))
  const houses=r.houses.map(i=>near[i])
  // A passage under a house (B1468) stays open ground; a room there would close it.
  if(!r.ok||houses.some(b=>b.gaps?.some(q=>!q.street||samples(f,1.5).some(s=>distance(q.line,s.x,s.z)<q.half+.5))))return {ok:false}
  const y0=level(f,(x,z)=>town.height(x,z),street)
  const h=y0==null?0:Math.min(r.h,+(r.h-(y0-street)).toFixed(2))
  return h>=room.low?{ok:true,f,y0,h,street,houses:new Set(houses),size}:{ok:false}
}
function fixed(d,f,street,size){
  const points=samples(f,1.5),houses=new Set()
  let hi=-Infinity
  for(const q of points)hi=Math.max(hi,town.height(q.x,q.z))
  for(const t of town.tiles.values())for(const b of t.solids)if(points.some(q=>inside(b,q.x,q.z,0)))houses.add(b)
  const y0=+(Math.max(hi,street)+.03).toFixed(3)
  return y0-street>.6?{ok:false}:{ok:true,f,y0,h:room.tall,street,houses,size}
}
// The shut door's parts drawn with the tile (places.js entrances) go while the open one stands (B1160: door-parts.js).
const shut=(d,away)=>hideParts(d,'room',away)
// B1731: built over several frames, hidden and not among the live rooms until it is complete. One begun is always
// finished: if its door went or was rebuilt meanwhile, the next check lets the room go or moves it over (adopt).
// seam: handed over when it is begun. Its first step may come pictures later, and a new tile takes the door's own away.
let making=null
function* build(d,seam){
  const {f,y0,h,size}=seam,place=d.places[0],menu=menuFor(place)
  const g=group(outside,f.x,y0,f.z,f.a)
  g.name='interior:'+place.id;g.visible=false
  let rec
  // The room's world for furnish() and the extras: its own root, walls that block in the city, the player in the
  // room's frame, prompts only while inside.
  const me={get x(){return f.local(p.x,p.z).x},get z(){return f.local(p.x,p.z).z},get y(){return p.y-y0},
    get a(){return p.a-f.a},get room(){return p.room},get name(){return p.name},get profile(){return p.profile}}
  const v=Object.assign(Object.create(w),{root:g,solids:[],p:me,dims:size,later:[],
    wall(x,z,width,d,top,c){if(c!==null)box(g,c,x,top/2,z,width,top,d);const q=f.world(x,z);this.solids.push(solid(q.x,q.z,width,d,y0+top,f.a))},
    prompt(key,text,fn){if(G.indoor===rec&&rec.where==='room')w.prompt(key,text,fn)}})
  yield* furnishing(v,place,menu,{open:true,h,size})
  yield
  // The open door: a frame standing a hand out of the facade, the step in and the leaf on its hinge, opening inwards.
  // It stays drawn while the room behind is built; the room itself is drawn only while its door is open or the player
  // is in it (a shut door shows nothing of it, so it costs nothing to draw from the street).
  const entry=group(outside,f.x,y0,f.z,f.a);entry.visible=false
  const frame=group(entry),teal=0x125967
  for(const s of [-1,1])box(frame,teal,s*.88,1.27,facade-.15,.16,2.54,.5)
  box(frame,teal,0,2.58,facade-.15,1.92,.16,.5)
  box(frame,0x9a9184,0,-.1,facade+.25,1.9,.2,.5)
  batch(frame)
  const hinge=group(entry,gap.half,0,room.front-.2)
  box(hinge,0x56cabb,-.8,1.25,0,1.6,2.5,.06);box(hinge,0x173b4d,-.8,1.75,0,1.06,.98,.075);orb(hinge,0xffd57a,-1.37,.95,-.06,.15,.15,.15)
  // The front wall beside the opening and the jambs that hold the player to it until clear of the facade.
  v.solids.push(...front(f,y0,h))
  const more=[]
  for(const x of extras){const m=x(v,place);if(m){more.push(m);yield}}
  // The people the extras left for later, one a frame.
  for(const make of v.later){make();yield}
  // Under its house's roof the room casts no shadow worth drawing. receiveShadow stays as it is: the meshes share their
  // materials with the city, and a different value there would switch those materials' programs every frame.
  for(const o of [g,entry])o.traverse(o=>{if(o.isMesh)o.castShadow=false})
  entry.visible=true
  outside.add(g) // B1837: joins anew now that it is complete, so its programs are made before the door opens (unseen.js)
  const at=f.world(0,facade+.6)
  rec={door:d,place,f,y0,h,size,g,entry,v,hinge,open:0,more,menu,where:'',lit:0,text:'',at,
    seam,houses:seam.houses,solids:v.solids,cut:cutOf(f,Math.min(y0,seam.street)-1,Math.max(y0,seam.street)+gap.top),
    floor:(x,z)=>floorOf(f,y0,x,z,(u,q)=>town.height(u,q))}
  shut(d,true);d.live=true;built++
  live.set(d,rec);changed()
}
function release(d){
  const rec=live.get(d)
  if(!rec)return
  if(G.indoor===rec)G.indoor=null
  rec.more.forEach(m=>m.exit?.());rec.more=[]
  dispose(rec.g);dispose(rec.entry);shut(d,false);d.live=false;released++
  live.delete(d);changed()
}
function adopt(old,d){
  const rec=live.get(old),seam=d&&(d.seam??=measure(d))
  if(!seam?.ok||Math.abs(seam.y0-rec.y0)>.01||seam.h<rec.h||seam.size!==rec.size&&seam.size?.half+','+seam.size?.back!==rec.size?.half+','+rec.size?.back){release(old);return}
  live.delete(old);old.live=false
  rec.door=d;rec.seam=seam;rec.houses=seam.houses;d.live=true;shut(d,true)
  live.set(d,rec)
}
function changed(){
  const list=[...live.values()]
  setCuts(list.map(r=>r.cut))
  doorways.length=0;for(const r of list)doorways.push({x:r.cut.x,z:r.cut.z})
}
// B1982: passing by faster than 8 m/s nobody goes in at a door: rooms are measured and made once one slows down. A
// drive down a street with a shop at every door made one after another, people and all, and let it go again.
// By the way gone since the last check, so it holds for whoever sits in a tram, a bus or a taxi too.
const hurry=hurried()
// A few times a second: measure the doors close by, then build the nearest rooms and release those left behind.
onUi(101,()=>{
  if(w.game)return
  const past=hurry(p.x,p.z,performance.now())
  if(past&&!live.size)return
  const doors=[],seen=new Set()
  let next=null,best=budget.scan
  for(const t of town.tiles.values())for(const d of t.doors||[]){
    if(!eligible(d)||Math.abs(d.x-p.x)>budget.scan||Math.abs(d.z-p.z)>budget.scan)continue
    seen.add(d)
    const far=Math.hypot(d.x-p.x,d.z-p.z)
    if(!d.seam&&far<best){best=far;next=d}
    doors.push({id:d,x:d.x,z:d.z,door:d})
  }
  // One new door a check, the nearest: measuring is the dearest step.
  if(next&&!past)next.seam=measure(next)
  // A rebuilt tile makes new doors. The room moves over to its door's successor when that is the same door and the room
  // still fits there (with the new houses); otherwise it goes. B1737: so it does when the door stayed and the houses
  // round it are new (places.js takes its seam away).
  for(const d of [...live.keys()])if(!seen.has(d))adopt(d,doors.find(q=>!q.door.live&&q.door.places[0].id===d.places[0].id&&
    Math.hypot(q.x-d.x,q.z-d.z)<.01&&Math.abs(q.door.a-d.a)<1e-6)?.door)
  else if(d.seam!==live.get(d).seam)adopt(d,d)
  for(const q of doors)q.ok=!!q.door.seam?.ok
  const r=plan(doors,p,new Set(live.keys()),G.indoor?.door) // never the room the player is in
  for(const d of r.drop)release(d)
  if(!making&&!past)for(const d of r.build)making=build(d,d.seam)
})
const turn=sharer(1)
onFrame(298,()=>{if(!making||w.game||!turn.may())return;const t=performance.now();begin();if(making.next().done)making=null;turn.done(performance.now()-t)})
// Where the player is: in a room, at its door or outside. Before objects() (rides.js, 200) picks the walls.
onFrame(195,()=>{
  let now=null
  // On foot only, as at the separate rooms' doors: a ride, a seat or a crate stays outside at the facade.
  const foot=!w.game&&!p.ride&&!p.seat&&!p.carry
  for(const rec of live.values()){
    rec.where=foot&&p.y<rec.y0+rec.h-1.2?zone(rec.f,p.x,p.z):''
    if(rec.where&&!now)now=rec
    rec.lit=rec.where?depth(rec.f,p.x,p.z):0
  }
  G.indoor=now
})
// The rooms' life: the door opens for anyone near it, the people inside work, the counter answers.
onFrame(299,dt=>{
  if(w.game||!live.size)return
  const t=net.now()/1000
  for(const rec of live.values()){
    // B1160: the door swings by doors.js (E, walking into it, shut a few seconds after the doorway is clear; a shut
    // place's door, B1197, stays closed but lets out whoever is still inside), which sets rec.open and the hinge.
    rec.g.visible=rec.open>.02||!!rec.where
    // As in the separate room (places.js visit): the counter first, then what the extras offer.
    if(G.indoor===rec&&rec.where==='room'){
      const key=atCounter(rec.menu,rec.v.p.x,rec.v.p.z)
      if(key)w.prompt('E',label(key),()=>w.eat?.(key))
    }
    const said=rec.more.map(m=>m.tick?.(t)).filter(Boolean)
    rec.text=[rec.place.type+(rec.menu?' · vali leti ees liikudes · E telli · F söö või joo':''),...said,'uks tänavale'].join(' · ')
  }
})
// The counter's or the staff's prompt set above wins over the city's own ones inside the room.
onPrompt(46,()=>!!(G.indoor?.where==='room'&&G.action))
onFrame(306,()=>{if(G.indoor?.where!=='room')return seldom;if(!w.game)G.objective=witness.status()||cover.status()||G.indoor.text})

testApi({interiors:{
  get live(){return live.size},
  get built(){return built},get released(){return released},
  // The meshes the live rooms hold (0 when none are built).
  get meshes(){let n=0;for(const r of live.values())for(const g of [r.g,r.entry])g.traverse(o=>{if(o.isMesh)n++});return n},
  // The meshes drawn now: the room's only while its door is open or the player is in it.
  get drawn(){let n=0;for(const r of live.values())for(const g of [r.g,r.entry])g.traverseVisible(o=>{if(o.isMesh)n++});return n},
  get list(){return [...live.values()].map(r=>({id:r.place.id,name:r.place.name,kind:r.place.kind,shop:r.place.shop,size:r.size||null,door:{x:r.door.x,z:r.door.z,a:r.door.a},y0:r.y0,h:r.h,where:r.where,open:+r.open.toFixed(2),inScene:!!r.g.parent,shown:r.g.visible,
    cut:r.cut,face:r.f.world(0,facade)}))},
  get indoor(){return G.indoor?{id:G.indoor.place.id,where:G.indoor.where,lit:+G.indoor.lit.toFixed(2)}:null},
  // The doors near by, measured or not: {id, name, x, z, a, ok}.
  doors(range=budget.scan){
    const out=[]
    for(const t of town.tiles.values())for(const d of t.doors||[])if(eligible(d)&&Math.hypot(d.x-p.x,d.z-p.z)<range)
      out.push({id:d.places[0].id,name:d.places[0].name,kind:d.places[0].kind,x:d.x,z:d.z,a:d.a,ok:d.seam?d.seam.ok:null,live:!!d.live})
    return out
  },
  budget,
}})
