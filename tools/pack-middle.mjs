// B2154: node tools/pack-middle.mjs --from http://127.0.0.1:8552 [--tiles i0,j0,i1,j1 | --files a,b;a,b] [--out .cache/middle]
// Makes the files of the middle level (public/middle-rules.js): each full tile is built here by the game's own city() from what a running
// server answers for it, and what stands in it is made simpler (tools/middle-reduce.mjs). So its streets, houses, roofs and paint are those one lands
// among. What is asked for is whole files: 4 x 4 tiles each. The numbers of each file go to the console.
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {brotliCompressSync,gzipSync,constants} from 'node:zlib'
import {FILE,LEVELS,TILE,encode,fileOf,indexes,nameOf} from '../public/middle-rules.js'
import {inputs} from '../server/middle.mjs'

const arg=(name,fallback)=>{const k=process.argv.indexOf('--'+name);return k>0?process.argv[k+1]:fallback}
const from=arg('from','http://127.0.0.1:8552').replace(/\/$/,''),out=arg('out','.cache/middle'),[i0,j0,i1,j1]=arg('tiles','0,-4,15,11').split(',').map(Number)
// The page's own addresses are asked of the server. The aerial photo and the city model's bridges are not part of it.
const real=globalThis.fetch
globalThis.fetch=(u,o)=>typeof u==='string'&&u.startsWith('/')?real(from+u,o):real(u,o)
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

// The full tile i, j, built from all its layers; null where there is no map.
async function built(i,j){
  const town=city(new T.Group(),[],()=>()=>true),x=i*TILE,z=j*TILE,since=performance.now(),{warn}=console
  console.warn=()=>{}
  try{
    while(performance.now()-since<60000){
      town.update(x,z,(performance.now()-since)/1000,[],undefined,true)
      const t=town.current(x,z)
      // Only this one: its neighbours are not built, nor what they ask for waited for.
      for(const q of town.tiles.values())if(q!==t&&!q.failed){q.controller.abort();q.failed=true;q.dirty=q.ready=false}
      if(t.built&&!t.dirty&&t.layers.every(l=>t.arrived.has(l)))return t
      await new Promise(f=>setTimeout(f,2))
    }
    return null
  }finally{console.warn=warn;for(const t of town.tiles.values())t.controller.abort()}
}

const [a0,b0]=fileOf(i0,j0),[a1,b1]=fileOf(i1,j1),br=(b,quality=11)=>brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:quality,[constants.BROTLI_PARAM_LGWIN]:22,[constants.BROTLI_PARAM_SIZE_HINT]:b.length}})
// index.json: what the files were made from, and the name of each by what is in it. A file made anew has another name, and the old one goes.
const index=join(out,'index.json'),had=existsSync(index)?JSON.parse(readFileSync(index)):null,made=await inputs(),list={inputs:made,files:had?.inputs===made?had.files:{}}
// Those made from something else are of no use, and go.
if(had&&had.inputs!==made)for(const [key,hash] of Object.entries(had.files))for(const end of ['.br','.gz'])rmSync(join(out,`${key}.${hash}.mid${end}`),{force:true})
const sum=LEVELS.map(()=>({files:0,tiles:0,raw:0,br:0,triangles:0,trees:0})),start=performance.now()
const jobs=arg('files','')?arg('files').split(';').map(f=>f.split(',').map(Number)):Array.from({length:(a1-a0+1)*(b1-b0+1)},(_,k)=>[a0+k%(a1-a0+1),b0+Math.floor(k/(a1-a0+1))])
for(const [a,b] of jobs){
  const tiles=new Map()
  for(let j=b*FILE;j<(b+1)*FILE;j++)for(let i=a*FILE;i<(a+1)*FILE;i++){
    const t=await built(i,j)
    if(t)tiles.set(i+','+j,reduce(t,(x,z)=>terrain(t,x,z)));else console.log('no tile',i,j)
  }
  for(const [level,{tiles:n}] of LEVELS.entries()){
    const squares=[]
    for(let q=0;q<FILE/n;q++)for(let p=0;p<FILE/n;p++){
      const s=square(level,(a*FILE)/n+p,(b*FILE)/n+q,tiles);if(s)squares.push(s)
    }
    if(!squares.length)continue
    const key=nameOf(level,a,b),bytes=encode(level,squares),hash=createHash('sha256').update(bytes).digest('hex').slice(0,10),name=join(out,`${key}.${hash}.mid`),packed=br(bytes),s=sum[level]
    mkdirSync(join(out,String(level)),{recursive:true})
    if(list.files[key]&&list.files[key]!==hash)for(const end of ['.br','.gz'])rmSync(join(out,`${key}.${list.files[key]}.mid${end}`),{force:true})
    // Only packed: a client that takes neither gets it unpacked by the server.
    writeFileSync(name+'.br',packed);writeFileSync(name+'.gz',gzipSync(bytes,{level:9}))
    list.files[key]=hash;writeFileSync(index,JSON.stringify(list))
    const triangles=squares.reduce((m,q)=>m+(indexes({level,ground:{...q.ground,count:0}},'ground').length+q.houses.pattern*6+q.houses.index.length)/3,0),trees=squares.reduce((m,q)=>m+q.trees.tree.length/4,0)
    s.files++;s.tiles+=tiles.size;s.raw+=bytes.length;s.br+=packed.length;s.triangles+=triangles;s.trees+=trees
    console.log(nameOf(level,a,b),`${tiles.size} tiles, ${(bytes.length/1024).toFixed(0)} KB, br ${(packed.length/1024).toFixed(0)} KB (${(packed.length/1024/tiles.size).toFixed(1)} a tile), ${Math.round(triangles)} triangles, ${trees} trees`)
  }
}
for(const [level,s] of sum.entries())console.log(`level ${level}: ${s.files} files, ${s.tiles} tiles; a tile ${(s.raw/s.tiles/1024).toFixed(1)} KB, br ${(s.br/s.tiles/1024).toFixed(1)} KB, ${Math.round(s.triangles/s.tiles)} triangles, ${Math.round(s.trees/s.tiles)} trees`)
console.log(Math.round((performance.now()-start)/1000),'s')
process.exit(0)
