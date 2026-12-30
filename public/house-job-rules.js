// B1982: the houses of a tile as one job of plain data: their walls and roofs (facade-walls.js), the 3D parts on them
// (facade-kit-parts.js) and their shops' signs (shop-sign-parts.js) as finished lists of numbers, with what each house is to the
// rest of the build (its solid, its roof's height, its number). It was a quarter of what a tile's build takes of the page's thread.
// A tile worker does it (tile-worker.js); without workers the page does the same, in steps. Which houses stand is the page's to
// say: that asks half the game.
import {facades,architecture,churchKinds,roofFrom} from './facade-walls.js'
import {kits as partsOf} from './facade-kit-parts.js'
import {signQuads} from './shop-sign-parts.js'
import {kindOfPlace} from './shop-sign-rules.js'
import {houses as housingTypes,withUse} from './housing.js'
import {shopsOf} from './shop-place-rules.js'
import {underneath,garage,ceilingLamps} from './underpass.js'
import {crossings,reach} from './patkuli-rules.js'
import {castleHeight} from './flag-rules.js'
import {plinthOf,footprintSamples} from './contact-rules.js'
import {terrain,footing} from './streets.js'
import {cached as cachedNear} from './grime-rules.js'
import {labelsAt} from './areas.js'
import {tagsOf} from './ads-rules.js'
import {solid,inside,nearestEdge} from './shapes.js'
import {within} from './roadway.js'
import {kinds,drawnParts} from './oldtown-rules.js'
import {now as season} from './season.js'
import {late} from './build-steps.js'

function bounds(line){
  let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
  for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}
  return {line,minX:a,maxX:b,minZ:c,maxZ:d}
}
// B960: whether x, z stands in one of the tile's houses (their plans with a box round each, made on the first ask).
function standsIn(blocks){
  let boxes=null
  return (x,z)=>(boxes??=blocks.map(b=>bounds(b.line))).some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&inside(b,x,z,0))
}
// What the parts of a tile's walls ask about the town round them.
export function dress(kits,t){
  kits.places=(t.places||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z))
  kits.blocked=standsIn(t.blocks||[]) // B960: no door of ours against the next house
  kits.ways=[...t.ways,...t.reach||[]].filter(w=>w.name) // B1763: the streets, for the corner a shop's boards leave to their names
  const tagged=new Map()
  kits.tags=(x,z)=>{const k=Math.floor(x/30)+','+Math.floor(z/30);if(!tagged.has(k))tagged.set(k,tagsOf(labelsAt(t.areas||[],x,z)));return tagged.get(k)} // B1283
  return kits
}
// B1456: a LoD2 piece of a church, such as its tower, has no address point of its own: it takes the church's
// from the mapped outline its middle stands in, so it is drawn in stone and not as an office tower.
function churchesOf(t){
  const marks=t.addresses.filter(r=>churchKinds.has(r[4]))
  if(!marks.length)return []
  return [...t.sources.tile||[],...t.sources.live||[]].flatMap(b=>{const a=marks.find(([u,v])=>inside(b,u,v,0));return a?[{b:{line:b.line,holes:b.holes,minX:b.minX,maxX:b.maxX,minZ:b.minZ,maxZ:b.maxZ},a}]:[]})
}
function churchOf(t,line){
  if(!t.churches.length)return
  const {minX,maxX,minZ,maxZ}=bounds(line),x=(minX+maxX)/2,z=(minZ+maxZ)/2
  return t.churches.find(({b})=>inside(b,x,z,0))?.a
}
// B1413: the steps of one LoD2 house stand on the ground under its first step, and hide the walls inside
// each other only while all of them stand (a street may take a low wing).
const sizeOf=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0))
function* stepped(t){
  const houses=new Map(),out=new Map()
  for(const b of t.blocks)if(b.step)(houses.get(b.step)||houses.set(b.step,[]).get(b.step)).push(b)
  for(const parts of houses.values()){
    if(late())yield
    // B1284: on its highest point, with a plinth down to the lowest (contact-rules.js plinthOf).
    const {base:ground,need}=plinthOf(parts.flatMap(b=>footprintSamples(b.line)).map(q=>terrain(t,...q))),whole=parts.every(b=>b.up)
    const address=t.addresses.find(([u,v])=>parts.some(b=>inside({line:b.line,holes:b.holes},u,v,0)))??churchOf(t,parts[0].line)
    // B1786, B1793: main: its biggest piece, which gets a public building's entrance.
    const main=parts.length>1?parts.reduce((m,b)=>sizeOf(b.line)>sizeOf(m.line)?b:m):parts[0]
    const look={line:parts[0].line,h:Math.max(...parts.map(b=>b.h)),address:withUse(t,address,parts.map(b=>b.line)),main:main.line}
    for(const b of parts)out.set(b,{ground,need,whole,look})
  }
  return out
}
// What the houses are built from. up(b): whether a block stands. Everything goes in one message, so what is one object here is one
// there as well (a line that is a key of the streets under the houses). An Old Town house (its functions) stays on the page (layOld).
export function* houseData(t,{up,ratios}){
  const data={season:season.season,churches:churchesOf(t)}
  if(late())yield
  for(const key of ['x','z','ways','reach','forks','areas','grades','grid','lie','ponds','decks','crossings','fine','fineOf','fineFor','fineBy','kinds','fronts','housing','addresses','gates','settled'])data[key]=t[key]
  if(t.medians)data.medians={islands:t.medians.islands}
  data.places=(t.places||[]).map(({x,z,kind,shop,type,sign,r})=>({x,z,kind,shop,type,sign,r}))
  data.under=t.under&&{over:t.under.over,ends:t.under.ends.map(r=>({houses:r.houses.map(b=>({line:b.line})),line:r.line,inner:r.inner,way:{width:r.way.width}}))}
  data.ratios=ratios
  const lod2=new Set(t.sources.houses||[])
  data.blocks=[]
  for(const b of t.blocks||[]){
    if(late())yield
    data.blocks.push({line:b.line,h:b.h,holes:b.holes,cover:b.cover,step:b.step,eaves:b.eaves,etak:b.etak,style:b.style,old:b.old,up:up(b),measured:lod2.has(b)})
  }
  yield
  return data
}
export const sendable=data=>data.blocks.some(b=>b.up&&!b.old)
// What a worker is given: of an Old Town house only that it stands there. B1982: one such house kept all of its tile's on the page.
export const sending=data=>data.blocks.some(b=>b.old)?{...data,blocks:data.blocks.map(b=>b.old?{...b,old:true}:b)}:data
// One house: {i (its block), y (its base), h, plinth, gaps, kind, face, roof, top and pillars (of a street under it), more (its other
// solids), lamps, number}, or nothing for one that does not stand.
function* footprint(t,i,step){
  const b=t.blocks[i]
  let {line,h,holes,old,cover}=b
  h=castleHeight(line,h)
  // B1284: a house on sloping ground stands on its uphill side (contact-rules.js plinthOf); facades.js draws the plinth
  // down to the ground on the other.
  const plinth=old||step?null:plinthOf(footprintSamples(line).map(q=>terrain(t,...q)))
  const y=old?old.ground:step?step.ground:plinth.base
  const own={i,y,h:y+h,plinth:!!(plinth?.need||!old&&step?.need&&step.look?.line===line)}
  // B1468: a mapped passage under the house stays open on foot.
  const gaps=(t.gates||[]).flatMap((gate,k)=>{const long=reach(gate.line);return crossings(long,line).length>1?[{line:long,half:gate.half,gate:k}]:[]})
  // B1751: a street under the house: open ground up to the opening's top, the floors over it a solid of their own.
  const under=old?null:underneath(t,line,y,(x,z)=>terrain(t,x,z)),doors=old?null:garage(t,line,y)
  if(under)gaps.push(...under.gaps.map(g=>({line:g.line,half:g.half-.12,street:true})))
  if(gaps.length)own.gaps=gaps
  t.kits.clear(under||doors?{top:Math.max(under?.top??-Infinity,doors?.top??-Infinity),at:(x,z)=>!!(under?.at(x,z)||doors?.at(x,z))}:null)
  const building={...bounds(line),holes,gaps:own.gaps}
  const address=t.addresses.find(([u,v])=>inside(building,u,v,0)),used=old?null:step?address??churchOf(t,line):withUse(t,address??churchOf(t,line),[line])
  // B1444: its housing type (housing.js): a Soviet block, a Tallinna maja, a wooden house, a functionalist or a new one.
  const house=old?null:t.house(b,used,step?.look)
  own.kind=house?.type||'' // B1618: what fills the strip between its wall and the pavement (kerb-rules.js)
  if(old&&!old.roofAt)old.roofAt=yield* t.old.drawing(old)
  if(old)own.roofAt=old.roofAt
  else own.roof=(yield* t.faces.adding(line,y,h,used,holes,step?.whole&&cover,step?.look,house,under))?.plan
  doors?.draw(t.kits)
  t.kits.clear(null)
  own.lamps=[]
  if(under)ceilingLamps(t.kits,own.lamps,line,under,within)
  // B1480: the wall's look, so posters.js finds the piers between the ground-floor windows (a typed house's own wall).
  if(!old)own.face=house?{y,style:house.wall,tint:house.tint,shop:false,church:false}:{y,...architecture(step?.look?.line||line,step?.look?.h||h,step?.look?step.look.address:used)}
  // B1617: its blank ends (gable-rules.js), where ad-sites-rules.js may paint a big advert.
  if(!old&&t.faces.blank.length)own.face.blank=t.faces.blank
  if(under){own.top=under.top;own.pillars=under.pillars.map(q=>solid(...q))}
  own.more=(house?.solids||[]).map(s=>({line:s.line,h:s.h,roof:s.roofAt?.plan})) // a Tallinna maja's stairwell
  // B1763: its number and street go on its wall once all the houses stand (house-signs.js).
  if(address?.[3]&&h>2.6&&!(old&&(old.kind===kinds.fort||old.kind===kinds.church))){
    const last=old?null:t.faces.last,face=own.face
    const look=last&&{ground:house?house.ground:face.style,upper:face.style,floors:last.floors,rise:last.rise,shop:last.shop,box:!!house?.box,typed:!!house}
    own.number={address:t.addresses.indexOf(address),top:last?y+last.floors*last.rise:y+h,look}
  }
  return own
}
// {houses, faults: what broke in a house that is left out, and from a worker walls, kits and signs}. on: the page's own lists
// {kits, faces, old}, when the page does it.
export function* layHouses(data,on){
  if(!on&&season.season!==data.season)season.season=data.season // a worker has no season of its own
  const kits=on?.kits||partsOf()
  if(!on)kits.signs=signQuads(()=>data.ratios)
  const faces=on?.faces||facades(kits),t={...data,kits,faces,old:on?.old,sources:{houses:data.blocks.filter(b=>b.measured)}}
  dress(kits,t)
  t.shopAt=shopsOf(t.fronts,t.x,t.z,kits.places,kindOfPlace) // B1902: the map's shops, for the fronts of the houses they are in
  const surfaceStreets=t.ways.filter(w=>w.passage===false),toStreet=(x,z)=>nearestEdge(surfaceStreets,x,z,60)
  const terraces=yield* stepped(t)
  yield
  t.house=housingTypes(t,toStreet)
  faces.grounds((x,z)=>terrain(t,x,z)) // B1284: the plinth's foot and the grime's follow the ground
  faces.streets(cachedNear(toStreet)) // B1243: grime by the road
  // B1964: the carriageways a doorstep keeps off, to the centimetre, and the ground with its kerbs a pipe ends on.
  const carriageways=[...t.ways,...t.reach||[]].filter(w=>w.width>3&&!w.passage&&!w.tunnel&&!w.bridge)
  faces.pavements((x,z)=>nearestEdge(carriageways,x,z,30),(x,z,y)=>footing(t,x,z,y))
  t.old?.pavements((x,z,y)=>footing(t,x,z,y))
  const out={houses:[],faults:[]}
  yield* laying(t,out,b=>on||!b.old,terraces)
  if(!on){out.walls=yield* faces.geometry();out.signs=kits.signs.give();out.kits=kits.give()}
  return out
}
// The houses of t.blocks that mine() takes, into out: each under its own guard.
function* laying(t,out,mine,terraces){
  for(let i=0;i<t.blocks.length;i++){
    const b=t.blocks[i]
    if(!b.up||!mine(b))continue
    yield
    try{out.houses.push(yield* footprint(t,i,terraces?.get(b)))}catch(e){out.faults.push({i,message:String(e?.message??e),stack:String(e?.stack||'')})}
  }
}
// The Old Town houses of a tile whose others a worker laid. They are the last of its blocks (city.js), so everything comes in the
// same order as when the page does them all.
export function* layOld(data,on){
  const out={houses:[],faults:[]},t={...data,kits:on.kits,faces:on.faces,old:on.old}
  if(!data.blocks.some(b=>b.old&&b.up))return out
  t.old.pavements((x,z,y)=>footing(t,x,z,y))
  yield* laying(t,out,b=>b.old)
  return out
}
// The houses as the rest of the build knows them: their solids, numbers and lamps on the tile t, whose blocks they are of.
export function hangHouses(t,data,laid){
  for(const q of laid.houses){
    const b=t.blocks[q.i],{line,holes,old}=b,roofAt=q.roof?roofFrom(q.roof):q.roofAt
    b.ground=q.y // B1284: the base the house stands on, for what is built round it (parking-house.js)
    if(q.plinth)t.plinths=(t.plinths||0)+1
    const {minX,maxX,minZ,maxZ}=bounds(line),building={line,holes,h:q.h,minX,maxX,minZ,maxZ}
    if(q.gaps)building.gaps=q.gaps.map(g=>g.gate===undefined?g:{...g,gate:t.gates[g.gate]})
    building.kind=q.kind;building.roofAt=roofAt
    if(q.face)building.face=q.face
    t.solids.push(building)
    if(q.top!==undefined){
      const lid={line,holes,kind:'',base:q.top,h:building.h,roofAt,minX,maxX,minZ,maxZ}
      t.lids.push(lid);t.solids.push(lid,...q.pillars)
    }
    for(const s of q.more)t.solids.push({...bounds(s.line),h:s.h,roofAt:roofFrom(s.roof)})
    t.lamps.push(...q.lamps)
    if(q.number)t.numbered.push({line,address:t.addresses[q.number.address],y:q.y,top:q.number.top,look:q.number.look,gaps:building.gaps,parts:old&&((e,low,high)=>drawnParts(old,e,low,high))})
  }
}
export const buffersOf=({walls,kits})=>[...walls?[walls.index.buffer,...walls.attributes.map(a=>a[2].buffer)]:[],...(kits?.cells||[]).flatMap(([,...lists])=>lists.filter(Boolean).map(l=>l.a.buffer))]
