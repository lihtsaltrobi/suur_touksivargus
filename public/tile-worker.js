// B1670: a module worker that fetches a tile's layers, parses them and does their street work (tile-prep-rules.js)
// off the page's thread. Messages: {id,layer,i,j} fetches, {abort:id} cancels. Answers {id,status,data}: status 0 for
// a network failure, data only for an ok answer. B1672: {id,ground} does a ground job (ground-job-rules.js),
// B1982: {id,streets} lays a tile's streets (street-job-rules.js), {id,part} the first part of its data,
// {id,rounds:{of,asks}} finds its cars' rounds (round-job-rules.js) on the streets laid under the number `of`.
// {id,pads:{of,rows}} the shadows under what stands by them (contact-pads-rules.js),
// {id,sides} makes the side of its streets (street-side-job.js, loaded when it is first asked for),
// {id,landmark} makes a big building's mesh (landmark-mesh-rules.js, loaded when it is first asked for),
// {id,houses} builds its houses (house-job-rules.js), {id,market} joins the Christmas market (market-mesh-rules.js), {id,dents} bends a car's body (dent-shape-rules.js).
// {id,far} makes a square of the far country level from its block, which it fetches (far-make-rules.js, loaded when it is first asked for).
// tile-pool.js is its other side.
import './quick-hypot.js'
import {prepLayer,layerUrl} from './tile-prep-rules.js'
import {groundJob} from './ground-job-rules.js'
import {layStreets,buffersOf,standing} from './street-job-rules.js'
import {layPads} from './contact-pads-rules.js'
import {layRounds} from './round-job-rules.js'
import {layMarket,buffersOf as marketBuffers} from './market-mesh-rules.js'
import {bentBody,buffersOf as dentBuffers} from './dent-shape-rules.js'
import {layHouses,buffersOf as houseBuffers} from './house-job-rules.js'
import {finish,whole} from './build-steps.js'
import {thick} from './quick-lists.js'
import {write,buffers} from './tape.js'

const running=new Map(),parts=new Map(),laid=new Map(),KEPT=5 // laid: the streets of the last tiles, for their cars; with all the rest of the job where the pads are to come too (B2302)
// B1982: it goes as one row of numbers (tape.js); the buffers of what was built are handed over as before.
let began=0 // when the job in hand came; an answer says what it took, for measuring (tile-pool.js took)
function answer(m,over=[]){
  m.ms=performance.now()-began
  if(m.data===null||typeof m.data!=='object')return self.postMessage(m,over)
  const tape=write(m.data)
  if(!tape)return self.postMessage(m,over)
  self.postMessage({...m,data:undefined,tape},[...over,...buffers(tape)])
}
// B2422: the blocks of the packed country that were asked for last: of each several squares are made.
const country=new Map()
async function blockAt(url,a,b,unpack){
  let u=country.get(url)
  if(!u){
    u=fetch(url).then(async r=>{if(!r.ok)throw Error('far '+r.status);return unpack(new Uint8Array(await r.arrayBuffer()),a,b)})
    country.set(url,u);u.catch(()=>country.delete(url));if(country.size>12)country.delete(country.keys().next().value)
  }
  return u
}
async function joinsHere(){
  try{const {joiner,joining}=await import('./tuum-join.js'),core=await joiner();return core&&{core,joining}}catch(e){console.warn('tuum-join:',e);return null}
}
self.onmessage=async({data:m})=>{
  began=performance.now()
  if(m.abort!==undefined){running.get(m.abort)?.abort();running.delete(m.abort);return}
  if(m.lines)thick(m.lines)
  if(m.ground){
    let data,error
    try{data=groundJob(m.ground)}catch(e){error=e.message}
    answer({id:m.id,data,error},data?[data.data.buffer,...data.normals?[data.normals.buffer]:[],...data.shore?[data.shore.data.buffer,data.soft.buffer]:[],...data.at?[data.at.buffer,data.fine.buffer]:[]]:[])
    return
  }
  // Behind the loading screen some tiles are in hand at once (city.js crew, B2423): the parts of more jobs than that are of a build given up.
  if(m.part){const had=parts.get(m.id);parts.delete(m.id);parts.set(m.id,{...had,...m.part});while(parts.size>8)parts.delete(parts.keys().next().value);return}
  if(m.streets){
    let data,error
    const job={...parts.get(m.id),...m.streets};parts.delete(m.id)
    laid.set(m.id,job.padded?job:{ways:job.ways,reach:job.reach,beyond:job.beyond,bans:job.bans})
    if(laid.size>KEPT)laid.delete(laid.keys().next().value)
    try{whole();data=finish(layStreets(job))}catch(e){error=e.message}
    answer({id:m.id,data,error},data?buffersOf(data):[])
    return
  }
  if(m.houses){
    let data,error
    const job={...parts.get(m.id),...m.houses};parts.delete(m.id)
    try{whole();data=finish(layHouses(job))}catch(e){error=e.message}
    answer({id:m.id,data,error},data?houseBuffers(data):[])
    return
  }
  if(m.sides){
    const {core:cored,...job}={...parts.get(m.id),...m.sides};parts.delete(m.id)
    try{
      const {laySides,buffersOf:sideBuffers}=await import('./street-side-job.js')
      const joins=cored?await joinsHere():null // B2302: a worker has a core of its own, asked for with its first job that wants one
      whole();const data=laySides(job,joins);answer({id:m.id,data},sideBuffers(data))
    }catch(e){answer({id:m.id,error:e.message})}
    return
  }
  if(m.far){
    try{
      const [{make,buffersOf:farBuffers},{unpack}]=await Promise.all([import('./far-make-rules.js'),import('./far-rules.js')]),{url,a,b,level,quarter,skip}=m.far
      const data=make(await blockAt(url,a,b,unpack),level,quarter,skip);self.postMessage({id:m.id,data},farBuffers(data))
    }catch(e){self.postMessage({id:m.id,error:e.message})}
    return
  }
  if(m.landmark){
    try{
      const {landmarkMesh,buffersOf:meshBuffers}=await import('./landmark-mesh-rules.js')
      whole();const data=finish(landmarkMesh(m.landmark));answer({id:m.id,data},meshBuffers(data))
    }catch(e){answer({id:m.id,error:e.message})}
    return
  }
  if(m.market){
    let data,error
    const job={...parts.get(m.id),...m.market};parts.delete(m.id)
    try{whole();data=finish(layMarket(job))}catch(e){error=e.message}
    answer({id:m.id,data,error},data?marketBuffers(data):[])
    return
  }
  if(m.dents){
    let data,error
    try{whole();data=finish(bentBody(m.dents))}catch(e){error=e.message}
    answer({id:m.id,data,error},data?dentBuffers(data):[])
    return
  }
  if(m.rounds){
    let data,error
    const streets=laid.get(m.rounds.of);if(!streets?.padded)laid.delete(m.rounds.of)
    try{if(!streets)throw Error('its streets are gone');whole();data=layRounds(streets,m.rounds.asks)}catch(e){error=e.message}
    answer({id:m.id,data,error},data?[data.counts.buffer,data.closed.buffer,data.free.buffer,data.points.buffer]:[])
    return
  }
  if(m.pads){
    let data,error
    const streets=laid.get(m.pads.of);laid.delete(m.pads.of)
    try{if(!streets?.padded)throw Error('its streets are gone');whole();const t=standing(streets);data=finish(layPads(m.pads.rows,(x,z)=>t.height(x,z)))}catch(e){error=e.message}
    answer({id:m.id,data,error},data?[data.pos.buffer,data.col.buffer,data.index.buffer]:[])
    return
  }
  const {id,layer,i,j}=m,controller=new AbortController()
  running.set(id,controller)
  let status=0,data,error
  try{
    const r=await fetch(layerUrl(layer,i,j),{signal:controller.signal})
    status=r.status
    if(r.ok)data=prepLayer(layer,await r.json(),i,j)
  }catch(e){error=e.message}
  if(!running.has(id))return // cancelled
  running.delete(id)
  answer({id,status,data,error})
}
