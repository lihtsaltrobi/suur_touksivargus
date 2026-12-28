import {way} from '../../room-door.js'
import {layer} from '../../pad-extras.js'
import {forLayer} from '../../pad-rules.js'
import {pad} from '../../rumble.js'
import {T,box,cyl,orb,group,batch,dispose,white,ink} from '../../art.js'
import {solid} from '../../city.js'
import {place as piece} from '../../furniture-model.js'
import {catalog,room,maxItems,flatPrice,fresh,snap,rotate,bounds,canPlace,validLayout} from './layout.js'
import {rooms} from './ceiling.js'
import {panel} from './panel.js'
import {wardrobe} from './wardrobe.js'
import {toward,linearRate} from '../../frame-rules.js'
import {korter,validHome} from '../../homelock-rules.js'

// Your own flat behind the KORTER door in the office. main.js sells the key
// (the only payment); the first entry with it claims an empty flat on the
// server. The server keeps one layout per browser key. Everyone in the room
// sees only their own flat, so other players' flats stay private.
export const manifest={name:'Korter',at:[-5.3,7],door:true,price:flatPrice,icon:'⌂',color:0xbb7eff,peaceful:true}
// B912: a bought home from the estate agency (plugins/maakler) reuses this room with its own size,
// title and storage: opts={room,title,load,save}; without opts it is Korter 62 on the server.
let opts=null,rm=room
let w,layout,status,flat,shell,things,plate,ghost,ui,design,holding,turn,selected,drag,undo,timer,dirty,asked,seen,netId,yaw,turned,distance,stand,cam,buying,robe
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),pointer=new T.Vector2()
let sessionKey
// B871: the door's lock (homelock.js, reached as w.homelock so this file still loads in node). lockId: the home whose
// door this is, for its owner; visitor: in someone else's open home (homelock.js visit), only to look: no design,
// wardrobe, kitchen or saving. pending: Korter 62's visit, for enter.
let lockId=null,visitor=false,lamp=null,pending=null,doorNet=null,guestNet=null
const door=()=>w?.homelock
export function guest(o){pending=o}
const doorAt=()=>({x:doorX,z:rm.depth/2-.6})
// B2063: the door stands in the middle of its wall, or where furniture or a partition is in its way, at the nearest free
// place beside it, so that one can always walk out. Saved furniture stays where it is.
let doorX=0
const freeAt=(x,D,deep)=>{
  const hits=(u,v,a,b)=>Math.abs(u-x)<a/2+.55&&v+b/2>D/2-deep
  return !(rm.walls||[]).some(q=>hits(q.x,q.z,q.w,q.d))&&!layout.items.some(o=>{const {w,d}=bounds(o);return !catalog[o.t].flat&&hits(o.x,o.z,w,d)})
}
function doorPlace(){
  for(const deep of [1.5,1])for(let n=0;n<=rm.width/2-.8;n+=.25)for(const x of n?[n,-n]:[0])if(freeAt(x,rm.depth,deep))return x
  return 0
}
// A random key made once and kept in this browser. It never leaves it except to this server.
function secret(){
  const make=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,'-').replace(/\//g,'_')
  try{
    let k=localStorage.getItem('flatKey')
    if(!/^[\w-]{22,64}$/.test(k||'')){k=make();localStorage.setItem('flatKey',k)}
    return k
  }catch{return sessionKey||=make()}
}
const send=msg=>w.net.send({apartment:{open:secret(),...msg}})

// B1828: the pieces of the shared collection (furniture-model.js) carry the names of the catalogue.
function furniture(g,t){
  piece(g,t)
  if(t!=='glass')return
  const pane=new T.Mesh(new T.BoxGeometry(1.46,.02,.48),new T.MeshStandardMaterial({color:0x9fe0e8,transparent:true,opacity:.4,roughness:.05}))
  pane.position.y=.41;pane.userData.own=true;g.add(pane)
}
// Lamps of plain light, added once the still parts have become one mesh.
const kept=[]
function haloMap(){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),f=g.createRadialGradient(32,32,4,32,32,32)
  f.addColorStop(0,'#fff');f.addColorStop(.25,'#ffffff99');f.addColorStop(1,'#fff0');g.fillStyle=f;g.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
}
const shade=(hex,f)=>new T.Color(hex).multiplyScalar(f).getHex()
// B1559: a home's floor plan (plugins/maakler/rules.js plan): partitions with door gaps, the terrace's glass wall
// and deck, the sauna with its benches and stove, and in a peldik the worn wallpaper and a bare bulb.
function drawPlan(plan,H,wall){
  const W=rm.width,D=rm.depth,wood=0xb98a55,dark=0x7d5a36
  for(const b of plan.walls){
    const width=b.w||.12,depth=b.d||.12
    if(b.glass&&!design){
      for(let i=0;i<=Math.round(width/1.5);i++)box(shell,0xdfe5ea,b.x-width/2+Math.min(width,i*1.5),H/2,b.z,.06,H,.08)
      box(shell,0xdfe5ea,b.x,H-.05,b.z,width,.1,.08);box(shell,opts?.sky||0x9fd3ef,b.x,H/2,b.z,width,H,.02)
    }else box(shell,b.wood?wood:wall,b.x,H/2,b.z,width,H,depth)
    w.solids.push(solid(b.x,b.z,width,depth,4))
  }
  if(design)return
  for(const z of plan.zones){
    if(z.kind==='terrass'){
      box(shell,0x9a7350,z.x,.012,z.z,z.w,.024,z.d)
      for(let x=-z.w/2+.15;x<z.w/2;x+=.3)box(shell,dark,z.x+x,.026,z.z,.02,.004,z.d)
    }
    if(z.kind==='saun'){
      const x0=z.x-z.w/2,z0=z.z-z.d/2
      box(shell,wood,z.x,.006,z.z,z.w,.012,z.d)
      // Two tiers of benches along the outer wall, the stove with its stones by the door, a bucket.
      box(shell,wood,x0+.35,.45,z.z,.7,.08,z.d);box(shell,dark,x0+.35,.22,z.z,.66,.44,z.d-.1)
      box(shell,wood,x0+.95,.9,z.z-.2,.5,.08,z.d-.4);box(shell,dark,x0+.95,.45,z.z-.2,.46,.9,z.d-.5)
      box(shell,0x3a3a3c,x0+1.8,.4,z0+.4,.6,.8,.6)
      for(let i=0;i<6;i++)orb(shell,0x8b8b88,x0+1.6+(i%3)*.2,.86,z0+.3+Math.floor(i/3)*.2,.1,.08,.1)
      cyl(shell,0x8a5a3c,x0+1.7,.15,z.z+z.d/2-.5,.25,.3,.25)
      w.solids.push(solid(x0+.65,z.z,1.3,z.d,1),solid(x0+1.8,z0+.4,.6,.6,1))
    }
  }
  if(plan.worn){
    // Worn wallpaper: faded patches and a torn strip on each wall; a bare bulb on its wire.
    const patch=(x,z,a,wd,ht,y,c)=>{const g=group(shell,x,y,z,a);box(g,c,0,0,0,wd,ht,.012)}
    patch(-W/2+.6,-D/2+.01,0,.8,1.1,1.6,0xb9a56f);patch(W/2-.45,-D/2+.01,0,.5,.7,.9,0xe3d6aa)
    patch(-W/2+.01,D/4,Math.PI/2,.7,1,1.5,0xb9a56f);patch(W/2-.01,-D/4,-Math.PI/2,.6,.4,2.1,0xe8dcb4)
    patch(W/2-.01,D/4,-Math.PI/2,.3,1.4,1.2,0xa8925e);patch(-W/2+.7,D/2-.01,Math.PI,.6,.5,2,0xb9a56f)
    // Its bulb hangs from the ceiling (lid).
    // The old radiator under the window.
    box(shell,0xd8d2c4,W>=8?W/4:0,.45,-D/2+.1,.9,.5,.08)
  }
}
// B2147: the ceiling over the rooms, never over a terrace, a cornice round it and a lamp in every room (ceiling.js). The view from
// above (design) has none.
function lid({back,front,lamps},H,worn){
  const W=rm.width,D=front-back,mid=(back+front)/2,white=worn?0xe2d8bd:0xf5f1e8,trim=worn?0xcfc3a4:0xffffff
  // On its own, for it throws no shadow: the rooms have their lamps, and the terrace keeps the noon sun.
  const top=box(shell,white,0,H+.08,mid,W+.4,.16,D+.4);shell.remove(top);top.castShadow=false;kept.push(top)
  for(const [x,z,a,b] of [[0,back+.06,W,.08],[0,front-.04,W,.08],[-W/2+.04,mid,.08,D],[W/2-.04,mid,.08,D]])box(shell,trim,x,H-.05,z,a,.1,b)
  if(worn){box(shell,0xc9b98c,W/2-.9,H-.002,back+.8,1.1,.006,.8);box(shell,0xb9a87a,W/2-.8,H-.004,back+.7,.6,.006,.5)} // a leak, long dry
  for(const q of lamps){
    if(worn){box(shell,ink,q.x,H-.2,q.z,.012,.4,.012);cyl(shell,0x3a3a3c,q.x,H-.02,q.z,.14,.04,.14);cyl(shell,0x3a3a3c,q.x,H-.4,q.z,.06,.08,.06);continue}
    cyl(shell,q.wood?0x7d5a36:0xd9d3c6,q.x,H-.03,q.z,q.r*2+.08,.06,q.r*2+.08)
  }
  const list=lamps.map(q=>worn?[q.x,H-.48,q.z,.07]:[q.x,H-.07,q.z,q.r])
  const glow=new T.InstancedMesh(new T.SphereGeometry(1,16,8),new T.MeshBasicMaterial({color:0xfff0cc,fog:false}),list.length),m=new T.Matrix4()
  list.forEach(([x,y,z,r],i)=>glow.setMatrixAt(i,m.makeScale(r,worn?r*1.3:.05,r).setPosition(x,y,z)))
  // The light round a lamp on the ceiling.
  const halo=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(Math.PI/2),new T.MeshBasicMaterial({map:haloMap(),color:0xffe2ac,transparent:true,opacity:.75,depthWrite:false,fog:false}),list.length)
  list.forEach(([x,,z,r],i)=>halo.setMatrixAt(i,m.makeScale(worn?1.8:r*7,1,worn?1.8:r*7).setPosition(x,H-.012,z)))
  for(const o of [glow,halo]){o.userData.own=true;o.name='Laelamp';o.frustumCulled=false;kept.push(o)}
}
function build(){
  if(shell)dispose(shell)
  shell=group(w.root);w.solids.length=0
  const W=rm.width,D=rm.depth,H=design?.3:2.8,wall=new T.Color(layout.wall).getHex(),tint=new T.Color(layout.tint).getHex()
  box(shell,tint,0,-.1,0,W,.2,D)
  const line=shade(tint,.78),f=layout.floor
  if(f==='wood')for(let z=-D/2+.25;z<D/2;z+=.25)box(shell,line,0,.002,z,W,.004,.015)
  if(f==='tile')for(const [n,len,across] of [[W,D,1],[D,W,0]])for(let i=-n/2+.5;i<n/2;i+=.5)box(shell,line,across?i:0,.002,across?0:i,across?.02:len,.004,across?len:.02)
  if(f==='concrete')for(let x=-W/2+2;x<W/2;x+=2)box(shell,line,x,.002,0,.03,.004,D)
  const plan=rm.plan
  // B1222: lamplight (near-light.js) instead of the noon sun over the open top; a terrace has the sky.
  // B2147: under a ceiling, whose lamps it is; a terrace outside its glass wall keeps the sky and the sun.
  const under=rooms(rm,plan),low=under.back
  w.lid=design?null:{y:H,back:low}
  w.shell=design?null:{place:{kind:'kodu'},h:H+.8,size:{half:W/2+.4,back:low>-D/2?low:-D/2-.4}}
  for(const [x,z,width,depth,inner] of [[0,-D/2-.1,W+.4,.2,[0,1]],[0,D/2+.1,W+.4,.2,[0,-1]],[-W/2-.1,0,.2,D,[1,0]],[W/2+.1,0,.2,D,[-1,0]]]){
    // B1559: a terrace's outer wall is a railing with the sky above it.
    if(plan?.terrace&&inner[1]===1&&!design){
      box(shell,white,x,.55,z,width,1.1,depth);box(shell,opts?.sky||0x9fd3ef,x,1.1+(H-1.1)/2,z-.05,width,H-1.1,.04)
    }else box(shell,wall,x,H/2,z,width,H,depth)
    box(shell,white,x+inner[0]*.11,.06,z+inner[1]*.11,inner[0]?.02:width,.12,inner[1]?.02:depth)
    w.solids.push(solid(x,z,width,depth,4))
  }
  if(plan)drawPlan(plan,H,wall)
  if(!design)lid(under,H,plan?.worn)
  if(!design){doorX=doorPlace();if(w.ways?.[0])w.ways[0].x=doorX}
  if(!design){
    // Two windows a quarter in from each side (x=±3 in Korter 62), one in a narrow room; none on a terrace's railing.
    for(const s of plan?.terrace?[]:W>=8?[-1,1]:[0]){
      box(shell,opts?.sky||0x9fd3ef,s*W/4,1.6,-D/2+.01,2,1.3,.03)
      box(shell,white,s*W/4,1.6,-D/2+.03,.06,1.3,.03)
      box(shell,white,s*W/4,.93,-D/2+.08,2.2,.06,.16)
    }
    box(shell,0x8a5a3c,doorX,1.05,D/2-.01,1,2.1,.03)
    box(shell,0xe6d3a8,doorX+.38,1.05,D/2-.04,.05,.05,.05)
  }else box(shell,0xffca28,rm.spawn.x,.003,rm.spawn.z,.5,.006,.5)
  things=layout.items.map((item,i)=>{
    const g=group(shell,item.x,0,item.z,item.r*Math.PI/2),{w:width,d}=bounds(item),spec=catalog[item.t]
    furniture(g,item.t);g.userData.i=i;g.userData.t=item.t
    if(design)batch(g) // each a mesh of its own, to be clicked and dragged; else the home is one mesh (B1828)
    if(!spec.flat)w.solids.push(solid(item.x,item.z,width,d,spec.h))
    return g
  })
  batch(shell)
  for(const o of kept)shell.add(o)
  kept.length=0
  // B871: the lock's lamp by the handle: red locked, green open (tick keeps its colour).
  if(!design){
    lamp=new T.Mesh(new T.BoxGeometry(.1,.16,.03),new T.MeshBasicMaterial({color:0xd03030}))
    lamp.position.set(doorX+.38,1.3,D/2-.05);lamp.userData.own=true;shell.add(lamp)
  }else lamp=null
}
function changed(){
  build();dirty=true
  clearTimeout(timer);timer=setTimeout(save,600)
}
function save(){
  clearTimeout(timer);timer=null
  if(visitor)return
  if(dirty&&status==='ready'&&opts){opts.save(layout);dirty=false}
  else if(dirty&&status==='ready')send({save:layout})
}
function act(fn){
  undo.push(JSON.stringify(layout));if(undo.length>60)undo.shift()
  fn();changed()
}
function setGhost(t){
  if(ghost)dispose(ghost)
  holding=t;ghost=null;turn=0
  if(t){ghost=group(w.root);ghost.visible=false;furniture(ghost,t);batch(ghost);ghost.userData.item=null}
}
function setDesign(on){
  if(on&&robe.on)return
  if(on&&status!=='ready')return w.toast('Opening your flat')
  if(on===design)return
  design=on;selected=null;drag=null
  if(on){
    stand={x:w.p.x,y:w.p.y,z:w.p.z,a:w.p.a}
    if(document.pointerLockElement)document.exitPointerLock()
    w.keys.clear();addEventListener('keydown',designKey,true)
  }else{removeEventListener('keydown',designKey,true);save()}
  document.body.classList.toggle('apt-on',on)
  build();setGhost(null)
}
function rotateIt(){
  if(holding)return turn=(turn+1)%4
  if(selected==null)return
  const next=rotate(layout.items[selected],rm)
  if(!canPlace(next,layout.items.filter((o,i)=>i!==selected),rm))return w.toast('No room to turn it')
  act(()=>{layout.items[selected]=next})
}
function remove(){
  if(selected==null)return w.toast('Select an item first')
  const i=selected;selected=null
  act(()=>layout.items.splice(i,1))
}
function undoLast(){
  if(!undo.length)return w.toast('Nothing to undo')
  layout=JSON.parse(undo.pop());selected=null;changed()
}
const turnView=s=>{yaw+=s*Math.PI/2}
function designKey(e){
  const k=e.code
  if(!design||document.querySelector('dialog[open]')||['KeyX','KeyH','KeyM','KeyV','KeyC'].includes(k))return
  e.stopPropagation()
  if(e.repeat)return
  if(k==='KeyR')rotateIt()
  else if(k==='Delete'||k==='Backspace')remove()
  else if(k==='KeyZ')undoLast()
  else if(k==='KeyQ'||k==='KeyE')turnView(k==='KeyQ'?1:-1)
  else if(k==='Escape'){if(holding)setGhost(null);else if(selected!=null)selected=null;else setDesign(false)}
  else if(k==='KeyB'||k==='Enter')setDesign(false)
  else return
  e.preventDefault()
}
// Where the pointer meets the floor, and which item it is on.
function aim(e){
  if(!cam)return null
  pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1)
  ray.setFromCamera(pointer,cam)
  return ray.ray.intersectPlane(ground,new T.Vector3())
}
function itemAt(){
  for(const hit of ray.intersectObjects(things,true)){
    let o=hit.object
    while(o&&o.userData.i==null)o=o.parent
    if(o)return o.userData.i
  }
  return null
}
function down(e){
  if(!e.isPrimary)return
  const hit=aim(e)
  if(!hit)return
  try{ui.pad.setPointerCapture(e.pointerId)}catch{} // the controller's pointer (pad-cursor.js) is none of the browser's
  if(holding){
    const item=snap(holding,turn,hit.x,hit.z,rm)
    if(layout.items.length>=maxItems)return w.toast('The flat is full · '+maxItems+' items')
    if(!canPlace(item,layout.items,rm))return w.toast('No room there')
    act(()=>layout.items.push(item))
    selected=layout.items.length-1;setGhost(null)
    return
  }
  selected=itemAt()
  if(selected!=null){
    const item=layout.items[selected]
    drag={i:selected,dx:hit.x-item.x,dz:hit.z-item.z,item}
  }
}
function moved(e){
  const hit=aim(e)
  if(!hit)return
  if(ghost){
    const item=ghost.userData.item=snap(holding,turn,hit.x,hit.z,rm)
    ghost.visible=true;ghost.position.set(item.x,0,item.z);ghost.rotation.y=turn*Math.PI/2
  }
  if(drag){
    const old=layout.items[drag.i]
    drag.item=snap(old.t,old.r,hit.x-drag.dx,hit.z-drag.dz,rm)
    things[drag.i].position.set(drag.item.x,0,drag.item.z)
  }
}
function up(){
  if(!drag)return
  const {i,item}=drag,old=layout.items[i]
  drag=null
  if(item.x===old.x&&item.z===old.z)return
  if(canPlace(item,layout.items.filter((o,j)=>j!==i),rm))act(()=>{layout.items[i]=item})
  else{things[i].position.set(old.x,0,old.z);w.toast('No room there')}
}
function colour(name,value,final){
  if(!/^#[0-9a-f]{6}$/i.test(value)||!design)return
  if(final){
    const before=colour.before||JSON.stringify(layout)
    colour.before=null
    layout[name]=value
    if(before!==JSON.stringify(layout)){undo.push(before);changed()}
  }else{
    colour.before||=JSON.stringify(layout)
    layout[name]=value;build()
  }
}
// B1624: the server charges the key's price when it makes the flat (the door only checks the cash).
function claim(){
  if(buying)return
  buying=true;send({buy:true})
}
export function enter(world,o=null){
  // B871: a visit to someone's Korter 62 comes with its owner's furniture (homelock.js), not this browser's flat.
  if(!o&&pending){const g=pending;o={guest:true,id:korter,title:'Korter 62 · '+(g.host||'')+' kodu',load:()=>validLayout(g.layout)||fresh()}}
  pending=null
  visitor=!!o?.guest;lockId=visitor?null:o?(validHome(o.id)?o.id:null):korter
  opts=o;rm=o?.room||room
  w=world;layout=o?o.load():fresh();status=o?'ready':'loading';flat=null;design=false;holding=null;selected=null;drag=null;undo=[];dirty=false;buying=false
  yaw=turned=0;distance=Math.max(8,Math.min(22,1.3*Math.max(rm.width,rm.depth)));seen=w.net.apartment;netId=w.net.id;cam=null;shell=null
  w.warp(rm.spawn.x,rm.spawn.z)
  build();way(w,doorX,rm.depth/2,Math.PI,{half:.5,draw:false}) // the door build() draws, with its lock's lamp
  plate=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.45,depthWrite:false}))
  plate.userData.own=true;plate.visible=false;w.root.add(plate)
  ui=panel({design:()=>setDesign(true),pick:t=>{selected=null;setGhost(holding===t?null:t)},rotate:rotateIt,remove,undo:undoLast,
    turn:()=>turnView(1),done:()=>setDesign(false),floor:f=>{if(layout.floor!==f)act(()=>{layout.floor=f})},colour})
  ui.pad.addEventListener('pointerdown',down)
  ui.pad.addEventListener('pointermove',moved)
  ui.pad.addEventListener('pointerup',up)
  ui.pad.addEventListener('pointercancel',up)
  ui.pad.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(8,Math.min(22,distance+e.deltaY*.01))},{passive:false})
  robe=wardrobe(w,rm)
  asked=performance.now()
  doorNet=null;guestNet=w.net.id
  if(!o)send({})
}
// B912: place one item from code (tests and the agency's furnished homes), with the same checks as a click.
export function place(t,x,z,r=0){
  const item=snap(t,r,x,z,rm)
  if(status!=='ready'||!catalog[t]||layout.items.length>=maxItems||!canPlace(item,layout.items,rm))return false
  act(()=>layout.items.push(item));return true
}
export const items=()=>layout?.items.map(o=>({...o}))||[]
// Players in other flats share the room ID but not the flat.
// B871: with a home's tag (homelock.js) those who share it are in, owner and visitors alike.
export const hidden=q=>{const t=door()?.homeTag();return t?q.home!==t:opts?true:!!flat&&q.flat!==flat}
layer('robe',{on:()=>!!robe?.on,el:()=>document.getElementById('robe'),back:()=>robe.close(false),turn:(x,y,dt)=>robe.turn(x*2.4*dt,-y*2*dt)})
layer('design',{cursor:true,on:()=>!!design,zoom:(by,dt)=>{distance=Math.max(8,Math.min(22,distance-by*9*dt))}})
export function key(k){if(k==='KeyB'&&!visitor)setDesign(!design)}
// The design view looks down at the floor plan from one of four corners.
export function view(camera){
  cam=camera
  if(!design)return robe.view(camera)
  const pitch=1.02,a=turned+Math.PI/4
  camera.position.set(Math.sin(a)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,Math.cos(a)*Math.cos(pitch)*distance)
  camera.lookAt(0,0,0)
  return true
}
function reply(a){
  if(a.flat)flat=a.flat
  if(a.op==='open'&&status==='loading'){
    layout=a.layout||fresh();build()
    if(a.layout)status='ready'
    else claim()
  }else if(a.op==='buy'){
    buying=false
    if(a.error||!a.layout){status='none';return w.toast(a.error||'Could not open your flat')}
    if(status!=='ready')w.toast('Your own flat · B to design it')
    status='ready';layout=a.layout;build()
  }else if(a.op==='save'){
    if(a.error)w.toast('Not saved · '+a.error)
    else if(!timer)dirty=false
  }else if(a.error)w.toast(a.error)
}
export function tick(dt){
  const a=w.net.apartment
  if(a&&a!==seen){seen=a;reply(a)}
  // After a reconnect the new socket learns the key again, and unsaved changes go out.
  if(!opts&&w.net.online&&(w.net.id!==netId||status==='loading'&&performance.now()-asked>3000)){
    netId=w.net.id;asked=performance.now()
    send(dirty&&status==='ready'?{save:layout}:{})
  }
  // B871: the server learns which home this is once it is open here (Korter 62: after its key, above), and again after
  // a reconnect; a visit ends with the connection it was granted on.
  if(lockId&&status==='ready'&&w.net.online&&w.net.id!==doorNet){doorNet=w.net.id;door()?.entered(lockId)}
  if(visitor&&w.net.id!==guestNet){guestNet=w.net.id;w.toast('Ühendus katkes · külaskäik lõppes');w.leave?.()}
  ui.show({ready:status==='ready'&&!design&&!visitor,holding,layout})
  turned+=(yaw-turned)*toward(linearRate(8),dt) // B1052
  if(design){
    Object.assign(w.p,stand);w.p.moving=false
    const item=drag?drag.item:holding?ghost?.userData.item:layout.items[selected]
    plate.visible=!!item
    if(item){
      const {w:width,d}=bounds(item),others=drag?layout.items.filter((o,j)=>j!==drag.i):layout.items
      plate.scale.set(width,.03,d);plate.position.set(item.x,.02,item.z)
      plate.material.color.set(!drag&&!holding?0xffca28:canPlace(item,others,rm)?0x23ed91:0xff334a)
    }
    const line='Design · pick furniture, click the floor to place · drag to move · R rotate · Del delete · Z undo · Q/E turn · B done'
    return pad.on?forLayer(line,'design',pad.xbox):line
  }
  plate.visible=false
  robe.tick()
  const shut=lockId?door()?.locked(lockId)??true:true
  lamp?.material.color.setHex(shut?0xd03030:0x2fbf5a)
  if(robe.on)return pad.on?forLayer('Riidekapp · vali riided · Enter kinnita · Esc loobu','robe',pad.xbox):'Riidekapp · vali riided · Enter kinnita · Esc loobu'
  if(status==='none'){
    w.prompt('E','Try again',claim)
    return 'Your flat could not be opened · X leave'
  }
  if(status==='loading')return 'Opening your flat · X leave'
  if(visitor){
    const seat=layout.items.find(o=>['sofa','armchair'].includes(o.t)&&w.distance(o)<1.7)
    if(seat)w.prompt('E','Istu',()=>w.toast('Mõnus'))
    return 'Külas · '+opts.title+' · vaata ringi · uks viib välja · X lahku'
  }
  // B871: the door's lock, from inside by the door.
  if(lockId&&w.distance(doorAt())<1.4){
    w.prompt('E',shut?'Ava uks lukust · külalised pääsevad sisse':'Lukusta uks',()=>door()?.setLock(lockId,!shut))
    return (opts?opts.title:'Korter 62')+' · '+(shut?'🔒 uks on lukus · keegi teine sisse ei pääse':'🔓 uks on lahti · külalised pääsevad sisse')+' · X leave'
  }
  const rest=layout.items.find(o=>['sofa','armchair','bed'].includes(o.t)&&w.distance(o)<1.7)
  // B858: the wardrobe opens the clothes panel; its centre is a metre from the front of it.
  const robeAt=layout.items.find(o=>o.t==='wardrobe'&&w.distance(o)<1.6)
  // B862: the kitchen counter or stove opens the baking panel (pantry.js sets w.bake).
  const cook=layout.items.find(o=>(o.t==='counter'||o.t==='stove')&&w.distance(o)<1.4)
  if(robeAt)w.prompt('E','Riidekapp',()=>robe.open(robeAt))
  else if(cook)w.prompt('E','Küpseta',()=>w.bake('kitchen'))
  else if(rest)w.prompt('E',rest.t==='bed'?'Nap':'Sit down',()=>{w.stats.health=Math.min(100,w.stats.health+10);w.toast(rest.t==='bed'?'Rested':'Comfy')})
  return (opts?opts.title:'Your flat')+(lockId?' · '+(shut?'🔒 lukus':'🔓 lahti'):'')+' · '+layout.items.length+' items · B design · X leave'
}
export const canDress=()=>!!w&&!design&&!robe.on
export function exit(){
  if(design){removeEventListener('keydown',designKey,true);design=false}
  robe.close(false)
  save();ui.remove();clearTimeout(timer);door()?.left()
  w=layout=shell=things=plate=ghost=ui=cam=stand=drag=robe=opts=lamp=lockId=null;rm=room;visitor=false
}
