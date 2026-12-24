// B981: where two carriageways run into each other at a sharp angle, a slip road leaving a main road or two branches
// of a V-shaped fork, their strips overlap for tens of metres, much further than the B957 junction patch (at most
// 9 m) reaches. Both strips lay in one plane there, so their wheel tracks, kerb banks and lines crossed and their
// surfaces fought for the same pixels, in winter and summer alike. These rules find such forks and say how the road
// surface draws them as one surface (streets.js):
//   - one of the two owns the overlap (priority): its asphalt, wheel tracks and lane lines run on through it, and the
//     other's strip is cut away where the owner's covers it, so no two surfaces share a pixel;
//   - an edge of a strip that runs inside or against its partner's asphalt is no edge of the road (sides): no snow
//     bank, no gutter and no dark edge there, only on the outer edge of the two together;
//   - lines end at the outline of the two together (clip): an edge line or lane line inside the partner's asphalt is
//     cut off where it enters it.
// Pure, for streets.js and the tests. Ways are {line:[[x,z]...],width}; metres.
import {roadClass} from './jams-rules.js'
import {late,finish} from './build-steps.js'

// angle: the widest angle (degrees) between two carriageways that still makes a fork rather than a crossing;
// length: how far (metres) their strips must overlap or touch for it to count, past what the junction patch covers;
// touch: strips this close (metres) count as touching; step: metres between the samples along a way.
export const FORK={angle:40,length:9,touch:.3,step:2}
// Lines may lie this far (metres) into a fork partner's asphalt before they are cut, and into any other
// carriageway's (B1418's old margin, so a junction's lines stay as they were).
export const MARGIN={partner:.05,other:.35}

// The carriageway that owns an overlap: a main road before a slip road (OSM's *_link), then the bigger road by its
// class, width and lanes. Equal ones keep their order (whichever was laid first).
const classes={main:2,arterial:1,street:0}
export function priority(way){
  if(!way)return 0
  return (way.link?0:1e6)+(classes[roadClass(way)]??0)*1e5+Math.round((way.width||0)*100)*10+Math.min(9,way.lanes||0)
}
export const owner=(a,b)=>priority(b)>priority(a)?b:a

// The nearest point of segment [a,b] to p: its distance, how far before the start or past the end it lies (0 on the
// segment), and the segment's unit direction.
function toSegment([px,pz],[ax,az],[bx,bz]){
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<1e-9)return {g:Math.hypot(px-ax,pz-az),off:0,dir:[1,0]}
  const ux=dx/len,uz=dz/len,s=(px-ax)*ux+(pz-az)*uz,f=Math.max(0,Math.min(len,s))
  return {g:Math.hypot(px-ax-ux*f,pz-az-uz*f),off:Math.abs(s-f),dir:[ux,uz]}
}
// Samples along a line every `step` metres: [point, unit direction, metres along].
function samples(line,step){
  const out=[]
  let s0=0
  for(let k=1;k<line.length;k++){
    const [x,z]=line[k-1],[u,v]=line[k],len=Math.hypot(u-x,v-z)
    if(len<1e-9)continue
    const dir=[(u-x)/len,(v-z)/len]
    for(let s=Math.ceil(s0/step)*step-s0;s<len;s+=step)out.push([[x+dir[0]*s,z+dir[1]*s],dir,s0+s])
    s0+=len
  }
  const end=line.at(-1),k=line.length-2
  if(k>=0){const len=Math.hypot(end[0]-line[k][0],end[1]-line[k][1])||1;out.push([end,[(end[0]-line[k][0])/len,(end[1]-line[k][1])/len],s0])}
  return out
}
// Whether a sample of one carriageway (p, unit direction, half width ha) lies in a fork with segment [a,b] of another
// (half width hb): the two strips overlap or touch there, at no more than FORK.angle, and p is beside the segment, not
// past its ends (where a road that carries on from it would count).
function forked(p,dir,ha,[ax,az],[bx,bz],hb,o){
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<1e-9)return false
  const ux=dx/len,uz=dz/len,s=(p[0]-ax)*ux+(p[1]-az)*uz
  if(s<-.5||s>len+.5||Math.abs(dir[0]*ux+dir[1]*uz)<Math.cos(o.angle*Math.PI/180))return false
  const f=Math.max(0,Math.min(len,s))
  return Math.hypot(p[0]-ax-ux*f,p[1]-az-uz*f)<ha+hb+o.touch
}
// Fork detection: the stretches along way a ([from, to] metres) where its strip overlaps or touches way b's at a sharp
// angle, each at least o.length long.
export function overlapRuns(a,b,o=FORK){
  const runs=[],ha=a.width/2,hb=b.width/2
  let start=null,last=null
  for(const [p,dir,s] of samples(a.line,o.step)){
    let hit=false
    for(let k=1;k<b.line.length&&!hit;k++)hit=forked(p,dir,ha,b.line[k-1],b.line[k],hb,o)
    if(hit){if(start===null)start=s;last=s}
    else if(start!==null){if(last-start>=o.length)runs.push([start,last]);start=null}
  }
  if(start!==null&&last-start>=o.length)runs.push([start,last])
  return runs
}
// Every carriageway (wider than 3 m) in a fork with another: way → the set of its partners. Only where the pieces of
// a lie within `box` ([x0, z0, x1, z1], a tile and its margin), and a grid keeps it to the pieces near each one, so it
// stays a few milliseconds for a tile.
export const forkPairs=(ways,o,box)=>finish(pairing(ways,o,box))
// The same as steps of a build (build-steps.js).
export function* pairing(ways,o=FORK,box=[-Infinity,-Infinity,Infinity,Infinity]){
  const roads=ways.filter(w=>w&&w.width>3&&w.line?.length>1&&!w.passage),C=25,grid=new Map(),pairs=new Map()
  let widest=0
  for(const w of roads){
    widest=Math.max(widest,w.width)
    for(let k=1;k<w.line.length;k++){
      const [x,z]=w.line[k-1],[u,v]=w.line[k],r=w.width/2+o.touch,seg=[w,k,Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r]
      for(let i=Math.floor(Math.min(x,u)/C);i<=Math.floor(Math.max(x,u)/C);i++)
        for(let j=Math.floor(Math.min(z,v)/C);j<=Math.floor(Math.max(z,v)/C);j++){const q=i*8192+j;if(!grid.has(q))grid.set(q,[]);grid.get(q).push(seg)}
    }
  }
  const pair=(a,b)=>{for(const [x,y] of [[a,b],[b,a]]){if(!pairs.has(x))pairs.set(x,new Set());pairs.get(x).add(y)}}
  for(const a of roads){
    const runs=new Map(),ha=a.width/2,reach=ha+widest/2+o.touch,close=(b,run)=>{if(run&&run.last-run.start>=o.length)pair(a,b)}
    let s0=0
    // In chunks of about 20 m of a: the pieces of other carriageways near the chunk, then each sample along it.
    for(let k=1;k<a.line.length;){
      if(late())yield
      let k1=k,x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,chunk=0
      for(;k1<a.line.length&&(k1===k||chunk<20);k1++){
        const [x,z]=a.line[k1-1],[u,v]=a.line[k1]
        x0=Math.min(x0,x,u);z0=Math.min(z0,z,v);x1=Math.max(x1,x,u);z1=Math.max(z1,z,v);chunk+=Math.hypot(u-x,v-z)
      }
      const near=new Set()
      if(!(x1<box[0]||x0>box[2]||z1<box[1]||z0>box[3]))
        for(let i=Math.floor((x0-reach)/C);i<=Math.floor((x1+reach)/C);i++)
          for(let j=Math.floor((z0-reach)/C);j<=Math.floor((z1+reach)/C);j++)
            for(const seg of grid.get(i*8192+j)||[])if(seg[0]!==a&&!!seg[0].bridge===!!a.bridge&&seg[2]<=x1+ha&&seg[4]>=x0-ha&&seg[3]<=z1+ha&&seg[5]>=z0-ha)near.add(seg)
      for(;k<k1;k++){
        const [x,z]=a.line[k-1],[u,v]=a.line[k],len=Math.hypot(u-x,v-z)
        if(len<1e-9)continue
        const dir=[(u-x)/len,(v-z)/len],last=k===a.line.length-1
        const here=[...near].filter(g=>g[2]<=Math.max(x,u)+ha&&g[4]>=Math.min(x,u)-ha&&g[3]<=Math.max(z,v)+ha&&g[5]>=Math.min(z,v)-ha)
        for(let s=Math.ceil(s0/o.step)*o.step-s0;s<len||last&&s<=len;s+=o.step){
          if(!here.length&&!runs.size)continue
          const p=[x+dir[0]*Math.min(s,len),z+dir[1]*Math.min(s,len)],hits=new Set()
          for(const [b,m] of here)if(!hits.has(b)&&forked(p,dir,ha,b.line[m-1],b.line[m],b.width/2,o))hits.add(b)
          for(const [b,run] of runs)if(!hits.has(b)){close(b,run);runs.delete(b)}
          for(const b of hits){const run=runs.get(b);if(run)run.last=s0+s;else runs.set(b,{start:s0+s,last:s0+s})}
        }
        s0+=len
      }
    }
    for(const [b,run] of runs)close(b,run)
  }
  return pairs
}

// Whether x,z lies on way's asphalt, more than `margin` metres in from its edge.
export function inside(way,x,z,margin=0){
  for(let k=1;k<way.line.length;k++)if(toSegment([x,z],way.line[k-1],way.line[k]).g<way.width/2-margin)return true
  return false
}
// Which edges of a piece of carriageway (from metre `from` to `to` of its line, point(d, side) as in streets.js add(),
// side -1 its right) run inside or against a partner's asphalt, in runs of about `step` metres: [{from, to, meets}],
// meets bit 1 the right edge, 2 the left. A point a little outside the edge tells, so touching strips count too.
export function sides(point,from,to,width,partners,step=FORK.step){
  const n=Math.max(1,Math.round((to-from)/step)),len=(to-from)/n,out=[]
  for(let i=0;i<n;i++){
    const d=from+len*(i+.5)
    let meets=0
    for(const [s,bit] of [[-1,1],[1,2]]){const [x,z]=point(d,s*(width/2+FORK.touch));if(partners.some(w=>inside(w,x,z)))meets|=bit}
    const prev=out.at(-1)
    if(prev&&prev.meets===meets)prev.to=from+len*(i+1)
    else out.push({from:from+len*i,to:from+len*(i+1),meets})
  }
  return out
}

// Line clipping: the parts ([t0, t1], 0..1) of the segment p→q outside every capsule {a, b, r} (the strip of a
// carriageway's piece, round at its ends, as streets.js asphalt() measures it), shortest first dropped below `min`
// of the segment. The capsules are convex, so each covers one interval: its rectangle's and its two discs' together.
export function clip(p,q,caps,min=0){
  const ux=q[0]-p[0],uz=q[1]-p[1],covered=[]
  const disc=([cx,cz],r)=>{
    const A=ux*ux+uz*uz,B=2*(ux*(p[0]-cx)+uz*(p[1]-cz)),C=(p[0]-cx)**2+(p[1]-cz)**2-r*r
    if(A<1e-12)return C<0?[0,1]:null
    const D=B*B-4*A*C
    if(D<=0)return null
    const s=Math.sqrt(D);return [(-B-s)/2/A,(-B+s)/2/A]
  }
  // The values of t where a linear function c0 + c1 t lies within [lo, hi].
  const slab=(c0,c1,lo,hi)=>{
    if(Math.abs(c1)<1e-12)return c0>=lo&&c0<=hi?[-Infinity,Infinity]:null
    const t0=(lo-c0)/c1,t1=(hi-c0)/c1
    return [Math.min(t0,t1),Math.max(t0,t1)]
  }
  for(const {a,b,r} of caps){
    if(!(r>0))continue
    const parts=[disc(a,r),disc(b,r)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)
    if(L>1e-9){
      const ex=dx/L,ez=dz/L,along=slab((p[0]-a[0])*ex+(p[1]-a[1])*ez,ux*ex+uz*ez,0,L),across=slab((p[0]-a[0])*-ez+(p[1]-a[1])*ex,ux*-ez+uz*ex,-r,r)
      if(along&&across){const lo=Math.max(along[0],across[0]),hi=Math.min(along[1],across[1]);if(lo<hi)parts.push([lo,hi])}
    }
    let lo=Infinity,hi=-Infinity
    for(const s of parts)if(s){lo=Math.min(lo,s[0]);hi=Math.max(hi,s[1])}
    lo=Math.max(0,lo);hi=Math.min(1,hi)
    if(lo<hi)covered.push([lo,hi])
  }
  covered.sort((x,y)=>x[0]-y[0])
  const free=[]
  let at=0
  for(const [lo,hi] of covered){if(lo>at)free.push([at,lo]);at=Math.max(at,hi)}
  if(at<1)free.push([at,1])
  return free.filter(([t0,t1])=>t1-t0>min)
}
