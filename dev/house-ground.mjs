// B2074: how the ground is cut for the luxury homes that stand in it (public/luxury-rules.js, ground): a cellar under the pool, a terrace
// in the cliff. Read from the elevation model once and written as patches of ground, as server/grades.json has them (public/grades.js).
//   node dev/house-ground.mjs   writes server/house-ground.json
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {homes,toHome} from '../public/luxury-rules.js'
import {datum} from '../public/town-wall-table.js'
const file=new URL('../server/house-ground.json',import.meta.url)
if(!existsSync(file))writeFileSync(file,'{"fixes":[]}\n')
const {data,E,N}=await import('../server/geo.mjs')
const grids=new Map(),SIZE=300,CELL=18.75
async function natural(x,z){
  const i=Math.round(x/SIZE),j=Math.round(z/SIZE),k=i+','+j
  if(!grids.has(k)){const g=await data('terrain',i,j);grids.set(k,g.grid||g)}
  const g=grids.get(k),u=(x-i*SIZE+150)/CELL,v=(z-j*SIZE+150)/CELL,a=Math.min(15,Math.floor(u)),b=Math.min(15,Math.floor(v)),s=u-a,t=v-b
  return g[b*17+a]*(1-s)*(1-t)+g[b*17+a+1]*s*(1-t)+g[(b+1)*17+a]*(1-s)*t+g[(b+1)*17+a+1]*s*t
}
const STEP=1.5,soft=t=>t<=0?0:t>=1?1:t*t*(3-2*t),fixes=[]
for(const h of Object.values(homes))if(h.earth){
  const G=h.earth,floor=h.at.y+datum,R=39,cols=Math.round(R*2/STEP)+1,x0=h.at.x-R,z0=h.at.z-R,out=[],away=([a,b,c,d],q)=>Math.hypot(Math.max(a-q.x,0,q.x-c),Math.max(b-q.z,0,q.z-d))
  for(let j=0;j<cols;j++)for(let i=0;i<cols;i++){
    const x=x0+i*STEP,z=z0+j*STEP,q=toHome(h,x,z,{}),own=await natural(x,z),[a,b,c,d,y]=G.level
    let v=own;const t=soft(1-away([a,b,c,d],q)/6);v+=(floor+y-v)*t
    if(G.hill&&q.z<G.level[1])v=own // the hill comes down to the house's shoulders as it was
    for(const [e,f,g,k,low] of G.cut)if(!away([e,f,g,k],q))v=floor+low
    out.push(+v.toFixed(2))
  }
  fixes.push({id:'house-'+h.id,source:'public/luxury-rules.js, dev/house-ground.mjs',patch:{nw:[+(x0+E).toFixed(2),+(N-z0).toFixed(2)],step:STEP,cols,rows:cols,edge:6,h:out},lines:[]})
}
writeFileSync(file,'{"fixes":[\n'+fixes.map(f=>JSON.stringify(f)).join(',\n')+'\n]}\n');console.log(fixes.map(f=>f.id+' '+f.patch.h.length).join('\n'))
