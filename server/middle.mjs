// B2154: the files of the city's middle level (tools/pack-middle.mjs), sent as they lie on the disk: nothing is worked out for a request.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('..',import.meta.url))
// What the files are made from, as one number: the modules that build a tile (all that city.js draws in) and the ones that make it simpler. Another
// number: a house may look otherwise now, and the files are of no use.
export function inputs(first=['public/city.js','public/streets.js','tools/middle-reduce.mjs','tools/pack-middle.mjs'].map(f=>join(root,f))){
  const seen=new Map(),left=[...first]
  while(left.length){
    const file=left.pop();if(seen.has(file))continue
    const text=readFileSync(file,'utf8').replaceAll('\r\n','\n');seen.set(file,text)
    for(const [,to] of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+\.m?js)['"]/g)){const next=join(dirname(file),to);if(!/[\\/]server[\\/]/.test(next))left.push(next)}
  }
  const h=createHash('sha256')
  for(const file of [...seen.keys()].sort())h.update(seen.get(file))
  return h.digest('hex').slice(0,16)
}
const NAME=/^\/middle\/(\d\/-?\d{1,3}_-?\d{1,3}\.[0-9a-f]{10}\.mid)$/
// Answers a request for /middle/...; false: not one of these. any: files made from something else will do too (a DEBUG server).
export function middle(folder,{any=false,said=console.warn}={}){
  let list=null,asked=0
  const index=async()=>{
    if(Date.now()-asked<10000)return list
    asked=Date.now()
    try{
      const found=JSON.parse(await readFile(join(folder,'index.json'),'utf8')),now=inputs()
      if(found.inputs!==now&&!list)said(`middle level: made from ${found.inputs}, the city is ${now} now${any?'':': not used'}`)
      list=found.inputs===now||any?JSON.stringify({files:found.files}):null
    }catch{list=null}
    return list
  }
  return async(path,req,res)=>{
    if(!path.startsWith('/middle/'))return false
    if(path==='/middle/index.json'){
      const text=await index()
      if(!text)res.writeHead(404,{'Cache-Control':'no-store'}).end()
      else res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'}).end(text)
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
