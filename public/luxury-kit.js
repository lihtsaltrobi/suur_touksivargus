// B2074: how a luxury home is written down. One list of boxes in the home's own frame says what is seen, what one walks on and what
// stops one, for every floor (public/luxury-rules.js has the homes; luxury-art.js draws them; plugins/home furnishes them).
//
// The frame: metres from the home's middle, x to the right and z towards the door as one looks at the home from its street, y from the
// ground floor's floor. The furniture's rules (plugins/home/layout.js) use the same x and z.
//   part  {m: material, x, z, w, d, y0, y1, solid, f}   f: the floor whose light falls on it; glass, rail, leaf (a garage door's), arch:
//         what luxury-art.js draws otherwise than as a box
//   floor {y, name, walls: [{x,z,w,d,glass}], keep, zones: [{kind,name,x,z,w,d,high}]}   what the furniture's rules want to know
//   walk  {x, z, w, d, y} or a flight {x, z, w, d, y, to, way: 'x'|'z', up: 1|-1}
export const HEAD=2.05
const mid=(a,b)=>(a+b)/2
export const inBox=(b,x,z,by=0)=>Math.abs(x-b.x)<=b.w/2+by&&Math.abs(z-b.z)<=b.d/2+by
// A rectangle without its holes, in strips: [[x0,z0,x1,z1]…].
export function around(x0,z0,x1,z1,holes=[]){
  const out=[],cuts=[...new Set([z0,z1,...holes.flatMap(q=>[q[1],q[3]]).filter(z=>z>z0&&z<z1)])].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i];let at=x0
    const lay=to=>{if(to-at>.01)out.push([at,a,to,b])}
    for(const q of holes.filter(q=>q[1]<b-.001&&q[3]>a+.001).sort((p,q)=>p[0]-q[0])){lay(Math.min(x1,Math.max(x0,q[0])));at=Math.max(at,q[2])}
    lay(x1)
  }
  return out
}
export function kit(id){
  const h={id,parts:[],walk:[],floors:[],lamps:[],pools:[],lids:[],cars:[]}
  let f=0
  const r=v=>Math.round(v*1000)/1000||0
  const part=(m,x0,z0,x1,z1,y0,y1,o={})=>{const q={m,x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(Math.abs(x1-x0)),d:r(Math.abs(z1-z0)),y0:r(y0),y1:r(y1),f,...o};h.parts.push(q);return q}
  const api={
    h,part,
    storey(y,name){f=h.floors.length;h.floors.push({f,y,name,walls:[],keep:[],zones:[]});return f},
    on(n){f=n},
    get y(){return h.floors[f].y},
    // Something solid that is only seen and bumped into.
    block:(m,x0,z0,x1,z1,y0,y1,o)=>part(m,x0,z0,x1,z1,y0,y1,{solid:true,...o}),
    // A slab one walks on: its top at y.
    slab(m,x0,z0,x1,z1,y,thick=.3,o={}){part(m,x0,z0,x1,z1,y-thick,y,{slab:true,...o});h.walk.push({x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y});return api},
    // A roof or a ceiling: nobody climbs over it from below.
    roof(m,x0,z0,x1,z1,y,thick=.35,o={}){part(m,x0,z0,x1,z1,y,y+thick,{roof:true,...o});h.lids.push({x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y});return api},
    // A straight wall from one point to another along x or z, with gaps [from, to, how high] (metres along the axis).
    // windows: [from, to, sill, top, arched] above the wall's foot, glass in the wall; an arched one is round above.
    wall(m,x0,z0,x1,z1,{y0=api.y,y1,t=.24,glass=false,gaps=[],windows=[],face=true,sill=0}={}){
      const along=Math.abs(x1-x0)>=Math.abs(z1-z0),a0=along?Math.min(x0,x1):Math.min(z0,z1),a1=along?Math.max(x0,x1):Math.max(z0,z1),c=along?z0:x0
      const run=(from,to,lo,hi,walls=true)=>{
        if(to-from<.01||hi-lo<.01)return
        const at=along?[from,c-t/2,to,c+t/2]:[c-t/2,from,c+t/2,to]
        const q=part(m,...at,lo,hi,{solid:true,wall:true,...glass&&{glass:true},...along?{along:'x'}:{along:'z'}})
        if(walls&&face&&lo<api.y+1.2)h.floors[f].walls.push({x:q.x,z:q.z,w:q.w,d:q.d,...glass&&{glass:true}})
      }
      if(sill)part(typeof sill==='object'?sill.m:'trim',...(along?[a0,c-t/2,a1,c+t/2]:[c-t/2,a0,c+t/2,a1]),y0,y0+(sill.h||.12),{solid:false})
      let at=a0
      for(const [g0,g1,...how] of [...gaps,...windows.map(q=>[...q.slice(0,4),true,q[4]])].sort((p,q)=>p[0]-q[0])){
        run(at,g0,y0,y1)
        if(how[2]){
          const [low,top,,arched]=how,a=c-.05,b=c+.05
          run(g0,g1,y0,y0+low,low>=1);run(g0,g1,y0+top,y1,false)
          part('pane',...along?[g0,a,g1,b]:[a,g0,b,g1],y0+low,y0+top,{solid:true,glass:true,win:true,along:along?'x':'z'})
          if(arched)part(m,...along?[g0,c-t/2,g1,c+t/2]:[c-t/2,g0,c+t/2,g1],y0+top-(g1-g0)/2,y0+top,{arch:true,along:along?'x':'z'})
          if(face&&low<1)h.floors[f].walls.push({x:r(along?mid(g0,g1):c),z:r(along?c:mid(g0,g1)),w:r(along?g1-g0:t),d:r(along?t:g1-g0),glass:true})
          at=g1;continue
        }
        const top=how[0]??HEAD+.25
        if(y0+top<y1)run(g0,g1,y0+top,y1,false)
        const w=g1-g0,x=along?mid(g0,g1):c,z=along?c:mid(g0,g1)
        h.floors[f].keep.push(along?{x:r(x),z:r(z),w:r(w),d:1,pass:true}:{x:r(x),z:r(z),w:1,d:r(w),pass:true})
        at=g1
      }
      run(at,a1,y0,y1);return api
    },
    // A rail one leans on: glass between thin posts, a metre high.
    rail(x0,z0,x1,z1,{y0=api.y,high=1.05,m='pane'}={}){
      const along=Math.abs(x1-x0)>=Math.abs(z1-z0),t=.06
      const q=part(m,...along?[x0,z0-t/2,x1,z0+t/2]:[x0-t/2,z0,x0+t/2,z1],y0,y0+high,{solid:true,rail:true,glass:m==='pane',along:along?'x':'z'})
      h.floors[f].walls.push({x:q.x,z:q.z,w:q.w,d:q.d,glass:true,low:true});return api
    },
    // Glass one looks up through: in a roof.
    skylight(x0,z0,x1,z1,y){part('pane',x0,z0,x1,z1,y,y+.08,{glass:true,flat:true});h.lids.push({x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y});return api},
    lid(x0,z0,x1,z1,y){h.lids.push({x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y});return api},
    // A garage's front along x: n leaves that roll up one by one (luxury.js).
    leaves(x0,x1,z,y1,n){for(let i=0;i<n;i++)part('garagedoor',x0+(x1-x0)*i/n,z-.06,x0+(x1-x0)*(i+1)/n,z+.06,api.y,y1,{solid:true,wall:true,leaf:true,along:'x'});h.floors[f].walls.push({x:r(mid(x0,x1)),z:r(z),w:r(x1-x0),d:.12});return api},
    // A flight of steps between two heights; up: which way along the axis it climbs. Nothing may stand on it.
    stair(m,x0,z0,x1,z1,y,to,way,up,o={}){
      const s={x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y,to,way,up,f,m,...o};h.walk.push(s);(h.stairs??=[]).push(s)
      const pad=.75,k={x:s.x+(way==='x'?-up*pad/2:0),z:s.z+(way==='z'?-up*pad/2:0),w:s.w+(way==='x'?pad:0),d:s.d+(way==='z'?pad:0)}
      if(!o.outside){h.floors[f].keep.push({...k,stair:true});const g=h.floors[f+1];if(g)g.keep.push({...k,stair:true})}
      return api
    },
    // holes: where its ceiling is open to the floor above.
    zone(kind,name,x0,z0,x1,z1,high,{holes,...o}={}){if(holes)o.ceil=around(x0,z0,x1,z1,holes);h.floors[f].zones.push({kind,name,x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),high,...o});return api},
    // Water one swims in, let into a slab: its surface at y, deep metres to the bottom.
    pool(x0,z0,x1,z1,y,deep=1.5,o={}){h.pools.push({x:r(mid(x0,x1)),z:r(mid(z0,z1)),w:r(x1-x0),d:r(z1-z0),y,deep,...o});h.floors[f].keep.push({x:mid(x0,x1),z:mid(z0,z1),w:x1-x0,d:z1-z0,why:'Siin on bassein'});return api},
    lamp(x,y,z,reach,power,colour='warm',o={}){h.lamps.push({x,y,z,r:reach,k:power,c:colour,f,...o});return api},
    // A whole floor with holes [x0,z0,x1,z1] in it (stairs, a shaft); lid: the ceiling under it is one too.
    floor(m,x0,z0,x1,z1,y,holes=[],{thick=.3,lid=true}={}){
      for(const q of around(x0,z0,x1,z1,holes)){api.slab(m,...q,y,thick);if(lid)api.lid(...q,y-thick)}
      return api
    },
    // Under a roof that is no flat one: strips across `way` as high as under(at) lets them be. The roof itself is drawn by the home's own
    // hand (luxury-details.js), a 'stack' is not drawn.
    under(under,x0,z0,x1,z1,way,n){
      for(let i=0;i<n;i++){const X=way==='x',a=X?x0:z0,s=((X?x1:z1)-a)/n,u=a+s*i,y=Math.min(under(u),under(u+s));api.roof('stack',...X?[u,z0,u+s,z1]:[x0,u,x1,u+s],y,.3)}
      return api
    },
    // Glass in a slope: its four corners.
    slope(...quad){part('pane',Math.min(...quad.map(q=>q[0])),Math.min(...quad.map(q=>q[2])),Math.max(...quad.map(q=>q[0])),Math.max(...quad.map(q=>q[2])),Math.min(...quad.map(q=>q[1])),Math.max(...quad.map(q=>q[1])),{glass:true,quad});return api},
    keep(x0,z0,x1,z1){h.floors[f].keep.push({x:mid(x0,x1),z:mid(z0,z1),w:x1-x0,d:z1-z0});return api},
    // Where a car stands: its middle and heading.
    bay(x,z,a){const side=Math.abs(Math.sin(a))>.7;h.cars.push({x,z,a,y:api.y});h.floors[f].keep.push({x,z,w:side?4.6:2.2,d:side?2.2:4.6,why:'Siin seisab auto'});return api},
  }
  return api
}
// ---- Walking. The surface under a place for feet at height y: the highest one a step up (or any drop below).
const STEP=.55
export function floorAt(h,x,z,y,low=-1e6){
  let best=low
  for(const s of h.walk){
    if(!inBox(s,x,z))continue
    const t=s.to===undefined?s.y:s.y+(s.to-s.y)*Math.max(0,Math.min(1,s.way==='x'?(s.up*(x-s.x)+s.w/2)/s.w:(s.up*(z-s.z)+s.d/2)/s.d))
    if(t<=y+STEP&&t>best)best=t
  }
  return best
}
// The pool one is over, or null.
export const poolAt=(h,x,z,y)=>h.pools.find(q=>inBox(q,x,z)&&y<q.y+.6&&y>q.y-q.deep-1)||null
// What hangs over a head at height y, Infinity under the sky.
export function lidAt(h,x,z,y){
  let best=Infinity
  for(const q of h.lids)if(q.y>y+1.2&&q.y<best&&inBox(q,x,z))best=q.y
  return best
}
// Which floor feet at height y are on.
export const levelAt=(h,y)=>{let n=0;for(const q of h.floors)if(y>q.y-.9)n=q.f;return n}
export const zoneAt=(h,f,x,z)=>h.floors[f]?.zones.find(q=>inBox(q,x,z))||null
// What stops feet at height y: {x,z,w,d,y0,y1} of the solid parts between the knee and the head.
export const solidsAt=(h,y,out=[])=>{for(const q of h.parts)if(q.solid&&q.y1>y+.32&&q.y0<y+1.7)out.push(q);return out}
