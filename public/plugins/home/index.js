import {way} from '../../room-door.js'
import {layer} from '../../pad-extras.js'
import {forLayer} from '../../pad-rules.js'
import {pad} from '../../rumble.js'
import {T,box,cyl,orb,group,batch,dispose,white,ink} from '../../art.js'
import {solid} from '../../city.js'
import {furniture} from './piece.js'
import {catalog,room,limitOf,maxAside,flatPrice,fresh,snap,snapFine,rotate,angle,lift,bounds,high,whyNot,canPlace,onGrid,onIt,carried,doorSpot,windowsOf,readLayout,wire,HIGH} from './layout.js'
import {spot,look,pointed,offer,blocked,facing,FAR} from './furnish.js'
import * as sound from '../../sound.js'
import {rooms} from './ceiling.js'
import {panel} from './panel.js'
import {wardrobe} from './wardrobe.js'
import {toward,linearRate} from '../../frame-rules.js'
import {priceOf,eur,countPaid,mostPieces} from './price-rules.js'
import {homeStyles,furnished as inStyle,zonesOf,inZone,roomNames} from './styles.js'
import {korter,validHome} from '../../homelock-rules.js'
import {neonSign} from './neon-sign.js'
import {keyOf} from './use-rules.js'
import {wear,tired} from './wear.js'
import {onFloor} from './layout.js'
import {framed,surface,wet,roofed} from './frame.js'
import {levelAt} from '../../luxury-kit.js'
import {vehicle} from '../../vehicles-art.js'
import {garage,carsIn} from '../../garage-state.js'

// Your own flat behind the KORTER door in the office. main.js sells the key
// (the only payment); the first entry with it claims an empty flat on the
// server. The server keeps one layout per browser key. Everyone in the room
// sees only their own flat, so other players' flats stay private.
export const manifest={name:'Korter',at:[-5.3,7],door:true,price:flatPrice,icon:'⌂',color:0xbb7eff,peaceful:true}
// B912: a bought home from the estate agency (plugins/maakler) reuses this room with its own size,
// title and storage: opts={room,title,load,save}; without opts it is Korter 62 on the server.
let opts=null,rm=room
let w,layout,status,flat,shell,things,plate,ghost,ui,design,selected,undo,timer,dirty,asked,seen,netId,yaw,turned,distance,stand,cam,buying,robe
const ray=new T.Raycaster(),pointer=new T.Vector2()
// B2068: furnishing. design: from above, the player stands still and the pointer points. inside: on foot in the room, with the point
// in the middle of the picture. Both share the thing in the hand, the rules and the undo:
// hand {t, r, a: how it is turned, turned: by the player's own will, from: its place in layout.items (it stays there until it is
// put down, so nothing is lost if the page goes away), aside: its place among what is set aside, on: what stands on it, others: the rest}.
let inside=false,hand=null,offered=null,why='',at=-1,fineKey=false,fineOn=false,drag=null,later=null,told=false,relock=false
const me={x:0,z:0,a:0},eye=new T.Vector3(),gaze=new T.Vector3(),was={x:NaN,y:0,z:0,mx:0,mz:0,turn:0,fine:false}
const fine=()=>fineKey||fineOn
let sessionKey
// B871: the door's lock (homelock.js, reached as w.homelock so this file still loads in node). lockId: the home whose
// door this is, for its owner; visitor: in someone else's open home (homelock.js visit), only to look: no design,
// wardrobe, kitchen or saving. pending: Korter 62's visit, for enter.
let lockId=null,visitor=false,lamp=null,pending=null,doorNet=null,guestNet=null
const door=()=>w?.homelock
export function guest(o){pending=o}
const doorAt=()=>rm.door?{x:rm.door.x,z:rm.door.z-.6}:{x:doorX,z:rm.depth/2-.6}
// B2074: a home of several floors at its real place (frame.js): w is then the world in the home's frame. here(): the floor one is on, for
// what furnishing asks; placed(): an item with the floor it was on.
let outer=null
const house=()=>rm.house||null,here=()=>rm.floors?rm.floors[w.level]:rm,placed=(q,o)=>rm.floors?onFloor({...q,f:o.f},rm):q,onThis=o=>!rm.floors||(o.f||0)===w.level
// B2063: where the door stands (layout.js doorSpot). Saved furniture stays where it is.
let doorX=0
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

// Lamps of plain light, added once the still parts have become one mesh.
const kept=[]
// B2077: what one does with the things here (use.js), fetched with the first home one goes into. A neon sign's words: item.s.
let use=null
function begin(){
  const world=w
  import('./use.js').then(m=>{
    if(w!==world||use||!shell)return
    use=m.using({w,turn:house()?.at.a||0,level:()=>w?.level||0,stands:house()&&((x,z)=>!!here().plan.zones.some(q=>Math.abs(x-q.x)<q.w/2&&Math.abs(z-q.z)<q.d/2)),layout:()=>layout,room:()=>rm,guest:visitor,clothes:o=>robe.open(o),
      write(o,s){const i=layout.items.findIndex(q=>q===o||keyOf(q)===keyOf(o));if(i<0||(layout.items[i].s||'')===s)return;act(()=>{const {s:old,...q}=layout.items[i];layout.items=layout.items.map((k,j)=>j===i?s?{...q,s}:q:k)})}})
    use.built()
  }).catch(e=>console.warn('home things',e?.message||e))
}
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
      // B2077: the high one by the wall, where one sits (use.js).
      box(shell,wood,x0+.35,.9,z.z,.7,.08,z.d);box(shell,dark,x0+.35,.43,z.z,.66,.86,z.d-.1)
      box(shell,wood,x0+.95,.45,z.z-.2,.5,.08,z.d-.4);box(shell,dark,x0+.95,.21,z.z-.2,.46,.42,z.d-.5)
      box(shell,0x3a3a3c,x0+1.8,.4,z0+.4,.6,.8,.6)
      for(let i=0;i<6;i++)orb(shell,0x8b8b88,x0+1.6+(i%3)*.2,.86,z0+.3+Math.floor(i/3)*.2,.1,.08,.1)
      cyl(shell,0x8a5a3c,x0+1.7,.15,z.z+z.d/2-.5,.25,.3,.25)
      w.solids.push(solid(x0+.65,z.z,1.3,z.d,1),solid(x0+1.8,z0+.4,.6,.6,1))
    }
  }
  const rooms=opts?.wear?.()
  if(rooms)wear({box:(...a)=>box(shell,...a),group:(...a)=>group(shell,...a),bare:box,rooms,plan,rm,wall,plain:!restyled(layout.wall)})
  if(plan.worn&&!restyled(layout.wall)&&tired(rooms)){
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
// B2076: a home done up in a style has no old wallpaper left.
const restyled=wall=>Object.values(homeStyles).some(s=>s.wall===wall)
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
// The cars in this home's garage: the owner's from the phone's list, a host's as the server says them (garage-state.js).
const cars=()=>rm.house?.cars.length?carsIn(rm.house.id,visitor):[]
let parked='',looked=0
function garageTick(dt){
  if((looked-=dt)<0){looked=.4;const now=JSON.stringify(cars().map(c=>[c.id,c.type,c.color,c.slot]));if(now!==parked){parked=now;if(!hand&&!drag&&!trial)build()}}
  if(visitor||design||inside||w.level)return
  let best=null,least=3.1 // from the middle of the car: before its nose one stands 2.6 m away; the nearest, as two stand side by side
  for(const c of cars()){const b=rm.house.cars[c.slot],d=b?w.distance(b):9;if(d<least){least=d;best=c}}
  return best?()=>garage.drive(best.id):undefined
}
// B2074: the house is drawn by the city (public/luxury.js); here only what stands in it. From above (design) the floor one is on, as a plan.
function buildHouse(){
  if(shell)dispose(shell)
  shell=group(w.root);things=[]
  const f=here(),y=f.y,k=rm.house.plan||[0xc5a075,0x54443a,0x9c8f7c]
  if(design){
    for(const q of f.plan.zones){box(shell,q.kind==='terrass'?0x9a7350:q.fixed?0x8d9196:k[0],q.x,y-.06,q.z,q.w,.12,q.d)}
    for(const b of rm.house.pools)if(levelAt(rm.house,b.y+.3)===w.level)box(shell,0x54c9dd,b.x,y-.03,b.z,b.w,.1,b.d) // over the terrace's floor
    for(const b of f.walls)box(shell,b.glass?0x9fd3ef:k[2],b.x,y+.2,b.z,b.w,b.low?.16:.4,b.d)
    for(const s of rm.house.stairs)if(s.f===w.level||s.f===w.level-1)for(let i=0;i<8;i++)if(s.f===w.level||(s.up>0?i:7-i)>2)box(shell,k[1],s.x+(s.way==='x'?(i-3.5)*s.w/8:0),y+.03,s.z+(s.way==='z'?(i-3.5)*s.d/8:0),s.way==='x'?.08:s.w,.06,s.way==='x'?s.d:.08)
  }
  const lay=[]
  layout.items.forEach((item,i)=>{
    if(hand&&(i===hand.from||hand.on.includes(item)))return
    const c=catalog[item.t];if(c.at==='floor'&&!c.flat)lay.push({x:item.x,z:item.z,w:c.w,d:c.d,h:c.h,a:angle(item),f:item.f})
    if(design&&!onThis(item))return
    const g=group(shell,item.x,lift(item),item.z,angle(item));if(item.s)neonSign(g,item.s);else furniture(g,item.t)
    g.userData.i=i;g.userData.t=item.t;if(design)batch(g);things.push(g)
  })
  for(const q of rm.house.floors)for(const z of q.zones)if(z.kind==='saun'){const x0=z.x-z.w/2,z0=z.z-z.d/2;lay.push({x:x0+.65,z:z.z,w:1.3,d:z.d,h:1,f:q.f},{x:x0+2.05,z:z0+.42,w:.6,d:.6,h:1,f:q.f})}
  if(!design||!w.level)for(const c of cars()){
    const b=rm.house.cars[c.slot];if(!b)continue
    const o=vehicle(shell,c.type,c.color);o.position.set(b.x,.02,b.z);o.rotation.y=b.a;lay.push({x:b.x,z:b.z,w:2,d:4.4,h:1.4,a:b.a,f:0})
  }
  w.lay(lay)
  batch(shell);w.luxury?.model()?.relight(rm.house,shell)
  if(!design){
    lamp=new T.Mesh(new T.BoxGeometry(.1,.16,.03),new T.MeshBasicMaterial({color:0xd03030}))
    lamp.position.set(rm.door.x+1.15,1.3,rm.door.z-.17);lamp.userData.own=true;shell.add(lamp)
  }else lamp=null
  outer.outside.visible=!design
  use?.built()
}
function build(){
  if(house())return buildHouse()
  if(shell)dispose(shell)
  shell=group(w.root);w.solids.length=0
  const W=rm.width,D=rm.depth,H=design?.3:HIGH,wall=new T.Color(layout.wall).getHex(),tint=new T.Color(layout.tint).getHex()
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
  // A lamp of the player's own hangs in place of the home's.
  if(!design)lid({...under,lamps:under.lamps.filter(q=>!layout.items.some(o=>catalog[o.t].at==='ceiling'&&Math.hypot(o.x-q.x,o.z-q.z)<q.r+.35))},H,plan?.worn&&tired(opts?.wear?.()))
  if(!design){doorX=doorSpot(layout.items,rm)??0;if(w.ways?.[0])w.ways[0].x=doorX}
  if(!design){
    // Two windows a quarter in from each side (x=±3 in Korter 62), one in a narrow room; none on a terrace's railing.
    for(const x of windowsOf(rm)){
      box(shell,opts?.sky||0x9fd3ef,x,1.6,-D/2+.01,2,1.3,.03)
      box(shell,white,x,1.6,-D/2+.03,.06,1.3,.03)
      box(shell,white,x,.93,-D/2+.08,2.2,.06,.16)
    }
    box(shell,0x8a5a3c,doorX,1.05,D/2-.01,1,2.1,.03)
    box(shell,0xe6d3a8,doorX+.38,1.05,D/2-.04,.05,.05,.05)
  }else box(shell,0xffca28,rm.spawn.x,.003,rm.spawn.z,.5,.006,.5)
  things=[]
  layout.items.forEach((item,i)=>{
    if(hand&&(i===hand.from||hand.on.includes(item)))return // in the hand
    const g=group(shell,item.x,lift(item),item.z,angle(item)),c=catalog[item.t]
    if(item.s)neonSign(g,item.s);else furniture(g,item.t)
    g.userData.i=i;g.userData.t=item.t
    if(design)batch(g) // each a mesh of its own, to be clicked and dragged; else the home is one mesh (B1828)
    if(c.at==='floor'&&!c.flat)w.solids.push(solid(item.x,item.z,c.w,c.d,c.h,angle(item)))
    things.push(g)
  })
  batch(shell)
  for(const o of kept)shell.add(o)
  kept.length=0
  // B871: the lock's lamp by the handle: red locked, green open (tick keeps its colour).
  if(!design){
    lamp=new T.Mesh(new T.BoxGeometry(.1,.16,.03),new T.MeshBasicMaterial({color:0xd03030}))
    lamp.position.set(doorX+.38,1.3,D/2-.05);lamp.userData.own=true;shell.add(lamp)
  }else lamp=null
  use?.built()
}
function changed(){
  build();dirty=true
  clearTimeout(timer);timer=setTimeout(save,250) // the server takes one in 120 ms
}
function save(){
  clearTimeout(timer);timer=null
  if(visitor||trial)return
  if(dirty&&status==='ready'&&opts){opts.save(layout);dirty=false}
  else if(dirty&&status==='ready')send({save:wire(layout)})
}
function act(fn,bought=null){
  if(trial)leave()
  undo.push({was:JSON.stringify(layout),bought});if(undo.length>60)undo.shift()
  fn();changed()
}
// ---- B2075: bought furniture (home-store.js, server/pieces.mjs).
let refunds=[] // purchases taken back: sold once the save has brought them to the store room
const spare=t=>w.pieces?.spare(t,layout)??0
const cost=()=>hand?.buy?' · '+eur(priceOf(hand.t)):''
// The layout without the bought pieces that are not the player's any more (sold on another page, or before an undo); the same object
// when all are there. What stood on them is set aside.
function owned(v){
  if(!w.pieces?.known)return v
  const cut=o=>priceOf(o.t)&&w.pieces.spare(o.t,out)<0,out={...v,items:[...v.items],...v.aside?{aside:[...v.aside]}:{}};let n=0
  for(const list of [out.aside||[],out.items])for(let i=list.length;i--;)if(cut(list[i])){list.splice(i,1);n++}
  if(!n)return v
  w.toast(n===1?'Üht ostetud eset ei ole enam sinu oma':n+' ostetud eset ei ole enam sinu omad')
  return readLayout(wire(out),rm)
}
function heard(m){
  if(!w||visitor)return
  if(m.refused&&m.home===homeId()){
    if(trial)leave()
    // Not kept: what the server has, stands.
    const v=m.refused===true?owned(layout):readLayout(m.refused,rm)
    if(v&&v!==layout){drop(false);dirty=false;layout=v;selected=null;build();ui.draw();if(m.refused===true)changed()}
  }else if(m.home===homeId()&&!dirty&&!hand&&!trial){const v=owned(layout);if(v!==layout){layout=v;selected=null;changed()}}
  const back=w.pieces.free().filter(q=>refunds.includes(q.id)),got=back[0]
  if(refunds.length>1){
    // B2076: a whole style undone: once all of it is in the store room, what is still worth its price goes back in one go.
    if(back.length===refunds.length){
      const full=back.filter(q=>w.pieces.worth(q)>=q.paid),sum=full.reduce((s,q)=>s+q.paid,0);refunds=[]
      if(full.length<back.length)w.toast((back.length-full.length)+' eset läks lattu · ostust on üle 10 minuti')
      if(full.length)w.pieces.sellAll(full.map(q=>q.id),sum).then(r=>w?.toast(r.error||full.length+' eset läks tagasi · +'+eur(r.got)))
    }
  }else if(got){
    refunds=refunds.filter(id=>id!==got.id)
    if(w.pieces.worth(got)<got.paid)w.toast(nameOf(got.item)+' läks lattu · ostust on üle 10 minuti')
    else w.pieces.sell(got.id,got.paid).then(r=>w?.toast(r.error||nameOf(got.item)+' läks tagasi · +'+eur(r.got)))
  }
  ui.stored()
}
const homeId=()=>opts?opts.id||opts.place:korter
// Pays for what is in the hand and puts it where it was offered. Whatever happens on the way, a piece that is paid for is in the store room.
async function purchase(){
  const h=hand,to=offered,short=w.pieces.short(h.t)
  if(short)return w.toast('Raha ei jätku · puudu '+eur(short))
  h.wait=true
  const r=await w.pieces.buy(h.t);h.wait=false
  if(!w)return
  if(r.error){was.x=NaN;return w.toast(r.error)}
  if(hand!==h)return w.toast(nameOf(h.t)+' on ostetud ja ootab laos')
  h.buy=false;h.bought=r.id;offered=to;put()
}
const others=()=>hand?hand.others:layout.items
// ---- B2076: a room or the whole home in a style (styles.js). trial: how it would look, seen from inside; nothing is bought or kept
// till the player says so. {style, zone (an index of zonesOf, null: all), before, items: {t: n} to buy, cost, more (how many), gone, stored}.
let trial=null
const quotes=new Map()
// What it would take: the furniture that is the player's already, here or in the store room, is used first.
function quote(style,zone){
  const before=trial?trial.before:layout,key=[style,zone,JSON.stringify(before),w.pieces?.free().length,w.pieces?.known].join(' ')
  if(quotes.has(key))return quotes.get(key)
  const next=inStyle(rm,style,{only:zone,base:before}),had=countPaid(before),want=countPaid(next),items={};let cost=0,more=0,stored=0,gone=0
  for(const [t,n] of Object.entries(want)){const k=n-Math.max(0,(had[t]||0)+(w.pieces?.spare(t,before)??0));if(k>0){items[t]=k;cost+=k*priceOf(t);more+=k}}
  for(const [t,n] of Object.entries(had))stored+=Math.max(0,n-(want[t]||0))
  const left=before.items.filter(o=>zone===null||!next.items.includes(o));gone=left.length
  const q={style,zone,before,layout:next,items,cost,more,gone,stored,count:next.items.length}
  if(quotes.size>40)quotes.clear()
  quotes.set(key,q);return q
}
const where=zone=>zone===null?'kogu kodu':(roomNames[zonesOf(rm)[zone].kind]||'tuba').toLowerCase()
function tryOn(style,zone){
  drop();if(!trial)save()
  if(design){setDesign(false);setInside(true)}
  trial=quote(style,zone);layout=trial.layout;selected=null;at=-1;build();unstick();ui.trial(trial.cost)
  // One room of several: the player stands in it, looking across its middle.
  if(zone!==null){const z=zonesOf(rm)[zone];if(!inZone({x:w.p.x,z:w.p.z},z)){const s=standIn(z);if(s)w.warp(s.x,s.z,s.a)}}
}
function leave(){
  if(!trial)return
  layout=trial.before;trial=null;build();unstick();ui.trial(null)
}
// Buys what is missing in one go and leaves the home so; one undo brings back the old furniture and the money.
async function keep(){
  const t=trial;if(!t||t.wait)return
  if(w.pieces&&!w.pieces.known&&t.cost)return w.toast('Sinu esemed alles laevad · proovi kohe uuesti')
  if(t.cost){
    const short=w.pieces.short(0,t.cost)
    if(short)return w.toast('Raha ei jätku · puudu '+eur(short))
    if(w.pieces.total+t.more>mostPieces)return w.toast('Ostetud esemeid saab olla '+mostPieces+' · sul on '+w.pieces.total+', siia tuleks '+t.more+' juurde')
    t.wait=true;const r=await w.pieces.buyAll(t.items,t.cost);t.wait=false
    if(!w)return
    if(r.error)return w.toast(r.error)
    if(trial!==t)return w.toast('Ostetud esemed ootavad laos')
    t.ids=r.ids
  }
  layout=t.before;trial=null;ui.trial(null);ui.shut()
  act(()=>{layout={...t.layout,items:[...t.layout.items]}},t.ids);unstick();sound.thud(.7)
  w.toast(homeStyles[t.style].name+' · '+where(t.zone)+' on valmis'+(t.stored?' · '+t.stored+' vana eset on laos':''))
}
// A place in a room with free floor around it, rather by the walls, facing the middle; a is the heading of w.p.
function standIn(z){
  let best=null
  for(let i=1;i<12;i++)for(let j=1;j<12;j++){
    const x=z.x+(i/12-.5)*z.w,q=z.z+(j/12-.5)*z.d,far=Math.hypot(x-z.x,q-z.z)
    const free=Math.min(1.1,...w.solids.filter(b=>b.h<9).map(b=>Math.hypot(Math.max(0,Math.abs((x-b.x)*b.c-(q-b.z)*b.s)-b.w/2),Math.max(0,Math.abs((q-b.z)*b.c+(x-b.x)*b.s)-b.d/2))))
    if(free<.4||best&&free+far*.15<=best.score)continue
    best={x,z:q,score:free+far*.15,a:Math.atan2(x-z.x,q-z.z)}
  }
  return best
}
// Nobody is left standing in a wardrobe.
function unstick(){if(!design&&!house()&&w.solids.some(b=>b.h<4&&Math.abs((w.p.x-b.x)*b.c-(w.p.z-b.z)*b.s)<b.w/2+.2&&Math.abs((w.p.z-b.z)*b.c+(w.p.x-b.x)*b.s)<b.d/2+.2))w.warp(rm.spawn.x,rm.spawn.z)}
// Takes into the hand: from the catalogue ({t}), from the room (from: its place in the list) or from what is set aside.
function take(o){
  leave();drop();if(!design&&!inside)return
  const c=catalog[o.t],from=o.from??null,on=from==null?[]:onIt(layout.items[from],layout.items)
  if(design&&c.at==='wall')swap() // on a wall from inside only
  const buy=from==null&&o.aside==null&&!!priceOf(o.t)&&spare(o.t)<1
  hand={t:o.t,buy,r:o.r??(design?0:facing(w.p.a)),a:o.a||0,turned:o.r!=null,s:o.s,from,aside:o.aside??null,on,others:layout.items.filter((q,i)=>i!==from&&!on.includes(q))}
  selected=null;offered=null;was.x=NaN
  ghost=group(w.root);ghost.visible=false;furniture(ghost,o.t)
  if(from!=null){
    const old=layout.items[from],home={t:o.t,r:0,x:0,z:0,...old.y===undefined?{}:{y:0}}
    for(const q of on){const k=carried(q,old,home);furniture(group(ghost,k.x,k.y-(c.at==='floor'?0:lift(home)),k.z,angle(k)),q.t)}
  }
  batch(ghost)
  if(from!=null)build()
}
// Lets go of what is in the hand; what was in the room stands where it stood.
function drop(back=true){
  if(!hand)return false
  back&&=hand.from!=null
  hand=null;offered=null;drag=null;dispose(ghost);ghost=null
  if(back)build()
  return true
}
const nameOf=t=>catalog[t].name
const riders=to=>hand.on.map(q=>carried(q,layout.items[hand.from],to))
// Works out where it would stand from the look (inside) or the pointer (from above), only when something has moved.
function weigh(start,who){
  if(hand.wait)return // the purchase is on its way
  const f=fine(),turn=hand.r*6+hand.a
  if(Math.abs(spot.x-was.x)+Math.abs(spot.y-was.y)+Math.abs(spot.z-was.z)<.02&&was.turn===turn&&was.fine===f&&(!who||Math.abs(who.x-was.mx)+Math.abs(who.z-was.mz)<.02))return
  was.x=spot.x;was.y=spot.y;was.z=spot.z;was.turn=turn;was.fine=f;if(who){was.mx=who.x;was.mz=who.z}
  offered=offer(hand,eye,gaze,start,who,f,hand.others.filter(onThis),here())
  if(hand.s&&offered)offered.s=hand.s
  why=blocked(offered,hand.others,rm,who)
  if(!why&&house()&&who&&offered.f!==(w.level||undefined))why='See on teisel korrusel'
  if(!why&&!house()&&catalog[hand.t].at==='wall'&&offered.r===2&&offered.z>rm.depth/2-1&&offered.y<2.15&&Math.abs(offered.x-doorX)<catalog[hand.t].w/2+.55)why='Uks on ees'
  if(!why&&hand.on.length){const all=[...hand.others,offered];for(const q of riders(offered)){why=whyNot(q,all,rm);if(why)break;all.push(q)}}
  ghost.visible=true;ghost.position.set(offered.x,lift(offered),offered.z);ghost.rotation.y=angle(offered)
}
function put(){
  if(!hand||hand.wait)return
  if(!offered)return w.toast('Vaata kohta, kuhu see panna')
  if(why)return w.toast(why)
  if(hand.from==null&&layout.items.length>=limitOf(rm))return w.toast('Kodu on täis · '+limitOf(rm)+' eset')
  if(hand.buy)return void purchase()
  const h=hand,items=[...h.others,offered,...riders(offered)],same=h.from!=null&&JSON.stringify(layout.items[h.from])===JSON.stringify(offered)
  drop(same)
  if(same)return
  act(()=>{
    layout.items=items
    if(h.aside!=null){layout.aside=layout.aside.filter((o,i)=>i!==h.aside);if(!layout.aside.length)delete layout.aside}
  },h.bought)
  sound.thud(.7)
  if(design)selected=h.others.length
}
// Turned in the hand, or in its place: the one pointed at (inside) or chosen (from above). A quarter, or 15° with the finer step.
function rotateIt(by=1){
  const step=(fine()?1:6)*by,next=o=>{const n=((o.r||0)*6+(o.a||0)+step+24)%24;return [Math.floor(n/6),n%6]}
  if(hand){
    if(catalog[hand.t].at==='wall')return w.toast('Seinal pöörab eseme sein')
    ;[hand.r,hand.a]=next(hand);if(catalog[hand.t].at==='top')hand.a=0
    hand.turned=true;return
  }
  const i=design?selected:at,o=layout.items[i]
  if(i==null||!o)return w.toast(design?'Vali enne ese':'Vaata eset, mida pöörata')
  const c=catalog[o.t]
  if(c.at==='wall')return w.toast('Seinal pöörab eseme sein')
  const [r,a]=next(o)
  let q=c.at==='top'?{...o,r,a}:a||!onGrid(o)||by<0?{...snapFine(o.t,r,a,o.x,o.z,.05,rm)}:rotate(o,rm)
  if(!q.a)delete q.a
  q=placed(q,o)
  const on=onIt(o,layout.items),rest=layout.items.filter(k=>k!==o&&!on.includes(k)),new_=[q]
  for(const k of on)new_.push(carried(k,o,q))
  const all=[...rest];for(const k of new_){const no=whyNot(k,all,rm);if(no)return w.toast(no);all.push(k)}
  act(()=>{layout.items=all});if(design)selected=rest.length
}
// Taken out of the home. What stood on it is set aside.
function remove(){
  if(hand&&hand.from==null)return drop()
  const i=hand?hand.from:design?selected:at,o=layout.items[i]
  if(i==null||!o)return w.toast(design?'Vali enne ese':'Vaata eset, mis ära võtta')
  const on=onIt(o,layout.items)
  if((layout.aside?.length||0)+on.length>maxAside)return w.toast('Kõrvale pandud asju on liiga palju · pane enne mõni paika')
  drop();selected=null
  act(()=>{
    layout.items=layout.items.filter(k=>k!==o&&!on.includes(k))
    if(on.length)layout.aside=[...layout.aside||[],...on]
  })
  w.toast(nameOf(o.t)+(priceOf(o.t)?' läks lattu':' on ära')+(on.length?' · mis selle peal oli, pandi kõrvale':''))
}
function undoLast(){
  if(trial)return leave()
  if(drop())return
  if(!undo.length)return w.toast('Midagi ei ole tagasi võtta')
  const u=undo.pop();if(u.bought)refunds.push(...[u.bought].flat())
  layout=owned(JSON.parse(u.was));selected=null;changed();ui.draw()
}
const unlock=()=>{relock=!!document.pointerLockElement;if(relock)document.exitPointerLock()}
function openList(tab='asjad',other=false){unlock();ui.list(tab,other)}
// The window has shut: the mouse goes back to looking round, as before it.
function listShut(){
  if(relock&&inside&&!document.body.classList.contains('touch'))try{document.querySelector('canvas')?.requestPointerLock()?.catch?.(()=>{})}catch{}
  relock=false
}
const ready=()=>status==='ready'||w.toast('Sinu kodu alles avaneb')
function listen(on){
  const f=on?addEventListener:removeEventListener
  f('keydown',designKey,true);f('keyup',fineUp,true);f('blur',fineUp);f('mousedown',click,true);f('wheel',wheel,{passive:false,capture:true});document[on?'addEventListener':'removeEventListener']('pointerlockchange',unlocked)
}
// On foot in the room.
function setInside(on){
  if(on===inside||on&&(robe.on||visitor||!ready()))return
  if(on)use?.stand()
  if(!on)leave()
  inside=on;drop();at=-1;fineKey=false
  if(on){listen(true);if(!layout.items.length)setTimeout(()=>{if(inside)openList()})} // after the key itself, which else is typed into the search
  else{listen(false);save()}
  document.body.classList.toggle('apt-in',on)
  build()
}
// From above.
function setDesign(on){
  if(on===design||on&&(robe.on||visitor||!ready()))return
  drop();design=on;selected=null;fineKey=false
  if(on){
    use?.stand()
    stand={x:w.p.x,y:w.p.y,z:w.p.z,a:w.p.a};above.x=house()?w.p.x:0;above.z=house()?w.p.z:0
    if(document.pointerLockElement)document.exitPointerLock()
    w.keys.clear();listen(true)
  }else{listen(false);save()}
  document.body.classList.toggle('apt-on',on)
  build()
}
function swap(){if(design){setDesign(false);setInside(true)}else{setInside(false);setDesign(true)}}
const done=()=>design?setDesign(false):setInside(false)
const turnView=s=>{yaw+=s*Math.PI/2}
function fineUp(e){if(e.type==='blur'||e.code==='ShiftLeft'||e.code==='ShiftRight')fineKey=false}
function designKey(e){
  const k=e.code
  if(!design&&!inside||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea'))return
  if(k==='ShiftLeft'||k==='ShiftRight'){fineKey=true;return}
  if(trial){
    if(!['KeyF','Escape','KeyB','KeyZ','KeyR','KeyT','Delete','Backspace'].includes(k))return
    e.stopPropagation();e.preventDefault()
    if(!e.repeat)k==='KeyF'?openList('stiilid',true):['Escape','KeyB','KeyZ'].includes(k)&&leave()
    return
  }
  if(design?['KeyX','KeyH','KeyM','KeyV','KeyC'].includes(k):!['KeyR','Delete','Backspace','KeyZ','KeyF','KeyT','KeyB','Escape'].includes(k))return
  e.stopPropagation()
  if(e.repeat)return
  if(k==='KeyR')rotateIt()
  else if(k==='Delete'||k==='Backspace')remove()
  else if(k==='KeyZ')undoLast()
  else if(k==='KeyF')openList()
  else if(k==='KeyT')swap()
  else if(design&&(k==='KeyQ'||k==='KeyE'))turnView(k==='KeyQ'?1:-1)
  else if(k==='Escape')back()
  else if(k==='KeyB'||k==='Enter')done()
  else return
  e.preventDefault()
}
function back(){if(!drop()){if(selected!=null)selected=null;else done()}}
const looking=()=>inside&&document.pointerLockElement&&!document.querySelector('dialog[open]')
function click(e){
  if(!looking())return
  if(trial)return
  if(e.button===2)drop()
  else if(e.button===0)hand?put():at>=0&&lift_()
  else return
  e.stopPropagation();e.preventDefault()
}
function wheel(e){
  if(!looking()||!hand)return
  e.preventDefault();e.stopPropagation()
  const now=performance.now();if(now-wheel.at<120)return
  wheel.at=now;rotateIt((e.deltaY||e.deltaX)>0?1:-1)
}
wheel.at=0
// Esc lets the mouse go before any key is heard: with a thing in the hand it means that.
function unlocked(){if(!document.pointerLockElement&&hand&&inside&&!relock&&document.hasFocus()&&!document.querySelector('dialog[open]'))drop()}
const lift_=()=>{const o=layout.items[at];if(o)take({...o,r:o.r||0,from:at})}

// ---- The view from above: the pointer.
function aim(e,dx=0,dz=0){
  if(!cam)return false
  pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1)
  ray.setFromCamera(pointer,cam);eye.copy(ray.ray.origin);gaze.copy(ray.ray.direction)
  if(house()){w.seen(cam,eye);const c=Math.cos(w.turn),s=Math.sin(w.turn),x=gaze.x,z=gaze.z;gaze.x=x*c-z*s;gaze.z=x*s+z*c}
  eye.x-=dx;eye.z-=dz
  if(gaze.y>-1e-3)return false
  const floor=here().y||0;spot.far=(floor-eye.y)/gaze.y;spot.x=eye.x+gaze.x*spot.far;spot.y=floor;spot.z=eye.z+gaze.z*spot.far;spot.face=null
  return true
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
  if(!e.isPrimary||!aim(e))return
  try{ui.pad.setPointerCapture(e.pointerId)}catch{} // the controller's pointer (pad-cursor.js) is none of the browser's
  if(hand){weigh(0,null);return put()}
  selected=itemAt()
  if(selected==null){if(house())pan={x:spot.x,z:spot.z};return}
  const o=layout.items[selected]
  // Held and moved it goes along; a wall's things are moved from inside.
  if(catalog[o.t].at!=='wall'){const t=(lift(o)-eye.y)/gaze.y;drag={i:selected,dx:eye.x+gaze.x*t-o.x,dz:eye.z+gaze.z*t-o.z,x:e.clientX,y:e.clientY}}
  else w.toast(nameOf(o.t)+' · seinal liiguta seda toa seest')
}
function moved(e){
  if(pan&&!hand){if(aim(e))centre(shown.x+pan.x-spot.x,shown.z+pan.z-spot.z);return}
  if(drag&&!hand){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
    const o=layout.items[drag.i],d=drag;take({...o,r:o.r||0,from:d.i});drag=d
  }
  if(hand&&aim(e,drag?.dx,drag?.dz))weigh(0,null)
}
function up(){
  pan=null
  if(!drag)return
  const carrying=!!hand;drag=null
  if(!carrying)return
  if(why||!offered){const say=why;drop();if(say)w.toast(say)}else put()
}
function colour(name,value,final){
  if(!/^#[0-9a-f]{6}$/i.test(value))return
  leave()
  if(final){
    const before=colour.before||JSON.stringify(layout)
    colour.before=null
    layout[name]=value
    if(before!==JSON.stringify(layout)){undo.push({was:before,bought:null});changed()}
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
  if(!o&&pending){const g=pending;o={guest:true,id:korter,title:'Korter 62 · '+(g.host||'')+' kodu',load:()=>readLayout(g.layout)||fresh()}}
  pending=null
  visitor=!!o?.guest;lockId=visitor?null:o?(validHome(o.id)?o.id:null):korter
  opts=o;rm=o?.room||room
  outer=world;w=rm.floors?framed(world,rm):world;layout=o?o.load():fresh();trial=null;quotes.clear();status=o?'ready':'loading';flat=null;design=inside=false;hand=offered=drag=later=pan=null;at=-1;fineOn=fineKey=told=false;selected=null;undo=[];refunds=[];dirty=false;buying=false
  if(!visitor){w.pieces?.hears.add(heard);w.pieces?.enter(homeId())}
  yaw=turned=0;distance=Math.max(8,Math.min(22,1.3*Math.max(rm.width,rm.depth)));if(rm.house)distance=17;seen=w.net.apartment;netId=w.net.id;cam=null;shell=null
  {const s=o?.arrive||rm.spawn;w.warp(s.x,s.z,s.a||0,s.f||0)}
  if(rm.house&&!o?.guest)garage.ask()
  parked=JSON.stringify(cars().map(c=>[c.id,c.type,c.color,c.slot]));build();if(rm.door)w.way(rm.door.x,rm.door.z-(rm.door.lift?.15:.1),Math.PI,{half:.9});else way(w,doorX,rm.depth/2,Math.PI,{half:.5,draw:false}) // the door build() draws, with its lock's lamp
  plate=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.3,depthWrite:false,fog:false}))
  plate.userData.own=true;plate.visible=false;w.root.add(plate)
  ui=panel({fixed:!!house(),quote,tryOn,leave,keep,trial:()=>trial,zones:()=>zonesOf(rm),short:n=>w.pieces?.short(0,n)??0,pieces:w.pieces,layout:()=>layout,room:()=>rm,open:()=>setInside(true),list:()=>openList(),others:()=>openList('stiilid',true),take:t=>take({t}),sell:(q,least)=>w.pieces.sell(q.id,least).then(r=>{w?.toast(r.error||nameOf(q.item)+' müüdud · +'+eur(r.got))}),again:i=>take({...layout.aside[i],aside:i}),clear:()=>act(()=>{delete layout.aside}),
    rotate:()=>rotateIt(),remove,undo:undoLast,turn:()=>turnView(1),swap,done,shut:listShut,fine:()=>{fineOn=!fineOn;ui.fine(fineOn)},floor:f=>{leave();if(layout.floor!==f)act(()=>{layout.floor=f})},colour})
  begin()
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
// The box round what one points at or has in the hand: gold, green or red.
function show(item,hue){
  plate.visible=!!item
  if(!item)return
  const c=catalog[item.t],h=Math.max(.04,high(item.t))
  plate.scale.set(c.w+.03,h+.03,c.d+.03);plate.position.set(item.x,lift(item)+h/2,item.z);plate.rotation.y=angle(item);plate.material.color.set(hue)
}
// What dev/furnish-check.mjs reads.
export const using=()=>use
export const furnishing=()=>({layout,trial:trial&&{style:trial.style,zone:trial.zone,cost:trial.cost,more:trial.more,gone:trial.gone,stored:trial.stored},inside,design,hand:hand&&{t:hand.t,buy:hand.buy,wait:!!hand.wait,r:hand.r,a:hand.a,from:hand.from},offered,why,at,solids:w?.solids.length,undo:undo?.length})
export const preset=v=>{layout=readLayout(v,rm);build()},rebuild=()=>build()
// B912: place one item from code (tests and the agency's furnished homes), with the same checks as a click.
export function place(t,x,z,r=0){
  const item=snap(t,r,x,z,rm)
  if(status!=='ready'||!catalog[t]||layout.items.length>=limitOf(rm)||!canPlace(item,layout.items,rm))return false
  act(()=>layout.items.push(item));return true
}
export const items=()=>layout?.items.map(o=>({...o}))||[]
// Players in other flats share the room ID but not the flat.
// B871: with a home's tag (homelock.js) those who share it are in, owner and visitors alike.
export const hidden=q=>{const t=door()?.homeTag();return t?q.home!==t:opts?true:!!flat&&q.flat!==flat}
layer('robe',{on:()=>!!robe?.on,el:()=>document.getElementById('robe'),back:()=>robe.close(false),turn:(x,y,dt)=>robe.turn(x*2.4*dt,-y*2*dt)})
layer('furnish',{foot:true,on:()=>inside&&!robe?.on})
layer('design',{cursor:true,on:()=>!!design,turn:slide,zoom:(by,dt)=>{distance=Math.max(8,Math.min(22,distance-by*9*dt))}})
export function key(k){if(k==='KeyB'&&!visitor)setInside(!inside)}
// B2068: the owner has changed the furniture on another page (homelock.js): seen at once, or when the hand is empty again.
export function furnished({id,layout:v}){if(w&&id===(lockId||opts?.id||korter))later={v}}
function renew(){
  const v=readLayout(later.v,rm);later=null
  if(!v||dirty||JSON.stringify(v)===JSON.stringify(layout))return // what was just changed here goes to the server itself
  layout=v;selected=null;build();ui.draw()
  unstick()
}
// B2077: the bodies on the seats (sync.js, for each player in the room).
export function pose(body,id){use?.pose(body,id)}
// The design view looks down at the floor plan from one of four corners.
export function view(camera){
  cam=camera
  if(!design){const taken=robe.view(camera)||use?.view(camera)||false;if(taken&&house())w.show(camera);return taken}
  const pitch=1.02,a=turned+Math.PI/4
  const y=here().y||0;shown.x=above.x;shown.z=above.z
  camera.position.set(above.x+Math.sin(a)*Math.cos(pitch)*distance,y+Math.sin(pitch)*distance,above.z+Math.cos(a)*Math.cos(pitch)*distance)
  camera.lookAt(above.x,y,above.z);if(house())w.show(camera)
  return true
}
function reply(a){
  if(a.flat)flat=a.flat
  if(a.op==='open'&&status==='loading'){
    layout=readLayout(a.layout)||fresh();build()
    if(a.layout)status='ready'
    else claim()
  }else if(a.op==='buy'){
    buying=false
    if(a.error||!a.layout){status='none';return w.toast(a.error||'Korterit ei saanud avada')}
    if(status!=='ready')w.toast('Sinu oma korter · B sisusta')
    status='ready';layout=readLayout(a.layout)||fresh();build()
  }else if(a.op==='save'){
    if(a.error)w.toast('Mööbel jäi salvestamata · '+a.error)
    else if(!timer)dirty=false
  }else if(a.error)w.toast(a.error)
}
// B2074: what the game asks of a home that stands in the city (live-room.js): whether it does, the ground under one, the water, a roof.
export const live=()=>!!w&&!!rm.house&&!design
export const floor=(x,z,y)=>rm.house?surface(rm.house,x,z,y):0
export const water=(x,z,y)=>!!rm.house&&wet(rm.house,x,z,y)
export const under=c=>!!rm.house&&roofed(rm.house,c)
export const standing=()=>w&&rm.house||null
// What the view from above looks at; in a large house it goes along with a drag on the bare floor and with the controller's right stick.
const above={x:0,z:0},shown={x:0,z:0};let pan=null
const centre=(x,z)=>{above.x=Math.max(-rm.width/2,Math.min(rm.width/2,x));above.z=Math.max(-rm.depth/2,Math.min(rm.depth/2,z))}
function slide(right,ahead,dt){if(!house())return;const a=turned+Math.PI/4,q=right*11*dt,s=-ahead*11*dt;centre(above.x+q*Math.cos(a)+s*Math.sin(a),above.z-q*Math.sin(a)+s*Math.cos(a))}
let driveOff=null
export function tick(dt){
  driveOff=null
  if(house()){
    driveOff=garageTick(dt)
    w.step(cam);outer.root.visible=true
  }
  const a=w.net.apartment
  if(a&&a!==seen){seen=a;reply(a)}
  // After a reconnect the new socket learns the key again, and unsaved changes go out.
  if(!opts&&w.net.online&&(w.net.id!==netId||status==='loading'&&performance.now()-asked>3000)){
    netId=w.net.id;asked=performance.now()
    send(dirty&&status==='ready'?{save:wire(layout)}:{})
  }
  // B871: the server learns which home this is once it is open here (Korter 62: after its key, above), and again after
  // a reconnect; a visit ends with the connection it was granted on.
  if(lockId&&status==='ready'&&w.net.online&&w.net.id!==doorNet){doorNet=w.net.id;door()?.entered(lockId)}
  if(visitor&&w.net.id!==guestNet){guestNet=w.net.id;w.toast('Ühendus katkes · külaskäik lõppes');w.leave?.()}
  if(later&&!hand&&!drag&&!trial)renew()
  const doing=use?.tick(dt)||''
  ui.show(status==='ready'&&!design&&!inside&&!visitor,pad.on,!!use?.pool.me)
  if(!told&&status==='ready'&&!visitor){told=true;const n=layout.aside?.length;if(n)w.toast((n===1?'Üks ese ei mahtunud':n+' eset ei mahtunud')+' oma kohale · Sisusta → Laos')}
  turned+=(yaw-turned)*toward(linearRate(8),dt) // B1052
  if(design){
    Object.assign(w.p,stand);w.p.moving=false
    show(hand?offered:layout.items[selected],hand?why?0xff334a:0x23ed91:0xffca28)
    const line=hand?'Käes: '+nameOf(hand.t)+cost()+(hand.buy?' · klõpsa kohale, ostad ja paned paika · R pööra · Shift 10 cm · Esc pane tagasi':' · klõpsa kohale · R pööra · Shift 10 cm · Esc pane tagasi'):'Ülalt · klõpsa eset ja lohista · F kataloog · R pööra · Del ära · Z võta tagasi · Q/E keera · T toa seest · B valmis'
    return pad.on?forLayer(line,'design',pad.xbox):hand?'Käes: '+nameOf(hand.t)+cost()+(hand.buy?' · klõpsa kohale, ostad ja paned paika':' · klõpsa kohale'):document.body.classList.contains('touch')?'Ülalt · lohista eset sõrmega'+(house()?' · põrandast vaadet':''):'Ülalt · klõpsa eset ja lohista'+(house()?' · põrandast vaadet':'') // the buttons name the keys
  }
  if(inside&&trial){
    plate.visible=false
    const price=trial.cost?eur(trial.cost):'tasuta',name=homeStyles[trial.style].name+' · '+where(trial.zone)
    if(!ui.open)w.prompt('E','Vali see · '+price,()=>openList('stiilid'))
    if(document.body.classList.contains('touch'))return 'Eelvaade: '+name+' · vaata ringi'
    const line='Eelvaade: '+name+' · E vali see · F teised stiilid · Esc loobu'
    return pad.on?forLayer(line,'furnish',pad.xbox):line
  }
  if(inside){
    const poor=hand?.buy&&w.pieces.short(hand.t)>0
    const open=ui.open
    if(!open&&cam){
      me.x=w.p.x;me.z=w.p.z;me.a=w.p.a
      if(house())w.seen(cam,eye,gaze);else{eye.copy(cam.position);cam.getWorldDirection(gaze)}
      const start=Math.max(0,(me.x-eye.x)*gaze.x+(me.z-eye.z)*gaze.z)+.3
      look(eye,gaze,start,here())
      if(hand){
        if(!hand.turned&&catalog[hand.t].at!=='wall')hand.r=facing(me.a)
        weigh(start,me)
        w.prompt('E',why||(hand.wait?'Ostan …':hand.buy?(poor?'Raha ei jätku · ':'Osta ja pane siia · ')+nameOf(hand.t)+cost():'Pane siia · '+nameOf(hand.t)),put)
      }else{
        at=pointed(eye,gaze,start,Math.min(spot.far,start+FAR),layout.items)
        if(at>=0)w.prompt('E','Võta kätte · '+nameOf(layout.items[at].t),lift_)
      }
    }
    show(hand?offered:layout.items[at],hand?why||poor?0xff334a:0x23ed91:0xffca28)
    if(document.body.classList.contains('touch'))return hand?'Käes: '+nameOf(hand.t)+cost()+' · vaata, kuhu see panna':'Vaata eset, mida liigutada'
    const line=hand?'Käes: '+nameOf(hand.t)+cost()+(hand.buy?' · E osta ja pane siia · R pööra · Shift 10 cm · Esc pane tagasi · Del ära':' · E pane siia · R pööra · Shift 10 cm · Esc pane tagasi · Del ära'):'Sisustad · vaata eset ja E võta kätte · F kataloog · R pööra · Del ära · Z võta tagasi · T vaade ülalt · B valmis'
    return pad.on?forLayer(line,'furnish',pad.xbox):line
  }
  plate.visible=false
  robe.tick()
  const shut=lockId?door()?.locked(lockId)??true:true
  lamp?.material.color.setHex(shut?0xd03030:0x2fbf5a)
  if(robe.on)return pad.on?forLayer('Riidekapp · vali riided · Enter kinnita · Esc loobu','robe',pad.xbox):'Riidekapp · vali riided · Enter kinnita · Esc loobu'
  if(status==='none'){
    w.prompt('E','Proovi uuesti',claim)
    return 'Korterit ei saanud avada · X lahku'
  }
  if(status==='loading')return 'Korter avaneb · X lahku'
  if(visitor){
    if(doing)return doing
    const thing=use?.near(),on=use?.company();if(thing)w.prompt('E',thing.text,thing.fn)
    return 'Külas · '+opts.title+' · '+(on||'vaata ringi')+' · uks viib välja · X lahku'
  }
  if(doing)return doing
  // B871: the door's lock, from inside by the door.
  if(lockId&&!w.level&&w.distance(doorAt())<1.4){
    w.prompt('E',shut?'Ava uks lukust · külalised pääsevad sisse':'Lukusta uks',()=>door()?.setLock(lockId,!shut))
    return (opts?opts.title:'Korter 62')+' · '+(shut?'uks on lukus · keegi teine sisse ei pääse':'uks on lahti · külalised pääsevad sisse')+' · X lahku'
  }
  // What is nearest and ahead: a thing one uses (use.js), the wardrobe (B858: the clothes panel) or the kitchen (B862: baking,
  // pantry.js sets w.bake).
  const thing=use?.near();let least=thing?.s??9,text=thing?.text,fn=thing?.fn
  for(const o of layout.items){
    const robes=/^(wardrobe|whitewardrobe|blackwardrobe|velvetwardrobe)$/.test(o.t),cooks=o.t==='counter'||o.t==='stove'||o.t==='blackstove'
    if(!robes&&!cooks||w.distance(o)>1.8||!onThis(o))continue
    const near=use?use.score(o,1.05):w.distance(o)<1.4?0:null;if(near===null||near-.15>=least)continue
    least=near-.15;text=robes?'Riidekapp':'Küpseta';fn=robes?()=>robe.open(o):()=>w.bake('kitchen')
  }
  if(driveOff&&!text){text='Sõida välja';fn=driveOff}
  if(text)w.prompt('E',text,fn)
  return (opts?opts.title:'Sinu korter')+(lockId?' · '+(shut?'lukus':'lahti'):'')+' · '+(use?.company()||layout.items.length+' eset')+' · B sisusta · X lahku'
}
export const canDress=()=>!!w&&!design&&!inside&&!robe.on
export function exit(){
  if(trial){layout=trial.before;trial=null}
  if(design||inside){listen(false);design=inside=false}
  hand=offered=later=null
  robe.close(false);use?.exit();use=null
  save();w.pieces?.hears.delete(heard);w.pieces?.enter(null);ui.remove();clearTimeout(timer);door()?.left()
  outer=null;above.x=above.z=0
  w=layout=shell=things=plate=ghost=ui=cam=stand=drag=robe=opts=lamp=lockId=null;rm=room;visitor=false
}
