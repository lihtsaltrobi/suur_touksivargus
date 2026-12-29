// B1083: Tallinna bussijaam on its OpenStreetMap outline, after photos of the house since its 2012
// renovation: three white storeys wrapped in grey perforated metal, a band of windows on each floor,
// big orange letters on the parapet, the glass door under a flat timber-lined canopy at the Odra
// corner, and on the yard side a glazed ground floor under the long platform roof with black
// columns, orange benches, hanging screens and the orange numbered bay posts. Built while its tiles
// are loaded; the generic block on the lot gives way to it (city.js, replaced()).
import {T,box,group,sign,batching,dispose} from './art.js'
import {begin,late,finish} from './build-steps.js'
import {sharer} from './picture-share.js'
import {varied} from './material-variety.js'
import {house,canopy,ground,bays,coachBay,top,eaves,walls,within,front,yard,platform,along} from './busstation-rules.js'
import {gates} from './busstation-hall-rules.js'
import {post,slab,setExtras,toWorld} from './props-rules.js'
import {seat,setBenches} from './bench-rules.js'
import {departuresAt} from './transit.js'
import {operator,isCoach} from './coach-rules.js'
import {cityTime} from './clock.js'
import {clearings,solid} from './city.js'
import {onFrame,onUi,testApi,p,town,outside,seldom} from './game.js'

const render=0xeceae4,glass=0x2c3f4e,frame=0x23282d,black=0x1c1f22,orange=0xf2601b,wood=0xb07a45,roofGrey=0x5d6166
const xs=ground.map(q=>q[0]),zs=ground.map(q=>q[1])
const box2={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
const keys=[...new Set([[box2.minX,box2.minZ],[box2.maxX,box2.minZ],[box2.minX,box2.maxZ],[box2.maxX,box2.maxZ]].map(([x,z])=>Math.round(x/300)+','+Math.round(z/300)))]
// No street trees, benches or parked scooters on the station ground.
for(let x=box2.minX;x<box2.maxX+8;x+=13)for(let z=box2.minZ;z<box2.maxZ+8;z+=13)if(within(ground,x,z))clearings.push([x,z,10])
// The door: 9 m in from the front's east end; the canopy over it reaches 5.5 m out.
// The platform along the glass of the long wing, and a clear walk along it between the benches and columns.
const aisle=[along(platform,4,4.2),along(platform,platform.l-4,4.2)]
const door={s:front.l-9,x:along(front,front.l-9)[0],z:along(front,front.l-9)[1]}

let textures=null
function canvasTexture(w,h,draw,repeat=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
function materials(){
  if(textures)return textures
  // Perforated metal in vertical folds, the timber slats under the roofs, the platform paving.
  const metal=canvasTexture(64,64,(c,w,h)=>{
    c.fillStyle='#9a9fa5';c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=16){c.fillStyle='#7d838a';c.fillRect(x,0,5,h);c.fillStyle='#b4b9be';c.fillRect(x+12,0,2,h)}
    c.fillStyle='rgba(40,44,50,.35)';for(let y=2;y<h;y+=6)for(let x=7;x<w;x+=16)c.fillRect(x,y,3,2)
  })
  const slats=canvasTexture(64,64,(c,w,h)=>{
    c.fillStyle='#b98450';c.fillRect(0,0,w,h)
    c.fillStyle='#7a5230';for(let y=0;y<h;y+=8)c.fillRect(0,y,w,2)
  })
  const paving=canvasTexture(128,128,(c,w,h)=>{
    c.fillStyle='#a9a49c';c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=16)for(let x=-(y/16%2)*16;x<w;x+=32){
      c.fillStyle=(x*7+y*3)%5===0?'#8a6f68':(x+y)%3?'#b3aea6':'#9a958d';c.fillRect(x+1,y+1,30,14)
    }
  })
  const mat=(map,o={})=>Object.assign(new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide,...o}),{})
  return textures={metal:mat(metal),slats:mat(slats),paving:varied(mat(paving,{side:T.FrontSide}),'paving'),
    walls:new T.MeshStandardMaterial({color:render,roughness:.95}),roof:new T.MeshStandardMaterial({color:roofGrey,roughness:.95}),
    canopyTop:new T.MeshStandardMaterial({color:0x44484d,roughness:.95}),
    // Under the drawn yard roads, so the bays and lanes stay on top.
    asphalt:new T.MeshStandardMaterial({color:0x55585c,roughness:1,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2})}
}
// Quads in one geometry: a strip from a to b (world x,z) between heights y0 and y1, u in metres/scale.
function sheet(){
  const pos=[],uv=[],idx=[]
  return {add([ax,az],[bx,bz],y0,y1,scale=2){
    const n=pos.length/3,l=Math.hypot(bx-ax,bz-az)
    pos.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y1,az)
    uv.push(0,y0/scale,l/scale,y0/scale,l/scale,y1/scale,0,y1/scale)
    idx.push(n,n+1,n+2,n,n+2,n+3)
  },mesh(material){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const m=new T.Mesh(g,material);m.userData.tileGeometry=true;m.castShadow=m.receiveShadow=true;return m
  }}
}
// A ring extruded from y0 to y1, as a mesh in world coordinates.
function prism(ring,y0,y1,material,uvScale){
  const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
  const g=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y0,0)
  if(uvScale){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/uvScale,uv.getY(i)/uvScale)}
  const m=new T.Mesh(g,material);m.userData.tileGeometry=true;m.castShadow=m.receiveShadow=true;return m
}
const lineSolid=(line,h,base)=>({line,h,...(base!=null&&{base}),minX:Math.min(...line.map(q=>q[0])),maxX:Math.max(...line.map(q=>q[0])),
  minZ:Math.min(...line.map(q=>q[1])),maxZ:Math.max(...line.map(q=>q[1]))})

// One wall of the house: bands of grey perforated metal between the floors and on the parapet, the
// windows in the white render between them; on the yard side the ground floor is a glass shopfront.
function facade(g,skin,w,y,glazed){
  const a=Math.atan2(w.nx,w.nz),f=group(g,w.x,y,w.z,a)
  // Local +x runs along the wall from its start, +z out of it.
  const sx=w.dx*Math.cos(a)-w.dz*Math.sin(a)>0?1:-1
  const at=s=>s*sx,rows=w.l>5?Math.floor((w.l-1.4)/4.1):0,pad=(w.l-rows*4.1)/2
  const S=(y0,y1)=>skin.add(along(w,0,.28),along(w,w.l,.28),y+y0,y+y1)
  for(const [y0,y1] of [[3.3,4.7],[6.6,8.4],[10.3,top],...glazed?[]:[[0,.8]]])S(y0,y1)
  for(const [y0,y1] of [[4.85,6.45],[8.55,10.15],...glazed?[]:[[1.1,2.9]]])for(let i=0;i<rows;i++){
    const c=pad+i*4.1+2.05
    box(f,0xd9dadb,at(c),(y0+y1)/2,.05,2.6,y1-y0+.2,.1)
    box(f,glass,at(c),(y0+y1)/2,.11,2.3,y1-y0-.1,.06)
  }
  if(glazed){
    // The shopfront: glass to the soffit with dark mullions.
    box(f,glass,at(w.l/2),1.75,.08,w.l-.3,3.3,.06)
    for(let s=.15;s<w.l;s+=2.4)box(f,frame,at(s),1.75,.14,.12,3.4,.12)
    box(f,frame,at(w.l/2),3.45,.14,w.l,.16,.14)
  }
}
// The main door: glass doors in a dark frame beside a timber-clad wall, a flat canopy on slim white
// columns with a timber soffit and a dark fascia, and three wide steps up to the landing.
function entrance(g,solids,y){
  const w=front,a=Math.atan2(w.nx,w.nz),[x,z]=along(w,door.s),e=group(g,x,y,z,a)
  const sx=w.dx*Math.cos(a)-w.dz*Math.sin(a)>0?1:-1
  box(e,frame,0,2.1,.2,7.2,3.6,.3)
  box(e,glass,0,2.05,.37,6.6,3.2,.06)
  for(const u of [-1.6,0,1.6])box(e,frame,u,2,.42,.1,3.2,.06)
  box(e,0xd88a3a,sx*-6,2.2,.3,4.2,3.8,.2)
  for(let u=-7.9;u<-4.1;u+=.42)box(e,0xb86f2b,sx*u,2.2,.42,.06,3.8,.04)
  // Canopy: 15 m along the front, 5.5 m out, at 4.2 m.
  box(e,0x4d5258,sx*-1.5,4.45,2.95,15,.5,5.5)
  box(e,wood,sx*-1.5,4.17,2.95,14.8,.06,5.3)
  for(const u of [-8.4,-1.5,5.4])box(e,0xf1f1ee,sx*u,2.1,5.2,.16,4.1,.16)
  for(const [k,h] of [[0,.45],[1,.3],[2,.15]]){
    box(e,0xb9b4ab,0,h/2,1+k*.9+.45,9,h,.9+(2-k)*0)
    const q=toWorld(x,z,a,0,1+k*.9+.45);solids.push(solid(q.x,q.z,9,.9,y+h,a))
  }
  const q=toWorld(x,z,a,0,.5);solids.push(solid(q.x,q.z,9,1,y+.45,a))
  return [...[-8.4,-1.5,5.4].map(u=>{const c=toWorld(x,z,a,sx*u,5.2);return post(c.x,c.z,.1,y+4.2)})]
}
// The platform roof: a dark slab on black square columns, a timber soffit, an orange edge.
function roof(g,y,extras){
  const m=materials()
  g.add(prism(canopy,y+eaves+.06,y+eaves+.5,m.canopyTop))
  const soffit=prism(canopy,y+eaves,y+eaves+.06,m.slats,2.4);g.add(soffit)
  const edge=sheet()
  for(const w of walls(canopy)){
    const shared=walls(house).some(h=>Math.hypot(h.x-w.u,h.z-w.v)<.5&&Math.hypot(h.u-w.x,h.v-w.z)<.5)
    if(shared)continue
    edge.add(along(w,0,.02),along(w,w.l,.02),y+eaves-.05,y+eaves+.5)
    // Columns 1 m in from the edge, about every 8 m.
    const n=Math.max(1,Math.round(w.l/8))
    for(let i=0;i<n;i++){
      const [cx,cz]=along(w,(i+.5)*w.l/n,-1.1)
      if(!within(canopy,cx,cz))continue
      box(g,black,cx,y+eaves/2,cz,.45,eaves,.45).rotation.y=Math.atan2(w.dx,w.dz)
      extras.push(post(cx,cz,.24,y+eaves))
    }
  }
  const strip=edge.mesh(new T.MeshStandardMaterial({color:orange,roughness:.8,side:T.DoubleSide}))
  g.add(strip)
}
// A bay: the black post with the orange number at the platform edge, the white bay lines on the
// tarmac and a screen hanging under the roof with the next departure.
function bay(g,b,y,extras,screens){
  const x=b.x-b.dx*1.3,z=b.z-b.dz*1.3,a=Math.atan2(b.dx,b.dz)
  const s=group(g,x,y,z,a)
  box(s,black,0,1.6,0,.1,3.2,.1)
  for(const k of [-1,1])sign(s,String(b.n),0,2.85,k*.06,.62,.62,'#f2601b','#ffffff').rotation.y=k>0?0:Math.PI
  extras.push(post(x,z,.08,y+3.2))
  // Bay lines either side of the bus, 3.5 m apart.
  for(const k of [-1,1]){
    const u=b.x+b.dz*k*1.75+b.dx*(b.length/2),v=b.z-b.dx*k*1.75+b.dz*(b.length/2)
    const l=box(g,0xf2f2ee,u,y+.06,v,.14,.03,b.length);l.rotation.y=a
  }
  if(within(canopy,x-b.dx*.2,z-b.dz*.2)){
    const h=group(g,x-b.dx*.4,y+eaves-.9,z-b.dz*.4,a+Math.PI)
    box(h,black,0,.38,0,.03,.5,.03)
    box(h,black,0,0,0,1.5,.36,.12)
    screens.push({n:b.n,face:sign(h,'',0,0,.065,1.4,.3,'#101214','#ff7a2a',false,{own:true})}) // redrawn (B1706)
  }
}
function bench(g,x,z,a,y,extras,seats){
  const b=group(g,x,y,z,a)
  box(b,orange,0,.45,0,1.9,.08,.45);box(b,orange,0,.8,-.2,1.9,.55,.06)
  for(const u of [-.8,.8])box(b,0x2a2d31,u,.22,0,.08,.44,.4)
  extras.push(slab(x,z,1.9,.5,y+.5,a));seats.push(seat(x,z,a,0,.02,y+.49,1.9,Math.PI))
}
// The departures board by the door on the platform: the coaches (B1406: six lines from bays 4–9) from the
// timetable they really keep, on the city's clock, and the bay.
const rows=6
let screen=null
const boardCanvas=document.createElement('canvas');boardCanvas.width=640;boardCanvas.height=360
const boardMap=new T.CanvasTexture(boardCanvas);boardMap.colorSpace=T.SRGBColorSpace;boardMap.anisotropy=4
function departures(){
  const r=town.transit?.network?.routes,b=bays.find(q=>q.n===coachBay)
  if(!r||!town.transit.clock)return []
  const now=town.transit.clock()
  return departuresAt(r.filter(isCoach),b.x+b.dx*8,b.z+b.dz*8,now,rows,60).map(d=>({
    time:cityTime(d.leaves),to:d.to.toUpperCase(),bay:operator(d).bay,line:operator(d).company}))
}
function drawBoard(list){
  const c=boardCanvas.getContext('2d'),W=boardCanvas.width
  c.fillStyle='#0d0f12';c.fillRect(0,0,W,360)
  c.fillStyle='#f2601b';c.fillRect(0,0,W,52)
  c.fillStyle='#fff';c.font='900 30px DM, Arial';c.textBaseline='middle';c.fillText('VÄLJUMISED',18,27)
  c.font='700 20px DM, Arial';c.textAlign='right';c.fillText('PERROON',W-16,28);c.textAlign='left'
  c.font='800 28px DM, Arial'
  list.slice(0,rows).forEach((d,i)=>{
    const y=80+i*49
    c.fillStyle='#ffb347';c.fillText(d.time,18,y)
    c.fillStyle='#f4f4f0';c.fillText(d.to+' · '+d.line,118,y,430)
    c.fillStyle='#ff7a2a';c.textAlign='right';c.fillText(String(d.bay),W-28,y);c.textAlign='left'
  })
  if(!list.length){c.fillStyle='#8c9196';c.fillText('Ootame sõiduplaani…',18,110)}
  boardMap.needsUpdate=true
}
function board(g,y,extras){
  const w=platform,[x,z]=along(w,w.l*.62,2.3)
  const a=Math.atan2(w.nx,w.nz),b=group(g,x,y,z,a)
  for(const u of [-1.1,1.1])box(b,black,u,1.1,0,.1,2.2,.1)
  box(b,black,0,2.05,0,2.7,1.6,.14)
  for(const k of [-1,1]){
    const m=new T.Mesh(new T.PlaneGeometry(2.5,1.4),new T.MeshBasicMaterial({map:boardMap}))
    m.position.set(0,2.05,k*.075);m.rotation.y=k>0?0:Math.PI;m.userData.tileGeometry=true;b.add(m)
  }
  extras.push(slab(x,z,2.7,.3,y+2.9,a))
  return {x,z}
}

// B1982: in steps: all at once it held one picture of a drive past it up by 15 ms, a phone's by 150. Not shown until it is whole.
export function* build(y){
  const g=group(outside,0,0,0);g.visible=false;if(making)making.g=g
  const m=materials(),solids=[],extras=[],seats=[],screens=[]
  // The house: white render under the metal, a dark flat roof.
  yield
  g.add(prism(house,y-1.5,y+top-.02,[m.roof,m.walls]))
  const skin=sheet()
  for(const w of walls(house)){if(late())yield;facade(g,skin,w,y,yard(w))}
  g.add(skin.mesh(m.metal))
  // The letters on the parapet: the long front, the yard side and the Lastekodu wing.
  const longest=walls(house).filter(w=>w!==front).sort((a,b)=>b.l-a.l)
  for(const [w,s,size] of [[front,front.l-30,30],[longest.find(yard),null,22],[longest.find(w=>!yard(w)&&w.l>9&&w.l<40),null,11]]){
    if(!w)continue
    yield
    const [x,z]=along(w,s??w.l/2,.36),l=group(g,x,y+top-1.3,z,Math.atan2(w.nx,w.nz))
    sign(l,'BUSSIJAAM',0,0,0,size,Math.min(3.6,size*.13),'rgba(0,0,0,0)','#ff5a14')
  }
  yield
  extras.push(...entrance(g,solids,y));yield
  // Platforms: paving a step up from the tarmac under the whole roof; the yard in tarmac.
  g.add(prism(canopy,y-.6,y+.15,m.paving,4))
  const yardPlate=prism(ground,y-.4,y+.02,m.asphalt);g.add(yardPlate)
  yield
  roof(g,y,extras)
  for(const b of bays){if(late())yield;bay(g,b,y,extras,screens)}
  // Orange benches along the glass, between the doors.
  for(const w of walls(house).filter(yard))for(let s=6;s<w.l-4;s+=11){
    if(late())yield
    const [x,z]=along(w,s,1.6);if(within(canopy,x,z))bench(g,x,z,Math.atan2(w.nx,w.nz),Math.max(y+.1,town.height(x,z)),extras,seats)
  }
  // B1407: the glass doors into the waiting hall, an orange header over each (busstation-hall.js).
  for(const q of gates){
    if(late())yield
    const [x,z]=along(platform,q.s,.2),d=group(g,x,y,z,Math.atan2(platform.nx,platform.nz))
    box(d,frame,0,3.05,.05,2.6,.3,.2);for(const k of [-1,1])box(d,0xbcd6e2,k*.55,1.4,.06,1.04,2.7,.03)
    sign(d,'OOTESAAL · KASSA',0,3.05,.16,2.4,.26,'#f2601b','#ffffff')
  }
  const at=board(g,y,extras)
  yield;yield* batching(g)
  g.visible=true
  solids.push(lineSolid(house,y+top),lineSolid(canopy,y+eaves+.5,y+eaves),lineSolid(canopy,y+.15))
  return {g,solids,extras,seats,screens,board:at,y}
}
let built=null,making=null // making: {stamp, y, work, g} until it is built
const turn=sharer(1.5)
const middle=house.reduce((m,[x,z])=>[m[0]+x/house.length,m[1]+z/house.length],[0,0])
// B1407: the level the house stands on, for the hall's doors (busstation-hall.js).
export const station={y:null}
function stamp(){
  let s=''
  for(const k of keys){const t=town.tiles.get(k);if(!t?.built)return null;s+=t.built+'|'}
  return s
}
onFrame(488,()=>{
  if(p.room!=='city'&&!making)return seldom
  const s=stamp()
  if(making){
    if(making.stamp!==s){if(making.g)dispose(making.g);making=null}
    else return further()
  }
  if(built&&built.stamp===s){
    const t=town.tiles.get(keys[0])
    if(!t.solids.includes(built.solids[0]))t.solids.push(...built.solids)
    return seldom // a tile that comes, goes or is built wakes it
  }
  if(built){dispose(built.g);setExtras('busstation',[]);setBenches('busstation',[]);built=null;station.y=null}
  if(!s)return seldom
  // Level on the lowest ground under the house, so nothing floats; walls and plates reach below.
  const y=Math.min(...[...house,...canopy].map(([x,z])=>town.height(x,z)))
  making={stamp:s,y,work:null,g:null};making.work=build(y)
  further()
})
// A step of it in a picture that has room; all of it where somebody stands by it.
function further(){
  const {stamp:s,y,work}=making;let done,value
  try{if(Math.hypot(p.x-middle[0],p.z-middle[1])<120&&!(p.ride&&Math.abs(p.speed||0)>8)){done=true;value=finish(work)}
  else{
    if(!turn.may())return
    const t=performance.now();begin();({done,value}=work.next());turn.done(performance.now()-t)
  }}catch(e){if(making.g)dispose(making.g);making=null;throw e}
  if(!done)return
  making=null;built={stamp:s,...value};station.y=y
  town.tiles.get(keys[0]).solids.push(...built.solids)
  setExtras('busstation',built.extras);setBenches('busstation',built.seats)
  drawn='';said.length=0
}
// The screens and the board change only when the next departure does.
// B1982: two of the screens at each look.
let drawn=''
const said=[]
onUi(471,()=>{
  if(!built)return
  for(let k=0;k<2&&said.length;k++)redraw(...said.shift())
  const list=departures(),text=JSON.stringify(list)
  if(text===drawn)return
  drawn=text;drawBoard(list)
  said.length=0
  for(const s of built.screens){
    const next=list.find(d=>d.bay===s.n)
    said.push([s.face,next?next.time+' '+next.to:'BAY '+s.n])
  }
})
function redraw(face,text){
  const map=face.material.map,c=map.image,x=c.getContext('2d')
  x.clearRect(0,0,c.width,c.height);x.fillStyle='#101214';x.fillRect(0,0,c.width,c.height)
  x.fillStyle='#ff7a2a';x.font='900 '+c.height*.6+'px DM, Arial';x.textAlign='center';x.textBaseline='middle'
  x.fillText(text,c.width/2,c.height*.52,c.width*.9);map.needsUpdate=true
}
testApi({busstation:{
  built:()=>!!built,y:()=>built?.y,
  house,canopy,bays:bays.map(({n,x,z,dx,dz})=>({n,x,z,dx,dz})),door,aisle,coachBay,board:()=>built?.board,
  departures,
  parts:()=>{let n=0;built?.g.traverse(o=>{if(o.isMesh)n+=o.isInstancedMesh?o.count:1});return n},
  under:(x,z)=>within(canopy,x,z)
}})
