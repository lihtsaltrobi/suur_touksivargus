// B1778: how much of the street walkers' ways lies on a carriageway, over real tiles: the ways a tile's walkers would take
// (one for each its stretches may ever start, as road-art.js roads() does) sampled every half metre against the
// asphalt streets.js lays. "along" is walking in the road, "over" crossing it outside a crossing (a side street's mouth),
// "between" on the median of a divided road. Also the standing pairs (chats-rules.js). Plain node, no browser.
// node dev/walker-ways.mjs [--places name:i,j;i,j/name:…] [--root other checkout, for before] [--worst 5]
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
import {data} from '../server/geo.mjs'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const root=opt('root',new URL('..',import.meta.url).pathname).replace(/\/$/,''),from=f=>import(pathToFileURL(root+'/public/'+f))
const {network,edgeBetween,walk,walkerPath,sampler}=await from('traffic.js')
const {joinStreets}=await from('tile-prep-rules.js'),{kerbs}=await from('streets.js')
const {edges,onIsland,inMedian}=await from('road-joins.js')
const {plan,switchAt,viaCrossings}=await from('crossings-rules.js'),{stopLines}=await from('jams-rules.js')
const {spot,peak,walkersFor}=await from('throng-rules.js'),{labelsAt}=await from('areas.js'),{spots}=await from('chats-rules.js')
const fresh=existsSync(root+'/public/walker-ways-rules.js')?await from('walker-ways-rules.js'):null
const {inside}=await from('shapes.js')

const places=opt('places','Järvevana tee:0,13;1,12;1,13;2,12;3,12;4,11;5,9/Laagna tee:9,2;10,2;11,1;13,1;16,0;17,0;18,-1/Pärnu mnt:2,3;2,5;1,8;1,10;0,12;-1,14/Narva mnt:4,0;5,0;6,0;7,0;8,0;9,0/Kristiine junction:-3,4;-2,4;-2,5;-3,5/Kesklinn:1,0;2,0;2,1;3,0;3,1;2,-1;3,-1;1,1')
  .split('/').map(s=>{const [name,l]=s.split(':');return {name,tiles:l.split(';').map(q=>q.split(',').map(Number))}})
const worstOf=+opt('worst',0)
const lie=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])

async function tile(i,j){
  const raw=await data('tile',i,j),t={...raw,...joinStreets([...raw.ways,...raw.reach],raw.ways.length,raw.beyond,[i*300,j*300]),x:i*300,z:j*300}
  const near=[]
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
    const n=a||b?await data('tile',i+a,j+b).catch(()=>null):raw
    for(const q of n?.blocks||[]){const line=Array.isArray(q)?q[0]:q.line;if(line?.length>2){const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);near.push({...q,line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})}}
  }
  const cells=new Map()
  for(const b of near)for(let u=Math.floor((b.minX-1)/20);u<=Math.floor((b.maxX+1)/20);u++)for(let v=Math.floor((b.minZ-1)/20);v<=Math.floor((b.maxZ+1)/20);v++){const k=u*65536+v;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)}
  t.wall=(x,z)=>(cells.get(Math.floor(x/20)*65536+Math.floor(z/20))||[]).some(b=>inside(b,x,z,.35))
  return t
}
function measure(t){
  const own=([x,z])=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const streets=network([...t.ways,...t.reach,...t.beyond||[]],[]),lit=stopLines(streets,(x,z)=>Math.abs(x-t.x)<200&&Math.abs(z-t.z)<200)
  const k=kerbs(t),crossings=plan(k.zebras,lit,(x,z)=>own([x,z]),k.under).walks
  const t0=performance.now(),rules=fresh?.walkerWays(t),made=performance.now()-t0
  const o={ways:0,none:0,metres:0,along:0,alongWays:0,over:0,overWays:0,between:0,short:0,pairs:0,pairsOn:0,made,plans:0,slowest:0,worst:[],paths:[]}
  let index=0
  for(const way of t.ways)for(let n=1;n<way.line.length;n++){
    const a=way.line[n-1],b=way.line[n],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    if(lie(a,b)<=18||!own(mid))continue
    const busy=spot(...mid,{places:t.places||[],stops:t.stops,labels:labelsAt(t.areas||[],...mid)})
    for(const need of walkersFor(index,peak(busy,'winter'))){
      const seed=index++,legs=walk(streets,edgeBetween(streets,a,b),a,seed,rules?.fit||(()=>true),120),t1=performance.now()
      let path
      if(rules)path=rules.plan(legs,{wall:t.wall,crossings,seed,onRoad:k.under})
      else{
        const way=walkerPath(legs,0,(x,z)=>t.wall(x,z)||onIsland(t.forks,x,z)||inMedian(t.medians,x,z),leg=>switchAt(leg,crossings,seed))
        path=way&&viaCrossings(way,crossings,k.under,t.wall)
      }
      const took=performance.now()-t1;o.plans+=took;o.slowest=Math.max(o.slowest,took)
      o.ways++
      if(!path){o.none++;continue}
      let along=0,over=0,between=0,len=0
      const bridge=legs.some(l=>t.ways.concat(t.reach).some(w=>w.bridge&&w.line.includes(l.from)&&w.line.includes(l.to)))
      for(let q=1;q<=(path.length-1)/2;q++){
        const p=path[q-1],r=path[q],L=lie(p,r);if(L<1e-6)continue
        const steps=Math.max(1,Math.round(L/.5)),ux=(r[0]-p[0])/L,uz=(r[1]-p[1])/L;len+=L
        for(let f=.5;f<steps;f++){
          const x=p[0]+(r[0]-p[0])*f/steps,z=p[1]+(r[1]-p[1])*f/steps
          if(crossings.some(w=>Math.abs((x-w.x)*w.dx+(z-w.z)*w.dz)<w.half+.6&&Math.abs((x-w.x)*-w.dz+(z-w.z)*w.dx)<w.hw+1.2))continue
          const w=k.under(x,z,{bridge},.1)
          if(!w){if(inMedian(t.medians,x,z))between+=L/steps;continue}
          let best=Infinity,cos=0
          for(let m=1;m<w.line.length;m++){const [X,Z]=w.line[m-1],[U,V]=w.line[m],dx=U-X,dz=V-Z,l2=dx*dx+dz*dz||1,g=Math.max(0,Math.min(1,((x-X)*dx+(z-Z)*dz)/l2)),d=Math.hypot(x-X-dx*g,z-Z-dz*g);if(d<best){best=d;cos=Math.abs(dx*ux+dz*uz)/Math.sqrt(l2)}}
          if(cos<.7)over+=L/steps;else along+=L/steps
        }
      }
      o.metres+=len;o.along+=along;o.over+=over;o.between+=between
      if(len<15)o.short++
      if(along>1){o.alongWays++;o.worst.push([+along.toFixed(1),way.name||'',mid.map(Math.round).join(),path.slice(0,3).map(q=>q.map(Math.round).join()).join(' ')])}
      if(over>1)o.overWays++
    }
  }
  const pairs=spots(t,edges,'winter',rules);o.pairs=pairs.length
  o.pairsOn=pairs.filter(s=>k.under(s.x,s.z,{bridge:false},.1)||inMedian(t.medians,s.x,s.z)).length
  return o
}
const rows={}
for(const {name,tiles} of places){
  const sum={};let worst=[]
  for(const [i,j] of tiles){const o=measure(await tile(i,j));worst.push(...o.worst);for(const q in o)if(typeof o[q]==='number')sum[q]=q==='slowest'?Math.max(sum[q]||0,o[q]):(sum[q]||0)+o[q]}
  rows[name]={walkers:sum.ways-sum.none,'no way':sum.none,'under 15 m':sum.short,km:+(sum.metres/1000).toFixed(2),'along m':+sum.along.toFixed(0),'along n':sum.alongWays,'over m':+sum.over.toFixed(0),'over n':sum.overWays,'between m':+sum.between.toFixed(0),pairs:sum.pairs,'pairs on road':sum.pairsOn,'index ms/tile':+(sum.made/tiles.length).toFixed(2),'plan ms/way':+(sum.plans/sum.ways).toFixed(3),'slowest ms':+sum.slowest.toFixed(1)}
  for(const w of worst.sort((a,b)=>b[0]-a[0]).slice(0,worstOf))console.log(name,...w)
}
console.log(root);console.table(rows)
process.exit(0)
