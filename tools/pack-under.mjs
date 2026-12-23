// B1751: which archived car roads run through a mapped passage, and which lie under or over the ground, for the city and
// belt archives (they record no passages) and the country's (passages, not their level). Writes server/under.json.gz:
// {tile: {"x,z;x,z" (a way's first and last point): 1 a passage at ground level, 2 not at ground level, or no road at all (a mall's corridor)}}.
// node tools/pack-under.mjs under.jsonl (from tools/extract-under.py)
import {createReadStream,writeFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {gzipSync} from 'node:zlib'
import {archiveTiles,ruralTiles,project,passage,offGround} from '../server/geo.mjs'

const C=40,grid=new Map(),out={},total=[0,0,0]
for await(const row of createInterface({input:createReadStream(process.argv[2])})){
  const [points,kind,name,tags]=JSON.parse(row),none=/corridor|platform|elevator/.test(kind)
  if(!none&&!passage(tags)&&!(offGround(tags)&&(tags.bridge||'no')==='no'))continue
  const w={line:points.map(p=>project(p)),name,code:none||offGround(tags)?2:1}
  for(const [x,z] of w.line){const k=Math.floor(x/C)+','+Math.floor(z/C);if(!grid.has(k))grid.set(k,new Set());grid.get(k).add(w)}
}
const near=(line,x,z)=>line.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<1.3)
for await(const [i,j,t] of archiveTiles(ruralTiles()))for(const w of t.ways||[]){
  if(w.width<4||w.bridge)continue
  const [a,b]=[w.line[0],w.line.at(-1)],found=[...grid.get(Math.floor(a[0]/C)+','+Math.floor(a[1]/C))||[]].find(o=>{
    const k=near(o.line,...a),l=o.line.findLastIndex(p=>Math.hypot(p[0]-b[0],p[1]-b[1])<1.3)
    return k>=0&&l>=0&&(k!==l||Math.hypot(a[0]-b[0],a[1]-b[1])<1.3)&&(o.name||'')===(w.name||'')
  })
  if(found){(out[i+','+j]??={})[a+';'+b]=found.code;total[found.code]++}
}
writeFileSync(new URL('../server/under.json.gz',import.meta.url),gzipSync(JSON.stringify(out),{level:9}))
console.log(Object.keys(out).length,'tiles,',total[1],'passages,',total[2],'under or over the ground')
