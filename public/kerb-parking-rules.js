// B964: cars parked along the kerb of town streets, as Kalamaja's and Kesklinn's side streets are lined with them.
// The map data has no parking:lane, so the rule goes by street class: a named, paved street of 50 km/h or less with
// houses along it, where a car fits between the kerb and every moving lane (traffic.js laneOffset) and no cycle lane
// runs. Not at a junction, a crossing, a bus stop, a tram track or a roundabout. Pure, for car-parks.js and the tests.
import {lanesOf,laneOffset,paints as bodyPaints} from './traffic.js'
import {carAt} from './car-parks-rules.js'
import {unlike,askew} from './repeat-rules.js'
import {look} from './road-surface.js'
import {halfStreet,halfSide,HALF} from './half-parking-rules.js'
import {flareEnds} from './street-edge-rules.js'

// Metres. half: half a parked car's width; gutter: from the kerb to its side; mover: half a moving car's width and
// clear the room between them; pitch: one place along the kerb, take: the share of places taken. junction: how far a
// crossing street's carriageway keeps the cars off, crossing and stop: a mapped crossing and a bus stop; end: the way's
// own ends; front: the farthest a house may stand from the kerb; loose: how many km/h at most.
export const kerbside={half:1,gutter:.15,mover:1,clear:.3,pitch:6.3,take:.68,junction:6,crossing:9,stop:24,end:5,front:18,fast:50,loud:60}
const K=kerbside
const hash=(x,z,s=0)=>{let h=Math.imul(Math.round(x*10)+s*7919,73856093)^Math.imul(Math.round(z*10),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}

// Whether a way is a street cars may stand along (by class), before any room is measured.
export function streetClass(way){
  if(!way?.name||!(way.width>=6)||way.bridge||way.tunnel||way.passage||way.bike)return false
  if(!look(way).paved)return false
  if((way.limits||[]).some(l=>l[2]>K.fast))return false
  if(way.noise>K.loud)return false
  return !way.cycle?.some(Boolean)
}
// Metres from the centre line to the middle of a car parked at the kerb, or 0 where it would reach into a moving lane.
// Each side the same: a one-way street's lanes lie round its middle, a two-way street's lanes mirror each other.
export function bay(way){
  if(!streetClass(way))return 0
  let lane=0
  for(let k=0,n=lanesOf(way);k<n;k++)lane=Math.max(lane,Math.abs(laneOffset(way,k)))
  const at=way.width/2-K.gutter-K.half
  return at-K.half>=lane+K.mover+K.clear?at:0
}
// The point of a line at s metres along it.
function pointAt(line,s){
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
    if(s<=len||i===line.length-1){const f=len?Math.max(0,Math.min(1,s/len)):0;return [x+(u-x)*f,z+(v-z)*f]}
    s-=len
  }
  return line[0]
}
const lengthOf=line=>line.reduce((t,p,i)=>i?t+Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1]):0,0)
const segDist=(x,z,a,b,c,d)=>{const ex=c-a,ez=d-b,f=Math.max(0,Math.min(1,((x-a)*ex+(z-b)*ez)/(ex*ex+ez*ez||1)));return Math.hypot(x-a-ex*f,z-b-ez*f)}
// B1734: the box round a line, kept: every street asks which of the tile's other ways come near it.
const boxes=new WeakMap()
const boxOf=line=>{
  let b=boxes.get(line)
  if(!b){b=[Infinity,Infinity,-Infinity,-Infinity];for(const [x,z] of line){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z)}boxes.set(line,b)}
  return b
}
// Whether another way comes onto this one's carriageway along a stretch of it (points [x,z]): a street or a drive
// joining it, a path crossing it. A footway or a service road mapped alongside, which never touches the
// carriageway, or the same street going on past a node (running along it) is none.
function crossed(others,way,points,dx,dz){
  // B1837: the box round the points: most of the other ways, and most pieces of the rest, come nowhere near it.
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of points){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  for(const w of others){
    if(w===way)continue
    const L=w.line,r=way.width/2+w.width/2+.3,q=boxOf(L)
    if(q[0]>x1+r||q[2]<x0-r||q[1]>z1+r||q[3]<z0-r)continue
    for(let i=1;i<L.length;i++){
      const [a,b]=L[i-1],[c,d]=L[i]
      if(a>x1+r&&c>x1+r||a<x0-r&&c<x0-r||b>z1+r&&d>z1+r||b<z0-r&&d<z0-r)continue
      const ex=c-a,ez=d-b,len=Math.hypot(ex,ez)
      if(len<1e-3||Math.abs(ex*dx+ez*dz)/len>.94)continue
      if(points.some(([x,z])=>Math.min(a,c)<=x+r&&Math.max(a,c)>=x-r&&Math.min(b,d)<=z+r&&Math.max(b,d)>=z-r&&segDist(x,z,a,b,c,d)<r))return true
    }
  }
  return false
}
// The places along one way's kerbs within a box [x0,z0,x1,z1] (a tile's square, so each car is laid once):
// [{x,z,a,side,way}], a the three.js turn of a car whose nose points along the traffic of its side.
// o: {others: ways round it, loops: roundabouts (parking.js rings), crossings: [[x,z],…], stops: [[x,z],…],
//  trams: lines, front(x,z,nx,nz): a house wall within K.front of the pavement there, free(x,z): nothing stands there,
//  pavement(way,s,side): a pavement runs along that side s metres along the way}.
// B1618: on a narrow two-way street (half-parking-rules.js) the cars stand on one side, half up on its pavement
// (half: true), where it has one.
export function places(way,box,o={}){
  const half=!bay(way)&&halfStreet(way),at=half?way.width/2+HALF.onto:bay(way);if(!at)return []
  const out=[],line=way.line,total=lengthOf(line),{loops=[],crossings=[],stops=[],trams=[]}=o
  // B1734: only the ways whose box reaches the points crossed() asks about, once for the whole street.
  const street=w=>w.width>=4&&(w.name||w.width>=6),mine=boxOf(line)
  const others=(o.others||[]).filter(w=>{const b=boxOf(w.line),r=K.junction+4+way.width/2+w.width/2;return b[0]<=mine[2]+r&&b[2]>=mine[0]-r&&b[1]<=mine[3]+r&&b[3]>=mine[1]-r})
  const streets=others.filter(street),paths=others.filter(w=>!street(w))
  const [from,to]=flareEnds(way) // B1746: not where the street widens
  for(let s=Math.ceil(Math.max(K.end,from+2.5)/K.pitch)*K.pitch;s<=total-Math.max(K.end,to+2.5);s+=K.pitch){
    // The car's length as a chord of the line, which must run nearly straight under it.
    const p=pointAt(line,s-2.25),q=pointAt(line,s+2.25),m=pointAt(line,s),len=Math.hypot(q[0]-p[0],q[1]-p[1])
    if(len<4.3)continue
    const dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len,cx=(p[0]+q[0])/2,cz=(p[1]+q[1])/2
    if(Math.abs((m[0]-cx)*dz-(m[1]-cz)*dx)>.25)continue
    if(cx<box[0]||cx>=box[2]||cz<box[1]||cz>=box[3])continue
    if(loops.some(c=>Math.hypot(cx-c.x,cz-c.z)<c.r+c.width/2+8))continue
    if(crossings.some(c=>Math.hypot(cx-c[0],cz-c[1])<K.crossing+way.width/2))continue
    if(stops.some(c=>Math.hypot(cx-c[0],cz-c[1])<K.stop))continue
    // A junction keeps the cars K.junction off its carriageway, a path only off the car's own length.
    // B1618: so does an unnamed drive into a yard (Kalamaja's streets have one every few houses).
    const reach=[]
    for(let k=-K.junction-2.25;k<=K.junction+2.25;k+=1.5)reach.push([cx+dx*k,cz+dz*k])
    const own=reach.filter((_,i)=>Math.abs(-K.junction-2.25+i*1.5)<=3)
    if(crossed(streets,way,reach,dx,dz)||crossed(paths,way,own,dx,dz))continue
    for(const side of [1,-1]){
      if(half&&(side!==halfSide(way,p,q)||o.pavement&&!o.pavement(way,s,side)))continue
      // Right of the heading is (-dz, dx) (traffic.js turnOf).
      const nx=-dz*side,nz=dx*side,x=cx+nx*at,z=cz+nz*at
      if(hash(x,z,5)%1000>=K.take*1000)continue
      if(trams.some(t=>near(t,x,z)<3))continue
      if(o.front&&!o.front(cx+nx*(way.width/2+2),cz+nz*(way.width/2+2),nx,nz))continue
      if(o.free&&!o.free(x,z))continue
      // B1618: up on the pavement its ends come near the houses, so they must be clear too.
      if(half&&o.free&&![-2,2].every(k=>o.free(x+dx*k,z+dz*k)))continue
      // On a two-way street the left kerb's cars face the other way.
      const back=side<0&&!way.oneway
      out.push({x,z,a:Math.atan2(-dx,-dz)+(back?Math.PI:0),side,way,...half&&{half:true,nx,nz}})
    }
  }
  return out
}
function near(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
// The car in each place, unlike the one before it, a little askew. styles: the body styles the tile draws already
// (one mesh each, parked-cars.js standing()), so the kerb adds cars but no draw; empty: any style.
export function kerbCars(list,styles=[]){
  const out=[];let prev=null
  for(const q of list){
    let car=carAt(q.x,q.z,q.a)
    if(styles.length&&!styles.includes(car.type)){
      const type=styles[hash(q.x,q.z,9)%styles.length],colors=bodyPaints[type]
      car={...car,type,color:colors?colors[hash(q.x,q.z,11)%colors.length]:car.color}
    }
    car=askew(unlike(car,prev,bodyPaints[car.type]))
    out.push(prev=car)
  }
  return out
}
