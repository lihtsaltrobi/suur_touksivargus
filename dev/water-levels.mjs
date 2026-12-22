// B1743: checks how lakes, ponds and rivers lie over random bodies of water of all Estonia and Tallinn's bundled ones,
// with the page's own functions: the water as it was (the ground and a little) and with its levels.
//   ELEVATION_DB=elevation.sqlite node dev/water-levels.mjs [still=150] [wide rivers=50] [brooks=60] [Tallinn tiles=100] [seed=1]
// Asks Maa-amet for what the caches lack (about a second a body the first time). Prints one line a kind and the worst places.
import {data,E,N,useElevationCache,closeCaches} from '../server/geo.mjs'
import {elevationPath} from '../server/elevation.mjs'
import {terrain,waterLevel,datum} from '../public/streets.js'
import {unpack,bodyAt,levelAt} from '../public/water-level-rules.js'
import {crosses,rise} from '../public/water-rules.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const [still=150,wide=50,brooks=60,city=100,seed=1]=process.argv.slice(2).map(Number)
useElevationCache(elevationPath(process.env))
let s=seed;const random=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648}
const wfs=async q=>(await (await fetch('https://gsavalik.envir.ee/geoserver/etak/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:3301&'+q,{signal:AbortSignal.timeout(20000)})).json())
async function pick(layer,n,filter=''){
  const q='typeNames=etak:'+layer+(filter&&'&cql_filter='+encodeURIComponent(filter)),total=(await wfs(q+'&count=1')).numberMatched,out=[]
  for(let k=0;k<n;k+=10){
    const l=(await wfs(q+'&sortBy=etak_id&count=10&startIndex='+Math.floor(random()*(total-10)))).features
    for(const f of l){const c=f.geometry.coordinates.flat(9),m=2*Math.floor(random()*c.length/2/1);out.push([c[m]-E,N-c[m+1]])}
  }
  return out.slice(0,n)
}
const tiles=new Map()
const tile=(i,j)=>{
  const key=i+','+j
  if(!tiles.has(key))tiles.set(key,(async()=>{
    const t0=performance.now(),[w,grid,own]=await Promise.all([data('water',i,j),data('terrain',i,j),city&&cityWater[key]&&Math.hypot(i,j)*300<15000?data('tile',i,j):null]),ms=performance.now()-t0
    if(!grid||!w)return null
    return {x:i*300,z:j*300,ways:[],grid,ponds:own?own.ponds:w.ponds,ms,lie:w.bed?.length?{...unpack(w),levels:w.levels,known:w.known}:null}
  })().catch(e=>(console.warn(key,e.message),null)))
  return tiles.get(key)
}
const cityWater=JSON.parse(gunzipSync(readFileSync(new URL('../server/water.json.gz',import.meta.url)))).tiles
const wet=(rings,x,z)=>rings.reduce((o,r)=>o!==crosses(r,x,z),false)
const q=(l,f)=>l.length?l.slice().sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*f))]:NaN
async function check(name,list){
  const seen=new Set(),slope=[[],[]],range=[[],[]],seam=[[],[]],worst=[],joint=[]
  let bodies=0,unknown=0,shore=0,off=[0,0],points=0,bare0=0,edge=0,hang=0
  const jobs=list.filter(([i,j])=>!seen.has(i+','+j)&&seen.add(i+','+j))
  await Promise.all(Array.from({length:4},async()=>{for(let c;c=jobs.pop();){
    const [i,j]=c,t=await tile(i,j)
    if(!t)continue
    const bare={...t,lie:null},old=(x,z)=>terrain(bare,x,z)+rise,now=(x,z)=>waterLevel(t,x,z)??old(x,z)
    for(const [k,rings] of t.ponds.entries()){
      bodies++
      if(!t.lie?.known[k]){unknown++;continue}
      const xs=rings[0].filter((_,m)=>m%2===0),zs=rings[0].filter((_,m)=>m%2),at=[[],[]],by={};let steep=[0,0]
      const x0=Math.max(t.x-150,Math.min(...xs)),x1=Math.min(t.x+149,Math.max(...xs)),z0=Math.max(t.z-150,Math.min(...zs)),z1=Math.min(t.z+149,Math.max(...zs)),step=Math.max(1,Math.max(x1-x0,z1-z0)/60)
      for(let x=x0;x<=x1;x+=step)for(let z=z0;z<=z1;z+=step)if(wet(rings,x,z)){
        const h=old(x,z),b=bodyAt(t.lie.wet,t.x,t.z,x,z)
        at[0].push(h);steep[0]=Math.max(steep[0],Math.hypot(old(x+1,z)-h,old(x,z+1)-h))
        if(b<0){bare0++;continue}
        const L=waterLevel(t,x,z);points++;(by[b]??=[]).push(L)
        // Only inside one body: where two of them meet the step is counted by itself.
        const same=[[x+1,z],[x,z+1]].map(p=>bodyAt(t.lie.wet,t.x,t.z,...p)===b?waterLevel(t,...p)-L:0)
        steep[1]=Math.max(steep[1],Math.hypot(...same))
      }
      if(!at[0].length)continue
      at[1]=Object.values(by).sort((a,b)=>b.length-a.length)[0]||[0]
      for(const n of [0,1]){slope[n].push(steep[n]);range[n].push(Math.max(...at[n])-Math.min(...at[n]))}
      worst.push([range[1].at(-1),Math.round((x0+x1)/2),Math.round((z0+z1)/2),range[0].at(-1)])
      // Along its outline: the ground there against the surface.
      for(const r of rings)for(let m=0;m<r.length;m+=2){
        const x=r[m],z=r[m+1]
        if(Math.abs(x-t.x)>149||Math.abs(z-t.z)>149)continue
        shore++
        const L=waterLevel(t,x,z)
        if(L===null||terrain(t,x,z)>L+.4)off[0]++;else if(terrain(t,x,z)<L-.4)off[1]++
      }
    }
    if(t.lie)for(let m=0;m<96*97;m++)for(const n of m%97<96?[m+1,m+97]:[]){
      const [a,b]=[t.lie.wet[m],t.lie.wet[n]]
      if(a&&b&&a!==b)joint.push(Math.abs(levelAt(t.lie.levels[a-1],t.x,t.z,t.x-150+m%97*3.125,t.z-150+Math.floor(m/97)*3.125)-levelAt(t.lie.levels[b-1],t.x,t.z,t.x-150+m%97*3.125,t.z-150+Math.floor(m/97)*3.125)))
      if(joint.at(-1)>.6&&joint.n!==joint.length){joint.n=joint.length;worst.push([5+joint.at(-1),Math.round(t.x-150+m%97*3.125),Math.round(t.z-150+Math.floor(m/97)*3.125),'joint'])}
    }
    // The sheet's own rim: the ground there must hide it.
    if(t.lie)for(let v=1;v<96;v++)for(let u=1;u<96;u++){
      const x=t.x-150+u*3.125,z=t.z-150+v*3.125,m=v*97+u,L=waterLevel(t,x+.1,z+.1)
      if(L===null||t.lie.wet[m])continue
      edge++
      if(terrain(t,x,z)<L-.4)hang++
    }
    // The same point of a seam from both tiles.
    for(const [di,dj] of [[1,0],[0,1]]){
      const e=(di?[-150,-75,0,75,149]:[-150,-75,0,75,149]).some(()=>t.ponds.some(r=>r[0].some((v,m)=>m%2===(di?0:1)&&v>(di?t.x:t.z)+150)))
      const o=e&&await tile(i+di,j+dj)
      if(!o)continue
      const od={...o,lie:null}
      for(let s=-149;s<150;s+=3){
        const [x,z]=di?[t.x+150,t.z+s]:[t.x+s,t.z+150]
        if(!t.ponds.some(r=>wet(r,x,z)))continue
        const a=waterLevel(t,x,z),b=waterLevel(o,x,z)
        seam[0].push(Math.abs(terrain(bare,x,z)-terrain(od,x,z)))
        seam[1].push(a===null&&b===null?Math.abs(terrain(t,x,z)-terrain(o,x,z)):Math.abs((a??old(x,z))-(b??terrain(od,x,z)+rise)))
        if(seam[1].at(-1)>.2)worst.push([9+seam[1].at(-1),Math.round(x),Math.round(z),'seam'])
      }
    }
  }}))
  const f=(l,k=2)=>[.5,.95,1].map(p=>q(l,p).toFixed(k)).join('/')
  console.log(`${name}: ${bodies} waters in ${seen.size} tiles, level unknown ${unknown}
  slope of the surface, m a m (median/p95/most)   before ${f(slope[0],3)} | now ${f(slope[1],3)}
  lowest to highest in a tile, m                  before ${f(range[0])} | now ${f(range[1])}
  step at a seam, m (${seam[0].length} points)                before ${f(seam[0])} | now ${f(seam[1])}
  mapped outline, ${shore} points: ground over 0.4 m above the surface ${off[0]}, below it ${off[1]}; the drawn water's rim over ground lower by 0.4 m: ${hang} of ${edge}
  points inside the outline with no water drawn: ${bare0} of ${points+bare0}
  where two bodies touch, step, m (${joint.length}): ${f(joint)}
  worst now: ${worst.sort((a,b)=>b[0]-a[0]).slice(0,5).map(w=>w.map(v=>+v.toFixed?.(2)||v).join(' ')).join(' | ')}
  most uneven before: ${worst.sort((a,b)=>b[3]-a[3]).slice(0,4).map(w=>w.slice(1).map(v=>+v.toFixed?.(1)||v).join(' ')).join(' | ')}`)
}
const at=([x,z])=>[Math.round(x/300),Math.round(z/300)]
if(still)await check('Lakes and ponds',(await pick('e_202_seisuveekogu_a',still)).map(at))
if(wide)await check('Wide rivers',(await pick('e_203_vooluveekogu_a',wide)).map(at))
if(brooks)await check('Narrow rivers',(await pick('e_203_vooluveekogu_j',brooks,'tyyp=10 AND telje_tyyp=10 AND laius IN (20,30,40)')).map(at))
if(city)await check('Tallinn, bundled',Object.keys(cityWater).map(k=>k.split(',').map(Number)).filter(([i,j])=>Math.hypot(i,j)*300<15000).map(v=>[random(),v]).sort((a,b)=>a[0]-b[0]).slice(0,city).map(v=>v[1]))
closeCaches();process.exit(0)
