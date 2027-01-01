// B1982: the side of a tile's streets in a tile worker (street-side.js): the steps of the page on a copy of the tile, with the page's
// own loose parts among them, merged as the page would, and all of it as lists of numbers. What has a function in it or belongs to the
// page is told by name or number, and what cannot be told so is an error: the page does the job then.
import {T} from './art.js'
import {sides,lists,ROW} from './street-side.js'
import {batching,loosePart,setPlace} from './prims-art.js'
import {place,modelled,shaft} from './street-model.js'
import {kits as partsOf} from './facade-kit-parts.js'
import {dress} from './house-job-rules.js'
import {netOf} from './round-job-rules.js'
import {crossingsAt,footing,terrain} from './streets.js'
import {clearings} from './clearings.js'
import {hikesAt} from './hike-rules.js'
import {floorAt} from './linnahall-rules.js'
import {onFault} from './tile-guard.js'
import {now as season} from './season.js'
import {finish,apart} from './build-steps.js'

let faults=[]
onFault(f=>faults.push(f))

// The copy: what the page sent, a height of its own, and a word against whatever the page has and did not send.
function copyOf(data){
  const unsent=new Set(data.unsent),base=new Proxy({},{get(_,k){if(unsent.has(k))throw Error('the street side asks for '+k+' of its tile, which is not sent')}})
  const t=Object.create(base)
  for(const k in data)if(!['unsent','loose','models','held','things','trunks','kits','sites','junction','crossing','zebras','around','clearings','modelled','shapes','extras'].includes(k))t[k]=data[k]
  t.height=(x,z,y,heading)=>floorAt(x,z,y,heading,footing(t,x,z,y,heading),!!t.grid)
  for(const k of ['traffic','cars','walkers','animals','pumps','decked','bays','berths'])t[k]=[] // the lists tile-guard.js counts
  t.g=new T.Group();if(data.trunks)t.g.userData.trunks=data.trunks
  t.dynamic=new T.Group();t.hikes=hikesAt(data.x,data.z) // B2321
  t.kits=partsOf();t.kits.take({cells:[],count:data.kits.count,house:[0,0,0],counts:[0,0],wall:data.kits.wall,entrances:data.kits.entrances});dress(t.kits,t)
  return t
}
const HAD={}
// joins: the core's joining (tuum-join.js), or null.
export function laySides(data,joins=null){
  if(season.season!==data.season)season.season=data.season // a worker has no season of its own
  if(modelled()!==data.modelled)throw Error('the models of the street are not on both sides')
  clearings.splice(0,Infinity,...data.clearings)
  faults=[];apart(true)
  try{return laid(data,joins)}finally{apart(false)}
}
function laid(data,joins){
  const t=copyOf(data),given=Object.fromEntries(Object.keys(t).map(k=>[k,t[k]])),lengths=Object.fromEntries(lists.map(k=>[k,t[k]?.length||0]))
  const {kits}=t,wall=kits.wall.length,entrances=kits.entrances.length
  // The things that stand already, as far as they are asked about.
  const theirs=data.things.map((o,i)=>({kind:o.kind,x:o.x,y:o.y,z:o.z,meshes:[],parts:[],solids:o.solids,lists:o.head?[[t.lamps,o.head]]:[],plate:o.plate?HAD:undefined,shaft:shaft[o.shaft],their:i}))
  t.things=theirs.slice(0,data.held.from)
  for(const has of data.extras)theirs.push({meshes:has?[]:undefined,parts:[],their:theirs.length})
  const loose=[],lights={}
  for(let i=0;i<data.loose.length/ROW;i++)loose.push(partOf(t.g,data.loose.subarray(i*ROW,i*ROW+ROW),data.models,theirs))
  const had=new Map(theirs.map(q=>[q,q.meshes?[...q.meshes]:[]])),number=new Map(loose.map((o,i)=>[o,i])),zebras={}
  finish(sides(t,{streets:finish(netOf(t)),under:crossingsAt(t).under,sites:data.sites,junction:data.junction,crossing:data.crossing,zebras,around:data.around,
    lights(){lights.things=t.things.length-data.held.from;lights.props=t.props.length-lengths.props;t.things.push(...theirs.slice(data.held.from,data.things.length));t.props.push(...data.held.props)}}))
  // Nothing is left out here: what breaks is done anew by the page, which tells of it if it breaks there too.
  if(faults.length)throw Error(faults[0].part+': '+faults[0].message)
  const ground=(x,z)=>terrain(t,x,z);finish(joins?joins.joining(joins.core,t.g,100,ground,undefined,{apart:false}):batching(t.g,100,ground))
  const {meshes,ids}=shapesOf(t.g);ids.set(zebras,-1)
  const id=m=>{if(!ids.has(m))throw Error('a thing of the street has a mesh that is not sent: '+(m.name||m.geometry?.type)+' '+Object.keys(m.userData));return ids.get(m)}
  const link=o=>({...o,mesh:o.mesh&&id(o.mesh)})
  // A part that was merged stays in its thing's meshes on the page too, outside the scene: not worth sending.
  const linksOf=(q,was=[])=>({parts:q.parts.map(p=>p.whole?[id(p.mesh),p.i,true]:[id(p.mesh),p.i]),plate:q.plate&&q.plate!==HAD?link(q.plate):null,plates:q.plates?.map(link),
    meshes:(q.meshes||[]).filter(m=>!number.has(m)&&(m.parent||ids.has(m))).map(id),loose:was.filter(m=>!q.meshes?.includes(m)).map(m=>number.get(m))})
  const out={meshes,lights,theirs:[],things:[],lists:{},fields:{},trunks:t.g.userData.trunks}
  for(const q of theirs){const l=linksOf(q,had.get(q));if(l.parts.length||l.plate||l.plates||l.meshes.length||l.loose.length)out.theirs.push([q.their,l])}
  const names=new Map(lists.filter(k=>t[k]).map(k=>[t[k],k])),nameIn=l=>{if(!names.has(l))throw Error('a thing of the street is in a list that is not sent');return names.get(l)}
  for(const q of t.things)if(q.their===undefined){
    q.links=linksOf(q);q.lists=q.lists.map(([l,o])=>[nameIn(l),o])
    if(q.shaft)q.shaft=Object.keys(shaft).find(k=>shaft[k]===q.shaft)
    delete q.meshes;delete q.parts;delete q.plate;delete q.plates;out.things.push(q)
  }
  const mine=new Set(data.held.props)
  for(const k of lists)if(t[k]&&t[k]===given[k]&&t[k].length>lengths[k])out.lists[k]=t[k].slice(lengths[k]).filter(o=>!mine.has(o))
  for(const k of Object.keys(t))if(t[k]!==given[k]&&t[k]!==undefined&&k!=='things')out.fields[k]=t[k]
  for(const rows of Object.values(out.fields))if(Array.isArray(rows))for(const o of rows)if(o?.thing?.their!==undefined)o.thing={their:o.thing.their}
  const k=kits.give()
  out.kits={cells:k.cells,count:k.count-data.kits.count,counts:k.counts,wall:kits.wall.slice(wall),entrances:kits.entrances.slice(entrances)}
  return out
}
// One of the page's loose parts (street-side.js looseOf).
function partOf(g,row,models,theirs){
  const matrix=row.subarray(0,16),shape=row[19],cast=row[20]
  let o
  if(shape<0){const [name,colours,drops]=models[row[25]];o=place(g,name,{colours});setPlace(o,matrix);o.userData.street.drops=drops}
  else o=loosePart(g,shape,[row[16],row[17],row[18]],matrix)
  o.castShadow=(cast&1)>0;if(cast&2)o.userData.glass=true
  if(row[21])o.userData.lit=row[21]
  o.userData.seedAt=[row[23],row[24]]
  if(row[22]>=0){const q=theirs[row[22]];o.userData.thing=q;q.meshes?.push(o)}
  return o
}
// The meshes of g in their order, each as what makes it again, and their numbers.
function shapesOf(g){
  const meshes=[],ids=new Map()
  g.updateMatrixWorld(true)
  g.traverse(o=>{
    if(!o.isMesh)return
    const u=o.userData
    ids.set(o,ids.size)
    if(u.glassOf){if(ids.get(u.glassOf)!==ids.size-2)throw Error('a pane without its furniture');return}
    if(u.gathered)meshes.push({gathered:u.gathered})
    else if(u.wood)meshes.push({wood:u.wood})
    else if(u.furniture)meshes.push({furniture:u.furniture,...shapeOf(o.geometry)})
    else if(u.sign||u.board)meshes.push({sign:u.sign,board:u.board,matrix:o.matrixWorld.toArray()})
    else if(u.hung)meshes.push({hung:u.hung,...shapeOf(o.geometry)})
    else throw Error('a mesh of the street is not one that can be sent: '+(o.name||o.geometry?.type))
  })
  return {meshes,ids}
}
function shapeOf(geo){
  const s=geo.boundingSphere,b=geo.boundingBox
  return {attributes:Object.entries(geo.attributes).map(([name,a])=>[name,a.array,a.itemSize,a.normalized]),index:geo.index.array,
    sphere:s&&[...s.center.toArray(),s.radius],box:b&&[...b.min.toArray(),...b.max.toArray()]}
}
export function buffersOf(out){
  const all=new Set()
  for(const q of out.meshes){
    for(const [,a] of q.attributes||[])all.add(a.buffer)
    if(q.index)all.add(q.index.buffer)
    for(const p of [q.gathered,q.wood])if(p)for(const v of Object.values(p))if(ArrayBuffer.isView(v))all.add(v.buffer)
  }
  for(const [,...two] of out.kits.cells)for(const l of two)if(l)all.add(l.a.buffer)
  return [...all]
}
