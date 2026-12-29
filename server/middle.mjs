// B2154: the files of the city's middle level (docs/middle-level.md), sent as they lie on the disk: nothing is worked out for a request.
import {readFile,readdir,stat} from 'node:fs/promises'
import {brotliDecompress} from 'node:zlib'
import {promisify} from 'node:util'
import {dirname,join} from 'node:path'
import {readable} from '../public/middle-rules.js'
import {gate} from './water.mjs'

const unpacked=promisify(brotliDecompress)
// Where they are: beside the databases, so they outlive a release. In a checkout those the tool has made here come first.
export function middlePath(env,made=()=>false){
  if(env.MIDDLE_DIR)return env.MIDDLE_DIR
  if(!env.GRAFFITI_DB||env.GRAFFITI_DB===':memory:'||made('.cache/middle/index.json'))return '.cache/middle'
  return join(dirname(env.GRAFFITI_DB),'middle')
}
// The sets of files in a folder, the one to use first: its own (as the tool leaves them), the one of this name, then the newest. Each brought one
// has a folder of its own (middle-pack.mjs). One made from another map or with other looks is still far better than none; one whose format this
// release cannot read is not there.
export async function sets(root,name){
  const found=[]
  const add=async(dir,rank)=>{
    try{
      const {format,files}=JSON.parse(await readFile(join(dir,'index.json'),'utf8'))
      if(readable(format)&&files&&Object.keys(files).length)found.push({dir,rank,at:(await stat(dir)).mtimeMs,index:JSON.stringify({format,files})})
    }catch{} // not a set, or not a whole one
  }
  await add(root,0)
  for(const e of await readdir(root,{withFileTypes:true}).catch(()=>[]))if(e.isDirectory()&&/^[0-9a-f]{16}$/.test(e.name))await add(join(root,e.name),e.name===name?1:2)
  return found.sort((a,b)=>a.rank-b.rank||b.at-a.at)
}
const NAME=/^\/middle\/(\d\/-?\d{1,3}_-?\d{1,3}\.[0-9a-f]{10}\.mid)$/
// Answers a request for /middle/...; false: not one of these. name: the set this release goes with.
export function middle(root,name){
  let list=null,asked=0
  // Looked through again every ten seconds at most; who asks meanwhile gets the same answer.
  const now=()=>{if(!list||Date.now()-asked>10000){asked=Date.now();list=sets(root,name)}return list}
  const plainly=gate(2) // unpacking takes the threads that the disk is read with
  return async(path,req,res)=>{
    if(!path.startsWith('/middle/'))return false
    if(path==='/middle/index.json'){
      const [best]=await now()
      if(!best)res.writeHead(204,{'Cache-Control':'no-store'}).end() // none yet: nothing wrong, the page draws the skyline
      else res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'}).end(best.index)
      return true
    }
    const file=NAME.exec(path)?.[1]
    let bytes=null
    // A page opened before a new set came still asks for the files of the one before.
    if(file)for(const {dir} of await now())if(bytes=await readFile(join(dir,file+'.br')).catch(()=>null))break
    if(!bytes){res.writeHead(404,{'Cache-Control':'no-store'}).end();return true}
    const br=/\bbr\b/.test(req.headers['accept-encoding']||''),body=br?bytes:await plainly(()=>unpacked(bytes,{maxOutputLength:32<<20}))
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':body.length,'Cache-Control':'public,max-age=31536000,immutable',Vary:'Accept-Encoding',...(br?{'Content-Encoding':'br'}:{})})
    res.end(body)
    return true
  }
}
