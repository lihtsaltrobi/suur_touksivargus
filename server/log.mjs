// B1365: the server's log, one JSON line per event: info to stdout, warn and error to stderr, so
// `docker logs touks... | jq` reads it. Callers pass ids, codes and counts, never message bodies;
// strings are cut at 200 characters and a player name at 40, an address is only ever a short hash.
import {createHash,randomBytes} from 'node:crypto'
import {clientIp} from './conn-limit.mjs'

const root=new URL('..',import.meta.url).href
export function log(level,event,fields={}){
  try{
    const o={ts:new Date().toISOString(),level,event}
    for(const [k,v] of Object.entries(fields))if(v!==undefined&&!(k in o))o[k]=typeof v==='string'?v.slice(0,k==='name'?40:200):v
    ;(level==='info'?process.stdout:process.stderr).write(JSON.stringify(o)+'\n')
  }catch{} // logging never takes the server down
}

// The first line of an error and where it was thrown in our code (file:line from the repo root).
export function fault(e){
  const [line,...stack]=String(e?.stack||e).split('\n')
  const at=stack.find(l=>l.includes('file:'))?.trim().replace(/^at /,'').replace(root,'')
  return {error:line,at}
}

// At most one line per key and window; the first line after a quiet spell, or end(key) when the
// connection goes, carries how many were left out. A flood costs one line a minute, not one per packet.
export function throttle(ms=60000){
  const seen=new Map()
  const hit=(level,event,fields={},key=event)=>{
    const now=Date.now(),k=seen.get(key)
    if(k&&now<k.until){k.dropped++;k.last=[level,event,fields];return false}
    if(seen.size>=1000)for(const [x,v] of seen)if(now>=v.until)seen.delete(x)
    log(level,event,k?.dropped?{...fields,dropped:k.dropped}:fields)
    seen.set(key,{until:now+ms,dropped:0})
    return true
  }
  const end=key=>{
    const k=seen.get(key);seen.delete(key)
    if(k?.dropped){const [level,event,fields]=k.last;log(level,event,{...fields,dropped:k.dropped})}
  }
  return {hit,end}
}

// A per-process hash of the client's address: the same visitor reads the same within one run, but the
// address can't be read back or matched across restarts. B1370: the address is clientIp's, so a client
// can't pick its own tag by writing X-Forwarded-For.
const salt=randomBytes(16)
export function ipTag(req){
  const ip=clientIp(req)
  return ip?createHash('sha256').update(salt).update(ip).digest('hex').slice(0,10):undefined
}
