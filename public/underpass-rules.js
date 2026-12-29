// B1751: where a street runs through a mapped house. The street stays, and the house is raised over it: an opening as
// wide as the street in every wall it goes through, the floors above left as they are. Pure geometry on houses
// ({line, holes?, h, eaves?}) and ways ({line, width, passage?, under?, off?}); city.js asks it for a tile's houses,
// dev/road-walls.mjs counts with it, facades.js and underpass.js draw what openings() finds.
//
// What is done with a street in a house (`kind`):
//  pass    it comes out on the other side and the house is high enough: an opening
//  low     it comes out, but the house is too low to stand over a street: an error of the outline; the house is left out
//  ends    it stops inside (a car park, a yard's shed): the house stands, its wall gets a garage door
//  touch   it only cuts a corner or grazes a wall: nothing is changed
import {solid,carriageway,around} from './roadway.js'
import {late,finish} from './build-steps.js'

export const PASS={
  high:4.5,     // the opening over the street
  least:3.2,    // the lowest one a house with a mapped passage may have
  over:.6,      // what stays between the opening and the eaves
  tall:7,       // a house without a mapped passage is raised from here up (6.4 m is the archives' guess for an unknown one)
  big:600,      // a house of more square metres is no shed drawn wrong: it is raised as one with a mapped passage
  through:4,    // a mapped passage that ends this close to the far wall comes out there (on as a footpath)
  short:2.5,    // metres inside that count
  side:1.6,     // metres of house on both sides of the street's middle somewhere, or it only touches
  walk:1.6,verge:.5, // what the opening is wider than the street on each side, with and without a pavement
  join:1.2,     // two openings closer than this are one
  pillar:{every:6,w:.6,from:9},
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),key=p=>Math.round(p[0]*10)*2**26+Math.round(p[1]*10)+.5 // B1982: a number, to 10 cm and never 0; as text it was a quarter of the plan
// A street that may run through a house at ground level. off: it lies under or over the ground (server/geo.mjs).
export const candidate=w=>w.width>=4&&!w.bridge&&!w.off&&!w.yard&&w.line?.length>1
export const halfOf=w=>w.width/2+(w.width>=6?PASS.walk:PASS.verge)
// The eaves of a house: measured, or as low as facades.js may put them under a pitched roof.
const areaOf=line=>Math.abs(line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0)/2)
const eavesOf=b=>b.eaves??(b.h<15?b.h*.71:b.h)
// Whether the map knows of a passage there: the road's own tag, or the archives' list (server/under.json.gz).
export const mapped=way=>way.passage===true||way.under===true
// How high the opening of a house may be, 0 where the house is too low for one.
export function clearance(b,known){
  const sure=known||areaOf(b.line)>PASS.big
  if(!sure&&b.h<PASS.tall)return 0
  const h=Math.min(PASS.high,eavesOf(b)-PASS.over)
  return h>=(sure?PASS.least:4)?h:0
}
const lengths=line=>{const at=[0];for(let k=1;k<line.length;k++)at.push(at[k-1]+dist(line[k-1],line[k]));return at}
export function pointAt(line,at,s){
  let k=1;while(k<line.length-1&&at[k]<s)k++
  const l=at[k]-at[k-1]||1,f=(s-at[k-1])/l,[a,b]=[line[k-1],line[k]]
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])/l,(b[1]-a[1])/l]
}
// The part of a line from s0 to s1 metres along it.
export function part(line,at,s0,s1){
  const out=[pointAt(line,at,s0).slice(0,2)]
  for(let k=1;k<line.length-1;k++)if(at[k]>s0+.01&&at[k]<s1-.01)out.push(line[k])
  return [...out,pointAt(line,at,s1).slice(0,2)]
}
// The stretches of a line where inside(x,z) holds, to a few centimetres: [[s0, s1]].
export function stretches(line,at,inside,step=.5){
  const total=at.at(-1),out=[],n=Math.max(1,Math.ceil(total/step)),is=s=>{const p=pointAt(line,at,s);return inside(p[0],p[1])}
  const edge=(a,b,A)=>{for(let k=0;k<6;k++){const m=(a+b)/2;if(is(m)===A)a=m;else b=m}return (a+b)/2}
  let from=is(0)?0:null,last=0
  for(let k=1;k<=n;k++){
    const s=total*k/n,now=is(s)
    if(now&&from===null)from=edge(last,s,false)
    else if(!now&&from!==null){out.push([from,edge(last,s,true)]);from=null}
    last=s
  }
  if(from!==null)out.push([from,total])
  return out
}
// The stretches of a line inside a house, likewise, for the many streets and houses of a tile: only what lies in the house's box is looked at.
// box, i: its box is the i-th of these (boxOf()).
// B1982: the point it asks for, on the piece from ax, az by dx, dz: functions of their own, not made anew for each piece.
const on=(b,ax,az,dx,dz,u)=>solid(b,ax+dx*u,az+dz*u)
function edging(b,ax,az,dx,dz,a,c,A){for(let i=0;i<6;i++){const m=(a+c)/2;if(on(b,ax,az,dx,dz,m)===A)a=m;else c=m}return (a+c)/2}
function take(out,s0,s1){const l=out.at(-1);if(l&&s0-l[1]<.02)l[1]=s1;else out.push([s0,s1])}
function within(line,at,b,box,i,step=.5){
  const x0=box[i*4],x1=box[i*4+1],z0=box[i*4+2],z1=box[i*4+3],out=[]
  for(let k=1;k<line.length;k++){
    const ax=line[k-1][0],az=line[k-1][1],dx=line[k][0]-ax,dz=line[k][1]-az,len=at[k]-at[k-1]
    if(ax<x0&&ax+dx<x0||ax>x1&&ax+dx>x1||az<z0&&az+dz<z0||az>z1&&az+dz>z1)continue
    let u0=0,u1=1
    if(Math.abs(dx)<1e-9){if(ax<x0||ax>x1)u1=-1}
    else{const p=(x0-ax)/dx,q=(x1-ax)/dx;u0=Math.max(u0,Math.min(p,q));u1=Math.min(u1,Math.max(p,q))}
    if(Math.abs(dz)<1e-9){if(az<z0||az>z1)u1=-1}
    else{const p=(z0-az)/dz,q=(z1-az)/dz;u0=Math.max(u0,Math.min(p,q));u1=Math.min(u1,Math.max(p,q))}
    if(!len||u1<=u0)continue
    const n=Math.max(1,Math.ceil((u1-u0)*len/step)),s=at[k-1]
    let from=on(b,ax,az,dx,dz,u0)?u0:-1,last=u0 // -1: not in it
    for(let i=1;i<=n;i++){
      const u=u0+(u1-u0)*i/n,now=on(b,ax,az,dx,dz,u)
      if(now&&from<0)from=edging(b,ax,az,dx,dz,last,u,false)
      else if(!now&&from>=0){take(out,s+from*len,s+edging(b,ax,az,dx,dz,last,u,true)*len);from=-1}
      last=u
    }
    if(from>=0)take(out,s+from*len,s+u1*len)
  }
  return out
}
function boxOf(line,more,out,at){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  if(line)for(let i=0;i<line.length;i++){const x=line[i][0],z=line[i][1];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  out[at]=x0-more;out[at+1]=x1+more;out[at+2]=z0-more;out[at+3]=z1+more
}
// What the streets do in the houses. Returns [{way, s0, s1, line, length, houses, kind}], one for each stretch of a
// street under houses that stand together (steps of one house, houses wall to wall).
export const survey=(houses,ways)=>finish(surveying(houses,ways))
// The same as steps of the tile build (build-steps.js), as planning() below.
export function* surveying(houses,ways){
  const cars=ways.filter(candidate),runs=[],shared=new Map()
  for(const w of cars){
    if(late())yield
    for(let i=0;i<w.line.length;i++){
      const k=key(w.line[i]);let again=false
      for(let j=0;j<i&&!again;j++)again=w.line[j]===w.line[i]||key(w.line[j])===k
      if(!again)shared.set(k,(shared.get(k)||0)+1)
    }
  }
  // B1982: every house against every street, by flat boxes (x0, x1, z0, z1, a street's with half its width): around() made lists
  // and closures for each house, half of the time of all this.
  const boxed=new Map(),add=(w,b)=>{const l=boxed.get(w);if(l)l.push(b);else boxed.set(w,[b])}
  const roads=new Float64Array(cars.length*4),walls=new Float64Array(houses.length*4)
  for(let i=0;i<cars.length;i++)boxOf(cars[i].line,cars[i].width/2,roads,i*4)
  for(let i=0;i<houses.length;i++){
    const b=houses[i];boxOf(b.line,0,walls,i*4)
    if(!(b.h>0&&b.line?.length>=4))continue
    if(late())yield
    const x0=walls[i*4],x1=walls[i*4+1],z0=walls[i*4+2],z1=walls[i*4+3]
    for(let k=0,n=cars.length;k<n;k++)if(roads[k*4]<x1&&roads[k*4+1]>x0&&roads[k*4+2]<z1&&roads[k*4+3]>z0)add(cars[k],i)
  }
  const housed=(x,z)=>{for(let i=0;i<houses.length;i++)if(x>=walls[i*4]&&x<=walls[i*4+1]&&z>=walls[i*4+2]&&z<=walls[i*4+3]&&solid(houses[i],x,z))return true;return false}
  for(const [way,near] of boxed){
    const {line}=way,at=lengths(line),total=at.at(-1)
    if(!(total>.5))continue
    const of=[]
    for(const i of near){if(late())yield;const b=houses[i],list=within(line,at,b,walls,i);if(list.length)of.push({b,list})}
    if(late())yield
    // Sorted and joined over the seams between houses that stand together.
    const all=of.flatMap(({b,list})=>list.map(([s0,s1])=>({b,s0,s1}))).sort((p,q)=>p.s0-q.s0),joined=[]
    for(const q of all){
      const l=joined.at(-1)
      if(l&&q.s0<l.s1+1)l.s1=Math.max(l.s1,q.s1),l.houses.add(q.b);else joined.push({s0:q.s0,s1:q.s1,houses:new Set([q.b])})
    }
    for(const j of joined){
      if(j.s1-j.s0<.5)continue // only its end lies on a wall: it goes on outside
      // Cut where another street joins inside.
      const cuts=[j.s0,...at.filter((s,k)=>s>j.s0+.3&&s<j.s1-.3&&shared.get(key(line[k]))>1),j.s1]
      for(let k=1;k<cuts.length;k++){
        const s0=cuts[k-1],s1=cuts[k],end=(s,first)=>{
          if(k>1&&first||k<cuts.length-1&&!first)return key(pointAt(line,at,s))
          if(s<.3||s>total-.3)return key(s<.3?line[0]:line.at(-1)) // the street itself ends in the house
          return null // it comes out
        }
        runs.push({way,s0,s1,at,line:part(line,at,s0,s1),length:s1-s0,whole:j,houses:[...j.houses].filter(b=>all.some(q=>q.b===b&&q.s0<s1-.2&&q.s1>s0+.2)),a:end(s0,true),b:end(s1,false)})
      }
    }
  }
  if(late())yield
  // A street that ends just past the wall, or carries on as another one there, comes out as well.
  const touching=new Map()
  for(const r of runs)for(const e of ['a','b'])if(r[e]){if(!touching.has(r[e]))touching.set(r[e],[]);touching.get(r[e]).push(r)}
  const outside=new Set()
  if(touching.size)for(const w of cars)for(const p of [w.line[0],w.line.at(-1)]){
    const e=key(p)
    if(touching.has(e)&&!runs.some(r=>r.way===w&&(r.a===e||r.b===e)))outside.add(e)
  }
  for(const r of runs)for(const e of ['a','b'])if(outside.has(r[e]))r[e]=null
  for(const r of runs)for(const [e,s] of [['a',0],['b',1]]){
    if(!r[e]||touching.get(r[e])?.length>1)continue
    const l=s?[r.line.at(-2),r.line.at(-1)]:[r.line[1],r.line[0]],d=dist(...l)||1,by=(mapped(r.way)?PASS.through:1)/d
    if(!housed(l[1][0]+(l[1][0]-l[0][0])*by,l[1][1]+(l[1][1]-l[0][1])*by))r[e]=null
  }
  // What leads nowhere, from its blind end back to the last junction; then what has only one way out.
  const live=new Set(runs)
  for(let more=true;more;){
    more=false
    const count=new Map()
    for(const r of live)for(const e of [r.a,r.b])if(e)count.set(e,(count.get(e)||0)+1)
    for(const r of live)if([r.a,r.b].some(e=>e&&count.get(e)<2)||r.a&&r.a===r.b){live.delete(r);more=true}
  }
  const left=new Set(live)
  while(left.size){
    const group=[...left].slice(0,1);left.delete(group[0])
    for(let k=0;k<group.length;k++)for(const o of left)if([o.a,o.b].some(e=>e&&(e===group[k].a||e===group[k].b))){group.push(o);left.delete(o)}
    if(group.flatMap(r=>[r.a,r.b]).filter(e=>!e).length<2)for(const r of group)live.delete(r)
  }
  return runs.map(r=>{
    const known=mapped(r.way),through=live.has(r)
    let kind=through?'pass':'ends'
    if(r.whole.s1-r.whole.s0<(known?1:PASS.short)||!deep(r,known))kind='touch'
    else if(through&&r.houses.some(b=>!clearance(b,known)))kind='low'
    return {way:r.way,s0:r.s0,s1:r.s1,line:r.line,length:r.length,houses:r.houses,kind,low:kind==='low'?r.houses.filter(b=>!clearance(b,known)):[],inner:[!!r.a,!!r.b]}
  })
}
// Whether the street goes well into the house somewhere: house on both sides of its middle.
function deep(r,mapped){
  const at=lengths(r.line),total=at.at(-1),n=Math.max(2,Math.ceil(total)),side=mapped?.8:PASS.side
  for(let k=0;k<=n;k++){
    const [x,z,dx,dz]=pointAt(r.line,at,total*(k+.5)/(n+1))
    if([1,-1].every(s=>r.houses.some(b=>solid(b,x-dz*s*side,z+dx*s*side))))return true
  }
  return false
}
// The plan of a tile's houses: over, a map from a house's outline to its gaps [{line, half, high, width}], out, the
// outlines left out because a street runs through a house too low, and ends, the streets that stop at a wall.
export const planOf=(houses,ways)=>finish(planning(houses,ways))
export function* planning(houses,ways){
  const over=new Map(),out=new Set(),ends=[]
  for(const r of yield* surveying(houses,ways)){
    if(late())yield
    if(r.kind==='low')for(const b of r.low)out.add(b.line)
    if(r.kind==='ends')ends.push(r)
    if(r.kind!=='pass'&&r.kind!=='low')continue
    const known=mapped(r.way),half=halfOf(r.way),high=Math.min(...r.houses.map(b=>clearance(b,known)||Infinity))
    if(!(high<Infinity))continue
    // On past both walls along the street itself, straight on where it ends just there.
    const {line}=r.way,at=lengths(line),long=half+3
    const g=part(line,at,r.inner[0]?r.s0:Math.max(0,r.s0-long),r.inner[1]?r.s1:Math.min(at.at(-1),r.s1+long))
    const grow=(p,q,by)=>{const l=dist(p,q)||1;return [p[0]+(p[0]-q[0])/l*by,p[1]+(p[1]-q[1])/l*by]}
    if(!r.inner[0]&&r.s0<long)g[0]=grow(g[0],g[1],long-r.s0)
    if(!r.inner[1]&&at.at(-1)-r.s1<long)g[g.length-1]=grow(g.at(-1),g.at(-2),long-(at.at(-1)-r.s1))
    const gap={line:g,half,high,width:r.way.width}
    for(const b of [...r.houses,...yield* beside(houses,r)])if(clearance(b,known)){if(!over.has(b.line))over.set(b.line,[]);over.get(b.line).push(gap)}
  }
  for(const l of out)over.delete(l)
  return {over,out,ends}
}
// The houses the street's middle misses but its edge runs through, between the walls it is raised in.
function* beside(houses,r){
  const at=lengths(r.line),n=Math.max(2,Math.ceil(at.at(-1))),reach=r.way.width/2-.2,points=[]
  for(let k=0;k<=n;k++){const [x,z,dx,dz]=pointAt(r.line,at,at.at(-1)*k/n);points.push([x-dz*reach,z+dx*reach],[x+dz*reach,z-dx*reach])}
  const out=[],ways=[{line:r.line,width:r.way.width}]
  for(const b of houses){
    if(!(b.h>0)||r.houses.includes(b)||b.line.length<4)continue
    if(late())yield
    if(around(b,ways).length&&points.some(q=>solid(b,...q)))out.push(b)
  }
  return out
}
// How far a point lies from a line, as shapes.js distance() (which needs three.js).
export function off(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
export const open=(gaps,x,z,margin=0)=>gaps.some(g=>off(g.line,x,z)<g.half+margin)
// The openings in one wall from a to b: [[u0, u1]] in metres along it, those close together as one, and a rest of wall
// narrower than a pillar at the wall's end taken with it.
export function openings(a,b,gaps){
  const len=dist(a,b),n=Math.max(1,Math.ceil(len/.25)),at=u=>[a[0]+(b[0]-a[0])*u/len,a[1]+(b[1]-a[1])*u/len],is=u=>open(gaps,...at(u))
  const near=gaps.some(g=>{const xs=g.line.map(p=>p[0]),zs=g.line.map(p=>p[1]),r=g.half;return Math.min(...xs)-r<Math.max(a[0],b[0])&&Math.max(...xs)+r>Math.min(a[0],b[0])&&Math.min(...zs)-r<Math.max(a[1],b[1])&&Math.max(...zs)+r>Math.min(a[1],b[1])})
  if(!near||!(len>.05))return []
  const line=[a,b],out=[]
  for(const [u0,u1] of stretches(line,[0,len],(x,z)=>open(gaps,x,z),len/n)){
    const l=out.at(-1)
    if(l&&u0-l[1]<PASS.join)l[1]=u1;else out.push([u0,u1])
  }
  for(const q of out){if(q[0]<.35)q[0]=0;if(len-q[1]<.35)q[1]=len}
  return out.filter(([u0,u1])=>u1-u0>.3)
}
// The walls along the street inside a house, as pieces [p, q] facing it, and the pillars [x, z, dx, dz] where a wall
// is open for longer than PASS.pillar.from (a street running along the inside of a wall), off the carriageway.
export function lining(house,gaps){
  const walls=[],pillars=[],ring=[house.line,...house.holes||[]]
  gaps.forEach((g,i)=>{
    const others=gaps.filter((o,k)=>k!==i&&o!==g)
    for(const s of [1,-1]){
      const side=offset(g.line,s*g.half),at=lengths(side)
      if(!(at.at(-1)>0))continue
      for(const [u0,u1] of stretches(side,at,(x,z)=>solid(house,x,z)&&!open(others,x,z,-.02))){
        if(u1-u0<.05)continue
        const l=part(side,at,u0,u1)
        for(let k=1;k<l.length;k++)walls.push(s>0?[l[k-1],l[k]]:[l[k],l[k-1]])
      }
    }
  })
  const {every,w,from}=PASS.pillar
  for(const line of ring)for(let k=1;k<line.length;k++){
    const a=line[k-1],b=line[k],len=dist(a,b)
    for(const [u0,u1] of openings(a,b,gaps)){
      if(u1-u0<Math.max(from,...gaps.map(g=>g.half*2.6)))continue // a street straight through needs none
      const n=Math.max(1,Math.round((u1-u0)/every)),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
      for(let j=1;j<n;j++){
        const u=u0+(u1-u0)*j/n,x=a[0]+dx*u,z=a[1]+dz*u
        if(gaps.every(g=>off(g.line,x,z)>g.width/2+w/2+.25)&&!pillars.some(p=>Math.hypot(p[0]-x,p[1]-z)<2))pillars.push([x,z,dx,dz])
      }
    }
  }
  return {walls,pillars}
}
// A line moved by d metres to its right (as (dx,dz) -> (-dz,dx)), its corners mitred.
export function offset(line,d){
  const n=[]
  for(let k=1;k<line.length;k++){const l=dist(line[k-1],line[k])||1;n.push([-(line[k][1]-line[k-1][1])/l,(line[k][0]-line[k-1][0])/l])}
  return line.map((p,k)=>{
    const a=n[Math.max(0,k-1)],b=n[Math.min(n.length-1,k)],x=a[0]+b[0],z=a[1]+b[1],l2=x*x+z*z||1,m=Math.min(2,2/l2)
    return [p[0]+x*d*m,p[1]+z*d*m]
  })
}
// A wall of len metres and so many bays with openings in it, as pieces along it: whole bays {u0, u1, from, bays}, the
// plain rest beside an opening {u0, u1} and the opening itself {u0, u1, open}.
export function pierced(len,bays,cuts){
  const step=len/bays,out=[],rest=(u0,u1)=>{
    if(u1-u0<.02)return
    const a=u0>0?Math.ceil(u0/step-.02):0,b=Math.floor(u1/step+.02)
    if(b<=a){out.push({u0,u1});return}
    if(a*step-u0>.02)out.push({u0,u1:a*step})
    out.push({u0:Math.max(u0,a*step),u1:Math.min(u1,b*step),from:a,bays:b-a})
    if(u1-b*step>.02)out.push({u0:b*step,u1})
  }
  let u=0
  for(const [u0,u1] of cuts){rest(u,u0);out.push({u0,u1,open:true});u=u1}
  rest(u,len)
  return out
}
