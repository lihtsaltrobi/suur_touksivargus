// B1534: the city model tiles packed by tools/pack-i3s.mjs, served as they are stored (gzip). A set is
// server/<name>.bin with its index server/<name>.json ({"i,j":[offset,size]}); a missing set is no tiles.
import {readFileSync,existsSync,openSync,readSync} from 'node:fs'

export function cityModel(name){
  const at=new URL('./'+name+'.json',import.meta.url),bin=new URL('./'+name+'.bin',import.meta.url)
  const index=existsSync(at)?JSON.parse(readFileSync(at,'utf8')):{}
  let fd=null
  return {
    keys:Object.keys(index),
    tile(i,j){
      const e=index[i+','+j]
      if(!e)return null
      fd??=openSync(bin,'r')
      const buf=Buffer.alloc(e[1]);readSync(fd,buf,0,e[1],e[0]);return buf
    }
  }
}
