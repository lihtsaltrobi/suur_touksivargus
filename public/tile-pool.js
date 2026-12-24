// B1670: the tile workers (tile-worker.js), up to two, fed in turn. layer(name,i,j,signal) answers like a fetch
// followed by json(): {ok,status,data}. Without module workers (Node, an old browser) or once a worker fails to
// start, the page fetches and parses as before, and city.js does the street work itself.
import {groundJob} from './ground-job-rules.js'
import {layerUrl} from './tile-prep-rules.js'
const most=Math.max(1,Math.min(2,(globalThis.navigator?.hardwareConcurrency||2)-1))
let workers=null,broken=typeof Worker==='undefined',next=0,ids=0
const waiting=new Map()
// B1985: fault-report.js hears an Error in the console; a worker's own says where only beside itself.
const told=e=>console.warn('a tile worker stopped, the page does its work:',Object.assign(Error(e.message||'worker did not start'),e.filename&&{stack:e.filename+':'+e.lineno+':'+e.colno}))
function start(){
  workers=[]
  for(let k=0;k<most;k++){
    let w
    try{w=new Worker(new URL('./tile-worker.js',import.meta.url),{type:'module'})}catch{broken=true;return}
    w.onmessage=({data:m})=>{const p=waiting.get(m.id);if(p){waiting.delete(m.id);p.resolve(m)}}
    // A worker that cannot run (no module workers): every request still waiting goes to the page.
    w.onerror=e=>{e.preventDefault?.();told(e);broken=true;for(const p of waiting.values())p.resolve(null);waiting.clear()}
    workers.push(w)
  }
}
async function direct(name,i,j,signal){
  const r=await fetch(layerUrl(name,i,j),{signal})
  return {ok:r.ok,status:r.status,data:r.ok?await r.json():undefined}
}
export async function layer(name,i,j,signal){
  if(!broken&&!workers)start()
  if(broken)return direct(name,i,j,signal)
  if(signal?.aborted)throw new DOMException('aborted','AbortError')
  const id=++ids,w=workers[next++%workers.length]
  const m=await new Promise(resolve=>{
    waiting.set(id,{resolve})
    w.postMessage({id,layer:name,i,j})
    signal?.addEventListener('abort',()=>{if(waiting.has(id)){waiting.delete(id);w.postMessage({abort:id});resolve({aborted:true})}},{once:true})
  })
  if(m===null)return direct(name,i,j,signal)
  if(m.aborted||signal?.aborted)throw new DOMException('aborted','AbortError')
  if(m.status===0)throw new Error(m.error||'network')
  return {ok:m.status>=200&&m.status<300,status:m.status,data:m.data}
}
// B1672: a tile's ground job (ground-job-rules.js) from a worker. Answers {done:false} at once, to be asked again:
// done turns true with its data. Without workers, or if the worker fails or takes over 2 s, take() does it here.
export function ground(job){
  const out={done:false,data:null,take(){return this.data||(this.done=true,this.data=groundJob(job))},late:performance.now()+2000}
  if(!broken&&!workers)start()
  if(broken){out.done=true;return out}
  const id=++ids,w=workers[next++%workers.length]
  waiting.set(id,{resolve:m=>{if(m?.data)out.data??=m.data;out.done=true}})
  w.postMessage({id,ground:job})
  return out
}
