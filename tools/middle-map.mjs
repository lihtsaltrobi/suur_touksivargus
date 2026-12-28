// B2154: the map that the middle level is made from, as one number: every data file that the server's geo.mjs, and what it draws in, answers from.
// Not in it: what the server has asked of others and keeps (the ground's heights, elevation.sqlite).
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {dirname,join,relative} from 'node:path'
import {fileURLToPath} from 'node:url'

export async function mapFiles(first=fileURLToPath(new URL('../server/geo.mjs',import.meta.url))){
  const seen=new Set(),left=[first],found=new Set()
  while(left.length){
    const file=left.pop();if(seen.has(file))continue
    seen.add(file);const text=await readFile(file,'utf8')
    for(const [,to] of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+\.m?js)['"]/g))left.push(join(dirname(file),to))
    for(const [,to] of text.matchAll(/new URL\('(\.[^']+\.(?:json|json\.gz|bin))',\s*import\.meta\.url\)/g))found.add(join(dirname(file),to))
  }
  return [...found].sort()
}
export async function mapNumber(files){
  const h=createHash('sha256'),list=files||await mapFiles(),here=fileURLToPath(new URL('..',import.meta.url))
  for(const file of list)try{
    h.update(relative(here,file).replaceAll('\\','/')+'\0')
    // A text file's line ends are the checkout's own.
    if(file.endsWith('.json'))h.update((await readFile(file,'utf8')).replaceAll('\r\n','\n'));else for await(const piece of createReadStream(file))h.update(piece)
  }catch(e){if(e.code!=='ENOENT')throw e} // one that is not there is left out by geo.mjs too
  return h.digest('hex').slice(0,16)
}
