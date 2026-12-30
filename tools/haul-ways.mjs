// B2113: the way over the game's own streets between two yards of the long-haul drivers, and a lorry with its trailer driven along it: for
// tools/haul-places.mjs and dev/haul-check.mjs.
import {gunzipSync} from 'node:zlib'
import {archiveWays,country} from '../server/geo.mjs'
import {network,roadRoute} from '../public/trip-rules.js'
import {graph,plan,offset} from '../public/taxi.js'
import {berths} from '../public/ferry-rules.js'
import * as H from '../public/haul-rules.js'

export const LANE=1.75
const WIDE=5
const net=network(JSON.parse(gunzipSync(country)))
// Streets where --check found a lorry with a trailer stuck: between cars parked along both sides, or at the corner of a house by the street.
// The way goes by another. [x, z, how near its line comes].
const tight=[[92250,7754,5],[93412,6060,6],[93451,6086,6],[116270,116686,30],[40886,69626,12],[51645,118871,5],[97264,72998,5],[97244,72958,8],[13898,-4913,8],[53364,118683,5],[51528,118888,8],[40926,68890,9],[40884,69084,9],[40899,69493,9],[41257,69505,5]]
// Old town centres where only the wider streets will do. [x, z, radius]
const towns=[[52200,118600,900]]
const free=w=>!(w.width<6&&towns.some(([x,z,r])=>w.line.some(q=>Math.hypot(q[0]-x,q[1]-z)<r)))&&!tight.some(([x,z,r])=>w.line.some((q,i)=>{if(!i)return false;const [a,b]=w.line[i-1],dx=q[0]-a,dz=q[1]-b,s=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-dx*s,z-b-dz*s)<r}))
const ways=new Map(),waysOf=async k=>{if(!ways.has(k))ways.set(k,(await archiveWays(...k.split(',').map(Number)).catch(()=>[])).filter(w=>w.width>=4&&!w.foot&&!w.bike&&!/^(track|path)$/.test(w.kind||'')&&free(w)));return ways.get(k)}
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
export function drive(points,{lane=LANE,ahead=6.5,step=.5}={}){
  const line=offset(points,lane),cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  let k=1;const at=s=>{while(k<cum.length-1&&cum[k]<s)k++;while(k>1&&cum[k-1]>s)k--;const f=Math.max(0,Math.min(1,(s-cum[k-1])/(cum[k]-cum[k-1]||1)));return [line[k-1][0]+(line[k][0]-line[k-1][0])*f,line[k-1][1]+(line[k][1]-line[k-1][1])*f]}
  const b=at(6),a0=at(0),p={x:a0[0],z:a0[1],a:Math.atan2(-(b[0]-a0[0]),-(b[1]-a0[1]))};let t=H.straight(p),s=0;const out=[],most=Math.tan(40*Math.PI/180)/3.8
  for(let n=0;s<cum.at(-1)-8&&n<cum.at(-1)/step*1.3;n++){
    // Where along the line it is now.
    let best=1e9,bs=s;for(let e=s-1;e<s+4;e+=.5){const q=at(e),d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<best){best=d;bs=e}}s=Math.max(s+.05,bs)
    const q=at(s+ahead),dx=q[0]-p.x,dz=q[1]-p.z,side=-(dx*Math.cos(p.a)-dz*Math.sin(p.a)),l2=dx*dx+dz*dz,c=Math.max(-most,Math.min(most,2*side/(l2||1)))
    p.a+=c*step;p.x-=Math.sin(p.a)*step;p.z-=Math.cos(p.a)*step;t=H.roll(t,p)
    if(n%4===0)out.push([p.x,p.z,p.a,t.x,t.z,t.a,best,s])
  }
  return out
}
export async function legs(a,b){
  if(!!a.island===!!b.island)return [await way(front(a),front(b))]
  const [m,i]=shore;return a.island?[await way(front(a),i),await way(m,front(b))]:[await way(front(a),m),await way(i,front(b))]
}
export const forget=()=>ways.clear()
