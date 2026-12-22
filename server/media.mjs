// B1522: files that may not be in the public repository (songs), served from a folder on the server's own disk beside
// its databases: /var/lib/touks/media in production, ./media in a checkout (git ignores it). Only the names listed
// here are served, as /media/<name>. How to put a file there: deploy/README.md. A file that is not there is a plain
// 404 and the game goes on without it.
import {dirname,join} from 'node:path'
import {open} from 'node:fs/promises'

// name → its type. court.mp3 the song by a small place's basketball court, ski.mp3 the one on the ski slopes (B1065).
export const media={'court.mp3':'audio/mpeg','ski.mp3':'audio/mpeg'}
export const most=12<<20 // bytes: a bigger file is left alone, so one mistake cannot eat the server's memory

// Where the folder is. A test server (OFFLINE or a database in memory) has none unless it is given one.
export function mediaPath(env){
  if(env.MEDIA_DIR)return env.MEDIA_DIR
  if(env.OFFLINE||env.GRAFFITI_DB===':memory:')return null
  return join(dirname(env.GRAFFITI_DB||'.'),'media')
}
// The file's bytes and type, or null: an unknown name, no such file, an empty or too big one.
export async function mediaFile(dir,name){
  if(!dir||!Object.hasOwn(media,name))return null
  let file
  try{
    file=await open(join(dir,name),'r')
    const s=await file.stat()
    if(!s.isFile()||!s.size||s.size>most)return null
    return {type:media[name],bytes:await file.readFile()}
  }catch(e){
    if(['ENOENT','ENOTDIR','EISDIR'].includes(e?.code))return null
    throw e
  }finally{await file?.close()}
}
