// B1505: the smooth height profiles of the out-of-town car roads (server/road-smooth.mjs), worked out once for
// every tile within --km of the centre and packed into server/road-smooth.json.gz, which server/geo.mjs only
// looks up. Fetches the elevation grids (WCS) on the way; --cache keeps them between runs.
// node tools/smooth-roads.mjs [--km 50] [--cache /tmp/elevation.sqlite] [--jobs 16] [--tiles i,j;i,j…]
// --tiles none: works out nothing anew.
// B2097: --tiles: only these, the rest of the file stays as it is (after a change to a few bridges).
import {readFileSync,writeFileSync,openSync,readSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {data,archiveWays,gradedAt,tileOrigin,useElevationCache} from '../server/geo.mjs'
import {highwayTiles,unpack} from '../server/highway-profile.mjs'
import {prepare,nearest} from '../public/grades.js'
import {roadSmooth,packTiles,smoothTiles} from '../server/road-smooth.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const km=+opt('km',50),jobs=+opt('jobs',16),cache=opt('cache',null)
if(cache)useElevationCache(cache)
const server=new URL('../server/',import.meta.url),r=Math.ceil(km*1000/300)

// The archived tiles in reach: the belt's and those at the head of rural.bin (n, then i,j int16 and size each).
const keys=new Set(Object.keys(JSON.parse(readFileSync(new URL('belt.json',server))).index))
const fd=openSync(new URL('rural.bin',server),'r'),n=Buffer.alloc(4);readSync(fd,n,0,4,0)
const head=Buffer.alloc(n.readUInt32LE(0)*8);readSync(fd,head,0,head.length,4)
for(let k=0;k<head.length;k+=8)keys.add(head.readInt16LE(k)+','+head.readInt16LE(k+2))
const town=(i,j)=>tileOrigin(i,j).startsWith('cities.bin')
// A town tile gets lines only from a road out of town next to it.
const near=(i,j)=>{for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)if(keys.has(u+','+v)&&!town(u,v))return true;return false}
const only=opt('tiles',null)?.split(';'),all=[...new Set([...keys].flatMap(k=>{const [i,j]=k.split(',').map(Number);return [-1,0,1].flatMap(u=>[-1,0,1].map(v=>[i+u,j+v]))})
  .filter(([i,j])=>Math.hypot(i,j)<=r).map(p=>p.join(',')))].map(k=>k.split(',').map(Number)).filter(([i,j])=>near(i,j)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(p=>p.join(',')),todo=only?all.filter(k=>only.includes(k)):all

const smoothAt=roadSmooth({ways:archiveWays,grid:(i,j)=>data('terrain',i,j).catch(()=>null),lines:gradedAt,town})
const tiles=new Map(),t0=Date.now()
if(only)for(const [key,lines] of smoothTiles(JSON.parse(gunzipSync(readFileSync(new URL('road-smooth.json.gz',server))))))if(!todo.includes(key))tiles.set(key,lines)
let next=0,done=0
await Promise.all(Array.from({length:jobs},async()=>{
  while(next<todo.length){
    const key=todo[next++],lines=await smoothAt(...key.split(',').map(Number))
    if(lines.length)tiles.set(key,lines)
    if(++done%500===0)console.log(done+'/'+todo.length,tiles.size+' with lines',Math.round((Date.now()-t0)/1000)+' s')
  }
}))
// B2263: the main and secondary highways have their own (tools/smooth-highways.mjs, to be run first): a profile along one of them goes.
const highway=highwayTiles(unpack(JSON.parse(gunzipSync(readFileSync(new URL('highways.json.gz',server))))));let gone=0
for(const [key,lines] of tiles){
  const net=prepare(highway.get(key)||[],0).filter(g=>!g.over);if(!net.length)continue
  const kept=lines.filter(g=>!g.line.every(([x,z])=>net.some(h=>nearest(h.line,x,z)?.d<3)));gone+=lines.length-kept.length
  if(kept.length)tiles.set(key,kept);else tiles.delete(key)
}
const packed=packTiles([...tiles].sort(([a],[b])=>a<b?-1:1))
writeFileSync(new URL('road-smooth.json.gz',server),gzipSync(JSON.stringify(packed),{level:9}))
console.log(todo.length+' tiles, '+tiles.size+' with smoothed roads, '+gone+' lines along highways left out, '+Math.round((Date.now()-t0)/1000)+' s')
process.exit(0)
