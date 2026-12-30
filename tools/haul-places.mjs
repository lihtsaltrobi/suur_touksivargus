// B2113: the ways between the yards of the long-haul drivers (public/haul-places.js), over the game's own streets.
//   node tools/haul-places.mjs                       finds the ways and writes public/haul-roads.js
//   node tools/haul-places.mjs --check --url http://127.0.0.1:PORT [--only a-b] [--part i/n]
// --check drives a lorry with its trailer (haul-rules.js roll) along every one of them, round each bend and roundabout, and asks the
// built tiles (tools/tile-world.mjs) whether anything solid is where it goes and how high the bridges over it are.
import {writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {archiveWays,country} from '../server/geo.mjs'
import {network,roadRoute} from '../public/trip-rules.js'
import {graph,plan,offset} from '../public/taxi.js'
import {places,byId,harbour} from '../public/haul-places.js'
import {lines,landing,berths} from '../public/ferry-rules.js'
import * as H from '../public/haul-rules.js'

const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args[i+1]}
const LANE=1.75,WIDE=5,BEFORE=2300
const net=network(JSON.parse(gunzipSync(country)))
const ways=new Map(),waysOf=async k=>{if(!ways.has(k))ways.set(k,(await archiveWays(...k.split(',').map(Number)).catch(()=>[])).filter(w=>w.width>=4&&!w.foot&&!w.bike&&!/^(track|path)$/.test(w.kind||'')));return ways.get(k)}
const front=q=>H.toWorld(q,0,-4),shore=[0,1].map(end=>{const b=berths.find(b=>b.line===0&&b.end===end);return {x:b.shore[0],z:b.shore[1]}})
// The streets round the country's own way there, and the way over them.
async function way(from,to){
  const r=roadRoute(net,from,to);if(!r)throw Error('teed ei ole')
  for(const [wide,ring] of [[WIDE,1],[WIDE,3],[4,1],[4,3]]){
  const keys=new Set(),add=(x,z,n)=>{for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)keys.add((Math.round(x/300)+i)+','+(Math.round(z/300)+j))}
  const pts=[[from.x,from.z],...r.points,[to.x,to.z]]
  for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);for(let s=0;s<=d;s+=150){const f=s/(d||1);add(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,ring)}}
  add(from.x,from.z,4);add(to.x,to.z,4)
  const all=[];for(const k of keys)all.push(...await waysOf(k))
  const g=graph(all,wide),p=plan(g,from,to);if(!p||p.length>r.metres*1.35+2500){console.log('  otsin laiemalt',wide,ring,p&&Math.round(p.length));continue}
  const ends=[p.points[0],p.points.at(-1)],gap=[Math.hypot(ends[0][0]-from.x,ends[0][1]-from.z),Math.hypot(ends[1][0]-to.x,ends[1][1]-to.z)]
  return {points:p.points,length:p.length,gap,country:r.metres}
  }
  throw Error('tänavad ei ühendu')
}
// A lorry with its trailer driven along a way in the right-hand lane: poses every metre. Steers for a point ahead, no sharper than its lock.
export function drive(points,start=null,step=.5){
  const line=offset(points,LANE),cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  let k=1;const at=s=>{while(k<cum.length-1&&cum[k]<s)k++;while(k>1&&cum[k-1]>s)k--;const f=Math.max(0,Math.min(1,(s-cum[k-1])/(cum[k]-cum[k-1]||1)));return [line[k-1][0]+(line[k][0]-line[k-1][0])*f,line[k-1][1]+(line[k][1]-line[k-1][1])*f]}
  const b=at(6),a0=at(0),p=start||{x:a0[0],z:a0[1],a:Math.atan2(-(b[0]-a0[0]),-(b[1]-a0[1]))};let t=H.straight(p),s=0;const out=[],most=Math.tan(40*Math.PI/180)/3.8
  for(let n=0;s<cum.at(-1)-8&&n<cum.at(-1)/step*1.3;n++){
    // Where along the line it is now.
    let best=1e9,bs=s;for(let e=s-1;e<s+4;e+=.5){const q=at(e),d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<best){best=d;bs=e}}s=Math.max(s+.05,bs)
    const q=at(s+6.5),dx=q[0]-p.x,dz=q[1]-p.z,side=-(dx*Math.cos(p.a)-dz*Math.sin(p.a)),l2=dx*dx+dz*dz,c=Math.max(-most,Math.min(most,2*side/(l2||1)))
    p.a+=c*step;p.x-=Math.sin(p.a)*step;p.z-=Math.cos(p.a)*step;t=H.roll(t,p)
    if(n%4===0)out.push([p.x,p.z,p.a,t.x,t.z,t.a,best,s])
  }
  return out
}
const r2=n=>Math.round(n*100)/100
const pairs=places.flatMap(a=>places.filter(b=>b!==a).map(b=>[a,b]))
async function legs(a,b){
  if(!!a.island===!!b.island)return [await way(front(a),front(b))]
  const [m,i]=shore;return a.island?[await way(front(a),i),await way(m,front(b))]:[await way(front(a),m),await way(i,front(b))]
}
if(!args.includes('--check')){
  const between={},spots=[],spot=l=>{ // the last pose some two kilometres before the end where the road has been straight for a while
    const poses=drive(l.points),end=poses.at(-1)[7];if(end<4200)return -1
    let best=null;for(const q of poses){const left=end-q[7];if(left<1700||left>3000)continue;const bend=Math.abs(H.wrap(q[5]-q[2]))*40+q[6]*3+Math.abs(left-BEFORE)/400;if(!best||bend<best.bend)best={bend,q}}
    const s=[r2(best.q[0]),r2(best.q[1]),+H.wrap(best.q[2]).toFixed(3),+H.wrap(best.q[5]).toFixed(3)],i=spots.findIndex(o=>Math.hypot(o[0]-s[0],o[1]-s[1])<60&&Math.abs(H.wrap(o[2]-s[2]))<.1);return i<0?spots.push(s)-1:i
  }
  for(const [a,b] of pairs){
    const l=await legs(a,b),m=Math.round(l.reduce((n,q)=>n+q.length,0));between[a.id+'-'+b.id]=[m,spot(l.at(-1)),...l.length>1?[spot(l[0])]:[]]
    console.log(a.id+'-'+b.id,(m/1000).toFixed(1)+' km','maakaart '+(l.reduce((n,q)=>n+q.country,0)/1000).toFixed(1),'otsad',l.flatMap(q=>q.gap.map(Math.round)).join(' '),between[a.id+'-'+b.id].slice(1).join(' '))
  }
  writeFileSync(new URL('../public/haul-roads.js',import.meta.url),`// B2113: made by tools/haul-places.mjs from the game's own streets. between: 'from-to': [metres, spot before the end, spot before the
// ferry]; spots: where the skip puts a lorry down in its lane, [x, z, heading, the trailer's heading].
export const between={
${Object.entries(between).map(([k,v])=>`  '${k}':${JSON.stringify(v)}`).join(',\n')}
}
export const spots=[
${spots.map(s=>'  '+JSON.stringify(s)).join(',\n')}
]
`)
  process.exit()
}

// ---- The check.
const {build}=await import('./tile-world.mjs'),{deck}=await import('../public/streets.js'),{inside,nearer}=await import('../public/shapes.js')
const from=opt('url',null),only=opt('only',''),[part,parts]=(opt('part','0/1')).split('/').map(Number)
const cells=new Map(),seen=new Set();let km=0,n=0
for(const [a,b] of pairs){
  if(only&&a.id+'-'+b.id!==only)continue
  for(const l of await legs(a,b)){
    const poses=drive(l.points);km+=l.length/1000;n++
    if(poses.at(-1)[7]<l.length-60&&l.length>200)console.log('EI JÕUA KOHALE',a.id,b.id,Math.round(poses.at(-1)[7]),Math.round(l.length))
    for(const q of poses){
      if(q[6]>2.6)console.log('rajalt väljas',a.id+'-'+b.id,Math.round(q[0]),Math.round(q[1]),q[6].toFixed(1))
      const k=[Math.round(q[0]/2),Math.round(q[1]/2),Math.round(H.wrap(q[2])*10),Math.round(H.wrap(q[5])*10)].join();if(seen.has(k))continue;seen.add(k)
      const tail=[q[3]+Math.sin(q[5])*12.3,q[4]+Math.cos(q[5])*12.3],in_=new Set([[q[0],q[1]],tail,[q[3],q[4]]].flatMap(([x,z])=>[-3,3].flatMap(u=>[-3,3].map(v=>Math.round((x+u)/300)+','+Math.round((z+v)/300)))))
      for(const t of in_){let c=cells.get(t);if(!c)cells.set(t,c=[]);c.push([...q.slice(0,6),a.id+'-'+b.id])}
    }
  }
}
console.log(n+' lõiku, '+Math.round(km)+' km, '+seen.size+' kohta, '+cells.size+' ruutu')
const list=[...cells.keys()].sort().filter((_,i)=>i%parts===part),faults=new Map();let done=0,missing=0,lowest=99,lowAt=''
const feet=[...H.feet.map(([d,s])=>[1,d,s]),...[-2.6,-1.2,0,1.2,2.6].flatMap(d=>[-.89,.89].map(s=>[0,d,s]))]
for(const key of list){
  const r=await build(...key.split(',').map(Number),{from}).catch(()=>null);done++;if(done%200===0)console.log(done+'/'+list.length,'vigu',faults.size)
  if(!r){missing++;continue}
  const {t}=r,grid=new Map(),lay=(b,what)=>{const R=b.line?0:Math.hypot(b.w,b.d)/2,x0=b.line?b.minX:b.x-R,x1=b.line?b.maxX:b.x+R,z0=b.line?b.minZ:b.z-R,z1=b.line?b.maxZ:b.z+R;for(let i=Math.floor((x0-1)/10);i<=Math.floor((x1+1)/10);i++)for(let j=Math.floor((z0-1)/10);j<=Math.floor((z1+1)/10);j++){const k=i+','+j;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push([b,what])}}
  for(const b of t.solids)lay(b,b.thing?.kind||(b.rail?'piire':'maja'));for(const b of t.props)lay(b,b.thing?.kind||(b.rail?'piire':'asi'))
  const roads=t.ways.filter(w=>w.width>=4&&!w.foot&&!w.bike)
  for(const [x,z,a,u,v,b,pair] of cells.get(key)){
    if(Math.abs(x-t.x)<=150&&Math.abs(z-t.z)<=150||true){
      // The road it is on: the nearest that goes its way.
      let own=null,d=6;for(const w of roads)if(nearer(w.line,x,z,d)){let best=99;for(let i=1;i<w.line.length;i++){const [p,q]=w.line[i-1],[e,f]=w.line[i],dx=e-p,dz=f-q,l2=dx*dx+dz*dz;if(!l2)continue;const s=Math.max(0,Math.min(1,((x-p)*dx+(z-q)*dz)/l2)),o=Math.hypot(x-p-dx*s,z-q-dz*s)+(Math.abs(dx*-Math.sin(a)+dz*-Math.cos(a))/Math.sqrt(l2)<.8?4:0);best=Math.min(best,o)}if(best<d){d=best;own=w}}
      const cx=Math.max(t.x-150,Math.min(t.x+150,x)),cz=Math.max(t.z-150,Math.min(t.z+150,z)),h=(own&&deck(t,cx,cz,own))??t.height(cx,cz)
      if(Math.abs(x-t.x)<=150&&Math.abs(z-t.z)<=150)for(const w of roads.concat(t.ways.filter(w=>w.bridge)))if(w!==own&&(w.bridge||t.grades?.length)&&nearer(w.line,x,z,w.width/2)){const o=deck(t,x,z,w);if(o!=null&&o-h>2.5&&o-h-.9<lowest){lowest=o-h-.9;lowAt=x.toFixed(0)+','+z.toFixed(0)}}
      for(const [tr,along,side] of feet){
        const A=tr?b:a,X=(tr?u:x)+Math.sin(A)*along+Math.cos(A)*side,Z=(tr?v:z)+Math.cos(A)*along-Math.sin(A)*side
        for(const [s,what] of grid.get(Math.floor(X/10)+','+Math.floor(Z/10))||[])if(s.h>h+.45&&!(s.base>h+4.05)&&inside(s,X,Z,.33)){
          const k=what+' '+Math.round(X/4)+','+Math.round(Z/4);if(!faults.has(k)){faults.set(k,1);console.log('EES',what,pair,X.toFixed(1),Z.toFixed(1),tr?'haagis':'veok','kõrgus '+(s.h-h).toFixed(1),s.base===undefined?'':'alt '+(s.base-h).toFixed(1))}
        }
      }
    }
  }
}
console.log('Kontrollitud '+(list.length-missing)+' ruutu, puudu '+missing+', takistusi '+faults.size+', madalaim sild '+lowest.toFixed(1)+' m '+lowAt)
process.exit(faults.size?1:0)
