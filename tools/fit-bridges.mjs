// B1534: pair the two outside BIM rails. Slabs and rails can be skewed at either
// end, so use the axes within each rail, then the mean of their two midpoints.
import {source} from './bridge-source.mjs'
import {bridges,prepare} from '../public/grades.js'
import {datum} from '../public/streets.js'
import {data,useElevationCache} from '../server/geo.mjs'
import {abutmentShift} from '../public/piers.js'
import {joinStreets} from '../public/tile-prep-rules.js'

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
  {id:26,rails:[[60],[61]],surface:9,beams:[43]},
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
  const sides=pair.map(points=>{
    const p=points.map(local)
    return {p,s:coord(p,0),h:coord(p,1),u:coord(p,2)}
  }).sort((a,b)=>a.u.mid-b.u.mid)
  const s=mean(sides.map(p=>p.s.mid)),u=mean(sides.map(p=>p.u.mid))
  const x=origin[0]+s*dx-u*dz,z=origin[1]+s*dz+u*dx
  const bed=features.get(surface).map(local),near=bed.filter(p=>Math.abs(p[0]-s)<5)
  const h=coord(near.length?near:bed,1).hi
  return {x,z,dx,dz,h,sides,length:mean(sides.map(p=>p.s.size)),width:sides[1].u.mid-sides[0].u.mid,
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

export async function fittings(add){
  useElevationCache(process.env.ELEVATION_DB||'elevation.sqlite')
  let last,raw
  for(const entry of railways){
    const {id}=entry
    if(id!==last){raw=await source(id);last=id}
    const q=survey(raw,entry),t=await tile(tileAt(q.x,q.z))
    for(const b of bridges(t.grades)){
      const e=error(q,[b.from,b.to],()=>b.y+datum)
      if(e.d>5||e.angle>4||Math.abs(e.dh)>1)continue
      const key=tileAt((b.from[0]+b.to[0])/2,(b.from[1]+b.to[1])/2)
      report(id,key,q,e)
      const part=add(key)
      part.span=railFit(q,b,await tile(key),entry,part,e.sign)
    }
  }
}
