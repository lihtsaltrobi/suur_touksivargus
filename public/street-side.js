// B1982: the side of a tile's streets: the name signs, the traffic signs, the verges with their trees, the lamps, stops, adverts,
// posters, bins, cabinets, the yards' stories, the shadows under things, the decals and the leaves. All of it is choosing places
// and laying corners, a third of what a tile's build took of the page's thread, so a tile worker can do it (tile-pool.js sideJobs, off on the Xbox): the same steps
// (sides()) on a copy of the tile, merged there too (street-side-job.js). What comes back are finished lists of numbers and the
// things in the street; hung() makes the meshes of them. Without a worker, or on ground only the page knows, the page takes the
// steps itself. The words and pictures are painted on the page either way (hung.js).
import {T} from './art.js'
import {street} from './prims-art.js'
import {part,steps} from './tile-guard.js'
import {late} from './build-steps.js'
import {inside,distance} from './shapes.js'
import {terrain} from './streets.js'
import {nearStreets} from './round-job-rules.js'
import {streetSigns} from './addresses.js'
import {cameraArt} from './speed-camera-art.js' // B1695
import {signPoles,signArt as roadSignArt,blocksAround} from './road-signs.js'
import {growVerge} from './verges.js'
import {roadLamps} from './road-lamps.js'
import {platforms,plateOf} from './buses.js'
import {adBoards} from './ads.js'
import {posters} from './posters.js'
import {streetBins} from './street-bins.js'
import {streetUtilities} from './street-utilities.js'
import {streetStories} from './street-stories.js'
import {signPosts,lightPosts} from './road-posts.js'
import {contactPads} from './contact-pads.js'
import {decals} from './decals.js'
import {litter} from './litter.js'
import {clearVerge,clearings,grounds} from './clearings.js'
import {kickersAt} from './ski-kickers.js'
import {gathered,shapeOf,sign} from './prims-art.js'
import {furniture,nameOf,dropsOf,modelled,shaft} from './street-model.js'
import {wood} from './grove.js'
import {pit} from './stone-ground-rules.js'
import {makerOf} from './hung.js'
import {townRadius} from './speeding-rules.js'
import {now as season} from './season.js'
import {sides as sideWork,sideJobs} from './tile-pool.js'
import {tiles as coreTiles} from './tuum.js'

// The steps themselves. q: {streets: the network (round-job-rules.js netOf), under(x,z,way,margin): the asphalt (streets.js),
// sites: where the verges may have furniture, junction and crossing: the signs' places, zebras: the mesh of the crossings'
// signs, laid: the job of the tile's streets, on the page (B2302), lights(): puts up the posts of the traffic lights, around: the blocks of the tiles around}.
export function* sides(t,q){
  const ground=(x,z)=>terrain(t,x,z)
  yield* steps(t,'tänavasildid',streetSigns(t,inside,distance,q.streets))
  yield
  // B977: the traffic signs, clear of the street name posts and bus stops; the lamps and adverts below keep clear of them.
  part(t,'kiiruskaamerad',()=>cameraArt(t,q.under,inside,ground)) // B1695: before the signs, which keep clear of it
  yield
  const poles=(yield* steps(t,'märgipostid',signPoles(t,q.junction,q.crossing,q.streets,q.under,inside,q.around)))||[]
  yield
  yield* steps(t,'liiklusmärgid',roadSignArt(t,poles,ground))
  yield
  yield* steps(t,'teeääred',growVerge(t,q.sites,inside,distance,clearVerge))
  yield* steps(t,'tänavalambid',roadLamps(t,inside,distance)) // B1539: after the verges' furniture, which keeps its spots
  yield
  yield* steps(t,'peatused',platforms(t,distance))
  yield
  yield* steps(t,'reklaamid',adBoards(t,clearVerge,distance,inside)) // B1457, clear of the furniture and shelters above; B1617 the other sites
  yield* steps(t,'valimisplakatid',posters(t,distance,inside)) // B1480: election posters on its lamp posts, shelters and walls
  yield
  // B1618: more bins and bollards, last, clear of all the rest; then a contact pad under everything that stands there,
  // the traffic lights' poles and the crossings' sign posts too: B1808: they are things like the rest, made solid here,
  // after all that keeps clear of things has found its place, so that nothing in the street moves for it.
  yield* steps(t,'prügikastid',streetBins(t,inside))
  yield // B1734: each of these a step
  yield* steps(t,'elektrikapid',streetUtilities(t,inside,distance)) // B1279: distribution cabinets and yard transformer houses, padded below too
  yield
  yield* steps(t,'tänava pisiasjad',streetStories(t,inside,distance)) // B1283: yards, bike racks, a cart, gloves on posts, bottle bags, leaf piles
  yield
  part(t,'postid',()=>{q.lights();signPosts(t,q.crossing,q.zebras,ground)})
  yield
  yield* steps(t,'varjud asjade all',contactPads(t,undefined,undefined,q.laid))
  yield
  yield* steps(t,'maalingud',decals(t,distance,inside)) // B1240: oil, gum, chalk and paint on the ground, tags on walls, scraps on lamp posts
  yield* steps(t,'lehed ja praht',litter(t)) // B1267: fallen leaves under the trees, in the gutters and along the pavement's edge
}

// What the steps read of a tile. The rest it has is told by name, so that a step that asks for something new fails in the
// worker, and the page does the job, instead of building something else there without a word.
const KEYS=['x','z','ways','reach','beyond','bans','forks','areas','grades','grid','lie','ponds','decks','crossings','stops','rails','trams','driven','fine','fineOf','fineFor','fineBy',
  'sea','seaNear','stone','cover','details','places','names','addresses','kinds','fronts','signs','cameras','crossWalks','keep','marks','lotTrees','yardTrees','yardKeep','lots','plaza','floors','utilityPads','benches','lamps','station','plates','gates','forecourts','fuel']
const OWN=new Set(['g','dynamic','kits','faces','old','height','solids','props','railings','spans','things','rides','standing','signals','medians','blocks','lids','covers','cash'])
const bare=o=>{const q={};for(const k in o){const v=o[k];if(typeof v!=='function'&&k!=='thing'&&k!=='mesh'&&k!=='old')q[k]=v}return q}
const at=({x,z})=>({x,z})
const REACH=250,seen=new Map()
// Ground kept clear by a function of some feature's (clearings.js), or raised by a snow kicker: only the page has those.
export function special(t){
  const key=t.x+','+t.z
  if(!seen.has(key)){
    let hit=false
    for(let i=-16;i<=16&&!hit;i++)for(let j=-16;j<=16&&!hit;j++)hit=grounds.some(f=>f(t.x+i*10,t.z+j*10))
    seen.set(key,hit||!!kickersAt(t.x,t.z)?.length)
  }
  return seen.get(key)
}
// The page's own parts so far that batch() will gather: a row of numbers for each, and what does not fit in one. They go along,
// so that they share their meshes with what the worker puts up.
export const ROW=26
export function* looseOf(t,index,extras=[]){
  const list=[],more=[],had=index.size
  // A thing that is in no list of the tile, such as a petrol pump, is counted after them.
  const numberOf=q=>{if(!index.has(q)){index.set(q,had+extras.length);extras.push(q)}return index.get(q)}
  const see=o=>{
    if(!o.isMesh||o.isInstancedMesh||o.userData.kit)return
    const s=o.userData.street,shape=shapeOf(o.geometry)
    if(s?nameOf(s.m)===null:shape<0)return
    list.push(o)
  }
  t.g.updateWorldMatrix(true,false)
  for(const o of t.g.children){if(late())yield;o.updateWorldMatrix(false,true);o.traverse(see)}
  const rows=new Float64Array(list.length*ROW)
  const lay=(o,i)=>{
    const s=o.userData.street,{color}=o.material,k=i*ROW,q=o.userData.thing
    o.matrixWorld.toArray(rows,k);rows[k+16]=color.r;rows[k+17]=color.g;rows[k+18]=color.b
    rows[k+19]=s?-1:shapeOf(o.geometry);rows[k+20]=(o.castShadow?1:0)+(o.userData.glass?2:0);rows[k+21]=o.userData.lit||0
    rows[k+22]=q?numberOf(q):-1
    let r=o;while(r.parent&&r.parent!==t.g)r=r.parent
    rows[k+23]=r.matrixWorld.elements[12];rows[k+24]=r.matrixWorld.elements[14]
    if(s){rows[k+25]=more.length;more.push([nameOf(s.m),s.colours,dropsOf(s)])}
  }
  for(let i=0;i<list.length;i++){if(late())yield;lay(list[i],i)}
  return {list,rows,more}
}
export function* sideData(t,q,held){
  const data={season:season.season,modelled:modelled(),shapes:!!street.gather,unsent:[]}
  for(const k of KEYS)data[k]=t[k]
  data.beyond=nearStreets(t) // B1982: of the streets round it only what the page's own network has (road-art.js)
  for(const k in t)if(!KEYS.includes(k)&&!OWN.has(k)&&t[k]!=null)data.unsent.push(k)
  if(t.cash)data.cash={list:t.cash.list.map(({x,z,a})=>({x,z,a}))}
  if(t.medians)data.medians={islands:t.medians.islands}
  const near=(x,z,r)=>Math.abs(x-t.x)<r&&Math.abs(z-t.z)<r
  data.clearings=clearings.filter(([x,z,r])=>near(x,z,REACH+r))
  data.blocks=(t.blocks||[]).map(b=>({line:b.line,h:b.h,kind:b.kind}))
  data.around=blocksAround(t).filter(b=>near(b.line[0][0],b.line[0][1],150+townRadius)).map(b=>({line:[b.line[0]]}))
  yield
  data.solids=t.solids.map(bare);data.props=(t.props||[]).map(bare)
  for(const k of ['lids','covers'])data[k]=(t[k]||[]).map(bare)
  data.rides=(t.rides||[]).map(at);data.standing=(t.standing||[]).map(at)
  data.signals=(t.signals||[]).map(s=>({arms:(s.arms||[]).map(a=>({pole:a.pole&&at(a.pole)})),walks:(s.walks||[]).map(at)}))
  if(late())yield
  const {kits}=t
  data.kits={count:kits.count,wall:kits.wall,entrances:kits.entrances}
  data.sites=q.sites;data.junction=q.junction;data.crossing=q.crossing;data.zebras=!!q.zebras
  // The things that stand already, and the lights' posts, which are put up late (sides()).
  const all=[...t.things||[],...held.things],index=new Map(all.map((o,i)=>[o,i]))
  data.things=all.map(o=>({kind:o.kind,x:o.x,y:o.y,z:o.z,plate:!!o.plate,shaft:shaftName(o),head:o.lists.find(([l])=>l===t.lamps)?.[1],
    solids:o.solids?.map(({x,z,w,d,a})=>({x,z,w,d,a}))||[]}))
  data.trunks=t.g.userData.trunks
  data.held={from:(t.things||[]).length,props:held.props.map(bare)}
  yield
  const extras=[],{list,rows,more}=yield* looseOf(t,index,extras)
  data.loose=rows;data.models=more;data.extras=extras.map(q=>!!q.meshes)
  return {data,all:[...all,...extras],list}
}
const shaftName=o=>o.shaft?Object.keys(shaft).find(k=>shaft[k]===o.shaft):undefined
export const lists=['props','lamps','benches','covers','keep','lids','utilityPads']

// What came back (street-side-job.js), on the page's tile: its meshes in the order they were made, then the things with their links.
export function* hung(t,got,all,loose,lights){
  const made=[]
  for(const q of got.meshes){
    if(late())yield
    if(q.gathered){const m=gathered(q.gathered);t.g.add(m);made.push(m)}
    else if(q.furniture){const {mesh,glass}=furniture(shapeFrom(q),q.furniture);t.g.add(mesh);if(glass)t.g.add(glass);made.push(mesh);if(glass)made.push(glass)}
    else if(q.wood){const m=wood(q.wood);t.g.add(m);made.push(m)}
    else if(q.sign||q.board){
      const {sign:l,board:b,matrix}=q,m=l?sign(t.g,l[0],0,0,0,l[1],l[2],l[3],l[4],l[5],{own:l[6]}):plateOf(...b)
      if(b)t.g.add(m)
      m.matrix.fromArray(matrix).decompose(m.position,m.quaternion,m.scale);made.push(m)
    }else{
      const {kind,more}=q.hung,{make,ready,after}=makerOf(kind)
      if(ready)yield* ready(more)
      const m=make(t,shapeFrom(q),more);made.push(m)
      if(after)yield* after(m)
    }
  }
  if(late())yield
  for(const o of loose)o.removeFromParent()
  if(late())yield
  const link=(o,mesh)=>({...o,mesh:mesh<0?got.zebras:made[mesh]})
  const joined=(q,{parts,plate,plates,meshes})=>{
    for(const [m,i,whole] of parts)q.parts.push(whole?{mesh:m<0?t.zebraSigns:made[m],i,whole}:{mesh:made[m],i})
    if(plate)q.plate={...plate,mesh:made[plate.mesh]}
    if(plates)(q.plates??=[]).push(...plates.map(p=>({...p,mesh:made[p.mesh]})))
    for(const m of meshes){made[m].userData.thing=q;q.meshes.push(made[m])}
  }
  for(const rows of Object.values(got.fields))if(Array.isArray(rows))for(const o of rows)if(o?.thing?.their!==undefined)o.thing=all[o.thing.their]
  Object.assign(t,got.fields)
  // A thing's links to the lists of the tile it goes out of when it breaks.
  for(const [k,l] of Object.entries(got.lists)){if(k==='things')continue;t[k]??=[];l.forEach((o,i)=>{if(k==='props'&&i===got.lights.props)lights.props();t[k].push(o)});if(k==='props'&&got.lights.props>=l.length)lights.props()}
  if(!got.lists.props)lights.props()
  let nth=0
  for(const q of got.things){
    if(nth++===got.lights.things)lights.things()
    const {links}=q;delete q.links
    q.meshes=[];q.parts=[];q.lists=q.lists.map(([k,o])=>[t[k],o]);if(q.shaft)q.shaft=shaft[q.shaft]
    joined(q,links);t.things.push(q)
  }
  if(got.lights.things>=nth)lights.things()
  if(late())yield
  for(const [i,links] of got.theirs){
    const q=all[i],gone=new Set(links.loose.map(k=>loose[k]))
    if(gone.size&&q.meshes)q.meshes=q.meshes.filter(m=>!gone.has(m))
    joined(q,links)
  }
  if(got.trunks)t.g.userData.trunks=got.trunks
  for(const [x,z] of got.fields.pits||[])pit(t.stone,x,z)
  t.kits.add(got.kits)
}
function shapeFrom({attributes,index,sphere,box}){
  const geo=new T.BufferGeometry()
  for(const [name,array,size,normalized] of attributes)geo.setAttribute(name,new T.BufferAttribute(array,size,normalized))
  geo.setIndex(new T.BufferAttribute(index,1))
  if(sphere)geo.boundingSphere=new T.Sphere(new T.Vector3(sphere[0],sphere[1],sphere[2]),sphere[3])
  if(box)geo.boundingBox=new T.Box3(new T.Vector3(box[0],box[1],box[2]),new T.Vector3(box[3],box[4],box[5]))
  return geo
}

export function* streetSide(t,q){
  // The lights' posts are the page's: their lamps are in a mesh of its own (jams-art.js).
  const held={things:[],props:[]}
  part(t,'valgusfooride postid',()=>lightPosts({signals:t.signals,...held},(x,z)=>terrain(t,x,z)))
  for(const o of held.things)for(const l of o.lists)if(l[0]===held.props)l[0]=t.props
  const lights={things(){t.things.push(...held.things)},props(){t.props.push(...held.props)}}
  yield
  let work=null,sent=null
  if(sideJobs.on&&!special(t)){sent=yield* sideData(t,q,held);if(coreTiles.on)sent.data.core=true;yield;work=yield* sideWork(sent.data);while(!work.done&&performance.now()<work.late)yield 'wait'}
  const got=work?.data;t.sidedBy=got?'worker':'page'
  if(!got){yield* sides(t,{...q,lights(){lights.things();lights.props()},around:blocksAround(t)});return}
  yield
  t.zebraSigns=q.zebras
  yield* hung(t,got,sent.all,sent.list,lights)
  delete t.zebraSigns
}
