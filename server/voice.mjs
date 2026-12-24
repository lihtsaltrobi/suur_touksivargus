// B1936: which spoken lines have a clip on disk now (public/voice/<id>.ogg). The page asks only for these (/voice/ids.json),
// so a line written but not read aloud yet is no 404 in the console, and new clips need no list of their own to be kept.
import {readdir} from 'node:fs/promises'
export function clipList(dir='public/voice',keep=60000){
  let text=null,at=-Infinity
  return async(now=Date.now())=>{
    if(text===null||now-at>=keep){
      at=now
      const names=await readdir(dir).catch(()=>[])
      text=JSON.stringify(names.filter(n=>/^[\w-]+\.ogg$/.test(n)).map(n=>n.slice(0,-4)).sort())
    }
    return text
  }
}
