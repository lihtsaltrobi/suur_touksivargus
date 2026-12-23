// B1927: the banks of road bridges whose streets lie lower than the water in the 18.75 m elevation model, which misses a
// dam or an embankment a road wide: written to server/bridge-banks.json in the grades.json format (server/geo.mjs adds
// them to the measured lines). Each street that goes on from such a bridge, and each that leaves it, gets a line of kind
// ground at its height in Maa- ja Ruumiamet's 1 m laser ground (dtm-1), for as long as that lies over the model; the
// ground is only raised, never cut. The bridge itself then runs level between its real ends (server/bridge-levels.mjs).
//   node dev/bridge-water.mjs --json .debug/water.json && node tools/bridge-banks.mjs .debug/water.json [x,z to leave out ...]
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {archiveWays,data,E,N,get,inverse,useElevationCache} from '../server/geo.mjs'
import {raster} from '../server/land.mjs'
import {gridHeight} from '../server/rail-defaults.mjs'
import {simplify,lengthOf} from './bridge-decks.mjs'

const out=new URL('../server/bridge-banks.json',import.meta.url),[file,...skip]=process.argv.slice(2)
const cache=new URL('../.debug/elevation.sqlite',import.meta.url).pathname
if(existsSync(cache))useElevationCache(cache)
const every=3,least=.15,most=250,over=.3 // over: a bridge ends at least this far over its water
const far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),same=(p,q)=>far(p,q)<.06
// A line of [x,z,h] without its first metres, 5 m of it kept.
function trim(line,cut){
  for(let k=1,s=0,m=Math.min(cut,lengthOf(line)-5);m>0&&k<line.length;k++){
    const [p,q]=[line[k-1],line[k]],l=far(p,q)
    if(s+l>m){const f=(m-s)/l;return [p.map((v,i)=>v+(q[i]-v)*f),...line.slice(k)]}
    s+=l
  }
  return line
}
// Where the line of a bridge's end begins: its round head covers the end over the whole street and reaches a cell of the
// ground mesh (3.1 m) in under the deck, for the mesh fell away from the end and the deck's own height is taken there.
// Not so far where the deck falls away from this end: it is as high as the end all over, and would stand over the deck.
function start(line,bridge,half,L,at){
  const other=[bridge.line[0],bridge.line.at(-1)].sort((p,q)=>far(q,line[0])-far(p,line[0]))[0],fall=Math.max(1e-6,line[0][2]-at(...other))/L
  const wide=bridge.width/2+1,back=Math.sqrt(Math.max(0,half*half-wide*wide))-Math.min(3.2,L*.4,Math.max(.5,.05/fall))
  if(back>=0)return trim(line,back)
  const [p,q]=line,l=far(p,q)||1
  return [[p[0]+(q[0]-p[0])/l*back,p[1]+(q[1]-p[1])/l*back,p[2]],...line]
}
const left=skip.map(s=>s.split(',').map(Number))
const list=JSON.parse(readFileSync(file)).filter(b=>b.under>.005&&!left.some(p=>far(p,[b.x,b.z])<60))
const fixes=existsSync(out)?JSON.parse(readFileSync(out)).fixes:[]
const model=async(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300),g=await data('terrain',i,j);if(!g)throw Error('no ground');return gridHeight(g,i*300,j*300,x,z)}
// The laser ground round a place: the mean of 3 x 3 m.
async function laser(x,z,r){
  const e0=Math.floor(E+x-r),n1=Math.ceil(N-z+r),w=2*r
  const g=raster(Buffer.from(await (await get('https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-w,e0+w,n1]+'&WIDTH='+w+'&HEIGHT='+w,30000)).arrayBuffer()))
  return (x,z)=>{
    const u=Math.floor(E+x-e0),v=Math.floor(n1-(N-z));let sum=0
    if(u<1||v<1||u>w-2||v>w-2)return NaN
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)sum+=g.read(u+a,v+b)
    return sum/9
  }
}
for(const b of list){
  const i=Math.round(b.x/300),j=Math.round(b.z/300),seen=new Map()
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const w of await archiveWays(i+u,j+v)||[])if((w.width>=4||w.bridge)&&!w.passage&&w.line?.length>1)seen.set(JSON.stringify(w.line),w)
  const ways=[...seen.values()],near=w=>{let d=Infinity;for(let k=1;k<w.line.length;k++){const [p,q]=[w.line[k-1],w.line[k]],l=far(p,q)||1,f=Math.max(0,Math.min(1,((b.x-p[0])*(q[0]-p[0])+(b.z-p[1])*(q[1]-p[1]))/l/l));d=Math.min(d,Math.hypot(p[0]+(q[0]-p[0])*f-b.x,p[1]+(q[1]-p[1])*f-b.z))}return d}
  const bridge=ways.filter(w=>w.bridge).sort((p,q)=>near(p)-near(q))[0]
  if(!bridge||near(bridge)>1){console.warn('no bridge at',b.x,b.z);continue}
  // A path's end by the water is raised by the server (foot-ramps.mjs onShore()), a street's is not.
  if(bridge.width<4&&!ways.some(w=>!w.bridge&&w.line.some(p=>same(p,bridge.line[0])||same(p,bridge.line.at(-1)))))continue
  const at=await laser(b.x,b.z,450),L=lengthOf(bridge.line),lines=[],used=new Set(),floor=b.level==null?-Infinity:b.level+over
  const todo=[bridge.line[0],bridge.line.at(-1)].map(p=>({p,gone:0,end:true}))
  while(todo.length){
    const {p,gone,end}=todo.shift()
    for(const w of ways)if(!w.bridge)for(let k=0;k<w.line.length;k++)if(same(w.line[k],p))for(const line of [w.line.slice(k),w.line.slice(0,k+1).reverse()]){
      const id=line.length>1&&[line[0],line[1]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' ')
      if(!id||used.has(id))continue
      const pts=[];let s=0,low=0,nodes=[]
      walk:for(let k=1;k<line.length;k++){
        const l=far(line[k-1],line[k]),n=Math.max(1,Math.ceil(l/every))
        used.add([line[k-1],line[k]].map(q=>q.map(v=>v.toFixed(1)).join()).sort().join(' '))
        for(let e=pts.length?1:0;e<=n;e++){
          const x=line[k-1][0]+(line[k][0]-line[k-1][0])*e/n,z=line[k-1][1]+(line[k][1]-line[k-1][1])*e/n,g=await model(x,z)
          let h=at(x,z)
          if(!Number.isFinite(h))break walk
          if(end&&s+l*e/n<4){for(const d of [1,2,3,4]){const v=at(x+(line[k][0]-line[k-1][0])*d/l,z+(line[k][1]-line[k-1][1])*d/l);if(v>h)h=v}
            h=Math.max(h,floor)}
          low=h<g+least?low+l/n:0
          pts.push([x,z,h])
          if(low>12||gone+s+l*e/n>most)break walk
        }
        s+=l;nodes.push({p:line[k],gone:gone+s})
      }
      // Back to the last point that lies over the model.
      while(pts.length){const [x,z,h]=pts.at(-1);if(h>await model(x,z)+least)break;pts.pop()}
      if(pts.length<2)continue
      const total=lengthOf(pts);for(const n of nodes)if(n.gone-gone<=total+.1)todo.push(n)
      const width=w.width+(w.width>=6?7:4),line2=end?start(pts,bridge,width/2,L,at):pts
      if(line2.length<2)continue
      // It ends about where the model comes up to it; cut off before that, on a slope of 1 in 10.
      const [x,z,h]=line2.at(-1),ease=Math.max(2,Math.min(30,lengthOf(line2)/2,(h-await model(x,z))*10))
      lines.push({kind:'ground',name:w.name||'tee',width,blend:[0,+ease.toFixed(1)],line:simplify(line2,.3,.08).map(([x,z,h])=>[+(E+x).toFixed(1),+(N-z).toFixed(1),+h.toFixed(2)])})
    }
  }
  if(!lines.length){console.warn('nothing over the model at',b.x.toFixed(0),b.z.toFixed(0));continue}
  const [x,z]=bridge.line[0],[lon,lat]=inverse(x,z),id='bank-'+Math.round(E+x)+'-'+Math.round(N-z)
  const old=fixes.findIndex(f=>f.id===id);if(old>=0)fixes.splice(old,1)
  fixes.push({id,place:(bridge.name||'bridge')+' ('+lat.toFixed(5)+' N '+lon.toFixed(5)+' E; game x '+Math.round(x)+' z '+Math.round(z)+')',retrieved:new Date().toISOString().slice(0,10),lines})
  console.log(id,bridge.name||'','was',b.under.toFixed(2),'m under;',lines.length,'lines,',Math.round(lines.reduce((s,l)=>s+lengthOf(l.line),0)),'m')
}
const about=['B1927: the ground under the streets at road bridges whose banks the 18.75 m elevation model lays lower than their water (tools/bridge-banks.mjs), in the grades.json format: kind ground, only raised.',
  'Source: Maa- ja Ruumiamet dtm-1 (WCS), EH2000 heights, open data licence; the streets are © OpenStreetMap contributors, ODbL 1.0.']
writeFileSync(out,JSON.stringify({about,fixes},null,1).replace(/\[\n\s+([-\d.]+),\n\s+([-\d.]+)(?:,\n\s+([-\d.]+))?\n\s+\]/g,(_,a,b,c)=>'['+a+','+b+(c!==undefined?','+c:'')+']')+'\n')
process.exit(0)
