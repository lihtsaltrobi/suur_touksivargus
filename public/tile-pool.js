// B1670: the tile workers (tile-worker.js), up to two, fed in turn. layer(name,i,j,signal) answers like a fetch
// followed by json(): {ok,status,data}. Without module workers (Node, an old browser) or once a worker fails to
// start, the page fetches and parses as before, and city.js does the street work itself.
import {groundJob} from './ground-job-rules.js'
import {layerUrl} from './tile-prep-rules.js'
import {finish} from './build-steps.js'
import {thin} from './quick-lists.js'
import {read} from './tape.js'
import {bits} from './bit-by-bit.js'
// B2423: four of them were no faster on the Xbox, which ran out of memory with them.
export const cores=globalThis.navigator?.hardwareConcurrency||2,small=!!globalThis.matchMedia?.('(pointer:coarse)')?.matches
const most=Math.max(1,Math.min(2,cores-1))
let workers=null,broken=typeof Worker==='undefined',ids=0,again=0
const waiting=new Map()
// What the workers' jobs take: name -> [ms at work, ms from asking to the whole answer, jobs]. To be read and emptied by whoever measures.
export const took={}
// B1982: a tile's streets take a worker some tenths of a second, so the next request goes to the one with the least to do.
// Of two with as little the one asked longest ago: a big job counts only once all its parts are sent (B2423).
let turn=0
const pick=()=>{const w=workers.reduce((a,b)=>b.jobs<a.jobs||b.jobs===a.jobs&&(b.turn||0)<(a.turn||0)?b:a);w.turn=++turn;return w}
// B1985: fault-report.js hears an Error in the console; a worker's own says where only beside itself.
const told=e=>console.warn('a tile worker stopped, the page does its work:',Object.assign(Error(e.message||'worker did not start'),e.filename&&{stack:e.filename+':'+e.lineno+':'+e.colno}))
function start(){
  workers=[]
  for(let k=0;k<most&&!broken;k++)one(k)
}
// B1982: what came is put together a little in each picture; whoever asked has it when it is whole.
function take(m,p){
  if(!m.tape)return p.resolve(m)
  bits(pause=>read(m.tape,pause)).then(data=>{m.tape=null;m.data=data;p.resolve(m)},e=>{console.warn('a tile worker\'s answer cannot be read:',e);p.resolve(null)})
}
function one(k){
  let w
  try{w=new Worker(new URL('./tile-worker.js',import.meta.url),{type:'module'})}catch{broken=true;return}
  w.jobs=0
  w.onmessage=({data:m})=>{w.works=true;const p=waiting.get(m.id);if(p){waiting.delete(m.id);w.jobs--;take(m,p)}}
  // A worker that cannot run (no module workers): every request still waiting goes to the page.
  // B1982: one that has worked and stopped (out of memory) gets a new one in its place: the page would do all its work from
  // then on, some 250 ms at a time. Only what it had in hand goes to the page.
  w.onerror=e=>{
    e.preventDefault?.();if(workers[k]!==w)return
    told(e);const anew=w.works&&again++<8
    if(!anew)broken=true
    for(const [id,p] of [...waiting])if(!anew||p.w===w){waiting.delete(id);p.resolve(null)}
    if(anew){w.terminate?.();one(k)}
  }
  workers[k]=w
}
async function direct(name,i,j,signal){
  const r=await fetch(layerUrl(name,i,j),{signal})
  return {ok:r.ok,status:r.status,data:r.ok?await r.json():undefined}
}
export async function layer(name,i,j,signal){
  if(!broken&&!workers)start()
  if(broken)return direct(name,i,j,signal)
  if(signal?.aborted)throw new DOMException('aborted','AbortError')
  const id=++ids,w=pick()
  w.jobs++
  const m=await new Promise(resolve=>{
    waiting.set(id,{resolve,w})
    w.postMessage({id,layer:name,i,j})
    signal?.addEventListener('abort',()=>{if(waiting.has(id)){waiting.delete(id);w.postMessage({abort:id});w.jobs--;resolve({aborted:true})}},{once:true})
  })
  if(m===null)return direct(name,i,j,signal)
  if(m.aborted||signal?.aborted)throw new DOMException('aborted','AbortError')
  if(m.status===0)throw new Error(m.error||'network')
  return {ok:m.status>=200&&m.status<300,status:m.status,data:m.data}
}
// B1982: the points of its streets and houses in one buffer (quick-lists.js).
function send(w,m,job){
  const {lines,over,put}=thin(job)
  try{w.postMessage(lines.rows.length?{...m,lines}:m,over)}finally{put()}
}
// One job of plain data from a worker, under its name there: {done, data, job, late}. done turns true with its data, or without
// where there is no worker or it failed: whoever asked does the job then, or once it is past `late`. A job is copied on this
// thread as it is sent, a big one in parts (the keys of each), a step of the build for each; the worker puts it together.
// to: the worker to ask, else the one with the least to do; out.w and out.id say which it was and by what number (B1982).
function* asking(name,job,ms,parts=[],to){
  const out={done:false,data:null,job,late:performance.now()+ms}
  if(!broken&&!workers)start()
  if(broken){out.done=true;return out}
  const id=++ids,w=to||pick(),rest={...job},got={resolve:m=>{
    if(m?.error)console.warn('a tile worker could not do its '+name+', the page does:',m.error)
    if(m?.data)out.data??=m.data
    out.done=true;const c=took[name]||=[0,0,0];c[0]+=m?.ms||0;c[1]+=performance.now()-asked;c[2]++
  }}
  let asked=performance.now()
  // A build may be given up between the parts: only the last one counts. What cannot be copied (a function got into it) is
  // the page's to do.
  try{
    for(const keys of parts){
      const part={}
      for(const k of keys){part[k]=rest[k];delete rest[k]}
      send(w,{id,part},part);yield
    }
    if(broken||!workers.includes(w)){out.done=true;return out}
    send(w,{id,[name]:rest},rest);got.w=w;asked=performance.now();waiting.set(id,got);w.jobs++;out.w=w;out.id=id
  }catch(e){out.done=true;console.warn('a tile worker cannot take '+name+':',e)}
  return out
}
// Whether there are workers to ask.
export const working=()=>{if(!broken&&!workers)start();return !broken}
// B1672: a tile's ground job (ground-job-rules.js) from a worker. Answers {done:false} at once, to be asked again:
// done turns true with its data. Without workers, or if the worker fails, take() does it here. B1982: a busy worker is waited for, as
// with the others: after 2 s, while both had the houses and streets of a city tile in hand, the page did it all in one picture.
export const ground=job=>Object.assign(finish(asking('ground',job,20000)),{take(){return this.data||(this.done=true,this.data=groundJob(job))}})
// B1982: a tile's streets (street-job-rules.js); road-mesh.js laid() lays them on the page when no worker did.
// A busy worker is waited for: the page would take as long, and hold the game up meanwhile.
export const streets=job=>asking('streets',job,20000,[['solids','lots','tracks','rails','trams','areas','stops','crossings','decks','ponds']])
// B1982: a tile's houses (house-job-rules.js), all in one message: what is one object on the page is one there.
export const houses=job=>asking('houses',job,20000)
// B1982: the rounds of its cars (round-job-rules.js) from the worker that laid these streets, which has kept them. Nobody waits
// where none did: the page finds them then.
export const rounds=(work,asks)=>workers?.includes(work.w)&&asks.length?finish(asking('rounds',{of:work.id,asks},20000,[],work.w)):{done:true,data:null}
// B2302: the shadows under a tile's things (contact-pads-rules.js layPads) from the same worker: rows of numbers there, the mesh's lists
// back. The worker has all that a height hangs on with the streets it laid, and keeps it for this while the switch is on (`on`; on an
// Xbox 10 ms a tile became 0.4). To compare: (await import('./tile-pool.js')).padJobs.on=true or false, for the tiles built from then on. made: the tiles
// whose pads came from a worker, left: those it was asked for and the page laid.
export const padJobs={on:true,made:0,left:0}
export const pads=(work,rows)=>workers?.includes(work.w)?finish(asking('pads',{of:work.id,rows},20000,[],work.w)):{done:true,data:null}
// B1982: the joined meshes of the Christmas market (market-mesh-rules.js), its models and people in parts.
export const market=(job,parts)=>asking('market',job,20000,parts)
// B1982: the side of a tile's streets (street-side-job.js). What names a street goes in the last message, where it is that street.
// In a browser a drive's pictures take 2 to 10 % less script with it, as a computer and as a phone, and leave some 15 % less garbage
// (27.12, three drives each, in turns). On the Xbox it saved nothing, with more long pictures: 42.3 a second with it, 42.8 without.
// To measure it: (await import('./tile-pool.js')).sideJobs.on=true or false, for the tiles built from then on.
export const sideJobs={on:!/xbox/i.test(globalThis.navigator?.userAgent||'')}
export const sides=job=>asking('sides',job,20000,[['solids','blocks','around','details','stone'],['loose','models','props','held','addresses','plates','cover']])
// B1982: the mesh of a big building with a model of its own (landmark-mesh-rules.js), its lists handed over uncopied.
export const landmark=job=>asking('landmark',job,20000)
// B2422: a square of the far country level (far-make-rules.js), its numbers as they are, handed over uncopied. null: there is no worker, or it failed.
export function far(job){
  if(!broken&&!workers)start()
  if(broken)return Promise.resolve(null)
  const id=++ids,w=pick();w.jobs++
  return new Promise(resolve=>{waiting.set(id,{w,resolve:m=>{if(m?.error)console.warn('a tile worker could not make a far square:',m.error);resolve(m?.data||null)}});w.postMessage({id,far:job})})
}
// B1982: a car's body with its dents (dent-shape-rules.js).
export const dents=job=>asking('dents',job,8000)
