// B1906: every bridge of Estonia against the water it crosses: how far its deck, as the page draws it and one walks on it,
// lies under the surface of a lake or river that stands over the ground there. Each metre is measured in the tile it lies
// in. shown: of those, where the water is really drawn over the deck (it is cut out round a deck too low for it, sea.js
// bridgeCuts()). Plain node; asks Maa-amet for the water its cache lacks (about a second a tile the first time).
// node dev/bridge-water.mjs [--towns] [--box i0,j0,i1,j1] [--top 12] [--json out.json]   (--towns: only the bundled towns)
import {mkdirSync,writeFileSync} from 'node:fs'
import {archiveTiles,ruralTiles,data,useElevationCache,closeCaches} from '../server/geo.mjs'
import {prepare,carrier} from '../public/grades.js'
import {datum,deck,terrain,waterLevel,surfaceOf} from '../public/streets.js'
import {unpack} from '../public/water-level-rules.js'
import {wet,crosses} from '../public/water-rules.js'
import {bridgeCuts} from '../public/sea.js'

mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname)
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]}
const box=opt('box',null)?.split(',').map(Number),top=+opt('top',12),name=w=>w.line.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')
const bridges=new Map(),tiles=new Map(),tileOf=(x,z)=>Math.round(x/300)+','+Math.round(z/300)
for await(const [i,j,t] of archiveTiles(argv.includes('--towns')?[]:ruralTiles()))if(!box||i>=box[0]&&i<=box[2]&&j>=box[1]&&j<=box[3])
  for(const w of t.ways||[])if(w.bridge&&!w.passage&&w.line?.length>1){
    const k=name(w);if(bridges.has(k))continue
    bridges.set(k,{foot:w.width<4,x:w.line[0][0],z:w.line[0][1],under:0,shown:0,wet:false,known:false})
    for(let n=1;n<w.line.length;n++){const [a,b]=[w.line[n-1],w.line[n]],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5)||1;for(let e=0;e<=m;e++)tiles.set(tileOf(a[0]+(b[0]-a[0])*e/m,a[1]+(b[1]-a[1])*e/m),1)}
  }
const water=async(i,j)=>{for(let k=0;;k++){const v=await data('water',i,j).catch(()=>null);if(!v?.late||k>12)return v;await new Promise(r=>setTimeout(r,1500))}}
let left=0,dry=0
const todo=[...tiles.keys()],total=todo.length,late=[]
async function one(key){
  const [i,j]=key.split(',').map(Number),w=await water(i,j),raw=await data('tile',i,j),grid=await data('terrain',i,j).catch(()=>null)
  if(!raw||!grid){dry++;return}
  if(w?.late)late.push(key)
  const t={...raw,x:i*300,z:j*300,grid,ponds:[...raw.ponds||[],...w?.ponds||[]],grades:prepare(raw.grades||[],datum)}
  if(w?.bed?.length&&w.levels)t.lie={...unpack(w),levels:w.levels,known:w.known||[]}
  let cut=null
  for(const way of raw.ways){
    const b=way.bridge&&!way.passage&&bridges.get(name(way))
    if(!b)continue
    b.known=true
    for(let n=1;n<way.line.length;n++){
      const [p,q]=[way.line[n-1],way.line[n]],l=Math.hypot(q[0]-p[0],q[1]-p[1]),m=Math.max(1,Math.ceil(l))
      for(let e=0;e<=m;e++){
        const x=p[0]+(q[0]-p[0])*e/m,z=p[1]+(q[1]-p[1])*e/m
        if(tileOf(x,z)!==key)continue
        const g=terrain(t,x,z),level=waterLevel(t,x,z),L=level!==null?level>g?level:null:wet(t.ponds,x,z)?surfaceOf(t,x,z):null
        if(L===null)continue
        b.wet=true
        const under=L-(deck(t,x,z,way)??g)
        if(under<=0)continue
        if(under>b.under)Object.assign(b,{under,x,z,name:way.name,measured:!!carrier(t.grades,way)})
        cut??=bridgeCuts(t)
        if(!cut.some(r=>crosses(r.flat(),x,z)))b.shown=Math.max(b.shown,under)
      }
    }
  }
}
await Promise.all(Array.from({length:4},async()=>{for(let k;k=todo.pop();){await one(k).catch(e=>{dry++;console.warn(k,e.message)});if(++left%200===0)console.error(left+' of '+total+' tiles')}}))
const list=[...bridges.values()],f=(l,what)=>`${what}: ${l.length} bridges, ${l.filter(b=>b.wet).length} over water, deck under the water ${l.filter(b=>b.under>.005).length} (over .1 m ${l.filter(b=>b.under>.1).length}, over .5 m ${l.filter(b=>b.under>.5).length}), water drawn over the deck ${l.filter(b=>b.shown>.005).length}`
console.log(f(list.filter(b=>b.foot),'footbridges'));console.log(f(list.filter(b=>!b.foot),'road bridges'))
for(const [what,l] of [['foot',list.filter(b=>b.foot)],['road',list.filter(b=>!b.foot)]])console.log(what+':',l.filter(b=>b.under>.005).sort((a,b)=>b.under-a.under).slice(0,top).map(b=>`${b.under.toFixed(2)} m${b.shown>.005?' shown':''} ${b.x.toFixed(0)},${b.z.toFixed(0)}${b.measured?' measured':''}`).join(' · '))
console.log(`${total} tiles, ${dry} without ground, ${late.length} whose water came too late; ${list.filter(b=>!b.known).length} bridges not measured`)
if(opt('json',null))writeFileSync(opt('json'),JSON.stringify(list))
closeCaches();process.exit(0)
