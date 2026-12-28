// B2154: node --max-old-space-size=3072 tools/pack-middle.mjs --from http://127.0.0.1:8552 (--city | --tiles i0,j0,i1,j1 | --files a,b;a,b) [--out .cache/middle]
// Makes the files of the middle level (docs/middle-level.md, public/middle-rules.js): each full tile is built here by the game's own city() from
// what a running server answers for it, and what stands in it is made simpler (tools/middle-reduce.mjs). So its streets, houses, roofs and paint
// are those one lands among. What is asked for is whole files: 4 x 4 tiles each. Those made before from the same map and with the same FORMAT are
// left as they are (without built.json: not), so it can be stopped at any time and goes on where it was. It ends with 0: all there; 3: its memory is
// full, start it again; 1: some could not be made, for want of the map's answers.
//   node tools/pack-middle.mjs --archive middle.bin --address https://… [--part]
// Puts them into one archive and writes server/middle-pack.json for it; needs no server.
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {constants as system,setPriority} from 'node:os'
import {join} from 'node:path'
import {brotliCompressSync,constants} from 'node:zlib'
import {getHeapStatistics} from 'node:v8'
import {FILE,FORMAT,LEVELS,TILE,encode,fileOf,indexes,nameOf} from '../public/middle-rules.js'
import {pack} from '../server/middle-pack.mjs'
import {mapNumber} from './middle-map.mjs'

const arg=(name,fallback)=>{const k=process.argv.indexOf('--'+name);return k>0?process.argv[k+1]:fallback},given=name=>process.argv.includes('--'+name)
const from=arg('from','http://127.0.0.1:8552').replace(/\/$/,''),out=arg('out','.cache/middle'),CITY=JSON.parse(readFileSync(new URL('./middle-city.json',import.meta.url)))
const index=join(out,'index.json'),stateFile=join(out,'built.json'),read=f=>existsSync(f)?JSON.parse(readFileSync(f)):null
if(given('archive')){
  const done=read(stateFile)?.done||{},lack=CITY.filter(f=>!done[f.join()])
  if(lack.length&&!given('part')){console.log(`${lack.length} of the city's ${CITY.length} files are not made yet: ${lack.slice(0,5).join(' ')} … (--part: all the same)`);process.exit(1)}
  const made=await pack(out,arg('archive'))
  writeFileSync(new URL('../server/middle-pack.json',import.meta.url),JSON.stringify({address:arg('address',''),...made})+'\n')
  console.log(made);process.exit(0)
}
if(getHeapStatistics().heap_size_limit>3.3*2**30){console.log('start it with node --max-old-space-size=3072: this computer is others\' too');process.exit(2)}
setPriority(system.priority.PRIORITY_BELOW_NORMAL)
const RSS=2*2**30 // some 170 MB stay behind of every file; starting again takes ten seconds
// The page's own addresses are asked of the server. The aerial photo and the city model's bridges are not part of it.
const real=globalThis.fetch
// What did not come is kept count of: a house on ground whose height was not to be had must not get into a file. (streets and houses are often
// rightly not there; water is late while its levels are worked out, and is then asked for again.)
const lacking=new Map(),NEEDED=/^\/(tile|terrain|cover|water|oldtown)\//
globalThis.fetch=async(u,o)=>{
  if(typeof u!=='string'||!u.startsWith('/'))return real(u,o)
  const needed=NEEDED.test(u);if(needed)lacking.set(u,'no answer')
  const answer=await real(from+u,o)
  if(needed){if(!answer.ok)lacking.set(u,answer.status);else if(u.startsWith('/water/')&&answer.headers.get('cache-control')==='no-store')lacking.set(u,'late');else lacking.delete(u)}
  return answer
}
const {T}=await import('../public/art.js'),{city}=await import('../public/city.js'),{terrain}=await import('../public/streets.js')
const {reduce,square}=await import('./middle-reduce.mjs')
// Signs and labels are painted on a canvas. Nothing of them is taken, so a canvas that draws nothing will do. Set only now: the modules
// ask as they load whether they are in a page.
const plain=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),stop=()=>({addColorStop(){}})
function canvas(){
  const own={font:'',measureText:t=>({width:String(t).length*12,actualBoundingBoxAscent:16,actualBoundingBoxDescent:4}),getImageData:(x,y,w,h)=>plain(w,h),createImageData:plain,createLinearGradient:stop,createRadialGradient:stop,createPattern:()=>({})}
  const c={width:300,height:150,style:{},addEventListener(){},toDataURL:()=>''},x=new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  own.canvas=c;c.getContext=()=>x
  return c
}
globalThis.document={createElement:canvas,createElementNS:canvas,addEventListener(){},querySelector:()=>null,getElementById:()=>null,fonts:{load:async()=>[],ready:Promise.resolve(),addEventListener(){}},body:{append(){}},documentElement:{style:{}}}

// The full tile i, j, built from all its layers.
async function built(i,j){
  const town=city(new T.Group(),[],()=>()=>true),x=i*TILE,z=j*TILE,since=performance.now(),{warn}=console
  console.warn=()=>{}
  try{
    for(let whole=false,t;performance.now()-since<60000;){
      // Built once, when all of its layers are in. (In the game what comes later is built in anew, and nothing of a tile tells that this is still under
      // way: 95 tiles of the city stood on flat ground at first.)
      t=[...town.tiles.values()].find(q=>q.x===x&&q.z===z)
      if(t&&!whole){whole=t.layers.every(l=>t.arrived.has(l));t.ready=t.dirty=whole}
      town.update(x,z,(performance.now()-since)/1000,[],undefined,true)
      t||=town.current(x,z)
      // Only this one: its neighbours are not built, nor what they ask for waited for.
      for(const q of town.tiles.values())if(q!==t&&!q.failed){q.controller.abort();q.failed=true;q.dirty=q.ready=false}
      if(whole&&t.built&&!t.dirty){
        const why=t.layers.map(l=>[l,lacking.get(`/${l}/${i}/${j}`)]).filter(q=>q[1])
        if(!t.grid)why.push(['terrain','unused'])
        if(why.length)throw Error('tile '+i+','+j+' lacks '+why.map(q=>q.join(' ')).join(', '))
        return t
      }
      await new Promise(f=>setTimeout(f,2))
    }
    throw Error('tile '+i+','+j+' took longer than a minute')
  }finally{console.warn=warn;for(const t of town.tiles.values())t.controller.abort()}
}

const br=(b,quality=11)=>brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:quality,[constants.BROTLI_PARAM_LGWIN]:22,[constants.BROTLI_PARAM_SIZE_HINT]:b.length}})
// index.json: the files' number, the map they were made from, and the name of each by what is in it. A file made anew has another name, and the old
// one goes. built.json: which squares of the city are done, and what is in them; one in the open sea has no file.
const map=await mapNumber(),same=q=>q&&q.format===FORMAT&&q.map===map
let list=read(index),state=read(stateFile)
if(!same(list)||!same(state)){
  for(const [key,hash] of Object.entries(list?.files||{}))for(const end of ['.br','.gz'])rmSync(join(out,`${key}.${hash}.mid${end}`),{force:true})
  list={format:FORMAT,map,files:{}};state={format:FORMAT,map,done:{}}
}
const area=()=>{const [i0,j0,i1,j1]=arg('tiles').split(',').map(Number),[a0,b0]=fileOf(i0,j0),[a1,b1]=fileOf(i1,j1);return Array.from({length:(a1-a0+1)*(b1-b0+1)},(_,k)=>[a0+k%(a1-a0+1),b0+Math.floor(k/(a1-a0+1))])}
const jobs=given('city')?CITY:given('files')?arg('files').split(';').map(f=>f.split(',').map(Number)):given('tiles')?area():[]
if(!jobs.length){console.log('which ones? --city, --tiles or --files');process.exit(2)}
const start=performance.now(),whole=([a,b])=>state.done[a+','+b]&&LEVELS.every((_,l)=>{const h=list.files[nameOf(l,a,b)];return !h||existsSync(join(out,`${nameOf(l,a,b)}.${h}.mid.br`))})
const left=jobs.filter(q=>!whole(q)),failed=[]
console.log(`${left.length} of ${jobs.length} files to make`)
let count=0,full=false
for(const [a,b] of left){
  if(process.memoryUsage().rss>RSS){full=true;break}
  const tiles=new Map()
  files:for(let j=b*FILE;j<(b+1)*FILE;j++)for(let i=a*FILE;i<(a+1)*FILE;i++){
    let t=null
    for(let k=0;k<4&&!t;k++)try{t=await built(i,j)}catch(e){if(k===3)failed.push([a,b,e.message]);else await new Promise(f=>setTimeout(f,7000))}
    if(!t)break files
    tiles.set(i+','+j,reduce(t,(x,z)=>terrain(t,x,z)))
  }
  const sums=[]
  if(tiles.size<FILE*FILE){console.log(...failed.at(-1));continue}
  for(const [level,{tiles:n}] of LEVELS.entries()){
    const squares=[]
    for(let q=0;q<FILE/n;q++)for(let p=0;p<FILE/n;p++){
      const s=square(level,(a*FILE)/n+p,(b*FILE)/n+q,tiles);if(s)squares.push(s)
    }
    if(!squares.length)continue
    const key=nameOf(level,a,b),bytes=encode(level,squares),hash=createHash('sha256').update(bytes).digest('hex').slice(0,10),name=join(out,`${key}.${hash}.mid`),packed=br(bytes)
    mkdirSync(join(out,String(level)),{recursive:true})
    if(list.files[key]&&list.files[key]!==hash)rmSync(join(out,`${key}.${list.files[key]}.mid.br`),{force:true})
    // Only packed: for a client that takes no br the server unpacks it.
    writeFileSync(name+'.br',packed);list.files[key]=hash
    const triangles=squares.reduce((m,q)=>m+(indexes({level,ground:{...q.ground,count:0}},'ground').length+q.houses.pattern*6+q.houses.index.length)/3,0),trees=squares.reduce((m,q)=>m+q.trees.tree.length/4,0)
    sums[level]=[bytes.length,packed.length,Math.round(triangles),trees]
  }
  state.done[a+','+b]=sums;mkdirSync(out,{recursive:true});writeFileSync(index,JSON.stringify(list));writeFileSync(stateFile,JSON.stringify(state));count++
  console.log(`${a},${b}`,sums.map(q=>q?`${(q[0]/1024).toFixed(0)} KB, br ${(q[1]/1024).toFixed(0)} KB`:'empty').join('; '),`(${count} of ${left.length}, ${Math.round((performance.now()-start)/1000)} s, memory ${Math.round(process.memoryUsage().rss/2**20)} MB)`)
}
const all=Object.values(state.done)
for(const level of LEVELS.keys()){
  const [raw,packed,triangles,trees]=[0,1,2,3].map(k=>all.reduce((m,q)=>m+(q[level]?.[k]||0),0)),n=all.length*FILE*FILE
  console.log(`level ${level}: ${all.length} files, ${(raw/2**20).toFixed(1)} MB, br ${(packed/2**20).toFixed(1)} MB; a tile ${(raw/n/1024).toFixed(1)} KB, br ${(packed/n/1024).toFixed(1)} KB, ${Math.round(triangles/n)} triangles, ${Math.round(trees/n)} trees`)
}
if(full)console.log('the memory is full: start it again, it goes on from here')
if(failed.length)console.log(failed.length,'files not made')
process.exit(full?3:failed.length?1:0)
