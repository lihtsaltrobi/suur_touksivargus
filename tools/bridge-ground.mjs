// B2060: the game's ground round every road viaduct (a car bridge over a street or a railway, or a railway bridge over a street) against Maa- ja
// Ruumiamet's laser ground (dtm-1, WCS): within 80 m of the bridge every 3 m, how far the drawn ground stands over the
// real one, and how far the streets climb over it (over 12 m from a bridge, where the laser ground is not the bank it fills in
// under one). Railway bridges over streets count too. "hill" is the ground more than 1.5 m over it: its area and volume, and the line of the grades that made it.
// Real embankments are in the laser ground, so they do not count.
//   node tools/bridge-ground.mjs [--tallinn | --box i0,j0,i1,j1] [--top 20] [--json out.json] [--against old.json] [--dtm dir] [--check]
// "young" is a viaduct whose ends stand less than 2.5 m over what passes under it in the laser ground: it was built after the
// flight, or its map has it where there is none; also one with a deck that the surface model does not know (tools/pack-viaducts.mjs). Its ramps are the game's own (road-defaults.mjs) and no error, so the limits
// are for the others.
// --check ends with an error past the limit below. The laser ground is kept in .debug/dtm (--dtm: another folder).
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {archiveTiles,ruralTiles,archiveWays,tracksAt,railDefaults,measuredLines,E,N,closeCaches} from '../server/geo.mjs'
import {chains,crossings,topOf} from '../server/road-defaults.mjs'
import {raster} from '../server/land.mjs'
import {nearest,shape} from '../public/grades.js'
import {deck,road,terrain,datum} from '../public/streets.js'
import {pageTile} from '../dev/page-tile.mjs'

// The limits of --check, in metres over the real ground: the worst place's 95th percentile and the middle place's (B2060: 7.08 and 2.79
// before, 2.95 and 1.25 after, all of Estonia; B2097: 2.84 and 1.21), and how far any street climbs.
const {tops}=JSON.parse(gunzipSync(readFileSync(new URL('../server/viaducts.json.gz',import.meta.url))))
export const limit={worst:3,median:1.4,climb:2.2}
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const box=argv.includes('--tallinn')?[-44,-28,59,57]:opt('box',null)?.split(',').map(Number),top=+opt('top',20)
const reach=80,half=150,cell=2,every=3,hill=1.5,wait=ms=>new Promise(r=>setTimeout(r,ms))
const dir=opt('dtm',null)?new URL('file://'+opt('dtm')+'/'):new URL('../.debug/dtm/',import.meta.url);mkdirSync(dir,{recursive:true})
let asked=0
async function laser(x,z){
  const e0=Math.round((E+x-half)/2)*2,n1=Math.round((N-z+half)/2)*2,w=2*half/cell,file=new URL(e0+'-'+n1+'.gz',dir)
  let a
  if(existsSync(file)){const b=gunzipSync(readFileSync(file));a=new Float32Array(b.buffer,b.byteOffset,w*w)}
  else for(let k=0;;k++)try{
    const r=await fetch('https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-2*half,e0+2*half,n1]+'&WIDTH='+2*half+'&HEIGHT='+2*half,{signal:AbortSignal.timeout(30000)})
    const {read}=raster(Buffer.from(await r.arrayBuffer()));asked++
    a=Float32Array.from({length:w*w},(_,i)=>read(i%w*cell,Math.floor(i/w)*cell));writeFileSync(file,gzipSync(Buffer.from(a.buffer)));await wait(150);break
  }catch(e){if(k>3)return null;await wait(2000*(k+1))}
  return (x,z)=>{const u=Math.floor((E+x-e0)/cell),v=Math.floor((n1-N+z)/cell);if(u<0||v<0||u>=w||v>=w)return NaN;const h=a[v*w+u];return h>-10&&h<400?h:NaN}
}
const tileOf=(x,z)=>[Math.round(x/300),Math.round(z/300)],mean=l=>l.reduce((s,v)=>s+v,0)/l.length
// The places: crossings under car bridges, those within 60 m of each other one place.
const tiles=[],places=[]
for await(const [i,j,t] of archiveTiles(ruralTiles()))if((!box||i>=box[0]&&i<=box[2]&&j>=box[1]&&j<=box[3])&&t.ways?.some(w=>w.bridge&&w.width>=4))tiles.push([i,j])
for(const [i,j] of tiles){
  const ways=[],tracks=[],seen=new Set()
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    for(const w of await archiveWays(i+u,j+v)||[]){const k=JSON.stringify(w.line);if(!seen.has(k)){seen.add(k);ways.push(w)}}
    for(const t of tracksAt(i+u,j+v)){const k=JSON.stringify(t);if(!seen.has(k)){seen.add(k);tracks.push(t)}}
  }
  for(const b of chains(ways.filter(w=>w.bridge&&w.width>=4&&!w.passage)))for(const c of crossings(b,ways,tracks)){
    const [x,z]=c.at,[p,q]=tileOf(x,z);if(p!==i||q!==j)continue
    const old=places.find(o=>Math.hypot(o.x-x,o.z-z)<60)
    if(old){if(!old.lines.some(l=>l===b.line))old.lines.push(b.line);old.name||=b.name}else places.push({x,z,name:b.name,lines:[b.line],over:c.rail?'rail':'road'})
  }
}
for(const l of [...railDefaults.flatMap(c=>c.under.map(p=>({at:p,line:c.bridge}))),...measuredLines.filter(g=>g.kind==='rail'&&g.bridge).map(g=>({at:g.bridge[0].map((v,k)=>(v+g.bridge[1][k])/2),line:g.bridge}))]){
  const [x,z]=l.at,[i,j]=tileOf(x,z)
  if(box&&(i<box[0]||i>box[2]||j<box[1]||j>box[3]))continue
  const old=places.find(o=>Math.hypot(o.x-x,o.z-z)<60)
  if(old)old.lines.push(l.line);else places.push({x,z,name:l.at[2]||'',lines:[l.line],over:'railway bridge'})
}
const cache=new Map(),tile=(i,j)=>{const k=i+','+j;if(!cache.has(k)){if(cache.size>60)cache.delete(cache.keys().next().value);cache.set(k,pageTile(i,j).catch(()=>null))}return cache.get(k)}
let cliffs=0
const out=[]
async function one(o){
  const real=await laser(o.x,o.z);if(!real)return
  const lines=o.lines.map(l=>l.map(p=>[...p,0,0])),d=[],by={},m0=[]
  let area=0,volume=0,most=-Infinity,at
  for(let dx=-half+4;dx<=half-4;dx+=every)for(let dz=-half+4;dz<=half-4;dz+=every){
    const x=o.x+dx,z=o.z+dz
    if(!lines.some(l=>nearest(l,x,z)?.d<=reach))continue
    const h=real(x,z);if(!(h===h))continue
    const t=await tile(...tileOf(x,z));if(!t)continue
    const y=terrain(t,x,z)+datum,v=y-h
    d.push(v)
    if(v>hill){
      area+=every*every;volume+=v*every*every
      // The line without which the ground lies lowest here.
      const g0=t.grades||[],full=shape(g0,x,z,-100)
      let g=null;if(full>-90)for(const q of g0)if(q.line&&['ground','rail'].includes(q.kind)&&shape([q],x,z,-100)>=full-.01){g=q;break}
      const kind=g?(g.kind+(g.default?' default':g.smooth?' smooth':' measured')):'model'
      by[kind]=(by[kind]||0)+v*every*every
    }
    if(v>most){most=v;at=[Math.round(x),Math.round(z)]}
  }
  if(!d.length)return
  // The streets: every 3 m along each that is no bridge and on no deck.
  let climb=0,where=null;const rises=[],[ti,tj]=tileOf(o.x,o.z)
  for(let i=ti-1;i<=ti+1;i++)for(let j=tj-1;j<=tj+1;j++){
    if(Math.abs(i*300-o.x)>150+half||Math.abs(j*300-o.z)>150+half)continue
    const t=await tile(i,j);if(!t)continue
    for(const w of t.ways)if(w.width>=5&&!w.bridge&&!w.passage)for(let k=1;k<w.line.length;k++){
      const [a,b]=[w.line[k-1],w.line[k]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/every)||1
      for(let e=0;e<n;e++){
        const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n
        if(Math.round(x/300)!==i||Math.round(z/300)!==j)continue
        const near=Math.min(...lines.map(l=>nearest(l,x,z)?.d??Infinity));if(near>reach||near<12||deck(t,x,z,w)!=null)continue
        const v=(road(t,x,z)??terrain(t,x,z))+datum-real(x,z);if(!(v===v))continue
        // B2263: where the laser ground falls away along the street as no street can (over a fifth in 12 m), it is the foot of a bank older than
        // the street, or the map draws the street beside its own bank: that says nothing about its height.
        const [ux,uz]=[(b[0]-a[0])/(Math.hypot(b[0]-a[0],b[1]-a[1])||1),(b[1]-a[1])/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)]
        if([-18,-12,-6,0,6].some(m=>Math.abs(real(x+ux*(m+12),z+uz*(m+12))-real(x+ux*m,z+uz*m))>2.4)){cliffs++;continue}
        rises.push(v);if(v>climb){climb=v;where=[Math.round(x),Math.round(z)]}
      }
    }
  }
  d.sort((a,b)=>a-b);const q=f=>+d[Math.floor((d.length-1)*f)].toFixed(2)
  const heights=(a,b)=>{const l=[];for(let u=-24;u<=24;u+=4)for(let v=-24;v<=24;v+=4)l.push(real(a+u,b+v));return l.filter(h=>h===h).sort((p,q)=>p-q)}
  const under=heights(o.x,o.z),low=under[Math.floor(under.length*.1)],ends=lines.flatMap(l=>[l[0],l.at(-1)]).map(p=>{const h=heights(p[0],p[1]);return h[Math.floor(h.length*.9)]}).filter(h=>h!==undefined)
  // B2097: or one of its decks is the game's own, unknown to the surface model, over an end where the laser has no bank up to it.
  const own=[],near=l=>g=>nearest(g.line,(l[0][0]+l.at(-1)[0])/2,(l[0][1]+l.at(-1)[1])/2)?.d<4
  for(const l of lines)if(!topOf(tops,{line:l}))for(const g of (await tile(...tileOf(l[0][0],l[0][1])))?.grades||[])
    if(g.kind==='deck'&&g.default&&!g.ramp&&!g.foot&&near(l)(g))own.push(g)
  const bare=g=>[g.line[0],g.line.at(-1)].some(p=>{const l=[];for(let u=-4;u<=4;u+=2)for(let v=-4;v<=4;v+=2)l.push(real(p[0]+u,p[1]+v));l.sort((a,b)=>a-b);return p[2]+datum-l[12]>2})
  const young=!!ends.length&&mean(ends)-low<2.5||own.some(bare)
  out.push({young,x:Math.round(o.x),z:Math.round(o.z),name:o.name,over:o.over,p5:q(.05),mid:q(.5),p95:q(.95),most:+most.toFixed(2),at,climb:+climb.toFixed(2),where,street95:rises.length?+rises.sort((a,b)=>a-b)[Math.floor((rises.length-1)*.95)].toFixed(2):0,area,volume:Math.round(volume),share:+(area/d.length/every/every).toFixed(3),by:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,Math.round(v)]))})
}
for(const o of places)await one(o)
const s=(l,f)=>{l=[...l].sort((a,b)=>a-b);return l[Math.floor((l.length-1)*f)]}
const p95=out.map(o=>o.p95),sum={places:out.length,p95median:s(p95,.5),p95p90:s(p95,.9),p95worst:s(p95,1),low5median:s(out.map(o=>o.p5),.5),climbMedian:s(out.map(o=>o.climb),.5),climbP90:s(out.map(o=>o.climb),.9),climbWorst:s(out.map(o=>o.climb),1),streets2m:out.filter(o=>o.climb>2).length,hilly:out.filter(o=>o.area>900).length,volume:out.reduce((a,o)=>a+o.volume,0)}
const old=out.filter(o=>!o.young);Object.assign(sum,{young:out.length-old.length,limits:{p95median:s(old.map(o=>o.p95),.5),p95worst:s(old.map(o=>o.p95),1),climbMedian:s(old.map(o=>o.climb),.5),climbWorst:s(old.map(o=>o.climb),1)}})
const by={};for(const o of out)for(const [k,v] of Object.entries(o.by))by[k]=(by[k]||0)+v
console.log(JSON.stringify(sum),JSON.stringify(by),'asked',asked)
out.sort((a,b)=>b.volume-a.volume)
for(const o of out.slice(0,top))console.log([o.x+','+o.z,o.name||'-',o.over,o.young?'young':'','p5',o.p5,'p95',o.p95,'most',o.most,'at',o.at.join(),'street +'+o.climb,'at',o.where?.join(),'m3',o.volume,JSON.stringify(o.by)].join(' '))
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify({sum,by,places:out}))
if(opt('against',null)){ // what an older run had at the same places
  const was=JSON.parse(readFileSync(opt('against'))).places,l=out.map(o=>[was.find(q=>q.x===o.x&&q.z===o.z),o]).filter(p=>p[0]),old=l.filter(p=>!p[1].young)
  for(const [name,q] of [['all',l],['without the young',old]])console.log(name,q.length+' places: p95 middle',s(q.map(p=>p[0].p95),.5),'->',s(q.map(p=>p[1].p95),.5),'worst',s(q.map(p=>p[0].p95),1),'->',s(q.map(p=>p[1].p95),1),
    '· p5 middle',s(q.map(p=>p[0].p5),.5),'->',s(q.map(p=>p[1].p5),.5),'· streets climb over 2 m at',q.filter(p=>p[0].climb>2).length,'->',q.filter(p=>p[1].climb>2).length,'· hill m3',q.reduce((a,p)=>a+p[0].volume,0),'->',q.reduce((a,p)=>a+p[1].volume,0))
  for(const [a,b] of l.filter(([a,b])=>b.volume>a.volume+300).sort((p,q)=>q[1].volume-q[0].volume-p[1].volume+p[0].volume).slice(0,top))console.log('more:',b.x+','+b.z,b.name,b.young?'young':'',a.volume,'->',b.volume,'p95',a.p95,'->',b.p95)
}
closeCaches()
if(argv.includes('--check')&&(sum.limits.p95worst>limit.worst||sum.limits.p95median>limit.median||sum.limits.climbWorst>limit.climb)){console.error('over the limit',JSON.stringify(limit));process.exit(1)}
process.exit(0)
