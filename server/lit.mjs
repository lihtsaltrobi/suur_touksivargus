// B1736: which footways, paths and yard streets have lamps of their own in OSM (lit=yes; tools/pack-lit.mjs), so the
// parks are lit at night too. A way narrower than a street gets lit: true when most of it lies along such a way.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const file=new URL('./lit.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{source:'',roads:[],tiles:{}}
export const source=bundle.source
const open=new Map()
const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10]);return line}
const at=key=>(bundle.tiles[key]||[]).map(i=>{if(!open.has(i))open.set(i,unpack(bundle.roads[i]));return open.get(i)})
export const NARROW=5 // metres; a wider one is a street, lit by its own rule (public/markings-rules.js lampLit)

// Whether a lit way runs along a short piece [x, z, dx, dz]: both are from OSM, so the same way lies within a metre or so.
function along([x,z,dx,dz],lines){
  for(const line of lines)for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],ux=line[k][0]-a,uz=line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len||Math.abs(ux*dx+uz*dz)<.97*len)continue
    const t=((x-a)*ux+(z-b)*uz)/len/len
    if(t>-.02&&t<1.02&&Math.abs((x-a)*uz-(z-b)*ux)/len<1.3)return true
  }
  return false
}
// Marks the ways of a tile in place.
export function light(ways,linesAt=at){
  for(const way of ways){
    if(way.width>=NARROW||way.line.length<2)continue
    let total=0,lit=0
    for(let k=1;k<way.line.length;k++){
      const [a,b]=way.line[k-1],[c,d]=way.line[k],len=Math.hypot(c-a,d-b);if(len<.3)continue
      const x=(a+c)/2,z=(b+d)/2,lines=linesAt(Math.round(x/300)+','+Math.round(z/300));total+=len
      if(lines.length&&along([x,z,(c-a)/len,(d-b)/len],lines))lit+=len
    }
    if(lit>total*.5)way.lit=true
  }
  return ways
}
