// B2154: the files of the city's middle level (tools/pack-middle.mjs), sent as they lie on the disk: nothing is worked out for a request.
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('..',import.meta.url))
// What the files are made from, as one number: the modules that build a tile (all that city.js draws in), the ones that make it simpler, and the map:
// what geo.mjs answers from, with the archives beside it. Another number: a house may look otherwise now, and the files are of no use.
// Not in it: what the server has asked of others and keeps (the heights of the ground, elevation.sqlite).
export async function inputs(first=['public/city.js','public/streets.js','tools/middle-reduce.mjs','tools/pack-middle.mjs','server/geo.mjs'].map(f=>join(root,f))){
  const seen=new Map(),left=[...first],kept=new Set()
  while(left.length){
    const file=left.pop();if(seen.has(file))continue
    const text=(await readFile(file,'utf8')).replaceAll('\r\n','\n');seen.set(file,text)
    for(const [,to] of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+\.m?js)['"]/g))left.push(join(dirname(file),to))
    for(const [,to] of text.matchAll(/new URL\('(\.[^']+\.(?:json|json\.gz|bin))',\s*import\.meta\.url\)/g))kept.add(join(dirname(file),to))
  }
  const h=createHash('sha256')
  for(const file of [...seen.keys()].sort())h.update(seen.get(file))
  for(const file of [...kept].sort())try{for await(const piece of createReadStream(file))h.update(piece)}catch(e){if(e.code!=='ENOENT')throw e} // one that is not there is left out by geo.mjs too
  return h.digest('hex').slice(0,16)
}
const NAME=/^\/middle\/(\d\/-?\d{1,3}_-?\d{1,3}\.[0-9a-f]{10}\.mid)$/
// Answers a request for /middle/...; false: not one of these. any: files made from something else will do too (a DEBUG server).
export function middle(folder,{any=false,said=console.warn}={}){
  let text=null,asked=0,made=null,told=false // made: worked out once, at the first question; what the server runs does not change under it
  const look=async()=>{
    try{
      const found=JSON.parse(await readFile(join(folder,'index.json'),'utf8')),now=await(made||=inputs()),same=found.inputs===now
      if(!same&&!told){told=true;said(`middle level: made from ${found.inputs}, the city is ${now} now${any?'':': not used'}`)}
      return same||any?JSON.stringify({files:found.files}):null
    }catch{return null}
  }
  // Read again every ten seconds at most; who asks meanwhile gets the same answer.
  const index=()=>{if(!text||Date.now()-asked>10000){asked=Date.now();text=look()}return text}
  return async(path,req,res)=>{
    if(!path.startsWith('/middle/'))return false
    if(path==='/middle/index.json'){
      const list=await index()
      if(!list)res.writeHead(404,{'Cache-Control':'no-store'}).end()
      else res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'}).end(list)
      return true
    }
    const name=NAME.exec(path)?.[1],takes=req.headers['accept-encoding']||''
    if(!name){res.writeHead(404).end();return true}
    const how=/\bbr\b/.test(takes)?'br':'gz'
    let bytes
    try{bytes=await readFile(join(folder,`${name}.${how}`))}catch{res.writeHead(404,{'Cache-Control':'no-store'}).end();return true}
    const plain=how==='gz'&&!/\bgzip\b/.test(takes)
    const body=plain?gunzipSync(bytes):bytes
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':body.length,'Cache-Control':'public,max-age=31536000,immutable',Vary:'Accept-Encoding',...(plain?{}:{'Content-Encoding':how==='gz'?'gzip':'br'})})
    res.end(body)
    return true
  }
}
