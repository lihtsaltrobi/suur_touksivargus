// B2154: the middle level's files as one archive (docs/middle-level.md). They are not in the repository: middle-pack.json says where the archive is and
// what it must be, and the server brings it once, in the background, into its own data folder. Until then, and whatever goes wrong, the far
// city is drawn as it was before there was a middle level.
import {createHash} from 'node:crypto'
import {mkdir,open,readFile,readdir,rename,rm,stat,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fault,log} from './log.mjs'
import {readable} from '../public/middle-rules.js'

const SIGN='TOUKSMID',FILE=/^\d\/-?\d{1,3}_-?\d{1,3}\.[0-9a-f]{10}\.mid\.br$/,MOST=200<<20,ONE=8<<20 // bytes: of an archive, of a file in it
// The archive: the sign, the length of its head (4 bytes), the head {format, map, files: [[name, bytes]]}, and the files one after another.
export async function pack(folder,to){
  const {format,map,files}=JSON.parse(await readFile(join(folder,'index.json'),'utf8')),names=Object.keys(files).sort().map(k=>`${k}.${files[k]}.mid.br`),list=[]
  for(const name of names)list.push([name,(await stat(join(folder,name))).size])
  const head=Buffer.from(JSON.stringify({format,map,files:list})),start=Buffer.alloc(12),sum=createHash('sha256'),out=await open(to,'w')
  start.write(SIGN);start.writeUInt32LE(head.length,8)
  let size=0
  try{
    const put=async b=>{sum.update(b);size+=b.length;await out.writeFile(b)}
    await put(start);await put(head)
    for(const name of names)await put(await readFile(join(folder,name)))
  }finally{await out.close()}
  return {size,sha256:sum.digest('hex'),format}
}
async function unpack(from,folder,format){
  const f=await open(from)
  try{
    const total=(await f.stat()).size
    const read=async(n,at)=>{const b=Buffer.alloc(n);let k=0;while(k<n){const {bytesRead}=await f.read(b,k,n-k,at+k);if(!bytesRead)throw Error('the archive ends too soon');k+=bytesRead}return b}
    const start=await read(12,0),length=start.readUInt32LE(8)
    if(start.toString('latin1',0,8)!==SIGN||length>1<<20)throw Error('not an archive of the middle level')
    const head=JSON.parse(await read(length,12)),files={};let at=12+length
    if(head.format!==format)throw Error(`the archive has format ${head.format}, not ${format}`)
    for(const level of [0,1])await mkdir(join(folder,String(level)),{recursive:true})
    for(const [name,n] of head.files){
      if(!FILE.test(name)||!(n>0&&n<=ONE))throw Error('a strange file in the archive')
      await writeFile(join(folder,name),await read(n,at));at+=n
      const [key,hash]=name.split('.');files[key]=hash
    }
    if(at!==total)throw Error('the archive is longer than its files')
    await writeFile(join(folder,'index.json'),JSON.stringify({format,map:head.map,files}))
  }finally{await f.close()}
}
export const nameOf=pack=>pack?.sha256?.slice(0,16)
// What is wrong with middle-pack.json, or nothing.
const wrong=p=>!/^https:\/\//.test(p.address||'')?'address':!/^[0-9a-f]{64}$/.test(p.sha256||'')?'sha256':!(p.size>0&&p.size<=MOST)?'size':!readable(p.format)?'format':null
// Brings the archive into root/<its name>; true: new, false: it was there already.
export async function bring(p,root,{get=fetch,limit=20*60000}={}){
  const bad=wrong(p);if(bad)throw Error('middle-pack.json: '+bad)
  const to=join(root,nameOf(p)),there=()=>stat(join(to,'index.json')).then(()=>true,()=>false)
  if(await there())return false
  // A folder of its own for each try: at a release the old process and the new one run side by side.
  const temp=join(root,`${nameOf(p)}.${process.pid}-${Date.now()}.part`),file=join(temp,'archive')
  await mkdir(temp,{recursive:true})
  try{
    const r=await get(p.address,{signal:AbortSignal.timeout(limit)});if(!r.ok)throw Error('status '+r.status)
    const sum=createHash('sha256'),out=await open(file,'w');let size=0
    try{
      for await(const piece of r.body){
        size+=piece.length;if(size>p.size)throw Error('longer than it should be')
        sum.update(piece);await out.writeFile(piece)
      }
    }finally{await out.close()}
    if(size!==p.size)throw Error(`${size} bytes, not ${p.size}`)
    if(sum.digest('hex')!==p.sha256)throw Error('another sha256')
    await unpack(file,join(temp,'files'),p.format)
    try{await rename(join(temp,'files'),to)}catch(e){if(!await there())throw e;return false} // the other process was first
    return true
  }finally{await rm(temp,{recursive:true,force:true}).catch(()=>{})}
}
// The set in use and the one before it stay: pages opened earlier ask for its files.
export async function tidy(root,name,now=Date.now()){
  const old=[]
  for(const e of await readdir(root,{withFileTypes:true})){
    if(!e.isDirectory()||e.name===name)continue
    const at=(await stat(join(root,e.name)).catch(()=>null))?.mtimeMs??now
    if(/^[0-9a-f]{16}$/.test(e.name))old.push([at,e.name])
    else if(/^[0-9a-f]{16}\.[\d-]+\.part$/.test(e.name)&&now-at>3600000)await rm(join(root,e.name),{recursive:true,force:true})
  }
  for(const [,gone] of old.sort((a,b)=>b[0]-a[0]).slice(1))await rm(join(root,gone),{recursive:true,force:true})
}
// The one this release goes with; null: none has been published yet.
export const packOf=(url=new URL('./middle-pack.json',import.meta.url))=>readFile(url,'utf8').then(JSON.parse).catch(e=>{if(e.code!=='ENOENT')log('warn','middle-pack',fault(e));return null})
// Only the real server brings it (NODE_ENV of its Dockerfile), or one that is told to: a test server must not fetch 45 MB.
export const wants=env=>!env.OFFLINE&&(env.NODE_ENV==='production'||!!env.MIDDLE_FETCH)
// Half a minute after the start, then every hour until it is there. Nothing waits for it.
export function keep(p,root,{first=30000,again=3600000,brought=bring,say=log}={}){
  let timer
  const go=async()=>{
    try{
      const fresh=await brought(p,root)
      if(fresh)say('info','middle-pack',{name:nameOf(p),bytes:p.size})
      await tidy(root,nameOf(p)).catch(()=>{})
    }catch(e){say('warn','middle-pack',fault(e));timer=setTimeout(go,again);timer.unref?.()}
  }
  timer=setTimeout(go,first);timer.unref?.()
  return ()=>clearTimeout(timer)
}
