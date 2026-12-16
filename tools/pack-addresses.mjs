import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,deflateRawSync} from 'node:zlib'
import {project} from '../public/projection.js'

const base=new URL('../server/',import.meta.url),tiles=new Map()
for(const row of JSON.parse(gunzipSync(readFileSync(new URL('addresses.json.gz',base))))){
  const [x,z]=project(row)
  row[0]=x;row[1]=z
  // Building tiles are keyed by their first vertex. Include a margin for
  // matching address points on the other side of a tile boundary.
  const pad=row.length===4?0:22
  for(let i=Math.round((x-pad)/300);i<=Math.round((x+pad)/300);i++)
    for(let j=Math.round((z-pad)/300);j<=Math.round((z+pad)/300);j++){
      const key=i+','+j
      if(!tiles.has(key))tiles.set(key,[])
      tiles.get(key).push(row)
    }
}
const index={},chunks=[]
let pos=0
for(const [key,rows] of tiles){
  const data=deflateRawSync(JSON.stringify(rows),{level:9})
  index[key]=[pos,data.length];pos+=data.length;chunks.push(data)
}
writeFileSync(new URL('addresses.bin',base),Buffer.concat(chunks))
writeFileSync(new URL('addresses.json',base),JSON.stringify(index)+'\n')
console.log(tiles.size+' tiles, '+pos+' bytes')