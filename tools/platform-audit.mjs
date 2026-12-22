// B1813: every railway platform as the game lays it: how high its top is over the rail heads beside it, the largest step
// between two footsteps along it, whether the ground pokes through, how near the other tracks come, its slope, ramps and
// stairs. The tiles come from server/geo.mjs, the heights from streets.js, as the client has them.
//   node tools/platform-audit.mjs        the elevation grids are kept in .debug/elevation.sqlite
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
const {data,useElevationCache,closeCaches}=await import('../server/geo.mjs')
const {stations}=await import('../server/platforms.mjs')
const {prepare}=await import('../public/grades.js'),{footing,terrain,railHeight,datum}=await import('../public/streets.js')
const {decksOf,toWorld,nearAt,farAt,topAt,EDGE,HEAD,RISE,jaam,platforms}=await import('../public/platform-rules.js')
const {tracks}=await import('../public/trains-data.js')
useElevationCache(fileURLToPath(new URL('../.debug/elevation.sqlite',import.meta.url)))
const tiles=new Map()
function tileOf(x,z){
  const i=Math.round(x/300),j=Math.round(z/300),k=i+','+j
  if(!tiles.has(k))tiles.set(k,(async()=>{
    const [tile,grid]=await Promise.all([data('tile',i,j),data('terrain',i,j).catch(()=>null)])
    return {x:i*300,z:j*300,ways:tile.ways||[],rails:tile.rails||[],decks:decksOf(tile.decks,grid?datum:null),grid,grades:prepare(tile.grades,datum)}
  })())
  return tiles.get(k)
}
const rail=async(x,z)=>{const t=await tileOf(x,z);return (railHeight(t,x,z)??terrain(t,x,z))+HEAD}
const near=([x,z],[u,v],[p,q])=>{const dx=p-u,dz=q-v,f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-u-f*dx,z-v-f*dz)}
const n=v=>v.toFixed(3).padStart(7),names=[...stations.map(s=>[s.name,s.x,s.z]),...platforms.map(([a,b,v0,v1],i)=>['Balti '+(i+1),...toWorld(jaam,(a+b)/2,(v0+v1)/2)])]
let bad=0
for(const [name,x,z] of names){
  const t=await tileOf(x,z),d=t.decks.find(d=>d.id===name);if(!d){console.log(name,'has no platform');bad++;continue}
  const over=[],tops=[],poke=[],around=t.rails;let seams=0,gap=99
  for(let u=d.u0+.05;u<d.u1;u+=.5){
    const v=nearAt(d,u),w=farAt(d,u),mid=toWorld(d,u,(v+w)/2),m=await tileOf(...mid),top=footing(m,...mid);tops.push(top)
    if(Math.abs(top-topAt(d,u))>1e-6)seams++
    over.push(top-await rail(...toWorld(d,u,v-EDGE)))
    if(d.sides.length>1)over.push(top-await rail(...toWorld(d,u,w+EDGE)))
    for(const q of [v+.1,(v+w)/2,w-.1]){const [a,b]=toWorld(d,u,q);poke.push(terrain(await tileOf(a,b),a,b)-top)}
    const lines=name.startsWith('Balti')?tracks.map(({in:l})=>Array.from({length:l.length/2},(_,i)=>[l[i*2],l[i*2+1]])):around
    for(const q of [v,w])for(const l of lines)for(let k=1;k<l.length;k++)gap=Math.min(gap,near(toWorld(d,u,q),l[k-1],l[k]))
  }
  const step=Math.max(...tops.slice(1).map((h,i)=>Math.abs(h-tops[i])))
  const wrong=seams||Math.min(...over)<RISE-.05||Math.max(...over)>RISE+.05||step>.02||Math.max(...poke)>-.3||gap<1.5;if(wrong)bad++
  console.log(name.padEnd(9),(d.u1-d.u0).toFixed(0).padStart(4)+' m x'+Math.min(...d.far.map((v,i)=>v-d.near[i])).toFixed(1)+'  over the rail',n(Math.min(...over)),n(Math.max(...over)),' step',n(step),' slope',(d.k*1000).toFixed(1).padStart(5)+' ‰  ground under top',n(-Math.max(...poke)),' nearest track',n(gap),' ramps',d.ramps.map(r=>(r.u1-r.u0).toFixed(1)+'x'+(r.v1-r.v0).toFixed(1)).join(' ')||'-',' stairs',d.stairs.length,wrong?' !':'')
}
closeCaches()
console.log(bad?bad+' platforms are not right':'all '+names.length+' platforms are right');process.exitCode=bad?1:0
