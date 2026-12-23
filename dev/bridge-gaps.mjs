// B1771, B1777: walks every road bridge and viaduct of the bundled data and measures what is drawn of it: metres of its
// line with no beam under the road (and in how many holes), steps between two neighbouring pieces of the beam, breaks in
// the railings, metres of carriageway with a railing standing on them, and square metres of open ground between two
// carriageways that part on a deck. It builds the tile's bridges with the game's own code (road-deck.js,
// water-bridges.js) and looks at the triangles from above, so it measures any version of that code. Plain node.
// node dev/bridge-gaps.mjs [--box i0,j0,i1,j1 | --all] [--top 12] [--json out.json]   (default: Tallinn and its ring road)
// B1890: --foot walks the footbridges (under 5 m wide) instead, by the deck heights the page draws and walks on, each
// metre as the tile it lies in has it: steps at a tile's seam, along the way, where it meets another bridge and at the ends on the ground, and how high over a
// car road; once with the heights the server sends (way.level) and once without, as before B1890.
// B1892: path: steps along the paths that go on from their ends, 60 m on (once without the server's ramps for them, grades
// foot); flat: over a car road but under 1.5 m, where the ground model has the two at one height.
import {mkdirSync,writeFileSync} from 'node:fs'
import {archiveTiles,data,useElevationCache,closeCaches} from '../server/geo.mjs'
import {T} from '../public/art.js'
import {prepare,carrier,nearest} from '../public/grades.js'
import {datum,deck,road,terrain} from '../public/streets.js'
import {finish} from '../public/build-steps.js'
import {roadDecks} from '../public/road-deck.js'
import {waterBridges} from '../public/water-bridges.js'
import {unpack} from '../public/water-level-rules.js'
import {joinStreets} from '../public/tile-prep-rules.js'

mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname)
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const [i0,j0,i1,j1]=opt('box','-44,-28,59,57').split(',').map(Number),all=argv.includes('--all'),top=+opt('top',12)
const car=w=>w.width>=4&&!w.passage&&w.line?.length>1

// The heights of the drawn triangles over x,z: a cell grid of 2 m.
function heights(g){
  g.updateWorldMatrix(true,true)
  const cells=new Map(),v=new T.Vector3()
  let count=0
  g.traverse(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position,idx=o.geometry.index
    const at=i=>v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray()
    const pts=Array.from({length:p.count},(_,i)=>at(i)),n=idx?idx.count:p.count
    for(let k=0;k<n;k+=3){
      const q=[0,1,2].map(e=>pts[idx?idx.getX(k+e):k+e]),xs=q.map(e=>e[0]),zs=q.map(e=>e[2]);count++
      for(let a=Math.floor(Math.min(...xs)/2);a<=Math.floor(Math.max(...xs)/2);a++)for(let b=Math.floor(Math.min(...zs)/2);b<=Math.floor(Math.max(...zs)/2);b++){
        const c=a+','+b;if(!cells.has(c))cells.set(c,[]);cells.get(c).push(q)
      }
    }
  })
  const over=(x,z)=>{
    const out=[]
    for(const [a,b,c] of cells.get(Math.floor(x/2)+','+Math.floor(z/2))||[]){
      const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
      if(Math.abs(d)<1e-7)continue
      const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d
      if(u>-1e-4&&w>-1e-4&&u+w<1.0001)out.push(u*a[1]+w*b[1]+(1-u-w)*c[1])
    }
    return out
  }
  return {over,count}
}
// Points every `step` metres along a line: [x,z,ux,uz,s].
function* along(line,step){
  let s=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],l=Math.hypot(c-a,d-b)
    if(l<1e-3)continue
    for(let e=Math.ceil(s/step)*step-s;e<l;e+=step)yield [a+(c-a)*e/l,b+(d-b)*e/l,(c-a)/l,(d-b)/l,s+e]
    s+=l
  }
}
// The closest point of a line and how far it is.
function closest(line,x,z){
  let best=[null,Infinity]
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),q=[a+dx*f,b+dz*f],d=Math.hypot(x-q[0],z-q[1])
    if(d<best[1])best=[q,d]
  }
  return best
}
if(argv.includes('--foot'))await footbridges()
const found={open:[],steps:[],breaks:[],across:[],holes:[]},sum={bridges:0,metres:0,open:0,gaps:0,steps:0,breaks:0,across:0,places:0,holes:0,forks:0,triangles:0,ms:0}
const tiles=[]
if(all){for await(const [i,j,t] of archiveTiles())if(t.ways?.some(w=>w.bridge&&w.width>=4))for(const d of [[0,0]])tiles.push([i+d[0],j+d[1]])}
else for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)tiles.push([i,j])
for(const [i,j] of tiles){
  const raw=await data('tile',i,j).catch(()=>null)
  if(!raw?.ways?.length||!raw.ways.some(w=>w.bridge)&&!raw.grades?.some(g=>g.kind==='deck'))continue
  const grid=await data('terrain',i,j).catch(()=>null)
  if(!grid)continue
  const joined=joinStreets([...raw.ways,...raw.reach||[]],raw.ways.length,[],[i*300,j*300])
  const t={...raw,x:i*300,z:j*300,grid,ways:joined.ways,reach:joined.reach,g:new T.Group(),solids:[],height:()=>0};t.grades=prepare(raw.grades,datum)
  // Not within 3.2 m of the tile's edge: the piece there may be the next tile's.
  const own=(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<146.8,ground=(x,z)=>terrain(t,x,z)
  const t0=performance.now();waterBridges(t);finish(roadDecks(t));sum.ms+=performance.now()-t0
  const {over,count}=heights(t.g);sum.triangles+=count
  const way=w=>(x,z)=>deck(t,x,z,w)??road(t,x,z)??ground(x,z)
  // The bridges: measured decks with car ways on them, OSM bridges a car wide on their own.
  const lines=[...t.grades.filter(g=>g.kind==='deck'&&g.width>=5).map(g=>{const w=t.ways.find(w=>car(w)&&carrier(t.grades,w)===g);return w&&{line:g.line,half:g.width/2,at:way(w),name:w.name||g.name}}),
    ...t.ways.filter(w=>car(w)&&w.bridge&&!carrier(t.grades,w)).map(w=>({line:w.line,half:w.width/2,at:way(w),name:w.name}))].filter(Boolean)
  for(const {line,half,at,name} of lines){
    let hole=false,last=null,railed=[null,null],any=false
    for(const [x,z,ux,uz] of along(line,.25)){
      if(!own(x,z)){last=null;railed=[null,null];hole=false;continue}
      const y=at(x,z)
      if(y-ground(x,z)<1){last=null;railed=[null,null];hole=false;continue}
      any=true;sum.metres+=.25
      const beam=[0,half-1.2,1.2-half].map(o=>{const [px,pz]=[x+uz*o,z-ux*o],own=at(px,pz),r=Math.abs(own-y)<.6?own:y;return over(px,pz).filter(h=>h<Math.max(r,y)+.05&&h>Math.min(r,y)-1.9)})
      if(beam.some(b=>!b.length)){
        sum.open+=.25
        if(!hole){sum.gaps++;found.open.push({x,z,name})}
        hole=true;last=null
      }else{
        hole=false
        const low=Math.max(...beam[0])-y
        if(last!=null&&Math.abs(low-last)>.06){sum.steps++;found.steps.push({x,z,name,by:+(low-last).toFixed(2)})}
        last=low
      }
      // A railing on each side: anything standing .5 to 1.5 m over the road from a metre inside the edge outwards.
      ;[1,-1].forEach((s,k)=>{
        let is=false
        for(let o=half-1.2;o<half+3.4&&!is;o+=.1)is=over(x+uz*o*s,z-ux*o*s).some(h=>h>y+.5&&h<y+1.6)
        if(railed[k]===true&&!is){sum.breaks++;found.breaks.push({x,z,name})}
        railed[k]=is
      })
    }
    if(any)sum.bridges++
  }
  for(const w of t.ways.filter(car)){
    const at=way(w);let on=false
    for(const [x,z,ux,uz] of along(w.line,.25)){
      if(!own(x,z)){on=false;continue}
      const y=at(x,z);let hit=false
      for(let o=.3-w.width/2;o<=w.width/2-.3&&!hit;o+=.14)hit=over(x+uz*o,z-ux*o).some(h=>h>y+.5&&h<y+1.6)
      if(hit){sum.across+=.25;if(!on){sum.places++;found.across.push({x,z,name:w.name||'-',over:+(y-ground(x,z)).toFixed(1)})}}
      on=hit
    }
  }
  // Two carriageways that part at a shared point on a deck: the ground between their edges while those are less than 2 m apart.
  const ends=new Map()
  for(const w of t.ways.filter(car))w.line.forEach(p=>{const k=p[0].toFixed(0)+','+p[1].toFixed(0);if(!ends.has(k))ends.set(k,[]);if(!ends.get(k).includes(w))ends.get(k).push(w)})
  for(const list of ends.values())for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){
    const [A,B]=[list[a],list[b]],ha=way(A),hb=way(B),p=A.line.find(p=>B.line.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1))
    if(!p||!own(...p)||ha(...p)-ground(...p)<1)continue
    sum.forks++
    let area=0
    for(const [x,z,ux,uz] of along(A.line,.5)){
      const from=Math.hypot(x-p[0],z-p[1])
      if(from>60||!own(x,z))continue
      for(const s of [1,-1]){
        const e=A.width/2,X=x+uz*e*s,Z=z-ux*e*s,[q,m]=closest(B.line,X,Z),d=m-B.width/2
        // Only a wedge that lies between the two, not what is past the end of B on A's outer side.
        if(d<=.1||d>2||((q[0]-X)*uz-(q[1]-Z)*ux)*s<m*.5)continue
        const u=x+uz*(e+d/2)*s,v=z-ux*(e+d/2)*s,y=(ha(X,Z)+hb(X,Z))/2
        if(!own(u,v)||t.ways.some(w=>car(w)&&nearest(w.line.map(q=>[...q,0,0]),u,v).d<w.width/2)||y-ground(u,v)<.6)continue
        if(!over(u,v).some(h=>Math.abs(h-y)<.6))area+=.5*d
      }
    }
    if(area>.2){sum.holes+=area;found.holes.push({x:p[0],z:p[1],name:(A.name||'-')+' | '+(B.name||'-'),area:+area.toFixed(1)})}
  }
}
// B1890: see --foot above.
async function footbridges(){
  const ways=new Map(),name=w=>w.line.map(p=>p.join()).join(' '),tileOf=(x,z)=>[Math.round(x/300),Math.round(z/300)]
  for await(const [i,j,t] of archiveTiles())if(all||i>=i0&&i<=i1&&j>=j0&&j<=j1)for(const w of t.ways||[])if(w.bridge&&w.width<5&&!w.passage&&w.line.length>1)ways.set(name(w),w)
  let late=0
  const built=new Map(),tile=(i,j)=>{
    const k=i+','+j
    if(!built.has(k))built.set(k,(async()=>{
      const [raw,grid,water]=await Promise.all([data('tile',i,j),data('terrain',i,j).catch(()=>null),data('water',i,j).catch(()=>null)])
      if(!raw||!grid)return null
      if(water?.late)late++
      const side=(ways,ramps=true)=>{const t={...raw,ways,x:i*300,z:j*300,grid,ponds:[...raw.ponds||[],...water?.ponds||[]]};if(water?.bed?.length&&water.levels)t.lie={...unpack(water),levels:water.levels,known:water.known||[]};t.grades=prepare((raw.grades||[]).filter(g=>ramps||!g.foot),datum);t.by=new Map(ways.map(w=>[name(w),w]));return t}
      return {after:side(raw.ways),before:side(raw.ways.map(({level,...w})=>w),false)}
    })())
    return built.get(k)
  }
  const list=[...ways.values()],need=[...new Map(list.flatMap(w=>[...along(w.line,5)].concat(w.line).map(p=>tileOf(p[0],p[1]))).map(q=>[q.join(),q])).values()]
  for(let k=0;k<need.length;k+=6)await Promise.all(need.slice(k,k+6).map(q=>tile(...q)))
  const at=async(side,w,x,z)=>{const t=(await tile(...tileOf(x,z)))?.[side],own=t?.by.get(name(w));return own?{t,own,y:deck(t,x,z,own)}:null}
  const out={footbridges:list.length,overSeam:0,unknown:0}
  for(const side of ['before','after']){
    const o=out[side]={seam:0,way:0,joint:0,end:0,path:0,bridgesWithAStep:0,worst:0,overCarRoad:0,under45:0,flat:0,spots:[],low:[]}
    for(const w of list){
      const steps=[];let last=null,low=Infinity,seam=false,known=true
      for(const [x,z] of along(w.line,.25)){
        const q=tileOf(x,z),h=await at(side,w,x,z)
        if(h?.y==null){known=false;break}
        if(last&&last.q.join()!==q.join()){
          seam=true
          const t=(await tile(...last.q))[side],other=deck(t,x,z,t.by.get(name(w)))
          if(Math.abs(other-h.y)>.05)steps.push(['seam',Math.abs(other-h.y),x,z])
        }
        else if(last&&Math.abs(last.y-h.y)>.2)steps.push(['way',Math.abs(last.y-h.y),x,z]) // no slope: .8 m a metre
        last={q,y:h.y}
        const road_=h.t.ways.find(o=>!o.bridge&&!o.passage&&o.width>=4&&closest(o.line,x,z)[1]<o.width/2)
        if(road_)low=Math.min(low,h.y-(road(h.t,x,z)??terrain(h.t,x,z)))
      }
      if(!known){if(side==='after')out.unknown++;continue}
      if(seam&&side==='after')out.overSeam++
      for(const p of [w.line[0],w.line.at(-1)]){
        const h=await at(side,w,...p),mates=h.t.ways.filter(q=>q.bridge&&q!==h.own&&q.line.some(v=>v[0]===p[0]&&v[1]===p[1]))
        for(const q of mates){const y=deck(h.t,...p,q);if(y!=null&&Math.abs(y-h.y)>.05)steps.push(['joint',Math.abs(y-h.y),...p])}
        if(mates.length)continue
        for(const q of h.t.ways)if(!q.bridge&&!q.passage&&q.width<4)for(const [k,v] of q.line.entries())if(v[0]===p[0]&&v[1]===p[1])for(const l of [q.line.slice(k),q.line.slice(0,k+1).reverse()]){
          let was=null
          for(const [x,z,,,s] of along(l,.25)){
            if(s>60)break
            const t=(await tile(...tileOf(x,z)))?.[side],y=t&&(deck(t,x,z,t.by.get(name(q))??q)??road(t,x,z)??terrain(t,x,z))
            if(y==null)break
            if(was!=null&&Math.abs(y-was)>.2)steps.push(['path',Math.abs(y-was),x,z])
            was=y
          }
        }
        const on=h.t.ways.filter(q=>!q.bridge&&q.line.some(v=>v[0]===p[0]&&v[1]===p[1])).map(q=>deck(h.t,...p,q)).find(v=>v!=null),g=on??road(h.t,...p)??terrain(h.t,...p)
        if(Math.abs(g-h.y)>.2)steps.push(['end',Math.abs(g-h.y),...p])
      }
      if(low<=1.5)o.flat++
      if(low<Infinity&&low>1.5){o.overCarRoad++;if(low<4.5){o.under45++;o.low.push([low.toFixed(1),Math.round(w.line[0][0]),Math.round(w.line[0][1])])}}
      if(steps.length)o.bridgesWithAStep++
      for(const s of steps){o[s[0]]++;o.worst=Math.max(o.worst,s[1])}
      if(steps.length)o.spots.push(steps.sort((a,b)=>b[1]-a[1])[0])
    }
    o.spots.sort((a,b)=>b[1]-a[1]);o.worst=+o.worst.toFixed(2)
    const {spots,low,...n}=o
    console.log(side,JSON.stringify(n));console.log('  steps:',spots.slice(0,top).map(s=>s[0]+' '+s[1].toFixed(2)+' m '+s[2].toFixed(0)+','+s[3].toFixed(0)).join(' · '))
  }
  console.log(`${out.footbridges} footbridges, ${out.overSeam} over a seam, ${out.unknown} without ground data, ${late} tiles whose water levels came too late`)
  if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(out))
  closeCaches?.();process.exit(0)
}
const f=v=>v.toFixed(0)
console.log(`${sum.bridges} bridges and viaducts, ${f(sum.metres)} m over 1 m above the ground, ${sum.triangles} triangles, built in ${f(sum.ms)} ms
no beam under the road: ${f(sum.open)} m in ${sum.gaps} gaps;  steps in the beam: ${sum.steps};  breaks in the railings: ${sum.breaks}
railings on a carriageway: ${f(sum.across)} m in ${sum.places} places;  open ground at ${sum.forks} forks: ${f(sum.holes)} m² at ${found.holes.length}`)
for(const [k,list] of Object.entries(found)){
  // The spots within 60 m of each other together.
  const spots=[];for(const p of list){const s=spots.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<60);if(s){s.n++;s.area+=p.area||0}else spots.push({...p,n:1,area:p.area||0})}
  spots.sort((a,b)=>b.area-a.area||b.n-a.n)
  console.log(k+':',spots.slice(0,top).map(s=>`${s.n}× ${s.name||'-'} ${f(s.x)},${f(s.z)}${s.area?' '+s.area.toFixed(1)+' m²':''}`).join(' · '))
}
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify({sum,found}))
closeCaches?.();process.exit(0)
