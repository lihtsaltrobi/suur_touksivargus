// B1979: one broken part (a figure, a sign, a stall) no longer takes its whole tile along. B1962 made a market seller
// throw; city.js dropped all of Raekoja plats for it, and whoever stood near stayed at the loading screen.
//
// part(t,name,fn) and steps(t,name,job) run one part of a tile's build. When it throws, what it had put on the tile is
// taken off again, the fault is told, and the build goes on. A fault is never quiet: console.error for everybody, the
// list in window.test.faults for the checks (dev/tour.mjs), and a red line on the screen under ?test and on a DEBUG server.
import {dispose} from './prims-art.js'

// {part, x, z, tile:[x,z]|null, message, stack, count}: the same fault of the same tile is one row.
export const faults=[]
const most=200,heard=[]
export const onFault=fn=>{heard.push(fn)}
// where: {x,z} of the tile or of the part itself.
export function fault(t,name,e,where=t){
  const x=Math.round(where?.x??t?.x??NaN),z=Math.round(where?.z??t?.z??NaN),tile=Number.isFinite(x)?[Math.round(x/300)*300,Math.round(z/300)*300]:null
  const message=String(e?.message??e),same=faults.find(f=>f.part===name&&f.message===message&&String(f.tile)===String(tile))
  if(same){same.count++;return same}
  const row={part:name,x,z,tile,message,stack:String(e?.stack||''),count:1}
  if(faults.length<most)faults.push(row)
  // "tile" first: what looks for a broken tile in the console finds this too.
  console.error('tile part "'+name+'" left out at '+x+','+z+':',e)
  for(const fn of heard)try{fn(row)}catch{}
  return row
}
// What a part adds to: the two groups and the lists of the tile under construction (city.js assemble()).
const lists=['solids','lids','covers','props','railings','spans','things','lamps','rides','traffic','cars','walkers','animals','pumps','forecourts','keep','benches','standing','decked','bays','berths','plates','numbered']
const mark=t=>({g:t.g?.children.length,d:t.dynamic?.children.length,n:lists.map(k=>t[k]?.length)})
function undo(t,m){
  for(const [g,n] of [[t.g,m.g],[t.dynamic,m.d]])if(g)for(const o of g.children.slice(n))try{dispose(o)}catch{o.removeFromParent()}
  lists.forEach((k,i)=>{if(t[k]?.length>m.n[i])t[k].length=m.n[i]})
}
export function part(t,name,fn,where){
  const m=mark(t)
  try{return fn()}catch(e){undo(t,m);fault(t,name,e,where)}
}
// The same for a job that comes in steps (build-steps.js): yield* steps(t,'turg',market(t,solid)). keep: what it has made
// so far stays (a merging that stopped half way has only drawn less together).
// To measure what the parts of a build take: clocks.of={} fills with name -> [ms, steps, longest, times, ms it waited for
// somebody else, ms it lay there between two steps].
export const clocks={of:null}
function* timed(name,job){
  const c=clocks.of[name]||=[0,0,0,0,0,0];c[3]++
  for(let back;;){const s=performance.now(),q=job.next(back),ms=performance.now()-s;c[0]+=ms;c[1]++;c[2]=Math.max(c[2],ms);if(q.done)return q.value;const left=performance.now();back=yield q.value;c[q.value==='wait'?4:5]+=performance.now()-left}
}
export function* steps(t,name,job,{keep=false,where}={}){
  const m=mark(t);if(clocks.of&&job?.next)job=timed(name,job)
  try{return yield* job}catch(e){if(!keep)undo(t,m);fault(t,name,e,where)}
}
// For a loop whose body is too long for a function of its own: const back=saved(t) … catch(e){back();fault(…)}.
export const saved=t=>{const m=mark(t);return ()=>undo(t,m)}
