// B1743: at what height the lakes, ponds and rivers of a 300 m tile lie, and the ground round them.
// Every body has one level, whichever tile asks: it goes by the body's number in ETAK and is worked out once from a small
// window of Maa-amet's 1 m laser ground (the laser sees the water's surface), then kept on disk. A lake over a hundred
// tiles takes one window like a pond. A river's level runs along its axis, each stretch of it worked out once and whole.
import {stillLevel,riverLevels,riverField,carve,pack,bodyAt} from '../public/water-level-rules.js'
import {clip} from './water.mjs'
import {raster} from './land.mjs'

const margin=24 // the shore this far past the tile counts too: both tiles of a seam lay the same ground on it
const wcs='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='
export const lowest=.23 // the sea's own surface: no river ends under it
const inside=(rings,x,z)=>{
  let odd=false
  for(const r of rings)for(let a=0,b=r.length-1;a<r.length;b=a++){
    const [p,q]=r[a],[u,v]=r[b]
    if((q>z)!==(v>z)&&x<p+(u-p)*(z-q)/(v-q))odd=!odd
  }
  return odd
}
const toLine=(line,x,z)=>{
  let best=Infinity
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
const boxOf=pts=>{let b=[Infinity,Infinity,-Infinity,-Infinity];for(const [x,z] of pts)b=[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)];return b}
// The laser ground in a box of world metres [x0,z0,x1,z1]: at(x,z), NaN outside. A pixel is 1 m, or more in a box wider
// than 1000 m; pixels lie on whole metres, so two windows see the same ones.
async function ground([x0,z0,x1,z1],{E,N,get}){
  const m=Math.max(1,Math.ceil(Math.max(x1-x0,z1-z0)/1000)),e0=Math.floor(E+x0),n0=Math.floor(N-z1)
  const w=Math.max(2,Math.ceil((x1-x0)/m)+1),h=Math.max(2,Math.ceil((z1-z0)/m)+1)
  const q=raster(Buffer.from(await (await get(wcs+[e0,n0,e0+w*m,n0+h*m]+'&WIDTH='+w+'&HEIGHT='+h,12000)).arrayBuffer()))
  return (x,z)=>{const i=Math.floor((E+x-e0)/m),j=Math.floor((n0+h*m-(N-z))/m);return i<0||j<0||i>=q.width||j>=q.height?NaN:q.read(i,j)}
}
// A still body's level from its whole outline (rings of [x,z]): up to 1500 points inside it, over a metre off the shore
// where it has the room. A big lake is looked at in 600 m windows at three points of its shore at most.
export async function stillOf(rings,from){
  const b=boxOf(rings[0]),big=Math.max(b[2]-b[0],b[3]-b[1])>900,spots=big?[0,1/3,2/3].map(f=>rings[0][Math.floor(f*rings[0].length)]):[null]
  let level=null
  for(const spot of spots){
    const w=spot?[Math.max(b[0],spot[0]-300),Math.max(b[1],spot[1]-300),Math.min(b[2],spot[0]+300),Math.min(b[3],spot[1]+300)]:b
    const near=clipped(rings,w[0]-5,w[1]-5,w[2]+5,w[3]+5)
    if(!near)continue
    const at=await ground([w[0]-2,w[1]-2,w[2]+2,w[3]+2],from),step=Math.max(1,Math.sqrt((w[2]-w[0])*(w[3]-w[1])/1500)),seen=[]
    for(let x=w[0]+step/2;x<w[2];x+=step)for(let z=w[1]+step/2;z<w[3];z+=step)if(inside(near,x,z))seen.push(at(x,z))
    level=stillLevel(seen)
    if(level!=null)break
  }
  return level==null?null:Math.max(lowest,Math.round(level*100)/100)
}
// A river stretch's stations [x,z,H], some 10 m apart (at most 400), from its whole axis.
export async function flowOf(line,from){
  const [a,b,c,d]=boxOf(line),at=await ground([a-6,b-6,c+6,d+6],from)
  const cum=[0];for(let k=1;k<line.length;k++)cum.push(cum[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]))
  const n=Math.max(1,Math.min(400,Math.round(cum.at(-1)/10))),pts=[],raw=[]
  for(let s=0,k=1;s<=n;s++){
    const t=cum.at(-1)*s/n
    while(k<line.length-1&&cum[k]<t)k++
    const f=Math.min(1,(t-cum[k-1])/(cum[k]-cum[k-1]||1)),x=line[k-1][0]+(line[k][0]-line[k-1][0])*f,z=line[k-1][1]+(line[k][1]-line[k-1][1])*f
    let low=NaN
    for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){const h=at(x+u,z+v);if(h!==0&&h>-5&&h<400&&!(h>=low))low=h}
    pts.push([x,z]);raw.push(low)
  }
  const gap=Math.max(1,Math.round(40/(cum.at(-1)/n||1)))
  const h=riverLevels(raw,Math.min(gap,Math.floor(n/3)))
  return h&&pts.map(([x,z],k)=>[Math.round(x*10)/10,Math.round(z*10)/10,Math.max(lowest,Math.round(h[k]*100)/100)])
}
function clipped(rings,...box){
  const out=rings.map(r=>clip(r,...box)).filter(Boolean)
  return out.length&&clip(rings[0],...box)?out:null
}

// The streets and paths that keep their ground, as [line, half width]. A bridge crosses the water: the ground stays up to
// where its ends come down and no farther, so an approach ends as far before the bridge as its kept side strip reaches.
export function approaches(ways){
  const list=ways.filter(w=>!w.passage&&w.line?.length>1),at=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
  const ends=new Set(list.filter(w=>w.bridge).flatMap(w=>[at(w.line[0]),at(w.line.at(-1))]))
  const back=(line,m)=>{ // the line without its last m metres
    const l=line.slice()
    while(l.length>1){
      const [b,a]=[l.at(-1),l.at(-2)],d=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(d>m){l[l.length-1]=[b[0]+(a[0]-b[0])*m/d,b[1]+(a[1]-b[1])*m/d];return l}
      m-=d;l.pop()
    }
    return [l[0],l[0]]
  }
  return list.flatMap(w=>{
    if(w.bridge){
      const past=(a,b)=>{const m=w.width/2+1.7,d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,p=[b[0]+(b[0]-a[0])*m/d,b[1]+(b[1]-a[1])*m/d];return [[p,p],w.width/2]}
      return [past(w.line[1],w.line[0]),past(w.line.at(-2),w.line.at(-1))]
    }
    const half=w.width/2+(w.width>=6?3:0)
    let l=w.line
    if(ends.has(at(l.at(-1))))l=back(l,half+1.7)
    if(ends.has(at(l[0])))l=back(l.slice().reverse(),half+1.7).reverse()
    return [[l,half]]
  })
}

// The bodies whose water or bank touches tile i,j. around: what ETAK has there ({still:[{id,rings}], flow:[{rings}],
// lines:[{id,line,width,area}]}, whole shapes in world metres; server/water.mjs). own: null, or a bundled tile's pieces
// and its neighbours' [{rings (flat), skip}], whose outlines are kept and only the levels looked up.
// still(id,rings), flow(id,line): the kept levels. Returns the bodies for carve(), those with a level.
export async function bodiesOf(i,j,around,own,{still,flow}){
  const X=i*300,Z=j*300,box=[X-150-margin,Z-150-margin,X+150+margin,Z+150+margin],bodies=[]
  const touching=around.still.map(b=>({...b,near:clipped(b.rings,...box)})).filter(b=>b.near)
  const rivers=around.flow.map(b=>({...b,near:clipped(b.rings,...box)})).filter(b=>b.near)
  const brooks=around.lines.filter(l=>!l.area&&l.line.some((p,k)=>k&&clipLine(l.line[k-1],p,box)))
  const pieces=(own||[]).map(p=>({...p,open:p.rings.map(r=>Array.from({length:r.length/2},(_,k)=>[r[2*k],r[2*k+1]]))}))
  for(const p of pieces){p.near=clipped(p.open,...box);p.spots=p.near?spots(p.near):[]}
  // Which axes matter: those by the tile, the closest ones of a wide river further off.
  let fields=null
  const field=async area=>{
    fields??=(async()=>{
      const c=around.lines.map(l=>({...l,far:gap(l.line,X,Z)})).filter(l=>l.far<400).sort((a,b)=>a.far-b.far)
      const close=c.filter(l=>l.far<60),use=[...close,...c.filter(l=>l.area&&!close.includes(l)).slice(0,close.some(l=>l.area)?0:3)]
      const got=await Promise.all(use.map(async l=>({area:l.area,line:l.line,at:await flow(l.id,l.line)})))
      const lakes=await Promise.all(around.still.map(async b=>({rings:b.rings,level:await still(b.id,b.rings)})))
      for(const g of got)if(g.at)g.at=intoLakes(g.at.filter(([x,z])=>Math.abs(x-X)<450&&Math.abs(z-Z)<450),lakes)
      const all=got.flatMap(g=>g.at||[]),wide=got.filter(g=>g.area).flatMap(g=>g.at||[])
      return {all:all.length?riverField(all,X,Z):null,wide:wide.length?riverField(wide,X,Z):null}
    })()
    const f=await fields
    const l=area?f.wide||f.all:f.all
    return l||null
  }
  const flat=rings=>rings.map(r=>r.flat())
  await Promise.all(touching.map(b=>still(b.id,b.rings))) // all at once; each is kept
  if(!own){
    for(const b of touching)bodies.push({level:await still(b.id,b.rings),rings:flat(b.near)})
    for(const b of rivers)bodies.push({level:await field(true),rings:flat(b.near)})
    for(const l of brooks)bodies.push({level:await field(false),line:l.line,width:l.width,deep:l.width<7?.6:.9})
    return bodies.filter(b=>b.level!=null)
  }
  for(const p of pieces){
    if(!p.near)continue
    // What ETAK has under it: a lake or a pond by most of its points, else a river it lies along.
    const votes=touching.map(b=>p.spots.filter(q=>inside(b.near,...q)).length),most=Math.max(0,...votes),b=touching[votes.indexOf(most)]
    const wetIn=p.spots.filter(q=>rivers.some(r=>inside(r.near,...q))||around.lines.some(l=>toLine(l.line,...q)<12)).length
    p.level=most&&most>=wetIn?await still(b.id,b.rings):wetIn>p.spots.length*.3?await field(true)
      // Not in ETAK (a pond in a yard): by its own outline when it lies whole in one tile.
      :p.rings[0].some((v,k)=>k%2===0&&p.skip(v,p.rings[0][k+1],p.rings[0][(k+2)%p.rings[0].length],p.rings[0][(k+3)%p.rings[0].length]))?null:await still('own'+p.rings[0].slice(0,2),p.open)
    if(p.level!=null)bodies.push({level:p.level,rings:p.rings,skip:p.skip})
  }
  return bodies
}
const clipLine=([ax,az],[bx,bz],[x0,z0,x1,z1])=>Math.max(ax,bx)>=x0&&Math.min(ax,bx)<=x1&&Math.max(az,bz)>=z0&&Math.min(az,bz)<=z1
// Metres from the tile's square to a line, near enough: by its points and its stretches every 40 m.
function gap(line,X,Z){
  let best=Infinity
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],n=Math.ceil(Math.hypot(c-a,d-b)/40)||1
    for(let s=0;s<=n;s++)best=Math.min(best,Math.hypot(Math.max(0,Math.abs(a+(c-a)*s/n-X)-150),Math.max(0,Math.abs(b+(d-b)*s/n-Z)-150)))
  }
  return best
}
// Points inside a shape, some 60 at most, a few at least.
function spots(rings){
  const [a,b,c,d]=boxOf(rings[0]),out=[]
  for(let step=Math.max(1,Math.sqrt((c-a)*(d-b)/60));step>.4&&out.length<5;step/=2){
    out.length=0
    for(let x=a+step/2;x<c;x+=step)for(let z=b+step/2;z<d;z+=step)if(inside(rings,x,z))out.push([x,z])
  }
  return out
}
// Where a river comes to a lake its last 80 m ease to the lake's level; not at a dam, over half a metre off.
function intoLakes(stations,lakes){
  for(const {rings,level} of lakes){
    if(level==null)continue
    const box=boxOf(rings[0]),from=stations.map(([x,z])=>{
      if(x<box[0]-90||x>box[2]+90||z<box[1]-90||z>box[3]+90)return Infinity
      return inside(rings,x,z)?0:Math.min(...rings.map(r=>toLine([...r,r[0]],x,z)))
    })
    if(Math.min(...from)>6)continue
    stations=stations.map((s,k)=>from[k]<=6||from[k]<80&&Math.abs(s[2]-level)<.5?[s[0],s[1],from[k]<=6?level:level+(s[2]-level)*from[k]/80]:s)
  }
  return stations
}
// The ground of a tile as /water sends it: {levels, bed, wet, known}, or null when no body's water or bank is in it.
// known: for each of the tile's ponds whether its water has a level. keep: the streets, tracks and houses round it
// ({roads:[[line,half]], houses:[ring], sea}).
export function laid(i,j,bodies,ponds,grid,keep){
  if(!bodies.length||!grid)return null
  const X=i*300,Z=j*300,made=carve({X,Z,grid,bodies,...keep}),sent=pack(made)
  if(!sent.bed.length)return null
  const known=ponds.map(rings=>{
    const q=spots(rings.map(r=>Array.from({length:r.length/2},(_,k)=>[r[2*k],r[2*k+1]]))).filter(([x,z])=>Math.abs(x-X)<=150&&Math.abs(z-Z)<=150)
    return !q.length||q.filter(p=>bodyAt(made.wet,X,Z,...p)>=0).length>q.length/2
  })
  return {levels:bodies.map(b=>b.level),known,...sent}
}
