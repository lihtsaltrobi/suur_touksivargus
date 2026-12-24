// B1534: pair the two outside BIM rails. Slabs and rails can be skewed at either
// end, so use the axes within each rail, then the mean of their two midpoints.
import {source} from './bridge-source.mjs'
import {bridges,prepare} from '../public/grades.js'
import {datum,terrain,overWater} from '../public/streets.js'
import {ribbons,stations,railed,deckPlan} from '../public/deck-ribbon.js'
import {finish} from '../public/build-steps.js'
import {PIECE,abutmentShift} from '../public/piers.js'
import {data,useElevationCache} from '../server/geo.mjs'
import {joinStreets} from '../public/tile-prep-rules.js'
import {support} from '../public/bridge-support.js'

const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const mean=list=>list.reduce((a,b)=>a+b)/list.length
const bounds=values=>{
  let lo=Infinity,hi=-Infinity
  for(const x of values){lo=Math.min(lo,x);hi=Math.max(hi,x)}
  return {lo,hi,mid:(lo+hi)/2,size:hi-lo}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const coord=(points,k)=>bounds(points.map(p=>p[k]))
const round=x=>+x.toFixed(2)
const tileAt=(x,z)=>[Math.round(x/300),Math.round(z/300)].join()

// B1534: the only per-layer input is the selection of BIM members and paint.
// The reference surface is measured but never put into the mesh.
const railways=[
  {id:26,rails:[[60],[61]],surface:9,beams:[43],piers:[[97,98]]},
  {id:25,rails:[[25,29,30],[26,27,28]],surface:10,beams:range(72,86)},
  {id:33,rails:[[27],[28]],surface:15,beams:[18,23]},
  {id:29,rails:[[114],[115]],surface:62},
  {id:34,rails:[[80],[81]],surface:49,beams:[56,57]},
  {id:34,rails:[[78],[79]],surface:44}
]

export function survey({origin,features},{rails,surface}){
  const pair=rails.map(group=>group.flatMap(id=>features.get(id)))
  let xx=0,xz=0,zz=0
  for(const points of pair){
    const u=mean(points.map(p=>p[0])),v=mean(points.map(p=>p[2]))
    for(const [x,,z] of points){xx+=(x-u)**2;xz+=(x-u)*(z-v);zz+=(z-v)**2}
  }
  // B1534: principal axis of the pooled within-side covariance.
  const a=Math.hypot(xx-zz,2*xz),dx=Math.sqrt((1+(xx-zz)/a)/2),dz=Math.sign(xz||1)*Math.sqrt((1-(xx-zz)/a)/2)
  const local=([x,h,z])=>[x*dx+z*dz,h,z*dx-x*dz]
  const sides=pair.map((points,i)=>{
    const p=points.map(local)
    return {p,ids:rails[i],s:coord(p,0),h:coord(p,1),u:coord(p,2)}
  }).sort((a,b)=>a.u.mid-b.u.mid)
  const s=mean(sides.map(p=>p.s.mid)),u=mean(sides.map(p=>p.u.mid))
  const x=origin[0]+s*dx-u*dz,z=origin[1]+s*dz+u*dx
  const bed=features.get(surface).map(local),near=bed.filter(p=>Math.abs(p[0]-s)<5)
  const h=coord(near.length?near:bed,1).hi
  return {x,z,dx,dz,h,s,u,sides,length:mean(sides.map(p=>p.s.size)),width:sides[1].u.mid-sides[0].u.mid,
    points:ids=>ids.flatMap(id=>features.get(id).map(local))}
}

// B1534: compare the survey to the closest segment of each candidate. d is in
// plan, angle ignores direction of travel, dh is positive above the game.
export function error(q,line,height){
  let best={d:Infinity},along=0
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],l=Math.hypot(u-x,v-z)
    if(!l)continue
    const dx=(u-x)/l,dz=(v-z)/l,s=clamp((q.x-x)*dx+(q.z-z)*dz,0,l)
    const X=x+s*dx,Z=z+s*dz,d=Math.hypot(q.x-X,q.z-Z),dot=dx*q.dx+dz*q.dz
    if(d<best.d)best={d,angle:Math.acos(Math.min(1,Math.abs(dot)))*180/Math.PI,dh:q.h-height(X,Z),sign:Math.sign(dot),s:along+s}
    along+=l
  }
  return {...best,length:along}
}

const tiles=new Map()
async function tile(key){
  if(!tiles.has(key)){
    const [i,j]=key.split(',').map(Number),x=i*300,z=j*300
    const grid=await data('terrain',i,j)
    if(!grid)throw Error('missing terrain '+key)
    const t=await data('tile',i,j)
    const joined=joinStreets([...t.ways,...t.reach||[]],t.ways.length,[],[x,z])
    tiles.set(key,{...t,...joined,x,z,grid,grades:prepare(t.grades,datum)})
  }
  return tiles.get(key)
}

function faces(part,points,convert,paint){
  for(let i=0;i<points.length;i+=3){
    const face=points.slice(i,i+3).map(p=>[0,...convert(...p),paint])
    part.add(face)
  }
}

// B1534: the edge moulding joins post feet to the game slab. All the exposed
// concrete is outside the track bed. Keep the original depth under trains.
function railFit(q,b,t,entry,part,sign){
  const [a,c]=[b.from,b.to],shift=abutmentShift(t,b)
  const L=Math.hypot(c[0]-a[0],c[1]-a[1])+shift[0]+shift[1],W=b.width
  for(const [k,{p,s,h,u}] of q.sides.entries()){
    const side=sign*(k?1:-1)
    faces(part,p,(x,y,z)=>[sign*(x-s.mid)*L/s.size,(y-h.hi)*1.25/h.size+1.2,
      side*(W/2-.07)+sign*(z-u.mid)*Math.min(1,.32/u.size)],0x365966)
    const cross=[[-.28,-.38],[-.28,.09],[.15,.09],[.15,-.23],[.04,-.38]]
    for(let i=1;i<cross.length;i++){
      const v=(j,end)=>[0,L*end/2,cross[j][1],side*(W/2+cross[j][0]),0xbcb7a9]
      part.add([v(i-1,-1),v(i,1),v(i,-1)])
      part.add([v(i-1,-1),v(i-1,1),v(i,1)])
    }
  }
  if(entry.beams){
    const p=q.points(entry.beams),s=coord(p,0),h=coord(p,1),u=coord(p,2)
    faces(part,p,(x,y,z)=>[sign*(x-s.mid)*L/s.size,-.28-(h.hi-y)*1.12/h.size,
      sign*(z-u.mid)*(W-.45)/u.size],0x777d7c)
  }
  return [...a,...c,W,'rail',...shift,!!entry.beams]
}

function report(id,key,q,e){
  console.log(id,key,'at',round(q.x),round(q.z),'H',round(q.h),'length',round(q.length),'width',round(q.width),
    'offset',round(e.d),'angle',round(e.angle),'dh',round(e.dh))
}

// B1534: use the surveyed plan of each vertical support. The lower and upper
// bearing heights are determined by the live ground and deck, respectively.
function pier(add,t,q,id,points,under){
  const s=coord(points,0),h=coord(points,1),u=coord(points,2)
  const x=q.x+q.dx*(s.mid-q.s)-q.dz*(u.mid-q.u),z=q.z+q.dz*(s.mid-q.s)+q.dx*(u.mid-q.u)
  const span=[round(x),round(z),round(x+q.dx*s.size/2),round(z+q.dz*s.size/2),round(u.size),'pier',id]
  if(tileAt(x,z)!==tileAt(t.x,t.z)||!support(t,span,under))return false
  const part=add(tileAt(x,z))
  part.span=span
  faces(part,points,(s0,y,u0)=>[s0-s.mid,5*(y-h.lo)/h.size,u0-u.mid],0xaaa79c)
  return true
}

export async function fittings(add){
  useElevationCache(process.env.ELEVATION_DB||'elevation.sqlite')
  let last,raw
  for(const entry of railways){
    const {id}=entry
    if(id!==last){
      const keep=new Set(railways.filter(r=>r.id===id).flatMap(r=>[...r.rails.flat(),r.surface,...r.beams||[],...r.piers?.flat()||[]]))
      raw=await source(id,0,keep);last=id
    }
    const q=survey(raw,entry),t=await tile(tileAt(q.x,q.z))
    let found=false
    for(const b of bridges(t.grades)){
      const e=error(q,[b.from,b.to],()=>b.y+datum)
      if(e.d>5||e.angle>4||Math.abs(e.dh)>1)continue
      const key=tileAt((b.from[0]+b.to[0])/2,(b.from[1]+b.to[1])/2)
      report(id,key,q,e)
      const part=add(key)
      part.span=railFit(q,b,await tile(key),entry,part,e.sign)
      for(const ids of entry.piers||[])pier(add,t,q,b.id,q.points(ids),new Map())
      found=true
    }
    if(!found)throw Error('missing railway deck '+id)
  }
  raw=null
  await roads(add)
}

// B1534: outside rail runs, surface sample and visible longitudinal or transverse beams.
const blue=0x286e88,steel=0x405964,green=0x366b65
const roadModels=[
  {id:4,rails:[[119,121],[126,127]],surface:17,beams:range(300,431),paint:steel,piers:range(168,278)},
  {id:32,rails:[[35,38,40],[36,37,39]],surface:5,paint:blue},
  {id:14,rails:[[72,116],[73]],bases:[[111,113],[112]],surface:16,beams:range(168,181),paint:blue},
  {id:39,rails:[[65],[77]],surface:20,beams:range(102,125),paint:steel,towers:[1,2,3,4],stays:range(187,194),edges:range(96,101)},
  {id:22,rails:[[30],[31]],surface:7,beams:[...range(87,105),121],paint:green},
  {id:36,rails:[[225],[226]],surface:199,beams:range(400,409),paint:steel},
  {id:5,rails:[[90],[91]],surface:5,beams:range(331,358),paint:blue},
  {id:5,rails:[[74],[77,78]],bases:[[73],[75]],surface:2,beams:range(325,330),paint:blue},
  {id:6,rails:[[42],[40]],bases:[[36],[37]],surface:1,beams:[96,...range(99,105),114],paint:steel},
  {id:10,rails:[[21],[22]],bases:[[30],[15]],surface:5,beams:range(60,74),paint:blue},
  {id:11,rails:[[17,18],[19]],surface:6,beams:range(28,32),paint:green},
  {id:12,rails:[[70],[71]],surface:15,paint:blue},
  {id:13,rails:[[25],[23]],bases:[[13],[14]],surface:4,beams:range(90,103),paint:steel},
  {id:19,rails:[[33],[34]],bases:[[32],[31]],surface:2,beams:range(101,112),paint:blue,half:1},
  {id:19,rails:[[33],[34]],bases:[[32],[31]],surface:2,beams:range(113,124),paint:blue,half:-1},
  {id:21,rails:[[33],[34]],surface:15,beams:range(69,86),paint:blue},
  {id:24,rails:[[31],[32]],surface:2,beams:range(73,109),paint:0x274445},
  {id:29,rails:[[92],[93]],surface:15,paint:blue},
  {id:29,rails:[[99,100],[109]],surface:29,paint:steel,half:-1},
  {id:29,rails:[[99,100],[109]],surface:29,paint:steel,half:1},
  {id:40,rails:[[58],[59]],surface:43,paint:steel,half:-1},
  {id:40,rails:[[58],[59]],surface:43,paint:steel,half:1},
  {id:8,rails:[[17],[21]],bases:[[15],[16]],surface:6,beams:[84,85,86,...range(92,104)],paint:blue},
  {id:15,rails:[[55],[56]],surface:13,beams:[...range(115,121),...range(129,135)],paint:steel,half:1},
  {id:15,rails:[[55],[56]],surface:13,beams:[...range(122,128),...range(136,142)],paint:steel,half:-1},
  {id:9,rails:[[37],[38]],surface:3,beams:range(181,188),paint:blue},
  {id:9,rails:[[40],[41]],surface:8,beams:range(199,206),paint:blue},
  {id:16,rails:[[42,52],[53,54]],surface:14,beams:[73,...range(75,113),...range(115,131)],paint:green},
  {id:20,rails:[[31],[32]],surface:16,beams:[322,323],paint:steel}
]

// B1534: clip in station space before bending. Both ends of a skewed rail go
// to the same cuts as the slab. Long triangles cannot shortcut a bend or a crest.
function cut(poly,s,sign){
  const out=[]
  let a=poly.at(-1)
  for(const b of poly){
    const from=(a[0]-s)*sign>=0,to=(b[0]-s)*sign>=0
    if(from!==to){
      const f=(s-a[0])/(b[0]-a[0])
      out.push([s,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f])
    }
    if(to)out.push(b)
    a=b
  }
  return out
}

// B1534: on long curving interchanges use the crown around the crossing.
// Clip whole triangles to two planes perpendicular to the local chord.
// The rest of the approach keeps the normal parapets and exits.
function crossing(raw,entry){
  const q=survey(raw,entry)
  if(q.length<300||!entry.half)return q
  const {dx,dz}=q,features=new Map()
  for(const [id,p] of raw.features){
    const points=[]
    for(let i=0;i<p.length;i+=3){
      const tri=p.slice(i,i+3).map(([x,y,z])=>[x*dx+z*dz,y,z*dx-x*dz])
      const left=cut(tri,-60,1)
      if(!left.length)continue
      const poly=cut(left,60,-1).map(([s,y,u])=>[dx*s-dz*u,y,dz*s+dx*u])
      for(let j=2;j<poly.length;j++)points.push(poly[0],poly[j-1],poly[j])
    }
    features.set(id,points)
  }
  return survey({...raw,features},entry)
}

// B1534: remove the bend already present in a curved rail before laying it
// along the game's curve. Preserve the thickness of the individual bars.
function bend({p,s,u}){
  if(u.size<2)return ()=>u.mid
  const bins=new Map()
  for(const [x,,z] of p){
    const i=Math.round((x-s.lo)/2)
    if(!bins.has(i))bins.set(i,[0,0,0])
    const b=bins.get(i)
    b[0]+=x;b[1]+=z;b[2]++
  }
  const arr=[...bins.values()].map(([x,z,n])=>[x/n,z/n]).sort((a,b)=>a[0]-b[0])
  return interpolate(arr)
}

function lay(p,convert,paint,sections,mask){
  for(let j=0;j<p.length;j+=3){
    const tri=p.slice(j,j+3).map(v=>convert(...v))
    const {lo,hi}=coord(tri,0)
    for(const {a,b,bits,part,centre} of sections){
      if(!(bits&mask)||lo>b||hi<a||lo===b&&lo===hi)continue
      const poly=cut(cut(tri,a,1),b,-1).map(([s,y,u])=>[0,s-centre,y,u,paint])
      for(let k=2;k<poly.length;k++)part.add([poly[0],poly[k-1],poly[k]])
    }
  }
}

// B1534: the upper envelope of the handrail gives its profile even when the
// slab has a crown, a crossfall, or too few vertices. Interpolate sparse runs.
function profile({s,p}){
  const bins=new Map()
  for(const [x,h] of p){
    const i=Math.round((x-s.lo)/2)
    if(!bins.has(i)||bins.get(i)[1]<h)bins.set(i,[x,h])
  }
  // B1534: bins containing just a post must not bend a long bar down.
  const arr=[]
  for(const p of [...bins.values()].sort((a,b)=>a[0]-b[0])){
    while(arr.length>=2){
      const [x,y]=arr.at(-2),[u,v]=arr.at(-1)
      if((v-y)*(p[0]-u)>(p[1]-v)*(u-x))break
      arr.pop()
    }
    arr.push(p)
  }
  return interpolate(arr)
}

function interpolate(arr){
  return x=>{
    let i=1
    while(i<arr.length-1&&arr[i][0]<x)i++
    const [a,y]=arr[i-1],[b,z]=arr[i]
    return y+(z-y)*clamp((x-a)/(b-a),0,1)
  }
}

function roadFit(q,entry,sections,sign,width,style){
  const start=sections[0].a,end=sections.at(-1).b,L=end-start,mid=(start+end)/2
  const top=q.sides.map(profile)
  for(const [k,{p,s,u,ids}] of q.sides.entries()){
    const side=sign*(k?-1:1),mask=side>0?1:2
    const base=entry.bases?.[entry.rails.indexOf(ids)],offset=bend({p,s,u})
    if(base){
      const wall=q.points(base),a=coord(wall,0),b=coord(wall,2),h=coord(wall,1)
      lay(wall,(x,y,z)=>[mid+sign*(x-a.mid)*L/a.size,-.16+1.01*(y-h.lo)/h.size,
        side*(width/2-.1)-sign*(z-b.mid)*.26/b.size],0x99978f,sections,mask)
    }
    // B1534: measure typical post depth away from the much longer end anchors.
    const feet=new Map()
    for(const [x,h] of p){
      const i=Math.floor((x-s.lo)/3)
      feet.set(i,Math.max(feet.get(i)||0,top[k](x)-h))
    }
    const depth=[...feet.values()].sort((a,b)=>a-b)[Math.floor(feet.size*.6)]
    const scale=(base?.54:1.2)/Math.max(.15,depth)
    // B1534: weld fine facets of densely tessellated bars on a 3.5 cm grid
    // before clipping. Station cuts and the mounting kerb keep full precision.
    const snap=p.length>45000?v=>Math.round(v/.035)*.035:v=>v
    lay(p,(x,y,z)=>[mid+sign*snap((x-s.mid)*L/s.size),Math.max(-.06,1.15-snap((top[k](x)-y)*scale)),
      side*(width/2-.1)-sign*snap(clamp((z-offset(x))*(u.size<2?Math.min(1,.24/u.size):1),-.12,.12))],entry.paint,sections,mask)
    // B1534: narrow mounting kerb, just inside the 30 cm rim. Stop at every exit.
    for(const {a,b,bits,part,centre} of sections)if(bits&mask){
      const v=(x,o,y)=>[0,x-centre,y,side*(width/2+o),0xb4afa2]
      const rise=base&&u.size>.8?.24:.14
      const cross=[[-.26,-.17],[-.26,rise],[.04,rise],[.04,-.17]]
      for(let i=1;i<cross.length;i++){
        const A=v(a,...cross[i-1]),B=v(b,...cross[i-1]),C=v(a,...cross[i]),D=v(b,...cross[i])
        part.add([A,B,C]);part.add([B,C,D])
      }
    }
  }
  // B1534: group consecutive cuts within a tile for the straight members.
  const runs=[]
  for(const sec of sections)if(sec.bits&4){
    const last=runs.at(-1)
    if(last&&last.part===sec.part&&last.b===sec.a&&last.bits===sec.bits&&sec.b-last.a<21)last.b=sec.b
    else runs.push({...sec})
  }
  if(entry.towers){
    // B1534: keep the pylons and stays together, on the outside of the rim.
    // The part below the deck is handled by the game's lane-aware piers.
    for(const id of [...entry.towers,...entry.stays,...entry.edges]){
      const p=q.points([id]),k=coord(p,2).mid>mean(q.sides.map(o=>o.u.mid))?1:0
      const {s}=q.sides[k],side=sign*(k?-1:1),u=coord(p,2)
      const tower=entry.towers.includes(id),edge=entry.edges.includes(id)
      const base=coord(p.map(([x,y])=>[y-top[k](x)]),0).lo
      lay(p,(x,y,z)=>[mid+sign*(x-s.mid)*L/s.size,
        edge?clamp(y-top[k](x)+1.38,-.17,.08):tower?Math.max(-.17,y-top[k](x)+1.08):y-top[k](x)-base-.05,
        side*(width/2+.24)-sign*(z-u.mid)*.76],tower?0xd4cbb9:edge?0x918d80:0x435969,runs,side>0?1:2)
    }
  }
  if(!entry.beams)return
  const p=q.points(entry.beams),s=coord(p,0),u=coord(p,2)
  // B1534: on a lettered box girder the transverse ribs sit just below
  // its floor. Leave the sides, legs and lettering intact.
  const roof=style?style.deep+.04:.25,depth=style?.21:1
  // B1534: seat each member separately. A crossfall on the source deck
  // must not leave the low side's girders suspended below a flat slab.
  const members=entry.beams.map(id=>{
    const p=q.points([id]).map(([x,y,z])=>[x,y-(top[0](x)+top[1](x))/2,z])
    return {p,h:coord(p,1)}
  })
  const deepest=Math.max(...members.map(o=>o.h.size))
  for(const {p,h} of members)
    lay(p,(x,y,z)=>[mid+sign*(x-s.mid)*L/s.size,-roof-depth*(h.hi-y)/deepest,
      -sign*(z-u.mid)*width*.9/u.size],style?0x67462c:0x667277,runs,4)
}

const widthOf=r=>(r.g||r.way).width
async function roads(add){
  for(const entry of roadModels){
    const keep=new Set([...entry.rails.flat(),...entry.bases?.flat()||[],entry.surface,...entry.beams||[],...entry.piers||[],
      ...entry.towers||[],...entry.stays||[],...entry.edges||[]])
    const q=crossing(await source(entry.id,0,keep),entry)
    // B1534: one BIM slab can correspond to two separate one-way decks.
    if(entry.half){
      q.x-=q.dz*q.width*entry.half/4
      q.z+=q.dx*q.width*entry.half/4
    }
    const t=await tile(tileAt(q.x,q.z))
    const choices=ribbons(t).filter(r=>!r.g?.ramp&&!r.g?.foot&&(!r.way||t.ways.includes(r.way)))
      .map(r=>({r,e:error(q,r.line,(x,z)=>r.at(x,z)+datum)}))
      .filter(({e})=>e.angle<4&&e.d<4&&Math.abs(e.dh)<4.1)
      .sort((a,b)=>a.e.d-b.e.d)
    if(!choices.length)throw Error('missing road '+entry.id)
    const {r,e}=choices[0],width=widthOf(r)
    report(entry.id,r.g?.id||'way',q,e)
    const step=r.way&&overWater(t,r.way).lift?1.5:PIECE
    const {line}=r,[x,z]=line[0],[u,v]=line.at(-1)
    const cuts=stations(t,r,step).along
    const sections=[],groups=new Map(),wanted=[]
    for(let i=0;i<cuts.length-1;i++){
      const s=(cuts[i]+cuts[i+1])/2
      if(Math.abs(s-e.s)>q.length/2+2)continue
      const key=owner(line,s)
      wanted.push({i,key})
      if(!groups.has(key)){
        const tt=await tile(key)
        const rr=ribbons(tt).find(o=>o.g?.id===r.g?.id&&widthOf(o)===width&&o.line[0][0]===x&&o.line[0][1]===z)
        if(!rr)throw Error('missing continuation '+key)
        const at=stations(tt,rr,step)
        const pieces=rr.g?finish(deckPlan(tt,rr.g)).pieces:null
        groups.set(key,{tt,at,pieces,list:[]})
      }
    }
    // B1534: deckSteps owns a measured piece by its sampled midpoint. At a
    // seam rounding can put that point across the boundary from the ribbon cut.
    for(const {i,key} of wanted){
      const {at,pieces,list,tt}=r.g?[...groups.values()].find(o=>o.pieces.some(p=>p.i===i))||groups.get(key):groups.get(key)
      const a=at[i],b=at[i+1]
      const piece=pieces?.find(p=>p.i===i)
      if(!a||!b||pieces&&(!piece||piece.gap<=.4))continue
      const gap=(a.y+b.y)/2-terrain(tt,(a.x+b.x)/2,(a.z+b.z)/2)
      if(!pieces&&gap<.15)continue
      const beam=entry.beams&&!piece?.wall&&(r.g?.style?gap>r.g.style.deep+4.9:gap>1&&(!piece||piece.slab>=1.2))
      const outside=entry.half?entry.half===e.sign?2:1:3
      const bits=(+railed(a,b,0)+2*railed(a,b,1)&outside)+(beam?4:0)
      if(bits){const sec={a:a.s,b:b.s,i,bits};list.push(sec);sections.push(sec)}
    }
    if(!sections.length)throw Error('no exposed span '+entry.id)
    for(const [key,{list,tt}] of groups)if(list.length){
      const first=list[0].i,last=list.at(-1).i,centre=(cuts[first]+cuts[last+1])/2,part=add(key)
      const flags=Array(last-first+1).fill(0)
      for(const sec of list){sec.centre=centre;sec.part=part;flags[sec.i-first]=sec.bits}
      if(entry.piers){
        const under=new Map()
        for(const id of entry.piers){
          const p=q.points([id]),s=coord(p,0)
          if(coord(p,1).size<3)continue
          const where=e.s+e.sign*(s.mid-q.s)
          if(!list.some(o=>o.a<=where&&where<=o.b&&o.bits&4))continue
          if(pier(add,tt,q,r.g.id,p,under))
            for(const o of list)if(Math.abs((o.a+o.b)/2-where)<16)flags[o.i-first]|=8
        }
      }
      part.span=[x,z,u,v,width,r.g?.id||'way',first,flags.map(b=>b.toString(16)).join(''),step]
    }
    roadFit(q,entry,sections,e.sign,width,r.g?.style)
  }
}

function owner(line,s){
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],l=Math.hypot(u-x,v-z)
    if(s<=l)return tileAt(x+(u-x)*s/l,z+(v-z)*s/l)
    s-=l
  }
  return tileAt(...line.at(-1))
}
