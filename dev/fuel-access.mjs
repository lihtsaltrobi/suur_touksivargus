// B1774: for how many petrol stations a car can drive from a street to each pump on asphalt alone. It lays the tiles
// round a station with the game's own code (streets.js, road-bends.js, fuel-yard.js) on flat ground, takes what is asphalt
// on top there (no pavement, path or grass, no gravel lane), and floods it in steps of half a metre from the streets
// (5.5 m and wider, and the paved lanes that hang on them) round the houses, the shop, the pylon and the islands. A
// pump counts when a car reaches either side of its island. Plain node, no browser.
// node dev/fuel-access.mjs [--without]  the map without the yards, as before  [--only n,n] [--json out.json]
import {writeFileSync} from 'node:fs'
import {data,fuelStations,fuelYard} from '../server/geo.mjs'
import {T} from '../public/art.js'
import {pavement} from '../public/road-mesh.js'
import {bends} from '../public/road-bends.js'
import {joinStreets} from '../public/tile-prep-rules.js'
import {edges} from '../public/road-joins.js'
import {finish} from '../public/build-steps.js'
import {yards} from '../public/fuel-yard.js'
import {outlines} from '../public/car-parks-rules.js'
import {site,covers,layout} from '../public/fuel-rules.js'
import {linked,standing,away} from '../public/fuel-yard-rules.js'
import {carriageway,within} from '../public/roadway.js'
import {look} from '../public/road-surface.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},without=argv.includes('--without')
const only=opt('only',null)?.split(',').map(Number),R=60,S=.5,CAR=.95
const tiles=new Map()
let built=0,yardTriangles=0,yardMs=0
// The asphalt of a tile as a test (x,z), with its ways and houses.
async function tileOf(i,j){
  const key=i+','+j
  if(tiles.has(key))return tiles.get(key)
  const raw=await data('tile',i,j),mine=raw.ways.filter(w=>!(without&&w.yard)),joined=joinStreets([...mine,...raw.reach||[]],mine.length,[],[i*300,j*300])
  const lay=(withYards)=>{
    const g=new T.Group(),t={x:i*300,z:j*300,g,height:()=>0,ways:joined.ways,reach:joined.reach,forks:joined.forks,crossings:raw.crossings,areas:raw.areas,rails:raw.rails,trams:raw.trams,lots:outlines(raw.parking,i*300,j*300).map(ring=>({ring})),yards:withYards?raw.yards:null,keep:[]}
    const t0=performance.now()
    yards(t)
    const s=pavement(t,{snow:false})
    for(const l of t.lots)if(l.ring)s.lot(l.ring);else if(l.lines)s.bays(l.lines,l.nose);else for(const b of l.blocks)s.block(...b)
    finish(bends(t,s))
    for(const f of t.forks)if(Math.max(Math.abs(f.at[0]-t.x),Math.abs(f.at[1]-t.z))<165)s.fork(f)
    for(const way of t.ways){
      let along=0
      for(let k=1;k<way.line.length;k++){
        const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len,point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],count=Math.ceil(len/10)
        for(let c=0;c<count;c++){
          const d=len/count*(c+.5),p=point(d)
          if(Math.max(Math.abs(p[0]-t.x),Math.abs(p[1]-t.z))<=165)s.add(point,d,len/count,way.width,-Infinity,Infinity,way,[],edges(way,along+d),along)
        }
        along+=len
      }
    }
    s.finish()
    return {geo:g.children[0]?.geometry,ms:performance.now()-t0}
  }
  // What the yards add to the tile's one road mesh: triangles, and the quickest of a few layings with and without.
  if(raw.yards&&!without){
    const best={},count={}
    for(let k=0;k<5;k++)for(const on of [false,true]){const {geo,ms}=lay(on);count[on]=(geo?.index.count||0)/3;best[on]=Math.min(best[on]??Infinity,ms);geo?.dispose()}
    yardTriangles+=count.true-count.false;yardMs+=best.true-best.false;built++
  }
  const {geo}=lay(!without),cells=new Map()
  if(geo){
    const p=geo.attributes.position.array,slush=geo.attributes.slush.array,idx=geo.index.array
    for(let n=0;n<idx.length;n+=3){
      const q=[idx[n],idx[n+1],idx[n+2]]
      // Lanes and car parks run from -1 to 1; paint over them (3) hides none of it; a red cycle lane is 3.5.
      if(q.some(e=>Math.abs(slush[e])>1.01)&&slush[q[0]]!==3.5)continue
      const c=q.map(e=>[p[3*e],p[3*e+2]]),xs=c.map(e=>e[0]),zs=c.map(e=>e[1])
      for(let a=Math.floor(Math.min(...xs)/4);a<=Math.floor(Math.max(...xs)/4);a++)for(let b=Math.floor(Math.min(...zs)/4);b<=Math.floor(Math.max(...zs)/4);b++){
        const k=a+','+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(c)
      }
    }
    geo.dispose()
  }
  const side=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])
  const on=(x,z)=>(cells.get(Math.floor(x/4)+','+Math.floor(z/4))||[]).some(([a,b,c])=>{const s=[side(a,b,x,z),side(b,c,x,z),side(c,a,x,z)];return s.every(v=>v>-.02)||s.every(v=>v<.02)})
  const made={on,ways:mine,raw}
  if(tiles.size>40)tiles.delete(tiles.keys().next().value)
  tiles.set(key,made);return made
}
const boxed=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]}
async function check(n){
  const raw=fuelStations[n],[x,z]=raw,home=await tileOf(Math.round(x/300),Math.round(z/300)),row=site(raw,home.raw.ways)
  const around=[]
  for(let i=Math.round((x-R)/300);i<=Math.round((x+R)/300);i++)for(let j=Math.round((z-R)/300);j<=Math.round((z+R)/300);j++)around.push([i,j,await tileOf(i,j)])
  // The streets a little further out too, to know which lanes hang on one.
  const further=[...around.flatMap(([,,t])=>t.ways)]
  for(let i=Math.round((x-110)/300);i<=Math.round((x+110)/300);i++)for(let j=Math.round((z-110)/300);j<=Math.round((z+110)/300);j++)if(!around.some(([a,b])=>a===i&&b===j))further.push(...(await data('tile',i,j)).ways.filter(w=>!(without&&w.yard)))
  const at=(X,Z)=>around.find(([i,j])=>i===Math.round(X/300)&&j===Math.round(Z/300))?.[2]
  const mid=l=>l.reduce((s,p)=>[s[0]+p[0]/l.length,s[1]+p[1]/l.length],[0,0])
  const fuel=around.flatMap(([,,t])=>(t.raw.fuel||[]).map(f=>site(f,home.raw.ways))),blocks=around.flatMap(([,,t])=>t.raw.blocks||[]).filter(b=>b.line?.length>3&&!(b.h<12&&fuel.some(f=>covers(f,...mid(b.line))))).map(b=>({...b,line:[...b.line,b.line[0]],box:boxed(b.line)})).filter(b=>b.box[0]<x+R&&b.box[1]>x-R&&b.box[2]<z+R&&b.box[3]>z-R)
  if(blocks.some(b=>within(b.line,row[0],row[1])||away(b.line,row[0],row[1])<2))return {n,drawn:false}
  const things=standing(row),ways=[...new Map(further.map(w=>[w.line.length+'|'+w.line[0]+'|'+w.line.at(-1),w])).values()].map(w=>({...w,box:boxed(w.line)}))
  const links=linked(ways),cars=ways.filter(w=>carriageway(w)||w.bridge&&w.width>=4),N=Math.ceil(2*R/S),state=new Uint8Array(N*N),pos=i=>-R+(i+.5)*S
  const close=(w,X,Z,m)=>X>w.box[0]-m&&X<w.box[1]+m&&Z>w.box[2]-m&&Z<w.box[3]+m&&away(w.line,X,Z)<m
  const zones=(X,Z)=>!without&&at(X,Z)?.raw.yards?.length
  const asphalt=(X,Z)=>{const t=at(X,Z);if(!t?.on(X,Z))return false;const lanes=cars.filter(w=>close(w,X,Z,w.width/2));return !lanes.length||lanes.some(w=>look(w).paved)||!!zones(X,Z)}
  const free=(X,Z)=>!things.some(b=>{const c=Math.cos(b.a),s=Math.sin(b.a),dx=X-b.x,dz=Z-b.z;return Math.abs(dx*c-dz*s)<b.l/2+CAR&&Math.abs(dx*s+dz*c)<b.w/2+CAR})&&
    !blocks.some(b=>X>b.box[0]-1&&X<b.box[1]+1&&Z>b.box[2]-1&&Z<b.box[3]+1&&(within(b.line,X,Z)&&!b.holes?.some(h=>within([...h,h[0]],X,Z))||away(b.line,X,Z)<CAR))
  const fits=(X,Z)=>free(X,Z)&&[[0,0],[CAR,0],[-CAR,0],[0,CAR],[0,-CAR]].every(([u,v])=>asphalt(X+u,Z+v)),queue=[]
  // From the pumps out: the same as from the streets in.
  const pumps=layout(...row).pumps,ok=[]
  const starts=[...links].filter(w=>w.width>=5.5||w.box&&!w.yard)
  for(const q of pumps){
    const c=Math.cos(q.a),s=Math.sin(q.a);let reached=false
    for(const side of [-1,1]){
      if(reached)break
      state.fill(0);queue.length=0
      for(const u of [1.7,2,2.3])for(const v of [-1.5,0,1.5]){const X=q.x+side*u*c+v*s,Z=q.z-side*u*s+v*c;queue.push([Math.floor((X-x+R)/S),Math.floor((Z-z+R)/S)])}
      while(queue.length){
        const [i,j]=queue.pop()
        if(i<0||j<0||i>=N||j>=N||state[j*N+i])continue
        const X=x+pos(i),Z=z+pos(j);state[j*N+i]=1
        if(!fits(X,Z))continue
        if(starts.some(w=>close(w,X,Z,w.width/2-.5))){reached=true;break}
        queue.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])
      }
    }
    ok.push(reached)
  }
  return {n,drawn:true,x,z,chain:raw[5].chain,pumps:ok.length,reached:ok.filter(Boolean).length,joined:without?undefined:(await fuelYard(n))?.joined,drives:without?0:(await fuelYard(n))?.drives.length}
}
const out=[]
const order=(only||fuelStations.map((_,n)=>n)).sort((a,b)=>fuelStations[a][0]-fuelStations[b][0])
for(const n of order)out.push(await check(n))
const drawn=out.filter(o=>o.drawn),full=drawn.filter(o=>o.reached===o.pumps),part=drawn.filter(o=>o.reached&&o.reached<o.pumps),none=drawn.filter(o=>!o.reached)
console.log(`${without?'without yards: ':''}${out.length} stations, ${out.length-drawn.length} not drawn (a building stands there); from a street on asphalt to every pump: ${full.length}, to some: ${part.length}, to none: ${none.length}`)
if(built)console.log(`yards: ${(yardTriangles/built).toFixed(0)} triangles and ${(yardMs/built).toFixed(2)} ms of laying a tile with one (${built} tiles), no draw call`)
if(!without||only)for(const o of [...part,...none])console.log(`#${o.n} ${o.chain||'-'} at ${o.x},${o.z}: ${o.reached}/${o.pumps} pumps, way out: ${o.joined||'none'}`)
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(out,null,1))
process.exit(0)
