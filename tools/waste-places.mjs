// B2107: finds the stops of the bin lorry's rounds (public/waste-places.js): bins by real houses of a few districts, each with open
// ground from the bin to a drive the lorry can stand on, and a way there by streets wide enough from the firm's yard. Everything is
// asked of the game's own tiles, with their houses, street furniture and parked cars (tools/tile-world.mjs).
//   node tools/waste-places.mjs --url http://127.0.0.1:PORT            writes public/waste-places.js
//   node tools/waste-places.mjs --url http://127.0.0.1:PORT --check    goes through every stop there is and says what is wrong
import {writeFileSync} from 'node:fs'
import {build} from './tile-world.mjs'
import {archiveWays} from '../server/geo.mjs'
import {inside,nearer} from '../public/shapes.js'
import {yard,tip} from '../public/waste-rules.js'

const args=process.argv.slice(2),from=args.includes('--url')?args[args.indexOf('--url')+1]:null
export const districts=[['kuuli','Kuuli',6860,-40],['paneeli','Paneeli',7560,250],['mustakivi','Mustakivi',7900,-330],['karberi','Kärberi',8420,-960],['laagna','Laagna',6350,-420]]
const REACH=430,WANT=16,APART=38,LORRY=[2.5,8.8]
const r2=v=>Math.round(v*100)/100

// ---- The tiles, a few kept at a time.
const kept=new Map()
async function tile(i,j){
  const k=i+','+j;if(!kept.has(k)){const r=await build(i,j,{from}).catch(e=>{console.error('ruut',k,e.message);return null});kept.set(k,r?.t||null);if(kept.size>10)kept.delete(kept.keys().next().value)}
  return kept.get(k)
}
const tileAt=(x,z)=>tile(Math.round(x/300),Math.round(z/300))
// What stands in the way at a point, r metres round it, the parked cars too. The things of a tile are kept by squares of ten metres.
const squares=new WeakMap()
function around(t,x,z){
  let m=squares.get(t);if(!m){
    m=new Map();const lay=(b,x0,x1,z0,z1,what)=>{for(let i=Math.floor((x0-1)/10);i<=Math.floor((x1+1)/10);i++)for(let j=Math.floor((z0-1)/10);j<=Math.floor((z1+1)/10);j++){const k=i+','+j;if(!m.has(k))m.set(k,[]);m.get(k).push([b,what])}}
    const boxed=(b,what)=>{if(b.line)return lay(b,b.minX,b.maxX,b.minZ,b.maxZ,what);const R=Math.hypot(b.w,b.d)/2;lay(b,b.x-R,b.x+R,b.z-R,b.z+R,what)}
    for(const b of t.solids)boxed(b,b.thing?.kind||'maja')
    for(const b of t.props)boxed(b,b.thing?.kind||'asi')
    for(const b of t.berths)boxed(b,'auto')
    for(const v of t.rides)boxed({x:v.x,z:v.z,w:2.4,d:2.4,a:0,c:1,s:0},'sõiduk')
    squares.set(t,m)
  }
  return m.get(Math.floor(x/10)+','+Math.floor(z/10))||[]
}
export function taken(t,x,z,r){
  for(const [b,what] of around(t,x,z))if(inside(b,x,z,r)&&!(b.base>t.height(x,z)+2.2))return what
  return ''
}
// The lorry on the ground, facing a: its box, a little wider.
export function lorryRoom(t,x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  for(let u=-LORRY[1]/2;u<=LORRY[1]/2+3.2;u+=1.1)for(const v of [-LORRY[0]/2,0,LORRY[0]/2]){const X=x+v*c+u*s,Z=z-v*s+u*c,k=taken(t,X,Z,.25);if(k)return k}
  return ''
}
// The way on foot from one point to another over open ground, or null: a search in half metres.
export function footWay(t,from,to,clear=.48,most=60){
  const S=.5,key=(i,j)=>i*4096+j,i0=Math.round(from[0]/S),j0=Math.round(from[1]/S),goal=[Math.round(to[0]/S)-i0,Math.round(to[1]/S)-j0]
  const free=new Map(),open=(i,j)=>{const k=key(i+2000,j+2000);if(!free.has(k)){const x=(i0+i)*S,z=(j0+j)*S;free.set(k,!taken(t,x,z,clear)&&!t.pumps?.some(q=>Math.hypot(q.x-x,q.z-z)<2))}return free.get(k)}
  if(!open(0,0)||!open(...goal))return null
  const best=new Map([[key(2000,2000),0]]),back=new Map(),heap=[[0,0,0]]
  while(heap.length){
    let m=0;for(let n=1;n<heap.length;n++)if(heap[n][0]<heap[m][0])m=n
    const [,i,j]=heap.splice(m,1)[0],k=key(i+2000,j+2000),d=best.get(k)
    if(i===goal[0]&&j===goal[1]){
      const pts=[];let a=[i,j];while(a){pts.push([(i0+a[0])*S,(j0+a[1])*S]);a=back.get(key(a[0]+2000,a[1]+2000))}
      pts.reverse();pts[0]=from;pts[pts.length-1]=to;return {long:d,points:straight(t,pts,clear)}
    }
    if(d>most)return null
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const u=i+a,v=j+b;if(!open(u,v)||a&&b&&(!open(i+a,j)||!open(i,j+b)))continue
      const n=d+(a&&b?Math.SQRT2:1)*S,q=key(u+2000,v+2000);if(n<(best.get(q)??1e9)-1e-9){best.set(q,n);back.set(q,[i,j]);heap.push([n+Math.hypot(goal[0]-u,goal[1]-v)*S,u,v])}
    }
  }
  return null
}
const clearLine=(t,a,b,r)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<=d;s+=.3)if(taken(t,a[0]+(b[0]-a[0])*s/(d||1),a[1]+(b[1]-a[1])*s/(d||1),r))return false;return true}
function straight(t,p,r){const out=[p[0]];let i=0;while(i<p.length-1){let k=p.length-1;while(k>i+1&&!clearLine(t,p[i],p[k],r))k--;out.push(p[k]);i=k}return out}

// ---- The streets a lorry may take, as one graph from the yard.
const drivable=w=>w.width>=3.5&&!w.foot&&!w.bike&&!w.tunnel
export async function graph(){
  const nodes=new Map(),id=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2),link=(a,b)=>{for(const [p,q] of [[a,b],[b,a]]){const k=id(p);if(!nodes.has(k))nodes.set(k,{p,to:new Map()});nodes.get(k).to.set(id(q),Math.hypot(p[0]-q[0],p[1]-q[1]))}}
  for(let i=17;i<=30;i++)for(let j=-6;j<=9;j++)for(const w of await archiveWays(i,j).catch(()=>[]))if(drivable(w))for(let n=1;n<w.line.length;n++)link(w.line[n-1],w.line[n])
  return nodes
}
export function reachable(nodes,q){
  let first=null,d=60;for(const [k,o] of nodes)for(const l of [Math.hypot(o.p[0]-q.x,o.p[1]-q.z)])if(l<d){d=l;first=k}
  const far=new Map([[first,0]]),todo=[[0,first]]
  while(todo.length){todo.sort((a,b)=>b[0]-a[0]);const [n,k]=todo.pop();if(n>far.get(k))continue;for(const [t,l] of nodes.get(k)?.to||[])if(n+l<(far.get(t)??1e9)){far.set(t,n+l);todo.push([n+l,t])}}
  return far
}
export function roadTo(nodes,far,x,z){let best=null;for(const [k,o] of nodes)if(far.has(k)){const d=Math.hypot(o.p[0]-x,o.p[1]-z);if(d<45&&(!best||d<best.d))best={d,n:far.get(k)+d}}return best&&Math.round(best.n)}

// ---- The search.
function* spots(t){
  for(const w of t.ways){
    if(!drivable(w)||w.width>5.6||w.bridge||w.deck)continue
    for(let n=1;n<w.line.length;n++){
      const [ax,az]=w.line[n-1],[bx,bz]=w.line[n],d=Math.hypot(bx-ax,bz-az);if(d<7)continue
      for(let s=3.5;s<d-3;s+=5)yield {x:ax+(bx-ax)*s/d,z:az+(bz-az)*s/d,ux:(bx-ax)/d,uz:(bz-az)/d}
    }
  }
}
// Points along the walls of the blocks of flats whose number is known, every few metres, with the way out from the wall.
function* walls(t){
  for(const b of t.solids){
    if(!b.line||b.h-t.height(b.line[0][0],b.line[0][1])<8)continue
    const sign=t.plates.find(q=>q.kind==='number'&&/\D \d/.test(q.address||'')&&inside(b,q.x,q.z,1))?.address||t.addresses.filter(a=>a[2]&&a[3]&&/yes|apart|resid/.test(a[4])&&inside(b,a[0],a[1],.5)).map(a=>a[2]+' '+a[3])[0]
    if(!sign)continue
    for(let n=1;n<b.line.length;n++){
      const [ax,az]=b.line[n-1],[bx,bz]=b.line[n],d=Math.hypot(bx-ax,bz-az);if(d<7)continue
      for(let s=3;s<d-2;s+=6){let nx=(bz-az)/d,nz=-(bx-ax)/d;const x=ax+(bx-ax)*s/d,z=az+(bz-az)*s/d;if(inside(b,x+nx,z+nz,.05)){nx=-nx;nz=-nz}yield {x,z,nx,nz,address:sign}}
    }
  }
}
export async function find(){
  const nodes=await graph(),far=reachable(nodes,yard),out=[]
  for(const [id,name,cx,cz] of districts){
    const got=[]
    for(let i=Math.round((cx-REACH)/300);i<=Math.round((cx+REACH)/300);i++)for(let j=Math.round((cz-REACH)/300);j<=Math.round((cz+REACH)/300);j++){
      const t=await tile(i,j);if(!t)continue
      // Where a lorry can stand, both ways along the drive, with the street to it.
      const stands=[]
      for(const s of spots(t)){
        if(Math.max(Math.abs(s.x-t.x),Math.abs(s.z-t.z))>138||Math.hypot(s.x-cx,s.z-cz)>REACH+40)continue
        for(const dir of [1,-1]){const ux=s.ux*dir,uz=s.uz*dir,a=Math.atan2(-ux,-uz);if(!lorryRoom(t,s.x,s.z,a))stands.push({x:s.x,z:s.z,a,lift:[s.x-ux*(LORRY[1]/2+1),s.z-uz*(LORRY[1]/2+1)]})}
      }
      for(const q of walls(t)){
        const x=q.x+q.nx*.95,z=q.z+q.nz*.95
        if(Math.hypot(q.x-cx,q.z-cz)>REACH||Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>140||taken(t,x,z,.6)||taken(t,x+q.nx*1.4,z+q.nz*1.4,.7)||t.ways.some(w=>nearer(w.line,x,z,w.width/2+.5)))continue
        const close=stands.map(s=>[Math.hypot(s.lift[0]-x,s.lift[1]-z),s]).filter(([d])=>d>9&&d<30).sort((a,b)=>Math.abs(a[0]-15)-Math.abs(b[0]-15)).slice(0,6)
        let best=null
        for(const [,s] of close){
          const way=footWay(t,[x,z],s.lift,.5,42);if(!way||way.long<9||way.long>34)continue
          s.road??=roadTo(nodes,far,s.x,s.z)||0;if(!s.road)continue
          const cost=Math.abs(way.long-17)+way.points.length*1.5
          if(!best||cost<best.cost)best={cost,address:q.address,x:r2(x),z:r2(z),a:r2(Math.atan2(q.nx,q.nz)),lorry:[r2(s.x),r2(s.z),r2(s.a)],way:way.points.slice(1,-1).map(p=>p.map(r2)),long:Math.round(way.long),road:s.road}
          if(best.cost<6)break
        }
        if(best)got.push(best)
      }
    }
    const list=[];for(const q of got.sort((a,b)=>a.cost-b.cost))if(list.length<WANT&&list.filter(o=>o.address===q.address).length<2&&!list.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<(o.address===q.address?62:0)||Math.hypot(o.x-q.x,o.z-q.z)<APART||Math.hypot(o.lorry[0]-q.lorry[0],o.lorry[1]-q.lorry[1])<14))list.push(q)
    console.error(name,got.length,'→',list.length,'tee õuest',Math.min(...list.map(q=>q.road)),'…',Math.max(...list.map(q=>q.road)))
    out.push([id,name,list])
  }
  return out
}
// What is wrong with the stops there are: each bin's place, the way from it, the lorry's place and the street there.
export async function check(places){
  const nodes=await graph(),far=reachable(nodes,yard),faults=[],say=(q,t)=>faults.push(q.address+': '+t);let n=0
  for(const d of places)for(const q of d.stops){
    n++;const t=await tileAt(q.x,q.z);if(!t){say(q,'ruutu ei ole');continue}
    const k=taken(t,q.x,q.z,.5);if(k)say(q,'kasti kohal on '+k)
    const [x,z,a]=q.lorry,l=lorryRoom(t,x,z,a);if(l)say(q,'veoki kohal on '+l)
    const pts=[[q.x,q.z],...q.way,[x+Math.sin(a)*(LORRY[1]/2+1),z+Math.cos(a)*(LORRY[1]/2+1)]]
    for(let i=1;i<pts.length;i++)if(!clearLine(t,pts[i-1],pts[i],.42))say(q,'teel kastist autoni on midagi ees, lõik '+i)
    if(!roadTo(nodes,far,x,z))say(q,'veok ei pääse õuest siia')
  }
  const end=roadTo(nodes,far,tip.x,tip.z);if(!end)faults.push('Jaama ei pääse');return {n,faults,tip:end}
}
if(process.argv[1]?.endsWith('waste-places.mjs')){
  if(args.includes('--check')){
    const {places}=await import('../public/waste-places.js'),r=await check(places)
    console.log(r.n+' peatust, õuest jaama '+r.tip+' m'+(r.faults.length?'\n'+r.faults.join('\n'):', kõik käidavad ja veokiga ligipääsetavad'));process.exit(r.faults.length?1:0)
  }
  const found=await find()
  writeFileSync(new URL('../public/waste-places.js',import.meta.url),`// B2107: the stops of the bin lorry's rounds, by district: the bin by the wall of a house (x, z, a: the way out from the wall), the way
// from it to the lorry on open ground, and where the lorry stands (x, z, heading). Made by tools/waste-places.mjs from the game's own
// tiles; --check goes through them all.
export const places=[
${found.map(([id,name,l])=>`  {id:'${id}',name:'${name}',stops:[\n${l.map(q=>'    '+JSON.stringify({address:q.address,x:q.x,z:q.z,a:q.a,way:q.way,lorry:q.lorry}).replace(/"(\w+)":/g,'$1:').replace(/"/g,"'")).join(',\n')}]}`).join(',\n')}
]
`)
  process.exit()
}
