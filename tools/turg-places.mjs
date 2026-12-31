// B2324: finds a quiet corner for each market of the smugglers (public/turg-places.js): 9 m along a street and 11 m deep, level, with no
// house, fence, pond, rail or other street on it, by a street with few houses, and 300 m or more from any school or playground.
//   node tools/turg-places.mjs --url http://127.0.0.1:PORT [--only tartu,narva] [--n 4]
import {tileAt} from './haul-yards.mjs'
import {inside,nearer} from '../public/shapes.js'
import {archiveWays,project} from '../server/geo.mjs'
const opt=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1]}
const towns={kopli:[24.668,59.459],lasna:[24.868,59.427],nomme:[24.665,59.381],oismae:[24.62,59.402],maardu:[25.02,59.47],keila:[24.41,59.305],haapsalu:[23.56,58.932],rakvere:[26.375,59.355],narva:[28.165,59.366],tartu:[26.752,58.357],viljandi:[25.612,58.352],parnu:[24.545,58.373],valga:[26.065,57.785],voru:[27.02,57.835]}
const REACH=750,HALF=4.5,DEEP=11,QUIET=300,blocks=(b,x,z,r,h)=>inside(b,x,z,r)&&!(b.base>h+5)
async function look(x0,z0,ux,uz,nx,nz){
  let lo=1e9,hi=-1e9
  for(let v=1;v<=DEEP;v+=2)for(let u=-HALF;u<=HALF;u+=1.5){
    const x=x0+ux*u+nx*v,z=z0+uz*u+nz*v,r=await tileAt(x,z);if(!r)return null
    const {t,town}=r,h=t.height(x,z);lo=Math.min(lo,h);hi=Math.max(hi,h)
    if(hi-lo>.7||town.water(x,z))return null
    for(const b of t.solids)if(blocks(b,x,z,1.6,h))return null
    for(const b of t.props)if(blocks(b,x,z,1.2,h))return null
    for(const w of t.ways)if(nearer(w.line,x,z,w.width/2+1))return null
    for(const w of t.rails||[])if(nearer(w.line||w,x,z,6))return null
  }
  return hi-lo
}
const words=/kool|laste|gümnaas|lütseum|mänguv|school|kinder/i,schools=new Map()
async function calm(x,z){
  let houses=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const r=await tileAt(x+i*300,z+j*300);if(!r)continue
    const k=r.t;if(!schools.has(k)){const l=[];JSON.stringify(k.details||[],(a,q)=>{if(Array.isArray(q)&&typeof q[0]==='string'&&words.test(q[0])&&Number.isFinite(q[1]))l.push([q[1],q[2]]);return q})
      for(const b of k.solids)if(words.test([b.kind,b.use,b.name,b.sort].join(' ')))l.push([b.x,b.z]);for(const q of k.places||k.shops||[])if(words.test([q.kind,q.name,q.sort].join(' ')))l.push([q.x,q.z]);schools.set(k,l)}
    for(const [a,b] of schools.get(k))if(Math.hypot(a-x,b-z)<QUIET)return null
    for(const b of k.solids)if(Math.hypot(b.x-x,b.z-z)<70)houses++
  }
  return houses
}
const only=opt('only',null)?.split(',')
for(const [id,ll] of Object.entries(towns)){
  if(only&&!only.includes(id))continue
  const [cx,cz]=project(ll),out=[]
  for(let i=Math.round((cx-REACH)/300);i<=Math.round((cx+REACH)/300);i++)for(let j=Math.round((cz-REACH)/300);j<=Math.round((cz+REACH)/300);j++){
    const ways=await archiveWays(i,j).catch(()=>[]);let tried=0
    for(const w of ways){
      if(w.width<4||w.width>8||w.foot||w.bike||w.bridge||w.tunnel||w.deck)continue
      for(let k=1;k<w.line.length&&tried<60;k++){
        const [ax,az]=w.line[k-1],[bx,bz]=w.line[k],d=Math.hypot(bx-ax,bz-az);if(d<24)continue
        const ux=(bx-ax)/d,uz=(bz-az)/d
        for(let s=12;s<=d-12;s+=24)for(const side of [1,-1]){
          const nx=-uz*side,nz=ux*side,x=ax+ux*s+nx*(w.width/2+1),z=az+uz*s+nz*(w.width/2+1);if(Math.abs(x-i*300)>150||Math.abs(z-j*300)>150)continue
          tried++;const slope=await look(x,z,ux,uz,nx,nz);if(slope===null)continue
          const houses=await calm(x,z);if(houses===null)continue
          out.push({x:+(x+nx*4).toFixed(1),z:+(z+nz*4).toFixed(1),out:[+(-nx).toFixed(4),+(-nz).toFixed(4)],street:w.name||'',houses,slope:+slope.toFixed(2),far:Math.round(Math.hypot(x-cx,z-cz))})
        }
      }
    }
  }
  const cost=q=>Math.abs(q.houses-5)+q.slope*4+q.far/250+(q.street?0:1.5);out.sort((a,b)=>cost(a)-cost(b))
  const l=[];for(const q of out)if(!l.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<90))l.push(q)
  console.log(id,out.length,JSON.stringify(l.slice(0,+opt('n',3))))
}
process.exit()
