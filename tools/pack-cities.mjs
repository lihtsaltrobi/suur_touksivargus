// Usage: node tools/pack-cities.mjs areas.json [--belt]
import {readFileSync,writeFileSync} from 'node:fs'
import {deflateRawSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {surfaceClass} from '../public/road-surface.js'
const {areas,source}=JSON.parse(readFileSync(process.argv[2]))
const tiles=new Map()
function tile(i,j){
  const key=i+','+j
  if(!tiles.has(key))tiles.set(key,{ways:[],blocks:[]})
  return tiles.get(key)
}
function line(points){
  return points.map(project).map(p=>p.map(x=>Math.round(x*10)/10))
    .filter(([x,z],i,a)=>!i||x!==a[i-1][0]||z!==a[i-1][1])
}
for(const {ways,blocks} of Object.values(areas)){
  for(const [points,width,name,bridge,passage,made] of ways){
    const path=line(points),surface=surfaceClass(made)
    // Keep complete short ways so traffic can follow a road beyond a tile edge.
    for(let start=0;start<path.length-1;start+=48){
      const road={line:path.slice(start,start+49),width,name}
      if(bridge)road.bridge=true
      // B1411: asphalt, the most of them, goes without.
      if(surface!=='asphalt')road.surface=surface
      // B951: extracts that record passages say so for every way, so the road wins over a house elsewhere.
      if(passage!==undefined)road.passage=!!passage
      const seen=new Set(),pad=width/2+2
      for(let k=1;k<road.line.length;k++){
        const [x,z]=road.line[k-1], [u,v]=road.line[k]
        for(let i=Math.round((Math.min(x,u)-pad)/300);i<=Math.round((Math.max(x,u)+pad)/300);i++){
          for(let j=Math.round((Math.min(z,v)-pad)/300);j<=Math.round((Math.max(z,v)+pad)/300);j++){
            const t=tile(i,j)
            if(!seen.has(t))t.ways.push(road)
            seen.add(t)
          }
        }
      }
    }
  }
  for(const [points,h] of blocks){
    const path=line(points)
    if(path.length<4)continue
    const [x,z]=path[0]
    tile(Math.round(x/300),Math.round(z/300)).blocks.push({line:path,h})
  }
}
let offset=0
const index={},chunks=[]
for(const [key,t] of tiles){
  const bytes=deflateRawSync(JSON.stringify(t),{level:9})
  index[key]=[offset,bytes.length]
  chunks.push(bytes)
  offset+=bytes.length
}
const base=new URL('../server/',import.meta.url)
const name=process.argv.includes('--belt')?'belt':'cities'
writeFileSync(new URL(name+'.bin',base),Buffer.concat(chunks))
writeFileSync(new URL(name+'.json',base),JSON.stringify({source,index})+'\n')
console.log(tiles.size+' tiles, '+offset+' bytes')
