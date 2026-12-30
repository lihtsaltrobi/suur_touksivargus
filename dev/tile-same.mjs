// B2302: whether a change of how tiles are built leaves what is built the same, to the last bit. The whole of city.js builds real tiles
// (server/cities.bin) in plain node, on a canvas that draws nothing and with a clock of its own; then all of the tile is written down: every list of
// numbers of every mesh, its tree, its things, solids, signals, walkers, and where the traffic is at some moments. Not a measurement of time.
// node dev/tile-same.mjs [--root other checkout] [--tiles i,j;i,j] [--season winter] [--out file]     writes a line for each part of it
// --workers: with the tile workers of a browser too, in threads; --pads: those lay the shadows under the things (tile-pool.js padJobs); --sides: and all the
// side of the streets, as in a browser.
// node dev/tile-same.mjs --compare one two
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
if(argv[0]==='--compare'){
  const [a,b]=argv.slice(1,3).map(f=>readFileSync(f,'utf8').split('\n')),apart=[]
  for(let i=0;i<Math.max(a.length,b.length)&&apart.length<12;i++)if(a[i]!==b[i])apart.push(i+1+'\n  '+a[i]?.slice(0,300)+'\n  '+b[i]?.slice(0,300))
  console.log(apart.length?'NOT THE SAME, line '+apart.join('\nline '):'the same: '+a.length+' lines, '+a.at(-1));process.exit(apart.length?1:0)
}
const root=opt('root',new URL('..',import.meta.url).pathname.replace(/^\/(\w:)/,'$1')).replace(/\/$/,''),page=f=>import(pathToFileURL(root+'/public/'+f))
const tiles=opt('tiles','0,0;2,1;9,4').split(';').map(s=>s.split(',').map(Number)),lines=[]
// The same day and the same chances for both; a clock that goes on a little whenever it is looked at.
const DAY=Date.UTC(2026,5,17,9),Real=Date
globalThis.Date=class extends Real{constructor(...a){super(...a.length?a:[DAY])}static now(){return DAY}}
Math.random=()=>.4375
let clock=1000;performance.now=()=>clock+=.02
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const canvas=()=>{
  const c={width:8,height:8,style:{},addEventListener(){},remove(){},setAttribute(){}},own={canvas:c,measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({setTransform(){}})}
  const x=new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}});c.getContext=()=>x;return c
}
if(argv.includes('--workers')){
  const {Worker:Thread}=await import('node:worker_threads')
  const start=`import {parentPort} from 'node:worker_threads'
globalThis.self=globalThis;globalThis.postMessage=(m,over)=>parentPort.postMessage(m,over);globalThis.fetch=async()=>({ok:false,status:404})
const had=[];parentPort.on('message',m=>had.push(m))
await import(SCRIPT);parentPort.removeAllListeners('message');parentPort.on('message',data=>self.onmessage({data}));for(const data of had)self.onmessage({data})`
  globalThis.Worker=class{
    constructor(url){
      this.t=new Thread(new URL('data:text/javascript,'+encodeURIComponent(start.replace('SCRIPT',JSON.stringify(String(url))))));this.t.unref()
      this.t.on('message',data=>this.onmessage({data}));this.t.on('error',e=>{console.log('worker:',e);this.onerror({message:e.message})})
    }
    postMessage(m,over){this.t.postMessage(m,over)}
    terminate(){this.t.terminate()}
  }
}
const {data}=await import('../server/geo.mjs')
const season=opt('season','summer'),{now:today}=await page('season.js');today.season=season
const {city}=await page('city.js'),{T}=await page('art.js'),{G}=await page('game.js'),{faults}=await page('tile-guard.js')
if(argv.includes('--workers')){const pool=await page('tile-pool.js');pool.sideJobs.on=argv.includes('--sides');if(argv.includes('--pads'))pool.padJobs.on=true}
globalThis.document={createElement:canvas,createElementNS:canvas,fonts:{ready:Promise.resolve(),status:'loaded',load:async()=>[]},addEventListener(){}} // after the modules: some ask whether there is a page
globalThis.fetch=async()=>({ok:false,status:404})
const hash=a=>a.constructor.name+a.length+':'+createHash('sha1').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex').slice(0,20)
const number=v=>Object.is(v,-0)?'-0':String(v)
let bytes=0
// Everything that hangs from v, a line a thing; what was met before is told by its number.
function written(top,name){
  const known=new Map(),wait=[[top,name]]
  const short=v=>{
    if(typeof v==='number')return number(v)
    if(typeof v==='string')return JSON.stringify(v)
    if(typeof v==='function')return 'fn'
    if(v===null||typeof v!=='object')return String(v)
    if(ArrayBuffer.isView(v)){bytes+=v.byteLength;return hash(v)}
    if(v.isMaterial)return 'material '+v.type+' '+v.name+' '+(v.color?.getHex()??'')+' '+v.transparent
    if(v.isTexture||v instanceof AbortController||v instanceof Promise||v instanceof WeakMap||v instanceof WeakSet)return v.constructor.name
    if(Array.isArray(v)&&v.length<8&&v.every(q=>typeof q==='number'))return '['+v.map(number)+']'
    // (The litter's cells were counted by a text before B2302, i,j, and are by one number since.)
    if(v instanceof Map&&/^-?\d+,-?\d+$/.test([...v.keys()][0])&&typeof [...v.values()][0]==='number')v=new Map([...v].map(([k,n])=>[k.split(',').reduce((i,j)=>i*4194304+ +j),n]))
    if(!known.has(v)){known.set(v,known.size);wait.push([v,'#'+(known.size-1)])}
    return '#'+known.get(v)
  }
  while(wait.length){
    const [v,at]=wait.pop(),out=[]
    if(Array.isArray(v))for(const q of v)out.push(short(q))
    else if(v instanceof Map||v instanceof Set)for(const q of v)out.push(Array.isArray(q)?q.map(short).join('=>'):short(q))
    else if(v.isBufferAttribute)out.push(short(v.array),v.itemSize,v.normalized,v.isInstancedBufferAttribute)
    else if(v.isObject3D){
      out.push(v.type,v.name,v.visible,v.castShadow,v.receiveShadow,v.renderOrder,v.count,hash(Float64Array.from(v.matrix.elements)),hash(Float64Array.from(v.matrixWorld.elements)))
      for(const k of ['geometry','material','instanceMatrix','instanceColor','userData'])if(v[k])out.push(k+':'+short(v[k]))
      for(const o of v.children)out.push(short(o))
    }else if(v.isBufferGeometry){
      for(const k of Object.keys(v.attributes).sort())out.push(k+':'+short(v.attributes[k]))
      if(v.index)out.push('index:'+short(v.index));out.push(v.drawRange.start,v.drawRange.count)
      if(v.boundingSphere)out.push([...v.boundingSphere.center.toArray(),v.boundingSphere.radius].map(number))
    }else for(const k of Object.keys(v).sort())if(k!=='uuid'&&k!=='id'&&!at.startsWith('tile')||!/^(controller|buildMs|built|arrived|requested|pending|asked|ready|fed)$/.test(k)&&k!=='uuid')out.push(k+':'+short(v[k]))
    lines.push(at+' '+out.join(' '))
  }
}
for(const [i,j] of tiles){
  const it=city(new T.Group(),[],()=>()=>true),x=i*300,z=j*300,raw=structuredClone(await data('tile',i,j));G.after=true
  it.rush(true);let mine=null
  for(let n=0;n<60000&&!mine?.built;n++){
    it.update(x,z,1000,[],undefined,true);mine=[...it.tiles.values()].find(q=>q.x===x&&q.z===z)
    if(!mine.fed){mine.fed=true;mine.pending.tile=raw;mine.grid??=Array.from({length:289},(_,k)=>16+Math.sin(k/9)*2);mine.ready=mine.dirty=true}
    it.build(undefined,5);if(globalThis.Worker||n%50===0)await new Promise(r=>globalThis.Worker?setTimeout(r,2):setImmediate(r))
  }
  if(!mine?.built)throw Error('tile '+i+','+j+' was not built')
  for(const q of it.tiles.values())q.controller.abort()
  mine.g.updateMatrixWorld(true);mine.dynamic.updateMatrixWorld(true)
  const {traffic,walkers,cars,animals,g}=mine,first=lines.length;let meshes=0;g.traverse(o=>{if(o.isMesh)meshes++})
  written(mine,'tile '+i+','+j)
  // The traffic: where each is at some moments.
  for(let time=1000;time<1012;time+=.25){
    const at=traffic.map(tick=>{tick(time,x,z,[],()=>{},[],[]);const o=tick.seated?.actor;if(!o)return '';const {position:p,rotation:r}=o;return [p.x,p.y,p.z,r.x,r.y,r.z].map(number).join(',')})
    lines.push('at '+time+' '+createHash('sha1').update(at.join(' ')).digest('hex')+' '+at.find(q=>q))
  }
  for(const q of walkers)lines.push('way '+q.id+' '+[0,40,300].map(t=>{const p=q.route(1000+t);return number(p.x)+','+number(p.z)}))
  console.log('tile',i,j,'meshes',meshes,'things',mine.things.length,'solids',mine.solids.length,'props',mine.props.length,'walkers',walkers.length,'cars',cars.length,'animals',animals.length,'lines',lines.length-first)
}
if(faults.length)console.log('left out:',faults.map(f=>f.part+': '+f.message+' ('+f.stack.split('\n')[1]?.trim()+')').join('\n'))
lines.push(lines.length+' lines, '+bytes+' bytes of lists, '+faults.length+' parts left out')
console.log(lines.at(-1));if(globalThis.Worker)console.log('pads',JSON.stringify((await page('tile-pool.js')).padJobs))
if(opt('out'))writeFileSync(opt('out'),lines.join('\n'))
process.exit(0)
