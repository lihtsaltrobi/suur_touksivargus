// B1602: the Toompea park dressing (toompark-rules.js), built into the tiles that hold it like the rest of the city,
// so it is there only while the player is near and goes with its tile. A grey-beige limestone retaining wall with a
// coping along the top of the slope (one mesh a tile; snow lies on its top in winter), gravel paths up the slope
// (one mesh a tile; packed snow, darker than the snow round it, in winter), the street's own lamps, benches and bins
// along the park side of Toompuiestee plus planters with a bush (one instanced mesh a shape a tile; they can be
// knocked over, sat on, and the lamps light up at night like the others), and more trees and firs on the slope (the
// tile's own trees, so they cost no draw of their own).
import {T,group,box,orb,batching} from './art.js'
import {floors} from './clearings.js'
import {late} from './build-steps.js'
import {solid} from './shapes.js'
import {furnish} from './verges.js'
import {post,slab} from './props-rules.js'
import {seat} from './bench-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {snowy} from './winter.js'
import {varied} from './material-variety.js'
import {now} from './season.js'
import {wall,thick,coping,lip,course,paths,pathWidth,pathLift,furniture,head,trees,owns,square,touches,normals,lengths,
  lerp,clip,section,strip,cut,keeps} from './toompark-rules.js'
import {testApi,town} from './game.js'

let stone=null,gravel=null
// Limestone courses: thin slabs of uneven length in greys and beiges with dark joints, repeating both ways.
function limestone(){
  const c=document.createElement('canvas');c.width=c.height=256
  const g=c.getContext('2d');let seed=7
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  g.fillStyle='#776d5b';g.fillRect(0,0,256,256)
  const tones=['#cbc0a7','#bdb29a','#d6ccb5','#b3a990','#c6bba2','#dbd2bd','#aca189']
  let y=0
  for(const h of [38,46,34,44,50,44]){
    let x=-rnd()*60
    while(x<256){
      const w=40+rnd()*70
      g.fillStyle=tones[Math.floor(rnd()*tones.length)]
      for(const dx of [0,256,-256])g.fillRect(x+dx+1.5,y+1.5,w-3,h-3)
      x+=w
    }
    y+=h
  }
  // Pitting and weathering on the stone.
  for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(60,55,45,.16)':'rgba(255,250,235,.14)';g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
function grit(){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d');let seed=11
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  g.fillStyle='#d8d8d8';g.fillRect(0,0,64,64)
  for(let i=0;i<700;i++){const v=150+Math.floor(rnd()*105);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rnd()*64,rnd()*64,1+rnd()*1.5,1+rnd()*1.5)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
// Built once and shared by every tile; a tile disposes only its own geometry. (A node test has no canvas.)
function* materials(){
  const paint=typeof document!=='undefined'
  stone??=varied(snowy(new T.MeshStandardMaterial({map:paint?limestone():null,vertexColors:true,roughness:.95}),'roof'),'stone') // B1237: no repeat of its courses
  if(late())yield
  gravel??=varied(new T.MeshStandardMaterial({map:paint?grit():null,vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),'gravel')
}
// Sand and gravel in summer; in winter trodden snow, greyer than the fresh snow on the grass.
// B1727: as the season is when a tile is built (weather stations change it in play).
const sandOf=()=>now.season==='winter'?[[.76,.78,.82],[.64,.66,.71]]:[[.86,.75,.56],[.7,.6,.44]]

function mesh(pos,uv,col,material){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.computeVertexNormals()
  const m=new T.Mesh(geo,material)
  m.userData.tileGeometry=true // the tile disposes the geometry, the material stays for the others
  return m
}
// Two triangles a b c, a c d, turned so that the face looks along `want`.
function quad(out,corners,uvs,shade,want){
  const [a,b,c]=corners,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const order=n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0?[0,2,1,0,3,2]:[0,1,2,0,2,3]
  for(const i of order){out.pos.push(...corners[i]);out.uv.push(...uvs[i]);out.col.push(shade,shade*.98,shade*.95)}
}
const S=wall.map(([x,z])=>[x,z]),N=normals(S),L=lengths(S),U=s=>s/course.u,V=y=>y/course.v
function buildWall(t,ground){
  const out={pos:[],uv:[],col:[]},h=thick/2,o=h+lip
  let metres=0
  for(const part of clip(S,square(t))){
    const at=part.map(k=>{
      const [x,z]=lerp(i=>S[i],k),n=lerp(i=>N[i],k),l=Math.hypot(...n),top=lerp(i=>wall[i][2],k)
      const q={x,z,top},nn=[n[0]/l,n[1]/l]
      return {...section(q,nn,ground),x,z,n:nn,s:lerp(i=>L[i],k),k}
    })
    for(let i=1;i<at.length;i++){
      const A=at[i-1],B=at[i]
      const side=(p,d)=>[p.x+p.n[0]*d,p.z+p.n[1]*d]
      const out3=(p,d,y)=>{const [x,z]=side(p,d);return [x,y,z]}
      const mid=[(A.n[0]+B.n[0])/2,0,(A.n[1]+B.n[1])/2]
      const face=(d,lowA,lowB,sign,shade)=>{
        const ya=A.top-coping,yb=B.top-coping
        quad(out,[out3(A,d,lowA),out3(B,d,lowB),out3(B,d,yb),out3(A,d,ya)],
          [[U(A.s),V(lowA)],[U(B.s),V(lowB)],[U(B.s),V(yb)],[U(A.s),V(ya)]],shade,mid.map(v=>v*sign))
      }
      face(h,A.lowOut,B.lowOut,1,.9)
      face(-h,A.lowIn,B.lowIn,-1,.86)
      // The coping: its top, the two edges and the overhang's underside.
      quad(out,[out3(A,o,A.top),out3(B,o,B.top),out3(B,-o,B.top),out3(A,-o,A.top)],
        [[U(A.s),.47],[U(B.s),.47],[U(B.s),.53],[U(A.s),.53]],1.08,[0,1,0])
      for(const sign of [1,-1]){
        quad(out,[out3(A,sign*o,A.top-coping),out3(B,sign*o,B.top-coping),out3(B,sign*o,B.top),out3(A,sign*o,A.top)],
          [[U(A.s),.4],[U(B.s),.4],[U(B.s),.45],[U(A.s),.45]],1,mid.map(v=>v*sign))
        quad(out,[out3(A,sign*h,A.top-coping),out3(B,sign*h,B.top-coping),out3(B,sign*o,B.top-coping),out3(A,sign*o,A.top-coping)],
          [[U(A.s),.4],[U(B.s),.4],[U(B.s),.41],[U(A.s),.41]],.7,[0,-1,0])
      }
      // Solid for walking and driving: a box along the piece up to its lower end's top.
      const len=Math.hypot(B.x-A.x,B.z-A.z)
      t.solids.push(solid((A.x+B.x)/2,(A.z+B.z)/2,thick,len+.05,Math.min(A.top,B.top),Math.atan2(B.x-A.x,B.z-A.z)))
      metres+=len
    }
    // The ends of the whole wall get a cap.
    for(const [p,end] of [[at[0],at[0].k===0],[at.at(-1),at.at(-1).k===S.length-1]]){
      if(!end)continue
      const q=at[p===at[0]?1:at.length-2],d=[p.x-q.x,0,p.z-q.z],c=(x,y)=>{const [u,v]=[p.x+p.n[0]*x,p.z+p.n[1]*x];return [u,y,v]}
      quad(out,[c(-h,p.lowIn),c(h,p.lowOut),c(h,p.top),c(-h,p.top)],[[0,V(p.lowIn)],[.4,V(p.lowOut)],[.4,V(p.top)],[0,V(p.top)]],.88,d)
    }
  }
  if(!out.pos.length)return 0
  const m=mesh(out.pos,out.uv,out.col,stone);m.name='Toompea müür';m.castShadow=m.receiveShadow=true;t.g.add(m)
  return metres
}
function* buildPaths(t,ground){
  const out={pos:[],uv:[],col:[]},box=square(t)
  let area=0
  for(const line of paths)for(const q of strip(line,pathWidth)){
    if(late())yield
    const poly=cut(q,box)
    if(poly.length<3)continue
    const sand=sandOf(),v=poly.map(([x,z,a])=>{const k=Math.abs(a);return {x,z,y:ground(x,z)+pathLift,c:sand[0].map((c,j)=>c+(sand[1][j]-c)*k*k)}})
    for(let i=2;i<v.length;i++){
      let tri=[v[0],v[i-1],v[i]]
      const cross=(tri[1].z-tri[0].z)*(tri[2].x-tri[0].x)-(tri[1].x-tri[0].x)*(tri[2].z-tri[0].z)
      if(cross<0)tri=[tri[0],tri[2],tri[1]] // face up
      area+=Math.abs(cross)/2
      for(const p of tri){out.pos.push(p.x,p.y,p.z);out.uv.push(p.x/1.6,p.z/1.6);out.col.push(...p.c)}
    }
  }
  if(!out.pos.length)return 0
  const m=mesh(out.pos,out.uv,out.col,gravel);m.name='Toompea rada';m.receiveShadow=true;m.renderOrder=2;t.g.add(m)
  return area
}
// A concrete planter with a rounded bush in it.
function planter(g){
  box(g,0xa29b8e,0,.3,0,1.3,.6,1.3)
  box(g,0x8d877b,0,.63,0,1.4,.07,1.4)
  box(g,0x4a3b2c,0,.66,0,1.12,.04,1.12)
  orb(g,0x4f8a3a,0,1.12,0,1.15,.95,1.15)
  orb(g,0x6fa848,.22,1.38,-.12,.72,.6,.72)
}
function* buildFurniture(t,ground){
  const mine=furniture.filter(q=>owns(t,q.x,q.z))
  if(!mine.length)return 0
  const all=group(t.g);all.name='Toompea pargimööbel'
  for(const q of mine){
    if(late())yield
    const y=ground(q.x,q.z),g=group(all,q.x,y,q.z,q.a)
    if(q.kind==='planter'){planter(g);t.props.push(slab(q.x,q.z,1.4,1.4,y+.7,q.a));continue}
    const kind=['lamp','bench','bin'].indexOf(q.kind)
    furnish(g,kind)
    // The bench stands on a few pavers at the edge of the grass.
    if(kind===1)box(g,0xcabeb8,-.1,.03,0,1.7,.06,2.4)
    const it=stand(t,thing(q.kind,q.x,y,q.z),[g],kind===0?post(q.x,q.z,.12,y+5.5):kind===1?slab(q.x,q.z,.62,1.9,y+.9,q.a):post(q.x,q.z,.3,y+1))
    if(kind===0)keep(it,t.lamps,head(q,y))
    if(kind===1)keep(it,t.benches??=[],seat(q.x,q.z,q.a,0,0,y+.555,1.82,Math.PI/2))
  }
  // One instanced mesh a shape for the whole row (the tile's own cells would make a few for every 100 m).
  yield* batching(all)
  return mine.length
}
// The tile's own trees (verges.js and grove.js) take these too: details marked as ours, replaced on every build.
function plant(t){
  const own=trees.filter(([x,z])=>owns(t,x,z)).map(([x,z])=>Object.assign(['tree',x,z],{toompark:true}))
  t.details=[...(t.details||[]).filter(d=>!d.toompark),...own]
  return own.length
}
const keepList=keeps()
floors.push(function*(t){ // B1982: the wall, the paths, the furniture and the trees are a step each
  const box=square(t)
  if(!touches(box))return
  for(const k of keepList)if(owns(t,k[0],k[1]))t.keep.push(k)
  yield* materials()
  const ground=(x,z)=>t.height(x,z)
  if(late())yield
  const wall=buildWall(t,ground);if(late())yield
  const path=yield* buildPaths(t,ground);if(late())yield
  const furniture=yield* buildFurniture(t,ground);if(late())yield
  t.toompark={wall,path,furniture,trees:plant(t)}
})
testApi({toompark:{wall,paths,furniture,trees,
  stats(){
    const s={tiles:0,wall:0,path:0,furniture:0,trees:0,grown:0,lamps:0,benches:0}
    for(const t of town.tiles.values())if(t.built&&t.toompark){
      s.tiles++;for(const k of ['wall','path','furniture','trees'])s[k]+=t.toompark[k]
      s.grown+=(t.greens?.at||[]).filter(([x,z])=>trees.some(q=>q[0]===x&&q[1]===z)).length
      s.lamps+=t.lamps.filter(l=>furniture.some(q=>q.kind==='lamp'&&Math.hypot(l[0]-q.x,l[2]-q.z)<1.1)).length
      s.benches+=(t.benches||[]).filter(b=>furniture.some(q=>q.kind==='bench'&&Math.hypot(b.x-q.x,b.z-q.z)<.1)).length
    }
    return s
  }}})
