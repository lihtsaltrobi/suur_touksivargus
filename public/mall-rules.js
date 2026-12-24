// B1409: shopping centres one walks through floor by floor. A centre is a data file (viru-mall-data.js) drawn in the
// game's own terms; here are the pure rules that lay it out and check it: which floor is under a point, what stands in
// the way on each floor, the shop units along the walls, stairs, escalators, the lift and the doors to the street.
//
// Metres in the room's own frame: x east, z south, y up, the lowest floor at y=0 and h metres from floor to floor.
// A level: ring, the outline of its walkable floor as [x, z, spec] (spec: what lines the wall from this corner to the
// next one), blocks (the same for what stands in the middle of it), voids [x0, z0, x1, z1] one looks down through, and
// things (seats, plants, signs). A spec is a list 'kind/metres,kind,…'; units without metres share what is left:
//   a kind of shop      a shallow lit front with goods behind glass
//   eat                 a food counter, open to the hall
//   room:kind:half:back a shop one walks into, its size as in shop-room-rules.js
//   door:id             a door to the street (doors)
//   wall, glass, wc, bus, park  no shop: a plain wall, a window, the door of the toilets, the bus terminal, the car park
import {headingOf} from './facing.js'
import {frame} from './venues.js'
import {solid,inside} from './shapes.js'
import {layout,inner,front} from './shop-room-rules.js'
import {shopWords,mallWords} from './parody-names.js'
import {half} from './mall-lift-rules.js'

export const DEPTH=3,WALL=.3,TALL=4.6 // of a shallow unit, of the walls, and from the floor to the ceiling
export const RAIL=1.7,HOP=1.25 // a railing's height for the feet (its glass is lower) and the most one may be over a floor
export const plain=['wall','glass','wc','bus','park']
const near=(a,b,c)=>Math.max(b,Math.min(c,a))

// The number of a level from its row in the data, and the height of its floor.
export const yOf=(m,n)=>(n-m.levels[0].n)*m.h
export const levelOf=(m,n)=>m.levels.find(l=>l.n===n)
// The floor a body at height y belongs to; half way up a stair it is the next one's.
export const numberAt=(m,y)=>m.levels[near(Math.floor((y+m.h/2)/m.h),0,m.levels.length-1)].n
export const within=(ring,x,z)=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const u=ring[j][0],v=ring[j][1],a=ring[i][0],c=ring[i][1]
    if((v>z)!==(c>z)&&x<(a-u)*(z-v)/(c-v)+u)hit=!hit
  }
  return hit
}
const area=ring=>ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2
// The corners in the order that has the walkable floor on the side of (-dz, dx) of every wall.
function ordered(ring,block){
  if(area(ring)>0!==block)return ring
  const n=ring.length
  return ring.map((_,i)=>{const p=ring[(n-i)%n],s=ring[(2*n-i-1)%n][2]||'wall';return [p[0],p[1],s.split(',').reverse().join(',')]})
}
function parts(spec,long){
  const list=(spec||'wall').split(',').map(s=>{const [kind,w]=s.trim().split('/');return {kind,w:w?+w:0}})
  const taken=list.reduce((s,q)=>s+q.w,0),free=list.filter(q=>!q.w).length
  const k=free?1:long/taken
  for(const q of list)q.w=q.w?q.w*k:(long-taken)/free
  return list
}
// Every stretch of wall of a level: {kind, w, x, z (the middle of its front), a (its front looks along +z of a group turned
// by a), nx, nz, t0, t1 (what its neighbours round a corner take off its back at either end), key}. A room has shop, size
// and f, its frame as interiors.js has it; a door has id.
export function units(m,level){
  const out=[]
  const go=(line,block,r)=>{
    const ring=ordered(line,block),n=ring.length
    const dir=i=>{const p=ring[(i+n)%n],q=ring[(i+n+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[0]-p[0])/l,(q[1]-p[1])/l,l]}
    for(let i=0;i<n;i++){
      const [dx,dz,long]=dir(i),nx=-dz,nz=dx
      // Where the wall turns away from the floor the units on both sides share the corner behind it.
      const trim=(ax,az,bx,bz)=>{const c=near(ax*bx+az*bz,-1,1);return -az*bx+ax*bz<-1e-6?DEPTH*Math.tan(Math.acos(c)/2):0}
      const [px,pz]=dir(i-1),[qx,qz]=dir(i+1),t0=trim(px,pz,dx,dz),t1=trim(dx,dz,qx,qz)
      let s=0
      parts(ring[i][2],long).forEach((q,k)=>{
        const mid=s+q.w/2,u={kind:q.kind,w:q.w,x:ring[i][0]+dx*mid,z:ring[i][1]+dz*mid,a:Math.atan2(nx,nz),nx,nz,
          t0:Math.max(0,t0-s),t1:Math.max(0,t1-(long-s-q.w)),key:level.n+':'+r+':'+i+':'+k}
        if(q.kind.startsWith('room:')){
          const [,shop,half,back]=q.kind.split(':')
          Object.assign(u,{kind:'room',shop,size:{half:+half,back:+back}})
          u.f=frame(u.x-nx*(front+.42),u.z-nz*(front+.42),u.a)
        }else if(q.kind.startsWith('door:'))Object.assign(u,{kind:'door',id:q.kind.slice(5)})
        out.push(u);s+=q.w
      })
    }
  }
  go(level.ring,false,0);(level.blocks||[]).forEach((b,i)=>go(b,true,i+1))
  return out
}
// The made-up names of the shops of a whole centre, none twice: a homely word and a word of the kind.
export function named(m,all){
  const used=new Set(),stems=shopWords.stems;let k=m.seed||7
  for(const u of all.flat()){
    const kind=u.shop||u.kind
    if(u.kind==='door'||plain.includes(u.kind))continue
    const nouns=mallWords[kind]||shopWords.nouns[kind];if(!nouns)throw Error('no names for '+kind)
    do{k=(k*31+17)%99991;u.name=stems[k%stems.length]+' '+nouns[(k>>4)%nouns.length]}while(used.has(u.name))
    used.add(u.name)
  }
}
// A stair or an escalator {kind, from, to, foot [x, z], top [x, z], w, way (1 up, -1 down, 0 stairs)}: how far along (0 at
// the foot, 1 at the top) and how far across a point is.
export function along(k,x,z){
  const dx=k.top[0]-k.foot[0],dz=k.top[1]-k.foot[1],l=Math.hypot(dx,dz),u=x-k.foot[0],v=z-k.foot[1]
  return {s:(u*dx+v*dz)/l/l,t:(v*dx-u*dz)/l,l}
}
// Its height over the lower floor at share s: level for a step at either end.
export const rise=(m,s)=>m.h*near((s*1.12-.06),0,1)
export const linkAt=(m,x,z,y)=>{
  for(let i=0;i<m.links.length;i++){
    const k=m.links[i],y0=yOf(m,k.from)
    if(y<y0-.6||y>y0+m.h+2)continue
    const dx=k.top[0]-k.foot[0],dz=k.top[1]-k.foot[1],l=Math.hypot(dx,dz),u=x-k.foot[0],v=z-k.foot[1]
    const s=(u*dx+v*dz)/l,t=(v*dx-u*dz)/l
    if(s>=0&&s<=l&&Math.abs(t)<=k.w/2)return k
  }
  return null
}
const shaft=(m,x,z,r=0)=>Math.abs(x-m.lift.x)<m.lift.w/2-r&&Math.abs(z-m.lift.z)<m.lift.d/2-r
export const inLift=(m,x,z)=>shaft(m,x,z,.1)
const inVoid=(level,x,z)=>{const v=level.voids;if(v)for(let i=0;i<v.length;i++)if(x>v[i][0]&&x<v[i][2]&&z>v[i][1]&&z<v[i][3])return true;return false}
// In a shop one walks into, its doorway with it.
export function roomAt(level,x,z){
  for(const u of level.rooms||[]){
    const l=u.f.local(x,z),i=u.inner
    if(Math.abs(l.x)<i.X&&l.z>i.zb&&l.z<front||Math.abs(l.x)<.8&&l.z>=front&&l.z<front+.8)return u
  }
  return null
}
export const open=(level,x,z)=>within(level.ring,x,z)&&!(level.blocks||[]).some(b=>within(b,x,z))&&!inVoid(level,x,z)
export const onFloor=(level,x,z)=>open(level,x,z)||!!roomAt(level,x,z)
// The height of the floor under a body at y: a stair it is on, else the highest floor not over its feet that reaches here,
// and where none does (it cannot happen, but nobody may fall for ever) that of its own level.
export function floorAt(m,x,z,y){
  const k=linkAt(m,x,z,y)
  if(k)return yOf(m,k.from)+rise(m,along(k,x,z).s)
  for(let i=m.levels.length-1;i>=0;i--)if(i*m.h<=y+.6&&onFloor(m.levels[i],x,z))return i*m.h
  return near(Math.floor((y+.6)/m.h),0,m.levels.length-1)*m.h
}

// The solids of a level, all of them thin boxes (shapes.js solid): walls and fronts, the shops' walls and furniture,
// railings round the voids with the stairs' openings, the sides of the stairs, the lift and the things.
export function solids(m,level){
  const y=yOf(m,level.n),out=[],put=(x,z,w,d,h,a=0)=>{const b=solid(x,z,w,d,y+h,a);out.push(b);return b}
  for(const u of level.units){
    if(u.kind!=='room'){put(u.x-u.nx*WALL/2,u.z-u.nz*WALL/2,u.w,WALL,TALL,u.a);continue}
    const {f,size:{half,back}}=u,wall=(x,z,w,d,h)=>{const q=f.world(x,z);put(q.x,q.z,w,d,h,f.a)}
    // The front on both sides of the opening, 1.6 m wide, as long as the unit.
    for(const s of [-1,1])wall(s*(.8+u.w/2)/2,front+.26,u.w/2-.8,.4,TALL)
    for(const s of [-1,1])wall(s*(half-.2),(back+front)/2,.4,front-back,TALL)
    wall(0,back+.2,2*half,.4,TALL)
    for(const q of layout(u.shop,u.size).pieces)if(q.t!=='mirror')wall(q.x,q.z,q.w,q.d,Math.max(1.1,q.h))
  }
  const {x,z,w,d}=m.lift
  // The lift: glass on three sides, towards +x an opening between two panes (its doors: mall-lift.js).
  for(const s of [-1,1])put(x+w/2,z+s*(half+d/2)/2,.14,d/2-half,TALL)
  put(x,z-d/2,w,.14,TALL);put(x,z+d/2,w,.14,TALL);put(x-w/2,z,.14,d,TALL)
  for(const v of level.voids||[])for(const e of rails(m,level,v))put((e[0]+e[2])/2,(e[1]+e[3])/2,Math.max(.12,e[2]-e[0]),Math.max(.12,e[3]-e[1]),RAIL)
  for(const k of m.links){
    if(k.from!==level.n&&k.to!==level.n)continue
    const {l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l,a=Math.atan2(dx,dz),y0=yOf(m,k.from)
    for(const s of [-1,1]){
      const c=s*(k.w/2+.09),b=solid(k.foot[0]+dx*l/2-dz*c,k.foot[1]+dz*l/2+dx*c,.14,l,y0+m.h+RAIL,a)
      b.roofAt=(x,z)=>y0+rise(m,near(along(k,x,z).s,0,1))+RAIL
      out.push(b)
    }
    // From below nobody gets under it: its high end is closed.
    if(k.from===level.n)put(k.top[0]-dx*.1,k.top[1]-dz*.1,k.w+.3,.2,2.6,a)
  }
  for(const t of level.things||[])if(t.w)put(t.x,t.z,t.w,t.d,t.h||.8,t.a||0)
  return out
}
// The railing round a void [x0, z0, x1, z1] in pieces [x0, z0, x1, z1], open where a stair or an escalator comes up
// through it, or starts at its edge for the next floor.
export function rails(m,level,v){
  const [x0,z0,x1,z1]=v,out=[]
  const gaps=(at,axis)=>m.links.flatMap(k=>{
    const p=k.to===level.n?k.top:k.from===level.n?k.foot:null
    if(!p||Math.abs(p[axis]-at)>.05)return []
    const o=p[1-axis];return [[o-k.w/2,o+k.w/2]]
  }).sort((a,b)=>a[0]-b[0])
  const side=(from,to,list,make)=>{let s=from;for(const [a,b] of list){if(b<from||a>to)continue;if(a-s>.02)out.push(make(s,a));s=b}if(to-s>.02)out.push(make(s,to))}
  side(x0,x1,gaps(z0,1),(a,b)=>[a,z0,b,z0]);side(x0,x1,gaps(z1,1),(a,b)=>[a,z1,b,z1])
  side(z0,z1,gaps(x0,0),(a,b)=>[x0,a,x0,b]);side(z0,z1,gaps(x1,0),(a,b)=>[x1,a,x1,b])
  return out
}
// The data worked out once: each level with its units, rooms and solids, the doors with their places inside.
export function plan(data){
  const m={...data,levels:data.levels.map(l=>({...l}))}
  const all=m.levels.map(l=>l.units=units(m,l));named(m,all)
  for(const l of m.levels){
    l.rooms=l.units.filter(u=>u.kind==='room')
    for(const u of l.rooms)u.inner=inner(u.size)
    l.solids=solids(m,l)
  }
  m.doors=data.doors.map(d=>{
    const l=m.levels.find(l=>l.units.some(u=>u.id===d.id)),u=l.units.find(u=>u.id===d.id)
    return {...d,level:l.n,w:u.w,x:u.x,z:u.z,nx:u.nx,nz:u.nz,a:u.a,inside:{x:u.x+u.nx*2.4,z:u.z+u.nz*2.4,y:yOf(m,l.n),a:headingOf(u.nx,u.nz)}}
  })
  return m
}
// The door one walks into from inside, on level n.
export function doorAt(m,n,x,z){
  for(let i=0;i<m.doors.length;i++){
    const d=m.doors[i]
    if(d.level!==n)continue
    const u=x-d.x,v=z-d.z
    if(u*d.nx+v*d.nz<.85&&Math.abs(u*d.nz-v*d.nx)<d.w/2-.2)return d
  }
  return null
}
// Where one stands to use something in a shop (a box of layout() in the shop's metres): its middle in the centre's.
export const spotIn=(u,b)=>u.f.world((b.x0+b.x1)/2,(b.z0+b.z1)/2)
// The rows of the sign with a floor's shops: the rooms first, then the fronts, at most n.
export const directory=(level,n=12)=>[...level.units.filter(u=>u.kind==='room'),...level.units.filter(u=>u.name&&u.kind!=='room')].slice(0,n).map(u=>u.name)

// Every spot one can come to on foot from a start {n, x, z}, on a grid of step metres: a Set per level with has(x, z). The
// escalators go one way, the stairs both, the lift to every floor.
export function reach(m,start,{step=.3,r=.32,lift=true,stairs=true}={}){
  const grids=new Map(m.levels.map(l=>{
    const xs=l.ring.map(p=>p[0]),zs=l.ring.map(p=>p[1])
    for(const u of l.rooms)for(const s of [-1,1])for(const b of [u.size.back,front]){const q=u.f.world(s*u.size.half,b);xs.push(q.x);zs.push(q.z)}
    const x0=Math.min(...xs)-1,z0=Math.min(...zs)-1,w=Math.ceil((Math.max(...xs)+1-x0)/step),h=Math.ceil((Math.max(...zs)+1-z0)/step),free=new Uint8Array(w*h)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(onFloor(l,x0+i*step,z0+j*step))free[j*w+i]=1
    for(const b of l.solids){
      const o=Math.hypot(b.w,b.d)/2+r
      for(let j=Math.max(0,Math.floor((b.z-o-z0)/step));j<h&&z0+j*step<=b.z+o;j++)for(let i=Math.max(0,Math.floor((b.x-o-x0)/step));i<w&&x0+i*step<=b.x+o;i++)
        if(free[j*w+i]&&inside(b,x0+i*step,z0+j*step,r))free[j*w+i]=0
    }
    const at=(x,z)=>{const i=Math.round((x-x0)/step),j=Math.round((z-z0)/step);return i<0||j<0||i>=w||j>=h?-1:j*w+i}
    return [l.n,{l,x0,z0,w,h,free,seen:new Uint8Array(w*h),at,has(x,z){const k=at(x,z);return k>=0&&this.seen[k]===1},
      near(x,z,d=.9){for(let u=-d;u<=d;u+=step)for(let v=-d;v<=d;v+=step)if(Math.hypot(u,v)<=d&&this.has(x+u,z+v))return true;return false}}]
  }))
  const queue=[]
  const add=(n,x,z)=>{const g=grids.get(n),k=g.at(x,z);if(k>=0&&g.free[k]&&!g.seen[k]){g.seen[k]=1;queue.push([g,k])}}
  // Beyond either end of a stair, a step out onto the floor.
  const ends=m.links.filter(k=>stairs||k.kind!=='stairs').map(k=>{
    const {l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l
    return {k,foot:[k.foot[0]-dx*.6,k.foot[1]-dz*.6],top:[k.top[0]+dx*.6,k.top[1]+dz*.6],used:0}
  })
  add(start.n,start.x,start.z)
  for(;;){
    for(let c;c=queue.pop();){
      const [g,k]=c,i=k%g.w,j=(k-i)/g.w
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const a=i+u,b=j+v,o=b*g.w+a
        if(a>=0&&b>=0&&a<g.w&&b<g.h&&g.free[o]&&!g.seen[o]){g.seen[o]=1;queue.push([g,o])}
      }
    }
    for(const e of ends){
      const up=grids.get(e.k.from),down=grids.get(e.k.to)
      if(e.k.way>=0&&up.near(...e.foot,.4))add(e.k.to,...e.top)
      if(e.k.way<=0&&down.near(...e.top,.4))add(e.k.from,...e.foot)
    }
    if(lift&&[...grids.values()].some(g=>g.has(m.lift.x,m.lift.z)))for(const l of m.levels)add(l.n,m.lift.x,m.lift.z)
    if(!queue.length)return grids
  }
}

// A shopper on a closed walk (a list of [x, z]) at time t seconds: where, which way and whether walking. Everybody sees the
// same, as it follows from the shared clock; now and then they stop to look at a window. Written into o, no new objects.
export function strollAt(walk,t,seed,o){
  let long=walk.long
  if(!long){long=0;for(let i=0;i<walk.length;i++){const p=walk[i],q=walk[(i+1)%walk.length];long+=Math.hypot(q[0]-p[0],q[1]-p[1])}walk.long=long}
  const pace=1.05+seed%5*.07,round=long/pace,stop=6+seed%4,legs=3+seed%3,whole=round+legs*stop,back=seed%2
  let u=(t+seed*37.7)%whole,s=0;o.moving=true
  for(let i=0;i<legs;i++){const leg=round/legs;if(u<leg){s+=u;u=-1;break}u-=leg;s+=leg;if(u<stop){o.moving=false;u=-1;break}u-=stop}
  let d=s*pace%long;if(back)d=long-d
  for(let i=0;i<walk.length;i++){
    const p=walk[i],q=walk[(i+1)%walk.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])
    if(d<=l||i===walk.length-1){
      const f=l?Math.min(1,d/l):0,w=back?-1:1
      o.x=p[0]+(q[0]-p[0])*f;o.z=p[1]+(q[1]-p[1])*f;o.a=headingOf((q[0]-p[0])*w,(q[1]-p[1])*w);return o
    }
    d-=l
  }
  return o
}
