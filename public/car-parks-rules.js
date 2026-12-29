// B959, B1443: the car parks of a tile as the server sends them (tools/pack-parking.mjs): l the outlines, flat
// [x,z,…] in tenths of a metre from the tile's middle; b the rows of places, six numbers each: x, z of the first
// place, the way the cars point in tenths of a degree, how many, centimetres from one to the next, and 1 when they
// stand nose to tail instead of side by side. Pure rules, so node tests check them.
import {bodywork,paints as bodyPaints} from './traffic.js'
import {late,finish} from './build-steps.js'
import {frameOf} from './shapes.js'
import {unlike,askew} from './repeat-rules.js'
import {fullest} from './parked-hours-rules.js'
const paints=[0xd9d9d4,0x2b2f36,0x8a1f24,0x3d5a80,0x9aa0a6,0xf2f2ee,0x1f4d3a,0x6b6f75]
const hash=(x,z)=>{let h=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}
// The car that stands at (x,z), as mixed as the traffic of the district.
export function carAt(x,z,a,k=hash(x,z)>>>9){
  const {type,color}=bodywork(x.toFixed(1)+','+z.toFixed(1))
  return {x,z,a,type,color:color??paints[k%paints.length]}
}
export const outlines=({l}={},X=0,Z=0)=>(l||[]).map(flat=>{const r=[];for(let k=0;k<flat.length;k+=2)r.push([X+flat[k]/10,Z+flat[k+1]/10]);return r})
export function rowsOf({b}={},X=0,Z=0){
  const out=[]
  for(let k=0;k<(b?.length||0);k+=6){
    const [x,z,a,n,pitch,tail]=b.slice(k,k+6),A=a*Math.PI/1800,c=Math.cos(A),s=Math.sin(A)
    out.push({x:X+x/10,z:Z+z/10,a:A,n,pitch:pitch/100,tail:!!tail,along:tail?[-s,-c]:[c,-s],nose:[-s,-c]})
  }
  return out
}
export const places=r=>Array.from({length:r.n},(_,k)=>({x:r.x+r.along[0]*r.pitch*k,z:r.z+r.along[1]*r.pitch*k,a:r.a}))
// B1693: a car's place in the queue, 0..1: it is there while its car park is fuller than that (parked-hours-rules.js).
export const rankOf=(x,z)=>hash(x,z)%100/100
// Just over half of the places have a car, the same ones for everybody, and every fourth car has backed in. B1693: that is a
// car park at its fullest; not all of them are there at every hour.
export function parkedIn(q){
  const h=hash(q.x,q.z)
  return rankOf(q.x,q.z)<fullest?carAt(q.x,q.z,(h>>>12)%4?q.a:q.a+Math.PI):null
}
// B1287: the car in a place, unlike the one in the bay before it (prev, or null) and standing a little askew.
export const colorsOf=type=>bodyPaints[type]||paints
export function parkedBeside(q,prev){
  const car=parkedIn(q)
  return car&&askew(unlike(car,prev,colorsOf(car.type)))
}
// The painted lines of a row of cars side by side, as [middle x, z]: one before each car and one after the last.
export const linesOf=r=>r.tail||r.n<2?[]:Array.from({length:r.n+1},(_,k)=>[r.x+r.along[0]*r.pitch*(k-.5),r.z+r.along[1]*r.pitch*(k-.5)])
// B1538: a kerbed strip with a low hedge between two rows of cars that stand nose to nose, as in a shopping centre's car
// park. The rows of tools/parking-layout.mjs touch there, so each such row steps back towards its lane by up to `back`
// metres (the lane keeps over five) and the strip fills the gap, `edge` deeper than the gap on either side: a car of
// 4.8 m stands 10 cm inside its 5 m place. Rows further apart than `far` have a lane or a path between them.
export const strip={back:.35,room:5.7,near:4.8,far:7.5,edge:.03,kerb:.12,high:.72,widest:3}
const placeDepth=5
// Whether the bodies (2.1 by 4.8 m) of two places overlap, by the separating axes of the two rectangles.
function crowd(p,q){
  if(Math.hypot(p.x-q.x,p.z-q.z)>5.3)return false
  return [p.a,p.a+Math.PI/2,q.a,q.a+Math.PI/2].every(t=>{
    const reach=r=>1.05*Math.abs(Math.cos(r.a-t))+2.4*Math.abs(Math.sin(r.a-t))
    return Math.abs((q.x-p.x)*Math.cos(t)-(q.z-p.z)*Math.sin(t))<reach(p)+reach(q)-.02
  })
}
// The rows as they stand now (a row that stepped back has `back`) and the strips: {x,z} the middle of the strip at its
// start, along and nose of the first row, a its angle, len and w in metres.
// B1982: in steps, and the places of a row as it stands are made once and asked only where another row's come near: a big
// car park took up to 9 ms in one go.
export const islands=list=>finish(islanding(list))
export function* islanding(list){
  const pairs=[],back=new Map(),taken=new Map()
  for(let i=0;i<list.length;i++){if(late())yield;for(let j=i+1;j<list.length;j++){
    let a=list[i],b=list[j]
    if(a.tail||b.tail||a.n<2||b.n<2||Math.cos(a.a-b.a)>-.999)continue
    let dx=b.x-a.x,dz=b.z-a.z,f=dx*a.nose[0]+dz*a.nose[1]
    if(f<0){[a,b]=[b,a];dx=-dx;dz=-dz;f=-f}
    if(f<strip.near-.5||f>strip.far+.5)continue
    // Where along the first row the places of both lie: the second runs the other way.
    const s=dx*a.along[0]+dz*a.along[1],lo=Math.max(-a.pitch/2,s-b.pitch*(b.n-.5)),hi=Math.min(a.pitch*(a.n-.5),s+b.pitch/2)
    if(hi-lo<4.5)continue
    // Rows that are not quite parallel: how far apart they are at either end of that stretch, the nearest counts.
    const turn=(b.along[0]*a.nose[0]+b.along[1]*a.nose[1])/(b.along[0]*a.along[0]+b.along[1]*a.along[1]),[f0,f1]=[lo,hi].map(d=>f+(d-s)*turn)
    if(Math.abs(f1-f0)<.3&&Math.min(f0,f1)>=strip.near&&Math.max(f0,f1)<=strip.far)pairs.push({a,b,f:Math.min(f0,f1),lo,hi,s})
  }}
  if(late())yield
  // The nearest pairs first: a row that already has a strip along a stretch takes no second one there.
  pairs.sort((p,q)=>p.f-q.f)
  const free=(r,lo,hi)=>!(taken.get(r)||[]).some(([u,v])=>u<hi-.01&&v>lo+.01),take=(r,lo,hi)=>{if(!taken.has(r))taken.set(r,[]);taken.get(r).push([lo,hi])}
  const kept=pairs.filter(({a,b,lo,hi,s})=>{
    if(!free(a,lo,hi)||!free(b,s-hi,s-lo))return false
    take(a,lo,hi);take(b,s-hi,s-lo);return true
  })
  for(const {a,b,f} of kept){const d=Math.max(0,Math.min(strip.back,(strip.room-f)/2));for(const r of [a,b])back.set(r,Math.max(back.get(r)||0,d))}
  const step=r=>{const d=back.get(r);return d?{...r,x:r.x-r.nose[0]*d,z:r.z-r.nose[1]*d,back:d}:r}
  // The places of a row and the box round their middles: before any row stepped back, and as it stands now.
  const first=new Map(),now=new Map(),boxed=ps=>{
    const q={ps,x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity}
    for(const p of ps){q.x0=Math.min(q.x0,p.x);q.z0=Math.min(q.z0,p.z);q.x1=Math.max(q.x1,p.x);q.z1=Math.max(q.z1,p.z)}
    return q
  }
  const was=r=>{let q=first.get(r);if(!q)first.set(r,q=boxed(places(r)));return q}
  const stands=r=>{if(!back.get(r))return was(r);let q=now.get(r);if(!q)now.set(r,q=boxed(places(step(r))));return q}
  const apart=(p,q,m)=>p.x0>q.x1+m||p.x1<q.x0-m||p.z0>q.z1+m||p.z1<q.z0-m
  // Their places made here, a row at a time: the first row that stepped back asks for those of all the others.
  if(back.size)for(const r of list){if(late())yield;was(r)}
  // A row stays where it was where stepping back would bring one of its cars onto a car behind it.
  for(let round=0,changed=true;changed&&round<3;round++){
    changed=false
    for(const r of list){
      if(!back.get(r))continue
      if(late())yield
      const mine=stands(r),old=was(r).ps,reach=r.pitch*r.n+6
      if(list.some(o=>o!==r&&!apart(mine,stands(o),5.4)&&Math.hypot(o.x-r.x,o.z-r.z)<reach+o.pitch*o.n+6&&stands(o).ps.some((p,l)=>p.x<mine.x1+5.4&&p.x>mine.x0-5.4&&p.z<mine.z1+5.4&&p.z>mine.z0-5.4&&mine.ps.some((q,k)=>crowd(q,p)&&!crowd(old[k],was(o).ps[l]))))){back.delete(r);changed=true}
    }
  }
  const moved=new Map(list.map(r=>[r,step(r)])),strips=[]
  for(const {a,b,f,lo,hi} of kept){
    if(late())yield
    const near=placeDepth/2-(back.get(a)||0),far=f+(back.get(b)||0)-placeDepth/2,w=Math.min(strip.widest,far-near+2*strip.edge),mid=(near+far)/2
    if(w<.5)continue
    // The ends stop at the sides of the cars in the end places, clear of any car across them; a place of another
    // row that reaches into the strip cuts it there.
    const x=a.x+a.nose[0]*mid,z=a.z+a.nose[1]*mid,[ux,uz]=a.along,[nx,nz]=a.nose,cuts=[]
    const mu=(lo+hi)/2,cx=x+ux*mu,cz=z+uz*mu,round=Math.hypot((hi-lo)/2+4,w/2+4)+.1
    for(const r of list){
      if(r===a||r===b)continue
      const m=stands(r);if(m.x0>cx+round||m.x1<cx-round||m.z0>cz+round||m.z1<cz-round)continue
      const half=[[r.nose,placeDepth/2],[r.along,r.tail?3:Math.max(1.3,r.pitch/2)]]
      for(const q of m.ps){
        const dx=q.x-x,dz=q.z-z,u=dx*ux+dz*uz,v=dx*nx+dz*nz
        if(u<lo-4||u>hi+4||Math.abs(v)>w/2+4)continue
        const du=half.reduce((s,[[p,o],h])=>s+Math.abs(p*ux+o*uz)*h,0),dv=half.reduce((s,[[p,o],h])=>s+Math.abs(p*nx+o*nz)*h,0)
        if(Math.abs(v)<dv+w/2)cuts.push([u-du-.1,u+du+.1])
      }
    }
    let start=lo+.25
    for(const [u,v] of [...cuts.sort((p,q)=>p[0]-q[0]),[hi-.25,Infinity]]){
      const len=Math.min(u,hi-.25)-start
      if(len>=2)strips.push({x:x+ux*start,z:z+uz*start,along:a.along,nose:a.nose,a:a.a,len,w})
      start=Math.max(start,v)
    }
  }
  return {rows:list.map(r=>moved.get(r)),strips}
}
// The stretches of a strip of len metres that the hedge covers, [from,to]: at most `most` long with a gap to walk
// through between them, and clear of the kerbs at the ends.
export function hedges(len,most=8,gap=1.2,end=.25){
  const room=len-2*end;if(room<1.5)return []
  const n=Math.ceil((room+gap)/(most+gap)),each=(room-(n-1)*gap)/n
  return Array.from({length:n},(_,k)=>[end+k*(each+gap),end+k*(each+gap)+each])
}
const inRing=(ring,x,z)=>{let on=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],a=p[0],b=p[1],c=q[0],d=q[1];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)on=!on}return on}
// Whether x,z lies within m metres of a line: squared, and no further than the first piece that near.
function by(line,x,z,m){
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b,f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),u=x-a-dx*f,v=z-b-dz*f
    if(u*u+v*v<=m*m)return true
  }
  return false
}
// B1538: the kerbstones round a car park's outline in pieces of at most `step` metres, {x,z} the middle, a the angle
// of the way it runs, len: none where a way ({line,width}) comes within a metre of its carriageway or path (the
// entrances, and the streets with kerbs of their own) and none between two car parks that meet.
export const rims=(...a)=>finish(rimming(...a))
// B1982: a side of the ring at a time, for the tile build (car-parks.js).
export function* rimming(ring,ways=[],others=[],step=4){
  const r=ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]?ring:[...ring,ring[0]],out=[],lots=[r,...others]
  // B1669: only the ways whose box comes within reach of the ring are measured, and each point only against the
  // ways whose box it is in. A tile has hundreds of ways and a car park a few dozen kerb points.
  // B1982: a line's box is measured once (shapes.js), not again for each of a tile's car parks.
  const [ra,rb,rc,rd]=frameOf(r)
  const near=[]
  for(let k=0;k<ways.length;k++){
    if(k%16===15&&late())yield
    const w=ways[k],f=frameOf(w.line),m=w.width/2+1
    if(f[0]-m<=rb&&f[1]+m>=ra&&f[2]-m<=rd&&f[3]+m>=rc)near.push({w,f:[f[0]-m,f[1]+m,f[2]-m,f[3]+m]})
  }
  // B1982: whether a point is in a car park: only those are asked whose box it is in.
  const inLot=(x,z)=>{for(let k=0;k<lots.length;k++){const f=frameOf(lots[k]);if(x>=f[0]&&x<=f[1]&&z>=f[2]&&z<=f[3]&&inRing(lots[k],x,z))return true}return false}
  const open=(x,z)=>{for(let k=0;k<near.length;k++){const {w,f}=near[k];if(x>=f[0]&&x<=f[1]&&z>=f[2]&&z<=f[3]&&by(w.line,x,z,w.width/2+1))return false}return true}
  for(let i=1;i<r.length;i++){let k=0;do{if(late())yield;k=side(i,k)}while(k)}
  return out
  // Up to eight pieces of side i from the one numbered `from`: which comes next, 0 at its end.
  function side(i,from){
    const [x0,z0]=r[i-1],[x1,z1]=r[i],len=Math.hypot(x1-x0,z1-z0);if(len<.3)return 0
    const ux=(x1-x0)/len,uz=(z1-z0)/len,n=Math.ceil(len/step),each=len/n,to=Math.min(n,from+8)
    let was=open(x0+ux*(from*each),z0+uz*(from*each)) // each piece's start is the last one's end
    for(let k=from;k<to;k++){
      const at=d=>[x0+ux*d,z0+uz*d],[x,z]=at((k+.5)*each)
      const start=was;was=open(...at((k+1)*each))
      if(!start||!was||!open(x,z))continue
      if(inLot(x+uz*.6,z-ux*.6)&&inLot(x-uz*.6,z+ux*.6))continue
      out.push({x,z,a:Math.atan2(ux,uz),len:each})
    }
    return to<n?to:0
  }
}
