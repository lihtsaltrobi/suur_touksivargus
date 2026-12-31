// B2113: finds open level ground by a wide street for the yards of the hauliers (public/haul-places.js): 40 m along the street and 62 m
// deep, with no house, fence, pond, rail or other street on it. Asked of the game's own tiles (tools/tile-world.mjs).
//   node tools/haul-yards.mjs --url http://127.0.0.1:PORT --at name,lon,lat [--reach 1300] [--n 6] [--half 20] [--deep 62]
//   B2108: --xz x,z instead of --at asks round a point of the game.
import {build} from './tile-world.mjs'
import {inside,nearer} from '../public/shapes.js'
import {archiveWays,project} from '../server/geo.mjs'
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const from=opt('url',null),HALF=+opt('half',20),DEEP=+opt('deep',62)
const kept=new Map()
export async function tile(i,j){const k=i+','+j;if(!kept.has(k)){kept.set(k,await build(i,j,{from}).catch(()=>null));if(kept.size>12)kept.delete(kept.keys().next().value)}return kept.get(k)}
export const tileAt=(x,z)=>tile(Math.round(x/300),Math.round(z/300))
const blocks=(b,x,z,r,h)=>inside(b,x,z,r)&&!(b.base>h+5)
async function rect(x0,z0,ux,uz,nx,nz){ // the middle of the front edge, along the street, away from it
  const hs=[];let trees=0
  for(let v=2;v<=DEEP;v+=4)for(let u=-HALF;u<=HALF;u+=4){
    const x=x0+ux*u+nx*v,z=z0+uz*u+nz*v,r=await tileAt(x,z);if(!r)return null
    const {t,town}=r,h=t.height(x,z);hs.push([u,v,h])
    if(town.water(x,z))return null
    for(const b of t.solids)if(blocks(b,x,z,2.6,h))return null
    for(const b of t.props)if(blocks(b,x,z,2.4,h)){if(b.line||b.w>1.2||b.d>1.2)return null;trees++}
    for(const w of t.ways)if(nearer(w.line,x,z,w.width/2+1.6))return null
    for(const w of t.rails||[])if(nearer(w.line||w,x,z,5))return null
    if(trees>40)return null
  }
  // A plane through the heights, and how far the ground is off it.
  let su=0,sv=0,sh=0;for(const [u,v,h] of hs){su+=u;sv+=v;sh+=h}const n=hs.length,mu=su/n,mv=sv/n,mh=sh/n
  let uu=0,vv=0,uh=0,vh=0;for(const [u,v,h] of hs){uu+=(u-mu)**2;vv+=(v-mv)**2;uh+=(u-mu)*(h-mh);vh+=(v-mv)*(h-mh)}
  const a=uh/uu,b=vh/vv,off=Math.max(...hs.map(([u,v,h])=>Math.abs(h-mh-a*(u-mu)-b*(v-mv))))
  return {slope:Math.hypot(a,b),off,trees}
}
export async function find(cx,cz,reach){
  const out=[],seen=[]
  for(let i=Math.round((cx-reach)/300);i<=Math.round((cx+reach)/300);i++)for(let j=Math.round((cz-reach)/300);j<=Math.round((cz+reach)/300);j++){
    const plain=await archiveWays(i,j).catch(()=>[]);if(!plain.some(w=>w.width>=5&&!w.foot&&!w.bike))continue
    for(const w of plain){
      if(w.width<5||w.width>10||w.foot||w.bike||w.bridge||w.tunnel||w.deck)continue
      for(let k=1;k<w.line.length;k++){
        const [ax,az]=w.line[k-1],[bx,bz]=w.line[k],d=Math.hypot(bx-ax,bz-az);if(d<46)continue
        const ux=(bx-ax)/d,uz=(bz-az)/d
        for(let s=23;s<=d-23;s+=12)for(const side of [1,-1]){
          const nx=-uz*side,nz=ux*side,x=ax+ux*s,z=az+uz*s;if(Math.abs(x-i*300)>150||Math.abs(z-j*300)>150)continue
          const x0=x+nx*(w.width/2+1),z0=z+nz*(w.width/2+1);if(seen.some(q=>Math.hypot(q[0]-x0,q[1]-z0)<9))continue;seen.push([x0,z0])
          const r=await rect(x0,z0,ux,uz,nx,nz);if(!r||r.slope>.035||r.off>.9)continue
          out.push({x:+x0.toFixed(1),z:+z0.toFixed(1),out:[+(-nx).toFixed(4),+(-nz).toFixed(4)],street:w.name||'',wide:w.width,oneway:!!w.oneway,slope:+r.slope.toFixed(4),off:+r.off.toFixed(2),trees:r.trees,far:Math.round(Math.hypot(x0-cx,z0-cz))})
        }
      }
    }
  }
  const cost=q=>q.slope*120+q.off*3+q.trees*.1+q.far/600-(q.wide>=6?1.5:0)+(q.oneway?3:0)
  out.sort((a,b)=>cost(a)-cost(b));const list=[];for(const q of out)if(!list.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<120))list.push(q)
  return list
}
if(process.argv[1]?.endsWith('haul-yards.mjs')){
  const xz=opt('xz')
  for(const q of xz?[xz]:opt('at').split(';')){const [name,lon,lat]=q.split(','),[x,z]=xz?q.split(',').map(Number):project([+lon,+lat]),t=Date.now(),l=await find(x,z,+opt('reach',1000));console.log(name,l.length,'leitud',Math.round((Date.now()-t)/1000)+' s');for(const o of l.slice(0,+opt('n',6)))console.log('  ',JSON.stringify(o))}
  process.exit()
}
