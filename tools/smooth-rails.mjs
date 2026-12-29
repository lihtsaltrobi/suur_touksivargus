// B2261: the smooth height profiles of all railway tracks (server/rail-smooth.mjs) into server/rail-smooth.json.gz, which server/geo.mjs
// only looks up. Fetches the elevation grids along the railways on the way; --cache keeps them between runs. Again after new
// tracks (tools/extract-rails.py) or new measured rail lines (server/grades.json).
// node tools/smooth-rails.mjs [--cache /tmp/elevation.sqlite] [--jobs 6]
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {data,project,gradedAt,useElevationCache} from '../server/geo.mjs'
import {gridHeight} from '../server/rail-defaults.mjs'
import {prepare,surface} from '../public/grades.js'
import {stations,smoother,simplify,pack,size} from '../server/rail-smooth.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},jobs=+opt('jobs',6),cache=opt('cache',null)
if(cache)useElevationCache(cache)
const server=new URL('../server/',import.meta.url),t0=Date.now()
const ways=JSON.parse(gunzipSync(readFileSync(new URL('rails.json.gz',server)))).filter(w=>w.tunnel!=='yes').map(w=>({line:(w.line||w).map(project),over:!!w.bridge,at:null}))
const tiles=new Map(),keyOf=(x,z)=>Math.round(x/size)+','+Math.round(z/size)
for(const w of ways){w.at=stations(w.line);for(const p of w.at)tiles.set(keyOf(p[0],p[1]),null)}
const todo=[...tiles.keys()].sort((a,b)=>{const [i,j]=a.split(',').map(Number),[k,l]=b.split(',').map(Number);return Math.floor(i/8)-Math.floor(k/8)||Math.floor(j/8)-Math.floor(l/8)||i-k||j-l})
let next=0,done=0,none=0
await Promise.all(Array.from({length:jobs},async()=>{
  while(next<todo.length){
    const k=todo[next++],[i,j]=k.split(',').map(Number)
    let g=null;for(let n=0;n<3&&!g;n++){if(n)await new Promise(r=>setTimeout(r,1500*n));g=await data('terrain',i,j).catch(()=>null)}
    if(g)tiles.set(k,{g,i,j,lines:prepare((await gradedAt(i,j)).filter(q=>q.kind==='rail'),0)});else none++
    if(++done%500===0)console.log(done+'/'+todo.length,none+' without heights',Math.round((Date.now()-t0)/1000)+' s')
  }
}))
// A bridge counts only where its deck was measured or laid (gradedAt), else the river under it would pull the track down.
const at=[]
for(const w of ways)for(const p of w.at){
  const t=tiles.get(keyOf(p[0],p[1]));if(!t)continue
  const base=gridHeight(t.g,t.i*size,t.j*size,p[0],p[1]),deck=t.lines.length?surface(t.lines,'rail',p[0],p[1],base):null
  if(w.over&&deck===null)continue
  at.push([p[0],p[1],deck??base,p[3],p[4],deck===null?1:4])
}
const first=smoother(at),laid=ways.flatMap(w=>w.at.map(p=>[p[0],p[1],first(p[0],p[1],p[3],p[4]),p[3],p[4],1])).filter(p=>p[2]!==null)
const smooth=smoother(laid,true),out=[]
let bent=0,n=0
for(const w of ways){
  const line=w.at.map(p=>[p[0],p[1],smooth(p[0],p[1],p[3],p[4])]).filter(p=>p[2]!==null)
  if(line.length<2||line.length<w.at.length*.5)continue
  for(let k=2;k<line.length;k+=2)if(k+2<line.length){bent=Math.max(bent,Math.abs(line[k+2][2]-2*line[k][2]+line[k-2][2]));n++}
  out.push({line:simplify(line),over:w.over})
}
const file=gzipSync(JSON.stringify(pack(out)),{level:9});writeFileSync(new URL('rail-smooth.json.gz',server),file)
console.log(out.length+'/'+ways.length+' tracks, '+out.reduce((s,w)=>s+w.line.length,0)+' points, '+Math.round(file.length/1024)+' kB, the sharpest bend over 10 m steps '+(bent*100).toFixed(1)+' cm, '+none+' tiles without heights, '+Math.round((Date.now()-t0)/1000)+' s')
process.exit(0)
