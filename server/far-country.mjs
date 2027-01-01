// B2422: the packed country of the far level (docs/far-country.md, public/far-rules.js): server/far.bin, sent block by block as it lies there.
import {createHash} from 'node:crypto'
import {open} from 'node:fs/promises'
import {FORMAT} from '../public/far-rules.js'

// Answers a request for /far/...; false: not one of these.
export function farCountry(path){
  let file=null
  const opened=()=>file??=(async()=>{
    const f=await open(path),head=Buffer.alloc(20);await f.read(head,0,20,0)
    if(head.toString('latin1',0,4)!=='FAR1')throw Error('not a packed country')
    const [a0,b0,wide,tall]=[4,8,12,16].map(o=>head.readInt32LE(o)),many=wide*tall,raw=Buffer.alloc(many*4);await f.read(raw,0,raw.length,20)
    const at=new Float64Array(many),size=new Uint32Array(many),bits=Buffer.alloc(Math.ceil(many/8)),hash=createHash('sha256');let o=20+raw.length
    for(let k=0;k<many;k++){size[k]=raw.readUInt32LE(k*4);at[k]=o;o+=size[k];if(size[k])bits[k>>3]|=1<<(k&7)}
    for await(const part of f.createReadStream({start:0,autoClose:false}))hash.update(part)
    const name=hash.digest('hex').slice(0,10)
    return {f,a0,b0,wide,tall,at,size,name,index:JSON.stringify({format:FORMAT,name,a0,b0,wide,tall,bits:bits.toString('base64')})}
  })().catch(e=>{console.warn('far country:',e.message);return null})
  return async(url,req,res)=>{
    if(!url.startsWith('/far/'))return false
    const c=await opened()
    if(url==='/far/index.json'){
      if(!c)res.writeHead(204,{'Cache-Control':'no-store'}).end()
      else res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'}).end(c.index)
      return true
    }
    const [,name,a,b]=/^\/far\/([0-9a-f]{10})\/(-?\d{1,3})_(-?\d{1,3})$/.exec(url)||[],i=a-c?.a0,j=b-c?.b0,k=j*c?.wide+i,n=i>=0&&j>=0&&i<c.wide&&j<c.tall?c.size[k]:0
    if(!n){res.writeHead(404,{'Cache-Control':'no-store'}).end();return true}
    const bytes=Buffer.alloc(n);await c.f.read(bytes,0,n,c.at[k])
    // A page opened before this file came gets what there is now, but does not keep it under the old name.
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':n,'Cache-Control':name===c.name?'public,max-age=31536000,immutable':'no-store'}).end(bytes)
    return true
  }
}
