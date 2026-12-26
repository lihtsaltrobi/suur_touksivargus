// B1764: finds the places where two connected carriageways leave uncovered ground between them. For every node that
// two carriageways share on the map it takes their ends as they are drawn (rounded, forks pushed apart: tile-prep-rules.js)
// and lays the tile's asphalt with the real code (streets.js, road-bends.js) on flat ground; what of the shape between
// the two ends, .3 m in from the narrower one's edges, has no asphalt over it is a gap. Plain node, no browser.
// node dev/road-gaps.mjs [--box i0,j0,i1,j1] [--min .1 (m²)] [--top 20] [--json out.json]
import {writeFileSync} from 'node:fs'
import {data} from '../server/geo.mjs'
import {T} from '../public/art.js'
import {pavement} from '../public/road-mesh.js'
import {bends} from '../public/road-bends.js'
import {joinStreets} from '../public/tile-prep-rules.js'
import {nearest,pointAt,inPolygon,lengthOf} from '../public/road-joins.js'
import {finish} from '../public/build-steps.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const [i0,j0,i1,j1]=opt('box','-12,-8,14,8').split(',').map(Number),least=+opt('min',.1),top=+opt('top',20),STEP=.2
const key=([x,z])=>x.toFixed(1)+','+z.toFixed(1),car=w=>w.width>=5&&!w.passage&&w.line?.length>1

// The tile's carriageways as road-art.js roads() lays them, without pavements: triangles by 4 m cell.
function asphalt(t){
  const g=new T.Group(),s=pavement({...t,g},{snow:false}),cells=new Map()
  finish(bends({...t,ways:t.ways.filter(car)},s))
  for(const f of t.forks)if(Math.max(Math.abs(f.at[0]-t.x),Math.abs(f.at[1]-t.z))<165)s.fork(f)
  finish(s.islands(t.medians.islands)) // B1746
  for(const way of t.ways.filter(car)){
    let along=0
    for(let k=1;k<way.line.length;k++){
      const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z)
      if(len<.1)continue
      const dx=(u-x)/len,dz=(v-z)/len,point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],count=Math.ceil(len/10)
      for(let j=0;j<count;j++){
        const d=len/count*(j+.5),p=point(d)
        if(Math.max(Math.abs(p[0]-t.x),Math.abs(p[1]-t.z))<=165)s.add(point,d,len/count,way.width,-Infinity,Infinity,way,[],0,along)
      }
      along+=len
    }
  }
  s.finish()
  const geo=g.children[0]?.geometry
  if(!geo)return ()=>false
  const p=geo.attributes.position.array,slush=geo.attributes.slush.array,idx=geo.index.array
  for(let n=0;n<idx.length;n+=3){
    if(Math.abs(slush[idx[n]])>1.01&&slush[idx[n]]!==3.5)continue // 3.5: a red cycle lane, cut into the asphalt
    const q=[idx[n],idx[n+1],idx[n+2]].map(i=>[p[3*i],p[3*i+2]]),xs=q.map(e=>e[0]),zs=q.map(e=>e[1])
    for(let a=Math.floor(Math.min(...xs)/4);a<=Math.floor(Math.max(...xs)/4);a++)for(let b=Math.floor(Math.min(...zs)/4);b<=Math.floor(Math.max(...zs)/4);b++){
      const c=a+','+b;if(!cells.has(c))cells.set(c,[]);cells.get(c).push(q)
    }
  }
  geo.dispose()
  const side=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])
  return (x,z)=>(cells.get(Math.floor(x/4)+','+Math.floor(z/4))||[]).some(([a,b,c])=>{
    const s=[side(a,b,x,z),side(b,c,x,z),side(c,a,x,z)];return s.every(v=>v>-.02)||s.every(v=>v<.02)
  })
}
function hull(points){
  const s=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=list=>{
    const out=[]
    for(const p of list){while(out.length>1&&(out.at(-1)[0]-out.at(-2)[0])*(p[1]-out.at(-2)[1])-(out.at(-1)[1]-out.at(-2)[1])*(p[0]-out.at(-2)[0])<=0)out.pop();out.push(p)}
    return out.slice(0,-1)
  }
  return [...half(s),...half(s.reverse())]
}
const found=[]
let nodes=0
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  const t=await data('tile',i,j).catch(()=>null)
  if(!t?.ways?.length)continue
  const raw=[...t.ways,...t.reach||[]],joined=joinStreets(raw,t.ways.length,[],[i*300,j*300]),all=[...joined.ways,...joined.reach]
  const tile={x:i*300,z:j*300,height:()=>0,ways:joined.ways,reach:joined.reach,forks:joined.forks,medians:joined.medians},at=new Map()
  raw.forEach((w,n)=>{if(car(w))for(const [k,p] of w.line.entries()){const q=key(p);if(!at.has(q))at.set(q,new Map());if(!at.get(q).has(n))at.get(q).set(n,k)}})
  let covered
  for(const [,list] of at){
    if(list.size<2)continue
    const [n0,k0]=[...list][0],[x,z]=raw[n0].line[k0]
    if(Math.round(x/300)!==i||Math.round(z/300)!==j)continue
    nodes++
    // Each carriageway here as it is drawn: its end (point, direction away from it), or its nearest point as it runs through.
    const arms=[...list].map(([n,k])=>{
      const {line,width}=all[n],end=k===0?0:k===raw[n].line.length-1?line.length-1:-1
      if(end<0)return {n,width,p:nearest(line,[x,z]).p}
      const out=pointAt(end?[...line].reverse():line,Math.min(1,lengthOf(line)/2)).dir
      return {n,width,p:line[end],out}
    })
    let worst=null
    for(let a=0;a<arms.length;a++)for(let b=a+1;b<arms.length;b++){
      const A=arms[a],B=arms[b]
      if(A.out&&B.out&&A.out[0]*B.out[0]+A.out[1]*B.out[1]>-.05)continue // they leave to one side: a corner, not a road that runs on
      const half=Math.min(A.width,B.width)/2-.3,butt=({p,out})=>out?[-1,1].map(s=>[p[0]-out[1]*half*s,p[1]+out[0]*half*s]):[p]
      const poly=hull([...butt(A),...butt(B)])
      if(poly.length<3)continue
      covered??=asphalt(tile)
      const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
      let open=0
      for(let u=Math.min(...xs)+STEP/2;u<Math.max(...xs);u+=STEP)for(let v=Math.min(...zs)+STEP/2;v<Math.max(...zs);v+=STEP)if(Math.abs(u-tile.x)<150&&Math.abs(v-tile.z)<150&&inPolygon(poly,u,v)&&!covered(u,v))open+=STEP*STEP
      if(open>=least&&open>(worst?.area||0))worst={x:+x.toFixed(1),z:+z.toFixed(1),tile:i+','+j,area:+open.toFixed(2),apart:+Math.hypot(A.p[0]-B.p[0],A.p[1]-B.p[1]).toFixed(2),
        names:[A,B].map(e=>(raw[e.n].name||'-')+' '+e.width)}
    }
    if(worst)found.push(worst)
  }
}
found.sort((a,b)=>b.area-a.area)
const area=l=>l.reduce((s,g)=>s+g.area,0).toFixed(1)+' m²',apart=found.filter(g=>g.apart>.3)
console.log(`box ${[i0,j0,i1,j1]}: ${nodes} shared nodes, ${found.length} with uncovered ground (${area(found)}); in ${apart.length} the ends stand apart (${area(apart)}), in ${found.length-apart.length} a wedge is open (${area(found.filter(g=>g.apart<=.3))})`)
for(const g of found.slice(0,top))console.log(String(g.area).padStart(7),'m²  apart',g.apart,' at',g.x+','+g.z,' tile',g.tile,' ',g.names.join('  |  '))
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(found,null,1))
process.exit(0)
