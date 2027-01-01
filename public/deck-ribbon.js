// B1771, B1777: a bridge as one ribbon along its line. Every deck of a tile (a measured one, grades.js kind deck, or an
// OSM bridge on its own) is cut at stations; each station has one point, one heading (the mean of the pieces that meet
// there, so the edge runs round a bend without a gap), one height and one edge on each side, and the two pieces that
// meet at it share all of them. The edge lies past the carriageways and pavements the deck carries. Where the edge is
// inside another carriageway or deck at the same height it is open (no railing); where two decks part, both edges reach
// out to the middle of the wedge between them until it is `gore` metres wide, so no ground shows through and the
// railings of both start from one point there. road-deck.js and water-bridges.js draw the ribbons, decals.js paints on
// them, and streets.js footing() stands on them out to the same edges.
import {carrier,madeFor} from './grades.js'
import {edges as edgesAt} from './road-joins.js'
import {look} from './road-surface.js'
import {deckSteps,PIECE} from './piers.js'
import {late,finish} from './build-steps.js'
import {passage} from './ferry-harbour-rules.js'
import {deck,deckAt,laidAt,terrain,kerbs} from './streets.js'

// B2284: apart (a deck of server/grades.json that says so): the streets beside its ramp keep to the ground behind its parapet until they
// are this near its height, and where the map has them closer than their width it is as narrow as it was measured.
export const RIBBON={gore:3,level:1.3,apart:.15,rim:.3,min:.45,far:160}
const BODY=.5 // half a body and half a railing
const car=w=>w.width>=4&&!w.passage&&w.line?.length>1

// The closest point of a [x,z] line: distance d, signed offset o (positive to the side road-art.js calls side 1), metres
// along it s.
function beside(line,x,z){
  let bd=Infinity,at=0,bf=0,bs=0,s=0
  for(let i=1;i<line.length;i++){
    const ax=line[i-1][0],az=line[i-1][1],dx=line[i][0]-ax,dz=line[i][1]-az,l2=dx*dx+dz*dz
    if(l2<1e-6)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)),u=x-ax-dx*f,v=z-az-dz*f,d=u*u+v*v,l=Math.sqrt(l2)
    if(d<bd){bd=d;at=i;bf=f;bs=s+f*l}
    s+=l
  }
  if(!at)return null
  const [ax,az]=line[at-1],dx=line[at][0]-ax,dz=line[at][1]-az,l=Math.hypot(dx,dz),u=x-ax-dx*bf,v=z-az-dz*bf
  return {d:Math.sqrt(bd),o:(u*dz-v*dx)/l,s:bs,ux:dx/l,uz:dz/l}
}
// Where a line goes over the piece from e to f, or null.
function meet(line,e,f){
  const dx=f[0]-e[0],dz=f[1]-e[1]
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],ux=line[i][0]-a,uz=line[i][1]-b,k=ux*dz-uz*dx
    if(Math.abs(k)<1e-9)continue
    const u=((e[0]-a)*dz-(e[1]-b)*dx)/k,v=((e[0]-a)*uz-(e[1]-b)*ux)/k
    if(u>=0&&u<=1&&v>=0&&v<=1)return [a+ux*u,b+uz*u]
  }
  return null
}
const boxOf=(line,r)=>{let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const p of line){a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}return [a-r,b+r,c-r,d+r]}
const inBox=(q,x,z)=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]

// The ribbons of a tile, made once for its ways and grades: {line, ways it carries, g or way, at(x,z)}.
const made=new WeakMap()
export function ribbons(t){
  const ways=t.ways||[],known=made.get(ways)
  if(known&&known.grades===t.grades&&known.reach===t.reach&&known.grid===t.grid)return known.list
  const grades=t.grid&&t.grades?.length?t.grades:[],all=[...ways,...t.reach||[]],list=[],by=new Map()
  const decks=grades.some(g=>g.kind==='deck')
  // B1906: a path's ramp (server/foot-ramps.mjs) is as wide as its path (rampLine()): the path only heads along it, it is none it carries.
  for(const g of grades)if(g.kind==='deck'){const r={g,line:g.line,ways:[],foot:g.width<5,least:g.half-(g.foot?.3:RIBBON.min)};list.push(r);by.set(g,r)}
  const ramps=list.filter(r=>r.g.ramp)
  for(const w of all){
    const g=decks&&w.line?.length>1?carrier(grades,w):null
    if(g){by.get(g).ways.push(w);continue}
    for(const r of ramps)if(madeFor(r.g,w))r.ways.push(w) // B1927: a street that runs on past its ramp
    if(w.bridge&&w.line?.length>1)list.push({way:w,line:w.line,ways:[w],foot:w.width<4,least:0})
  }
  for(const r of list){
    const w=r.ways[0]||null
    r.box=boxOf(r.line,(r.least||0)+12)
    r.at=r.g?(x,z)=>deckAt(t,r.g,x,z):(x,z)=>deck(t,x,z,w)??terrain(t,x,z)
  }
  // The carriageways, and the decks a car wide, by the 20 m squares they touch, only round the ribbons.
  const roads=new Map(),wide=new Map()
  const lay=(map,line,r,o)=>{
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k]
      for(let i=Math.floor((Math.min(a,c)-r)/20);i<=Math.floor((Math.max(a,c)+r)/20);i++)for(let j=Math.floor((Math.min(b,d)-r)/20);j<=Math.floor((Math.max(b,d)+r)/20);j++){
        const q=i*65536+j,cell=map.get(q);if(!cell)map.set(q,[o]);else if(cell.at(-1)!==o)cell.push(o)
      }
    }
  }
  if(list.length)for(const w of all.filter(car))lay(roads,w.line,w.width/2+1,{w,at:(x,z)=>deck(t,x,z,w)??laidAt(t,x,z)})
  for(const r of list)if(!r.foot)lay(wide,r.line,Math.max(r.least,...r.ways.map(w=>w.width/2+4))+RIBBON.gore+1,r)
  // B2273: and the paths, for the railings they go through.
  const paths=list.length?all.filter(w=>!car(w)&&!w.passage&&w.line?.length>1).map(w=>({w,box:boxOf(w.line,BODY),at:(x,z)=>deck(t,x,z,w)??laidAt(t,x,z)})):[]
  made.set(ways,{grades:t.grades,reach:t.reach,grid:t.grid,list,roads,wide,paths})
  return list
}
export const ribbonOf=(t,of)=>ribbons(t).find(r=>r.g===of||r.way===of)
// B1927: the measured decks a tile draws, just those that have a ribbon: none before its ground is known. A tile whose ground
// the Land Board did not give in time is built flat, its streets at 0, but its decks were asked for and the build failed.
export const drawnDecks=t=>t.grid?(t.grades||[]).filter(g=>g.kind==='deck'&&!g.green):[] // B2284: green-bridge.js draws those

// The pavements of a way near s: a bit that is on anywhere within half a piece counts, for a short stretch of pavement
// between two stations was left hanging outside the railing.
const walked=(w,s)=>edgesAt(w,s)|edgesAt(w,s-1.6)|edgesAt(w,s+1.6)|edgesAt(w,s-3.2)|edgesAt(w,s+3.2)

// How far the ribbon's edge lies from its line at x,z (on or near the line, heading (ux,uz)): [side 1, side -1].
// bare: without the pavements.
export function reachAt(t,r,x,z,ux,uz,bare=false){
  const out=[r.least,r.least]
  // B1906: a measured deck that runs on a few metres past its ways (abut) keeps their edges to its end: they drew in there, with the
  // parapet across the pavement.
  const abut=r.g?.abut&&!r.g.default?Math.max(...r.g.abut):0,on=abut<=8?abut:0
  for(const w of r.ways){
    const q=beside(w.line,x,z)
    if(!q||q.d>(r.g?r.g.half+9:1)||q.d>Math.abs(q.o)+1&&!(on&&Math.hypot(q.o,on)>q.d))continue // not past its end
    // The way's middle, sideways from this point; and whether the way runs with the ribbon or against it.
    const with_=q.ux*ux+q.uz*uz>=0?1:-1,o=r.g?-q.o*with_:0,paved=!bare&&w.width>=6&&look(w).paved,bits=paved?walked(w,q.s):0,W=paved?kerbs(t).width(w):0
    for(const k of [0,1]){
      const side=k?-1:1,own=side*with_,e=side*o+w.width/2+(bits&(own<0?4:8)?W:0)+RIBBON.rim
      if(e>out[k])out[k]=e
    }
  }
  return out
}
// Whether x,z lies on the ribbon, by its own edges.
export function onRibbon(t,r,x,z,more=0){
  if(!inBox(r.box,x,z))return false
  const q=beside(r.line,x,z)
  if(!q||q.d>Math.abs(q.o)+.3)return false // off its end
  const e=reachAt(t,r,x-q.uz*q.o,z+q.ux*q.o,q.ux,q.uz)
  return Math.abs(q.o)<e[q.o>=0?0:1]+more
}

// The stations of a ribbon: its points every `piece` metres (at most, about) and at every bend. A bend a hair from
// another is left out.
export function cuts(line,piece){
  const pts=[];let s=0
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az)
    if(l<.1)continue
    const n=Math.max(1,Math.round(l/piece)),ux=(bx-ax)/l,uz=(bz-az)/l
    for(let k=0;k<n;k++)pts.push({x:ax+ux*l*k/n,z:az+uz*l*k/n,s:s+l*k/n,ux,uz})
    s+=l
    if(i===line.length-1||line.slice(i+1).every(p=>Math.hypot(p[0]-bx,p[1]-bz)<.1))pts.push({x:bx,z:bz,s,ux,uz})
  }
  return pts
}
// Stations with everything the two pieces at each share: {x,z,s, y the road's height, nx,nz sideways, sides [side 1,
// side -1]: {e the edge's metres from the line, x,z its point, y its height, knee and ky the road's own
// edge and its height, open: 0 a railing stands there, 1 the wedge to the next deck is filled, 2 inside another carriageway or deck}}. Null for those far from the tile.
export const stations=(t,r,piece)=>r.known?.get(piece)||finish(stationing(t,r,piece))
// B1982: a station at a time, for the tile build: a long deck's took 5 ms, on a console some 15.
export function* stationing(t,r,piece){
  const known=(r.known??=new Map()).get(piece)
  if(known)return known
  const LEVEL=r.g?.apart?RIBBON.apart:RIBBON.level
  const list=cuts(r.line,piece),others=ribbons(t).filter(q=>q!==r&&q.box[0]<r.box[1]&&q.box[1]>r.box[0]&&q.box[2]<r.box[3]&&q.box[3]>r.box[2])
  const {roads:squares,wide,paths}=made.get(t.ways||[]),none=[],at20=(map,x,z)=>map.get(Math.floor(x/20)*65536+Math.floor(z/20))||none,near=(x,z)=>at20(squares,x,z),mine=new Set(r.ways)
  // The bridge that goes on past an end shares the heading and the edges there, so the two ribbons meet edge to edge.
  const next=(x,z,ux,uz)=>{
    let best=null
    for(const q of others)if(!q.g===!r.g&&q.foot===r.foot)for(const [a,b] of [[q.line[0],q.line[1]],[q.line.at(-1),q.line.at(-2)]]){
      if(Math.hypot(a[0]-x,a[1]-z)>.3)continue
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,c=((b[0]-a[0])*ux+(b[1]-a[1])*uz)/l
      if(c>.5&&(!best||c>best.c))best={c,q,u:(b[0]-a[0])/l,v:(b[1]-a[1])/l}
    }
    return best
  }
  const one=(p,i)=>{
    if(Math.max(Math.abs(p.x-t.x),Math.abs(p.z-t.z))>RIBBON.far)return null
    let a=i?list[i-1]:null,ux=p.ux,uz=p.uz,n=null
    if(a&&i<list.length-1){ux+=a.ux;uz+=a.uz}
    else{n=i?next(p.x,p.z,p.ux,p.uz):next(p.x,p.z,-p.ux,-p.uz);if(n){ux+=i?n.u:-n.u;uz+=i?n.v:-n.v}}
    const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l
    const m=Math.min(1.6,1/Math.max(.3,ux*p.ux+uz*p.uz)),y=r.at(p.x,p.z),e=reachAt(t,r,p.x,p.z,ux,uz)
    if(n&&terrain(t,p.x,p.z)<y-1)reachAt(t,n.q,p.x,p.z,ux,uz).forEach((v,k)=>{if(v>e[k])e[k]=v}) // and, up in the air, the wider one's edges
    // A road beside a ramp, lower but too close under it to drive below: the edge draws in to it, the pavement gives way.
    let bare=null
    for(const [k,side] of [[0,1],[1,-1]]){
      const x=p.x+uz*m*side*e[k],z=p.z-ux*m*side*e[k]
      for(const o of near(x,z)){
        if(mine.has(o.w))continue
        const over=o.w.width/2+.1-beside(o.w.line,x,z).d,h=over>0?y-o.at(x,z):0
        if(h>Math.min(.4,LEVEL)&&h<4.6)e[k]=Math.max(r.g?.apart?r.g.half:(bare??=reachAt(t,r,p.x,p.z,ux,uz,true))[k],e[k]-over)
      }
    }
    return {x:p.x,z:p.z,s:p.s,y,ux,uz,nx:uz*m,nz:-ux*m,sides:[1,-1].map((side,k)=>({side,e:e[k],open:0,gap:Infinity}))}
  },out=[]
  for(let i=0;i<list.length;i++){if(late())yield;out.push(one(list[i],i))}
  for(const p of out)if(p)for(const q of p.sides){
    if(late())yield
    const at=o=>[p.x+p.nx*q.side*o,p.z+p.nz*q.side*o],[x,z]=at(q.e+.1),level=f=>Math.abs(f(x,z)-p.y)<LEVEL
    if(near(x,z).some(o=>!mine.has(o.w)&&beside(o.w.line,x,z).d<o.w.width/2+.15&&level(o.at))||!r.foot&&at20(wide,x,z).some(o=>o!==r&&onRibbon(t,o,x,z,.05)&&level(o.at))){q.open=2;continue}
    if(r.foot){
      // B1892: where another path's ramp or footbridge goes on or branches off, no railing stands across its mouth. And a
      // path's ramp that lies on a road's deck, on its pavement, has none of its own there (on: road-deck.js).
      // At its own ends a little way in: what only goes on from there leaves the sides alone.
      const i=out.indexOf(p),e=i?i===out.length-1?-1.2:0:1.2,u=p.x+p.nx*q.side*(q.e-.4)+p.ux*e,v=p.z+p.nz*q.side*(q.e-.4)+p.uz*e
      if(r.g?.foot&&at20(wide,u,v).some(o=>onRibbon(t,o,u,v)&&level(o.at))){q.open=2;q.on=true}
      else if(others.some(o=>o.foot&&onRibbon(t,o,u,v)&&level(o.at)))q.open=2
      continue
    }
    // B1892: nor on the road deck where a path that lies on it leaves it over its edge.
    if(others.some(o=>o.g?.foot&&[-1.5,.8].every(e=>onRibbon(t,o,...at(q.e+e)))&&level(o.at))){q.open=2;continue}
    for(const o of at20(wide,x,z)){
      if(o===r)continue
      const b=beside(o.line,x,z)
      if(!b||b.d>Math.abs(b.o)+.3)continue
      const gap=Math.abs(b.o)-reachAt(t,o,x-b.uz*b.o,z+b.ux*b.o,b.ux,b.uz)[b.o>=0?0:1]
      // Only the deck this side looks at, not one behind.
      if(gap>=0&&gap<RIBBON.gore&&gap<q.gap&&Math.sign((x+b.uz*-b.o-p.x)*p.nx+(z+b.ux*b.o-p.z)*p.nz)===q.side&&level(o.at))q.gap=gap
    }
  }
  // The wedge is filled from where the two decks touch, on to where it is too wide.
  for(const k of [0,1])for(const dir of [1,-1]){
    let touch=false
    for(let i=dir>0?0:out.length-1;i>=0&&i<out.length;i+=dir){
      const q=out[i]?.sides[k]
      if(!q){touch=false;continue}
      if(q.open===2)touch=true
      else if(touch&&q.gap<RIBBON.gore)q.open=1
      else if(q.open!==1)touch=false
    }
  }
  // Between two stations as well: a narrow road may cross the edge there. B2273: or a path: a footbridge ends on the middle of
  // the path it leads to, and its railings, which stop people, stood across that one.
  const across=paths.filter(o=>!mine.has(o.w)&&o.box[0]<r.box[1]&&o.box[1]>r.box[0]&&o.box[2]<r.box[3]&&o.box[3]>r.box[2])
  for(let i=1;i<out.length;i++){
    if(late())yield
    const a=out[i-1],b=out[i]
    if(a&&b)for(const k of [0,1]){
      const s=k?-1:1,p=a.sides[k],q=b.sides[k],x=(a.x+b.x+a.nx*s*p.e+b.nx*s*q.e)/2,z=(a.z+b.z+a.nz*s*p.e+b.nz*s*q.e)/2,y=(a.y+b.y)/2
      // Its own road too, well inside: where the deck's line turns back on itself, or a railing stood across that road.
      p.cut=near(x,z).some(o=>beside(o.w.line,x,z).d<o.w.width/2+(mine.has(o.w)?-.3:.15)&&Math.abs(o.at(x,z)-y)<LEVEL)
      if(!p.cut&&across.length){
        const e=[a.x+a.nx*s*p.e,a.z+a.nz*s*p.e],f=[b.x+b.nx*s*q.e,b.z+b.nz*s*q.e]
        // Over the piece, or so close by its end that a body does not get past it: that only where the ground is as high, or a
        // pavement along the edge of a viaduct would open its railing.
        const level=(o,x,z)=>Math.abs(o.at(x,z)-y)<LEVEL
        if(across.some(o=>{
          if(![e,f,[x,z]].some(v=>inBox(o.box,...v)))return false
          const m=meet(o.w.line,e,f)
          return m?level(o,...m):[e,f].some(v=>beside(o.w.line,...v)?.d<BODY&&level(o,...v)&&Math.abs(terrain(t,...v)-y)<LEVEL)
        }))p.cut='path'
      }
      if(!p.cut&&[0,.25,.5,.75,1].some(f=>passage(a.x+a.nx*s*p.e+(b.x+b.nx*s*q.e-a.x-a.nx*s*p.e)*f,a.z+a.nz*s*p.e+(b.z+b.nz*s*q.e-a.z-a.nz*s*p.e)*f)))p.cut='path' // B2387
      q.past=p.cut // the same of the piece before
    }
  }
  for(const p of out)if(p)for(const q of p.sides){
    if(late())yield
    // The slab follows the road out to its own edge (knee) and slopes to the other deck only in the wedge.
    q.knee=q.e;q.ky=q.open===1?r.at(p.x+p.nx*q.side*q.e,p.z+p.nz*q.side*q.e):0
    if(q.open===1)q.e+=q.gap/2+.1
    q.x=p.x+p.nx*q.side*q.e;q.z=p.z+p.nz*q.side*q.e
    // The edge lies at the road's height there: where two decks meet the one they share, or the lower road's: no slab stands out of its asphalt.
    q.y=q.open||r.g&&!r.foot?r.at(q.x,q.z):p.y
    if(q.open)for(const o of near(q.x,q.z))if(!mine.has(o.w)&&beside(o.w.line,q.x,q.z).d<o.w.width/2+.15){const h=o.at(q.x,q.z);if(h<q.y&&h>p.y-LEVEL)q.y=h}
    if(q.open!==1)q.ky=q.y
  }
  const had=r.known.get(piece);if(had)return had // somebody could not wait
  out.along=list.map(p=>p.s)
  r.known.set(piece,out)
  return out
}
// Whether a railing stands along the piece between two stations on side k: not on another carriageway, and from the
// point of a filled wedge on. model: the city model has it there (citymodel.js), whatever path of the map goes over it.
export const railed=(a,b,k,model=false)=>(!a.sides[k].cut||model&&a.sides[k].cut==='path')&&a.sides[k].open+b.sides[k].open<2

// The measured deck g of a tile, planned once: its stations and the pieces between them that this tile draws (piers.js
// deckSteps(): wall, slab, pier), each with its two stations a and b; roads: what passes under it.
export function* deckPlan(t,g){
  const r=ribbonOf(t,g)
  if(!r)return {r:null,at:[],pieces:[],roads:[]} // B1927: a deck of a tile without its ground (drawnDecks())
  if(r.plan)return r.plan
  const at=yield* stationing(t,r,PIECE),here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const wide=i=>{const a=at[i],b=at[i+1];return a&&b?2*Math.max(...a.sides.map(q=>q.e),...b.sides.map(q=>q.e))-.6:0}
  const all=yield* deckSteps(t,g,(x,z)=>terrain(t,x,z),here,{wide})
  const pieces=all.filter(p=>at[p.i]&&at[p.i+1]);for(const p of pieces){p.a0=at[p.i];p.b0=at[p.i+1]}
  return r.plan={r,at,pieces,roads:all.roads}
}
// Whether x,z lies on deck g as it is drawn, its pavements and the filled wedge to the next deck included.
export function onDeck(t,g,x,z){
  const r=ribbonOf(t,g),q=r&&inBox(r.box,x,z)&&beside(r.line,x,z)
  if(!q||q.d>Math.abs(q.o)+.3)return false
  const at=stations(t,r,PIECE),k=q.o>=0?0:1
  let i=0,j=at.length-1;while(j-i>1){const m=(i+j)>>1;if(at.along[m]<=q.s)i=m;else j=m}
  const a=at[i],b=at[j]
  if(!a||!b)return false
  const f=Math.min(1,Math.max(0,(q.s-a.s)/((b.s-a.s)||1)))
  return Math.abs(q.o)<=a.sides[k].e+(b.sides[k].e-a.sides[k].e)*f
}
