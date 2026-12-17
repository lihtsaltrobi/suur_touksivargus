import {T} from './art.js'
import {snowy} from './winter.js'
import {junctions,around} from './junctions.js'
import {surface,shape,graded,carrier,abutment,deckLevel,decks,nearest} from './grades.js'
import {look,pattern} from './road-surface.js'

const step=300/16,coarse=step
export const datum=14.8 // Toompuiestee DTM at the office, in metres above sea level.
const fine=300/96
export function terrain(tile,x,z){
  if(!tile.grid||!tile.grades?.length)return model(tile,x,z)
  // A tile with a measured crossing: its finer ground mesh (city.js), shaped at each vertex, so what
  // is laid on the ground meets the mesh between vertices too.
  if(tile.fineOf!==tile.grid||tile.fineFor!==tile.grades)Object.assign(tile,{fine:new Float32Array(97*97).fill(NaN),fineOf:tile.grid,fineFor:tile.grades})
  const u=T.MathUtils.clamp((x-tile.x+150)/fine,0,96),v=T.MathUtils.clamp((z-tile.z+150)/fine,0,96)
  const i=Math.min(95,Math.floor(u)),j=Math.min(95,Math.floor(v)),a=u-i,b=v-j
  const h=(dx,dz)=>{
    const k=(j+dz)*97+i+dx
    if(Number.isNaN(tile.fine[k])){const X=tile.x-150+(i+dx)*fine,Z=tile.z-150+(j+dz)*fine;tile.fine[k]=shape(tile.grades,X,Z,model(tile,X,Z))}
    return tile.fine[k]
  }
  return a+b<=1 ? h(0,0)*(1-a-b)+h(1,0)*a+h(0,1)*b
    : h(1,1)*(a+b-1)+h(1,0)*(1-b)+h(0,1)*(1-a)
}
// Measured road surface or rail bed at a crossing (grades.js), or null off them.
export const road=(tile,x,z)=>tile.grid&&tile.grades?.length?surface(tile.grades,'road',x,z,model(tile,x,z),terrain(tile,x,z)):null
export const railHeight=(tile,x,z)=>tile.grid&&tile.grades?.length?surface(tile.grades,'rail',x,z,model(tile,x,z)):null
// The elevation model alone.
function model(tile,x,z){
  if(!tile.grid)return 0
  const u=T.MathUtils.clamp((x-tile.x+150)/step,0,16),v=T.MathUtils.clamp((z-tile.z+150)/step,0,16)
  const i=Math.min(15,Math.floor(u)),j=Math.min(15,Math.floor(v)),a=u-i,b=v-j
  const h=(dx,dz)=>{
    const r=Math.hypot(tile.x-150+(i+dx)*step,tile.z-150+(j+dz)*step)
    return (tile.grid[(j+dz)*17+i+dx]-datum)*T.MathUtils.smoothstep(r,32,90)
  }
  // Match PlaneGeometry's diagonal exactly, including slopes at the plaza.
  return a+b<=1 ? h(0,0)*(1-a-b)+h(1,0)*a+h(0,1)*b
    : h(1,1)*(a+b-1)+h(1,0)*(1-b)+h(0,1)*(1-a)
}

// The height of a bridge deck at a point, or null off every bridge. A deck
// runs level from one end of its OpenStreetMap way to the other, so a road
// over a railway cutting or a river stays up where the ground model dips.
const spans=new WeakMap()
const bridges=ways=>{let list=spans.get(ways);if(!list)spans.set(ways,list=ways.filter(w=>w.bridge));return list}
function span({line,width},tile,x,z){
  const reach=width/2+.8
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    if(len2<.01)continue
    const f=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/len2,0,1)
    if(Math.hypot(x-ax-dx*f,z-az-dz*f)>reach)continue
    const start=terrain(tile,...line[0]),end=terrain(tile,...line.at(-1))
    return start+(end-start)*(i-1+f)/(line.length-1)
  }
  return null
}
// B1421: a way along a measured deck (grades.js) takes its height, bridge or ramp alike.
const measured=(tile,way,x,z)=>{
  const g=tile.grid&&tile.grades?.length?carrier(tile.grades,way)??abutment(tile.grades,way,x,z):null
  return g?deckLevel(g,x,z,model(tile,x,z),Infinity):undefined // its kerbs and pavements too
}
// An OSM bridge's own level deck, unless it rides a measured deck: overhead() has that one, within its corridor.
const own=(w,tile,x,z)=>tile.grades?.length&&carrier(tile.grades,w)?null:span(w,tile,x,z)
const overhead=(tile,x,z)=>tile.grid&&tile.grades?.length?decks(tile.grades,x,z,model(tile,x,z)):[]
// A spot on the road or pavement of a way that rides a measured deck: only there does a fixed spot
// stand on it, everything else under the deck keeps to the ground.
const onDeckRoad=(tile,x,z)=>(tile.ways||[]).some(w=>carrier(tile.grades,w)&&nearest(w.line.map(([u,v])=>[u,v,0,0]),x,z)?.d<=w.width/2+3)
// With a way: B1419, only that way's own deck, so a road passing under a bridge keeps to the ground.
export function deck(tile,x,z,way){
  if(way!==undefined){if(!way)return null;const h=measured(tile,way,x,z);return h!==undefined?h:way.bridge?span(way,tile,x,z):null}
  const [m]=overhead(tile,x,z)
  if(m!=null)return onDeckRoad(tile,x,z)?m:null
  for(const w of bridges(tile.ways)){const h=own(w,tile,x,z);if(h!=null)return h}
  return null
}
// The surface under something standing at y: the highest deck no more than a step above it, else the
// ground, so whoever walks on a deck stays up and whoever passes under it stays down (B1419).
// Without y (a fixed spot placed once) the first deck, as before; a measured deck only on its own road (B1421).
export const climb=1.2
export function footing(tile,x,z,y){
  const ground=road(tile,x,z)??terrain(tile,x,z)
  if(y==null)return deck(tile,x,z)??ground
  let best=ground
  const take=h=>{if(h!=null&&h<=y+climb&&h>best)best=h}
  if(tile.grades?.length)for(const h of overhead(tile,x,z))take(h)
  for(const w of bridges(tile.ways))take(own(w,tile,x,z))
  return best
}

// Cut a strip at the same grid edges as the terrain. No flat highway slabs
// floating above steep streets or disappearing inside a hill.
function clip(poly,distance){
  const out=[]
  let prev=poly.at(-1),d=distance(prev)
  for(const p of poly){
    const e=distance(p)
    if(d*e<0)out.push(prev.map((x,i)=>x+(p[i]-x)*d/(d-e)))
    if(e>=0)out.push(p)
    prev=p;d=e
  }
  return out
}
// B1461: keep the convex pieces of a road outside a higher-priority
// road. Separate draw order or millimetres of height alone cannot keep
// two overlapping surfaces stable at a shallow viewing angle.
function subtract(poly,mask){
  const outside=[]
  let rest=poly,a=mask.poly.at(-1)
  for(const b of mask.poly){
    const dx=b[0]-a[0],dz=b[1]-a[1]
    if(dx===0&&dz===0)continue
    const side=p=>mask.sign*(dx*(p[1]-a[1])-dz*(p[0]-a[0]))
    if(rest.every(p=>side(p)<=1e-8))return [poly]
    if(rest.some(p=>side(p)<-1e-8)){
      const piece=clip(rest,p=>-side(p))
      if(piece.length>2)outside.push(piece)
      rest=clip(rest,side)
      if(rest.length<3)return [poly]
    }
    a=b
  }
  return outside
}
function winding(poly){
  const [x,z]=poly[0]
  let sum=0
  for(let i=2;i<poly.length;i++){
    const [u,v]=poly[i-1],[a,b]=poly[i]
    sum+=(u-x)*(b-z)-(v-z)*(a-x)
  }
  return Math.abs(sum)<1e-8?0:Math.sign(sum)
}
// The convex pieces that close the gap on the outer side of a bend at
// `at`, from direction `from` into `to` (unit vectors), between offsets
// r1 and r2 from the centre line. Mitred, but never more than twice r2 out.
export function mitre([x,z],from,to,r1,r2){
  const normal=([u,v])=>[v,-u],n1=normal(from),n2=normal(to)
  const turn=n1[0]*to[0]+n1[1]*to[1]
  if(Math.abs(turn)<1e-3||from[0]*to[0]+from[1]*to[1]<-.5)return []
  const s=turn>0?-1:1,len=Math.hypot(n1[0]+n2[0],n1[1]+n2[1]),nb=[(n1[0]+n2[0])/len,(n1[1]+n2[1])/len]
  const m=Math.min(2,1/(nb[0]*n1[0]+nb[1]*n1[1]))
  const at=(n,r)=>[x+s*n[0]*r,z+s*n[1]*r]
  if(!r1)return [[[x,z],at(n1,r2),at(nb,r2*m),at(n2,r2)]]
  return [[at(n1,r1),at(n1,r2),at(nb,r2*m),at(nb,r1*m)],[at(nb,r1*m),at(nb,r2*m),at(n2,r2),at(n2,r1)]]
}
const roadPaint=snowy(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}),'road')
// B891: what winter does to each vertex: -1..1 across a carriageway (wheel tracks, kerb banks),
// 3 a marking under slush, 5 a pavement under light snow, 9 untouched (rails, pistes).
const [lane,marking,walkway,bare]=[0,3,5,9]
// B1411: asphalt lies a few millimetres over other surfaces, so where a cobbled or gravel street meets it
// the main road wins instead of the two flickering in one plane.
const lift=way=>way?.surface&&way.surface!=='asphalt'?.068:.074
// B957: the centres and radii of up to two junction patches a piece of road lies in (radius 0: none).
const away=[0,0,0,0,0,0],patches=hits=>[...hits[0]||[0,0,0],...hits[1]||[0,0,0]]
export function pavement(t){
  const points=[],colors=[],faces=[],slush=[],meet=[],reach=[],kinds=[]
  const layers=new Map()
  function emit(tri,h,paint,ground,cover,touch,kind){
    const base=points.length/3
    for(const [u,v] of tri){
      points.push(u,(typeof ground==='function'?ground(u,v):ground?terrain(t,u,v):t.height(u,v))+h,v);paint.toArray(colors,colors.length)
      slush.push(typeof cover==='function'?cover(u,v):cover);kinds.push(kind);meet.push(touch[0],touch[1],touch[3],touch[4]);reach.push(touch[2],touch[5])
    }
    for(let i=2;i<tri.length;i++)faces.push(base,base+i-1,base+i)
  }
  function lay(cell){
    cell.sort((a,b)=>b.h-a.h||a.kind-b.kind)
    for(let i=0;i<cell.length;i++){
      const p=cell[i]
      let parts=[p.poly]
      for(let j=0;j<i&&parts.length;j++){
        const q=cell[j]
        if(p.color===q.color||p.left>=q.right||p.right<=q.left||p.top>=q.bottom||p.bottom<=q.top)continue
        // A bridge and the street under it must both survive.
        const x=(Math.max(p.left,q.left)+Math.min(p.right,q.right))/2
        const z=(Math.max(p.top,q.top)+Math.min(p.bottom,q.bottom))/2
        if(Math.abs(p.ground(x,z)-q.ground(x,z))>.1)continue
        const next=[]
        for(const piece of parts)next.push(...subtract(piece,q))
        parts=next
      }
      for(const tri of parts)emit(tri,p.h,p.paint,p.ground,p.cover,p.touch,p.kind)
    }
  }
  // B1411: the pattern of what is laid now (road-surface.js), 0 for asphalt, pavements and markings.
  let crossings,paving=0
  const near=()=>crossings??=junctions(t.ways||[],(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<170)
  // A way's own deck, else the measured road or the ground (B1419): never the deck of a bridge above it.
  const on=way=>(u,v)=>deck(t,u,v,way)??road(t,u,v)??terrain(t,u,v)
  function strip(point,d,length,offset,width,h,color,ground=false,cover=bare,touch=away){
    // A carriageway knows how far across it each corner lies.
    if(cover===lane){const [x,z]=point(d,offset),[u,v]=point(d,offset+1);cover=(X,Z)=>((X-x)*(u-x)+(Z-z)*(v-z))/(width/2)}
    area([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>point(d+i*length/2,offset+j*width/2)),h,color,ground,cover,touch)
  }
  // Any convex polygon, cut along the terrain grid like the strips.
  function area(poly,h,color,ground=false,cover=bare,touch=away){
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]),paint=new T.Color(color)
    const [x0,x1,z0,z1]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
    // Near a measured crossing the ground mesh is finer (city.js), and so is everything on it.
    const step=t.grades?.length&&graded(t.grades,(x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2)?fine:coarse
    const start=v=>Math.floor((v+150)/step)*step-150
    for(let x=Math.max(t.x-150,start(x0));x<Math.min(t.x+150,x1);x+=step){
      for(let z=Math.max(t.z-150,start(z0));z<Math.min(t.z+150,z1);z+=step){
        let cell=poly
        for(const plane of [p=>p[0]-x,p=>p[1]-z,p=>x+step-p[0],p=>z+step-p[1]]){
          cell=clip(cell,plane)
          if(cell.length<3)break
        }
        if(cell.length<3)continue
        for(const side of [-1,1]){
          const tri=clip(cell,p=>side*(p[0]+p[1]-x-z-step))
          if(tri.length<3)continue
          if(cover===bare||cover===marking){emit(tri,h,paint,ground,cover,touch,paving);continue}
          const sign=winding(tri)
          if(!sign)continue
          // Only compare surfaces within the same triangle of terrain.
          const col=Math.round((x-t.x+150)/step),row=Math.round((z-t.z+150)/step)
          const key=(col*96+row)*4+(step===fine?2:0)+(side>0?1:0)
          let group=layers.get(key)
          if(!group)layers.set(key,group=[])
          group.push({poly:tri,h,color,paint,ground,cover,touch,kind:paving,sign,left:x0,right:x1,top:z0,bottom:z1})
        }
      }
    }
  }
  return {
    rail(line){
      // On the ground, or on a measured embankment and bridge.
      const bed=t.grades?.length?(u,v)=>railHeight(t,u,v)??terrain(t,u,v):true
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        const point=(d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side]
        // Restrict work to the part of the track close to this tile.
        const mid=(t.x-x)*dx+(t.z-z)*dz
        const a=Math.max(0,mid-216),b=Math.min(len,mid+216)
        if(a>=b||Math.abs((t.x-x)*dz-(t.z-z)*dx)>216)continue
        strip(point,(a+b)/2,b-a,0,3.3,.033,0x776f71,bed)
        for(let d=Math.ceil((a-.6)/1.5)*1.5+.6;d<b;d+=1.5)
          strip(point,d,.28,0,2.52,.053,0x493e40,bed)
        for(const side of [-.76,.76])strip(point,(a+b)/2,b-a,side,.16,.069,0xd3d9db,bed)
      }
    },
    // A street tram track: a darker paved band with two rails, 1067 mm gauge as in Tallinn.
    tram(line){
      // B1420: a track along a measured deck rides it like the carriageways beside it, not the ground under it.
      const g=t.grid&&t.grades?.length?carrier(t.grades,{line}):null,bed=g?(u,v)=>deckLevel(g,u,v,model(t,u,v),Infinity):false
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        const point=(d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side]
        if(Math.max(Math.abs((x+u)/2-t.x),Math.abs((z+v)/2-t.z))>150+len/2)continue
        strip(point,len/2,len+.05,0,1.9,.079,0x6b676c,bed)
        for(const side of [-.56,.56])strip(point,len/2,len+.02,side,.08,.091,0xc9cfd3,bed)
      }
    },
    // A wide band on the bare terrain, such as a ski piste, with its bends closed.
    band(line,width,h,color){
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1||Math.max(Math.abs((x+u)/2-t.x),Math.abs((z+v)/2-t.z))>150+len/2+width)continue
        const dx=(u-x)/len,dz=(v-z)/len
        strip((d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side],len/2,len+.05,0,width,h,color,true)
        const next=line[i+1]
        if(!next)continue
        const n=Math.hypot(next[0]-u,next[1]-v)
        if(n>.1)for(const p of mitre([u,v],[dx,dz],[(next[0]-u)/n,(next[1]-v)/n],0,width/2))area(p,h,color,true)
      }
    },
    // Any polygon on the bare terrain, such as an apron (B1395).
    field(ring,h,color){
      const pts=ring.map(([x,z])=>new T.Vector2(x,z))
      for(const tri of T.ShapeUtils.triangulateShape(pts,[]))area(tri.map(i=>ring[i]),h,color,true)
    },
    // Lane markings only run between `from` and `to`, so a side street's
    // lines stop at the edge of the road it joins.
    // marks: where the dashed lines between lanes go, metres from the centre.
    // edges (road-joins.js): which kerb lines (bits 1 right, 2 left), pavements (4, 8) and lane dashes (16) to draw,
    // so where carriageways fork the island and the entry patch take over.
    // fill: asphalt to add on the right and left, out to a carriageway that touches this one.
    add(point,d,len,width,from=-Infinity,to=Infinity,way=null,marks=[0],edges=31,fill=[0,0]){
      // Carriageways crossing share one plane, so in a junction both fade to the same plain slush.
      const touch=width>3?patches(around(near(),way,...point(d),len/2+width/2)):away,ground=on(way),made=look(way),top=lift(way)
      paving=pattern(way)
      strip(point,d,len+.06,0,width,width>3?top:.052,width>3?made.color:made.path,ground,width>3?lane:walkway,touch)
      for(const side of [-1,1]){const f=fill[side<0?0:1];if(f>0)strip(point,d,len+.06,side*(width/2+f/2),f,top,made.color,ground,1,touch)}
      paving=0
      // B1411: cobbles, pavers and gravel carry no paint; a gravel road has no kerbs or pavements either.
      if(width<6||!made.paved)return
      if(!made.lined)edges&=~19
      const dash=Math.min(3,len*.65),a=Math.max(d-len/2,from),b=Math.min(d+len/2,to)
      if(edges&16&&d-dash/2>=from&&d+dash/2<=to)for(const m of marks)strip(point,d,dash,m,.119,.092,0xfff7df,ground,marking,touch)
      for(const side of [-1,1]){
        const bit=side<0?1:2
        if(edges&bit<<2)strip(point,d,len+.04,side*(width/2+1),2,.061,0xcabeb8,ground,walkway)
        if(edges&bit&&b>a)strip(point,(a+b)/2,b-a,side*(width/2-.24),.09,.089,0xffcf6a,ground,marking,touch)
      }
    },
    // A fork's entry (road-joins.js): the asphalt from the stem's end out to both branches, kerb lines and
    // pavement along its outer sides, and the line between the branches, solid between opposite traffic.
    fork({patch,kerbs,centre,solid,a,b}){
      const ground=on(a?.way?.bridge?a.way:b?.way??null)
      const touch=patches(around(near(),null,...centre[0],8)),stem=a?.way??b?.way
      paving=pattern(stem);area(patch,lift(stem),look(stem).color,ground,0,touch);paving=0
      const mid=[patch.reduce((s,p)=>s+p[0],0)/4,patch.reduce((s,p)=>s+p[1],0)/4]
      const along=(line,fn)=>{for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
        if(len<.1)continue
        const dx=(u-x)/len,dz=(v-z)/len
        fn((d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],len,dx,dz,x,z)
      }}
      for(const k of kerbs)along(k,(point,len,dx,dz,x,z)=>{
        // Outwards: the side away from the middle of the patch.
        const out=(dz*(mid[0]-x)-dx*(mid[1]-z))>0?-1:1
        strip(point,len/2,len+.04,out*-.24,.09,.089,0xffcf6a,ground,marking,touch)
        strip(point,len/2,len+.04,out*1,2,.061,0xcabeb8,ground,walkway)
      })
      along(centre,(point,len)=>{
        if(solid)strip(point,len/2,len+.02,0,.12,.092,0xfff7df,ground,marking,touch)
        else for(let d=1.5;d<len;d+=6)strip(point,d,Math.min(3,len-d+1.5),0,.119,.092,0xfff7df,ground,marking,touch)
      })
    },
    // Fill the wedge a bend leaves open on its outer side between the
    // rectangles of two straight pieces, for the carriageway and pavement.
    bend(at,from,to,width,way=null){
      // The wedge of a bend fans out from the centre line, so its slush is measured radially;
      // capped at the kerb, or the mitre tip drew a snow-bank spike into the road.
      const across=(u,v)=>Math.min(1,Math.hypot(u-at[0],v-at[1])/(width/2))
      const touch=width>3?patches(around(near(),null,...at,width)):away,ground=on(way),made=look(way)
      paving=pattern(way)
      for(const p of mitre(at,from,to,0,width/2))area(p,width>3?lift(way):.052,width>3?made.color:made.path,ground,width>3?across:walkway,touch)
      paving=0
      if(width>=6&&made.paved)for(const p of mitre(at,from,to,width/2,width/2+2))area(p,.061,0xcabeb8,ground,walkway)
    },
    finish(){for(const _ of this.build()){}},
    *build(){
      let n=0
      for(const cell of layers.values()){
        lay(cell)
        if(++n%32===0)yield
      }
      layers.clear()
      if(!faces.length)return
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setAttribute('slush',new T.Float32BufferAttribute(slush,1))
      geo.setAttribute('meet',new T.Float32BufferAttribute(meet,4))
      geo.setAttribute('reach',new T.Float32BufferAttribute(reach,2))
      geo.setAttribute('paving',new T.Float32BufferAttribute(kinds,1))
      geo.setIndex(faces);geo.computeVertexNormals()
      const m=new T.Mesh(geo,roadPaint)
      m.renderOrder=.5 // B1385: after the houses in front of it, before the ground under it
      m.receiveShadow=m.userData.tileGeometry=true;t.g.add(m)
    }
  }
}
