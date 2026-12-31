// B1562: farm animals at Lapitalu (farm-animals-rules.js; the server keeps them with the plot sets, server/farm.mjs). The
// Loomaturg stall west of the fields sells a cow, sheep and hens to a player with a plot set; they graze in the fenced
// paddock south of the fields and wander a little, and sleep in the red barn beside it. E at your set's trough does
// the next step: milk, shear and collect eggs, feed, and in the evening drive them in. Milk and eggs go to the pantry
// (sahver), wool to the stores (varud). Everyone sees everyone's animals.
import {T,group,box,orb,cyl,spire,sign,bake,dispose} from './art.js'
import {joinSigns} from './prims-art.js'
import {wildlife,beast} from './wildlife-model.js'
import {kinds,paddock,barn,stall,stallSpot,troughAt,troughSpot,troughNear,stallAt,near,count,hungry,inBarn,next,label,
  herdText,gotText,evening,clockOf,dayOf} from './farm-animals-rules.js'
import {sets,world,local,middle} from './farm-rules.js'
import {doorShut} from './farm-events-rules.js'
import {lapitalu as farm} from './farm.js'
import {stock} from './pantry.js'
import {ingredients,most} from './bake-rules.js'
import {varud,save as saveVarud} from './cotton.js'
import {toast} from './hud.js'
import {offer} from './laid-out.js'
import * as sound from './sound.js'
import {toward,linearRate} from './frame-rules.js'
// B1636: an animal turns at the rate of the old min(1,dt*4) at 60 Hz, alike at any frame rate.
const turning=linearRate(4)
import {G,onPrompt,onFrame,testApi,ask,p,w,stats,distance,floor,seldom} from './game.js'

const wood=0x8b6a43,red=0x9b2d24,trim=0xece6da,roof=0x5a4a42,hay=0xd9be5c
const tags=[0xffbc18,0x4988ff,0xff5469,0x13d09e] // each set's ear tag colour
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry
let root=null,lastGoods=null,flock=new Map(),settled=0
const herdOf=i=>farm.view?.sets?.[i]?.animals||[]

// ---- The animals, low-poly and baked to one mesh each (one per kind and tag colour), facing +z.
export function model(k,i){
  const g=new T.Group(),tag=tags[i%tags.length]
  if(wildlife())beast(g,k,tag)
  else if(k==='lehm'){
    box(g,0xf4f1ea,0,1,0,.7,.7,1.5)
    box(g,0x2b2724,.2,1.12,.25,.32,.5,.5);box(g,0x2b2724,-.2,.95,-.35,.32,.45,.42)
    box(g,0xf4f1ea,0,1.25,.92,.42,.42,.45);box(g,0xe8a9a2,0,1.12,1.16,.34,.24,.1)
    for(const x of [-1,1]){spire(g,0xe8e2cf,x*.17,1.55,.9,.06,.16,.06);box(g,0x2b2724,x*.27,1.35,.82,.14,.08,.08)}
    box(g,tag,.27,1.34,.86,.03,.1,.08)
    for(const x of [-1,1])for(const z of [-1,1])cyl(g,0x3a332e,x*.24,.33,z*.55,.13,.66,.13)
    box(g,0xe8a9a2,0,.6,-.2,.26,.12,.3);cyl(g,0x2b2724,0,.85,-.8,.04,.6,.04).rotation.x=.3
  }else if(k==='lammas'){
    orb(g,0xf2efe6,0,.72,0,.8,.68,1.05)
    for(let j=0;j<4;j++)orb(g,0xe8e4d8,(j%2?.2:-.2),.88,(j<2?.25:-.2),.45,.38,.45)
    box(g,0x2b2724,0,.85,.58,.28,.3,.34);for(const x of [-1,1])box(g,0x2b2724,x*.18,.92,.5,.14,.06,.1)
    box(g,tag,.2,.93,.5,.03,.08,.06)
    for(const x of [-1,1])for(const z of [-1,1])cyl(g,0x2b2724,x*.2,.2,z*.3,.08,.4,.08)
  }else{
    orb(g,0xb56a2e,0,.32,0,.32,.3,.4);orb(g,0x8c4a1f,0,.38,-.22,.22,.28,.2)
    orb(g,0xb56a2e,0,.55,.16,.18,.2,.18);box(g,0xd8342b,0,.68,.16,.04,.08,.12)
    spire(g,0xf2b531,0,.55,.28,.06,.1,.06).rotation.x=Math.PI/2;box(g,tag,.08,.5,.16,.02,.05,.05)
    for(const x of [-1,1])cyl(g,0xf2b531,x*.07,.09,0,.025,.18,.025)
  }
  return bake(g,'lapitalu-'+k+'-'+(i%tags.length))
}

// ---- The paddock fence, the troughs, the barn and the stall.
function fence(g){
  const {x0,x1,z0,z1}=paddock,rail=(ax,az,bx,bz)=>{
    const l=Math.hypot(bx-ax,bz-az),a=Math.atan2(bx-ax,bz-az)
    for(const y of [.45,.85])box(g,wood,(ax+bx)/2,y,(az+bz)/2,.05,.08,l).rotation.y=a
    for(let s=0;s<=l+.01;s+=2)box(g,wood,ax+(bx-ax)*s/l,.55,az+(bz-az)*s/l,.1,1.1,.1)
  }
  rail(x0,z0,x1,z0);rail(x0,z0,x0,z1);rail(x0,z1,x1,z1);rail(x1,barn.z1,x1,z1)
}
function trough(g,i){
  const q=troughAt(i),o=group(g,q.x,0,q.z);o.name='Küna'+i
  box(o,wood,0,.3,0,1.4,.12,.5);for(const x of [-1,1])box(o,wood,x*.66,.42,0,.08,.3,.5)
  for(const z of [-1,1])box(o,wood,0,.42,z*.22,1.4,.3,.06)
  for(const x of [-1,1])box(o,wood,x*.55,.15,0,.1,.3,.4)
  const h=box(o,hay,0,.5,0,1.2,.12,.36);h.name='Hein';h.visible=false
}
function house(g){
  const {x0,x1,z0,z1,h,ridge,door}=barn,xc=(x0+x1)/2,zc=(z0+z1)/2,W=x1-x0,D=z1-z0
  const b=group(g,0,0,0);b.name='Laut'
  box(b,0x7a6a55,xc,.03,zc,W,.06,D)
  // The walls: north and south whole, the east one whole, the west one either side of the paddock door.
  for(const z of [z0,z1])box(b,red,xc,h/2,z,W,h,.15)
  box(b,red,x1,h/2,zc,.15,h,D)
  const a=door.z-door.w/2-z0,c=z1-door.z-door.w/2
  box(b,red,x0,h/2,z0+a/2,.15,h,a);box(b,red,x0,h/2,z1-c/2,.15,h,c);box(b,red,x0,h-.3,door.z,.15,.6,door.w)
  // The gables, white trim on the corners and round the doors, a closed door in the north wall.
  gableMat??=new T.MeshStandardMaterial({color:red,flatShading:true,side:T.DoubleSide})
  b.add(new T.Mesh(gables(xc,h,W,ridge-h,z0,z1),gableMat))
  for(const x of [x0,x1])for(const z of [z0,z1])box(b,trim,x,h/2,z,.2,h,.2)
  box(b,0x6e2019,xc,1,z0-.09,1.8,2,.04);for(const s of [-1,1])box(b,trim,xc+s*.95,1,z0-.1,.1,2,.06)
  box(b,trim,xc,1,z0-.11,1.8,.1,.04).rotation.z=Math.atan2(2,1.8);box(b,trim,xc,2.04,z0-.1,2,.1,.06)
  for(const z of [door.z-door.w/2,door.z+door.w/2])box(b,trim,x0,(h-.6)/2,z,.2,h-.6,.12)
  // The roof: two slopes over the long walls.
  const slope=Math.hypot(D/2+.4,ridge-h),tilt=Math.atan2(ridge-h,D/2+.4)
  for(const s of [-1,1]){const r=box(b,roof,xc,(h+ridge)/2,zc+s*(D/4+.1),W+.6,.12,slope);r.rotation.x=s*tilt}
  // Straw on the floor and a hay rack along the east wall.
  box(b,hay,xc,.08,zc,W-.4,.05,D-.4);box(b,wood,x1-.4,1,zc,.3,.8,D-1)
  sign(b,'Laut',xc,h+.35,z0-.12,1.4,.36,'#6e2019','#ffffff').rotation.y=Math.PI // facing the farmyard
}
let gableMat=null
function gables(x,y,w,hh,...zs){ // both ends in one draw
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(zs.flatMap(z=>[x-w/2,y,z,x+w/2,y,z,x,y+hh,z]),3))
  geo.computeVertexNormals();return geo
}
function market(g){
  const o=group(g,stall.x,0,stall.z);o.name='Loomaturg'
  box(o,wood,0,.5,0,stall.d,1,stall.w) // the counter, its long side facing east
  for(const x of [-1,1])for(const z of [-1,1])box(o,wood,x*stall.d/2,1.2,z*stall.w/2,.1,2.4,.1)
  const c=box(o,0xc94c3a,0,2.45,0,stall.d+.6,.08,stall.w+.4);c.rotation.z=-.12
  sign(o,'Loomaturg',.75,1.9,0,2,.4,'#6e2019','#fff6e0').rotation.y=Math.PI/2
  sign(o,'Lehm €'+kinds.lehm.price+' · Lammas €'+kinds.lammas.price+' · Kana €'+kinds.kana.price,.75,1.45,0,2.4,.26,'#f4ead4','#3f3020').rotation.y=Math.PI/2
  // One of each kind in small on the counter, on hay (B1967); the hen nearly as big as life.
  Object.keys(kinds).forEach((k,j)=>{box(o,hay,.1,1.03,kindZ[j],.8,.06,.62);const q=model(k,0);q.position.set(.1,1.05,kindZ[j]);q.rotation.y=Math.PI/2;q.scale.setScalar({lehm:.36,lammas:.45}[k]||.8);o.add(q)})
}
function build(base){
  const g=group(base,0,0,0);g.name='Loomad'
  fence(g);house(g);market(g)
  for(let i=0;i<sets;i++)trough(g,i)
  return joinSigns(g)
}

// ---- Wandering: each animal walks towards a spot in the paddock picked from its own seed and the time, so every
// player sees roughly the same, rests there, then picks another. Fed in the evening (or driven in) it walks to the
// barn door and on to its place inside; in the morning out again.
const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
function spot(i,j,k,t){
  const span=k==='kana'?6000:9000,b=Math.floor(t/span+hash(i*31+j)*7),r=n=>hash(i*977+j*131+b*7919+n)
  // Hens stay near the barn end, the bigger animals anywhere; a little away from the fence.
  const x0=k==='kana'?paddock.x1-7:paddock.x0+1,x1=paddock.x1-1
  return {x:x0+(x1-x0)*r(1),z:paddock.z0+1.2+(paddock.z1-paddock.z0-2.2)*r(2)}
}
const speed={lehm:.7,lammas:.8,kana:1}
function animate(dt,t){
  const seen=new Set()
  for(let i=0;i<sets;i++)herdOf(i).forEach((a,j)=>{
    const id=i+'-'+j+'-'+a.k+'-'+a.at
    seen.add(id)
    let o=flock.get(id)
    if(!o){
      const home=inBarn(a,t),q=home?stallAt(i,j):spot(i,j,a.k,t)
      o=model(a.k,i);o.rotation.order='YXZ';o.position.set(q.x,0,q.z);o.userData.gy=0;root.add(o);flock.set(id,o)
    }
    const inside=o.position.x>barn.x0,home=inBarn(a,t)
    let q=home?stallAt(i,j):spot(i,j,a.k,t)
    // Through the barn door, not the wall.
    if(home!==inside&&Math.abs(o.position.z-barn.door.z)>.4)q={x:home?barn.x0-.8:barn.x0+.8,z:barn.door.z}
    else if(home!==inside)q={x:home?barn.x0+.9:barn.x0-.9,z:barn.door.z}
    const dx=q.x-o.position.x,dz=q.z-o.position.z,d=Math.hypot(dx,dz)
    if(d>.05){
      const s=Math.min(d,speed[a.k]*dt)
      o.position.x+=dx/d*s;o.position.z+=dz/d*s
      const want=Math.atan2(dx,dz);let turn=want-o.rotation.y
      turn=Math.atan2(Math.sin(turn),Math.cos(turn));o.rotation.y+=turn*toward(turning,dt) // B1636
      o.rotation.x=0
    }else o.rotation.x=a.k==='kana'?.25*Math.max(0,Math.sin(t/300+j)):0 // a hen pecks while it rests
    o.position.y=o.userData.gy
  })
  for(const [id,o] of flock)if(!seen.has(id)){dispose(o);flock.delete(id)}
}
// The ground under each animal, once a second (the farmyard is not quite flat).
function settle(){
  const base=floor(middle.x,middle.z)
  for(const o of flock.values()){const q=world(o.position.x,o.position.z);o.userData.gy=o.position.x>barn.x0?.06:floor(q.x,q.z)-base}
  for(let i=0;i<sets;i++){
    const tr=root.getObjectByName('Küna'+i)
    tr.getObjectByName('Hein').visible=herdOf(i).some(a=>a.fed===dayOf(farm.now()))
  }
}

// ---- Steps.
let had=-1
function receive(m){
  // A new animal of mine: say so once its set arrives.
  if(Array.isArray(m.sets)){
    const mine=Number.isInteger(m.mine)?m.mine:-1,herd=m.sets[mine]?.animals||[]
    if(mine>=0&&had>=0&&herd.length>had)toast(kinds[herd.at(-1).k].name+' on sinu · sööda künas põllulapi all')
    had=mine>=0?herd.length:-1
  }
  // B1563: hay loaded from the meadow (farm-machines.js) or fed to the animals.
  if(Number.isInteger(m.hay)){
    const v=varud();v.have.hein=Math.max(0,Math.min(most,(v.have.hein||0)+m.hay));if(!v.have.hein)delete v.have.hein;saveVarud()
    if(m.hay<0)toast('Loomad said heina · varudes '+(v.have.hein||0)+' palli')
  }
  if(!Array.isArray(m.goods))return
  lastGoods=m.goods
  for(const g of m.goods){
    if(ingredients[g.item])stock(g.item,g.n)
    else{const v=varud();v.have[g.item]=Math.min(most,(v.have[g.item]||0)+g.n);saveVarud()}
  }
  sound.ping()
  toast(gotText(m.goods)+' · piim ja munad sahvrisse, vill varudesse')
}
// B1967: the kinds stand on the counter in small; the one looked at is what E buys (laid-out.js).
const slot=new T.Vector3(),kindZ=[.8,0,-.8]
function shop(){
  const lett=root.getObjectByName('Loomaturg')
  return offer('loomaturg',ask,()=>{
    const herd=herdOf(farm.mine)
    return Object.entries(kinds).map(([k,c],j)=>{
      const {x,y,z}=lett.localToWorld(slot.set(.2,1.05,kindZ[j])),why=count(herd,k)>=c.most?'rohkem ei saa':stats.money<c.price?'raha ei jätku':''
      return {id:k,name:c.name+' · €'+c.price,line:'sul '+count(herd,k)+'/'+c.most+' · annab '+c.word+(why?' · '+why:''),why,off:!!why,costs:true,high:.75,at:{x,y,z},run:()=>farm.send({buy:k})}
    })
  },{title:'Loomaturg',text:'Loomad elavad sinu põllulapi juures. Sööda neid kord päevas künas, õhtul lähevad nad lauta.'})
}
function step(){
  const herd=herdOf(farm.mine),t=farm.now(),s=next(herd,t)
  if(s==='collect')farm.send({collect:true})
  else if(s==='feed')farm.send(varud().have.hein>0?{feed:true,hay:true}:{feed:true}) // B1563: a bale of hay when there is one
  else if(s==='home')farm.send({home:true})
  else if(s==='none')toast('Loomaturg on põldude lääneservas')
  else toast(label(herd,t))
}

onFrame(487.7,dt=>{
  const base=farm.root
  if(!base?.visible)return seldom
  root??=build(base)
  const t=farm.now()
  animate(Math.min(dt||.016,.1),t)
  if(performance.now()-settled>1000){settled=performance.now();settle()}
})
onPrompt(259.6,()=>{
  if(!free()||!root||!farm.view||distance(middle)>30)return false
  const q=local(p)
  if(near(q,stallSpot,1.4)){
    if(farm.mine<0)return ask('E','Loomaturg · võta enne põllulapp',()=>toast('Võta põllulapp posti juures'))
    return shop()
  }
  const i=troughNear(q,sets)
  if(i<0)return false
  const herd=herdOf(i),t=farm.now()
  if(i!==farm.mine)return ask('E',(farm.setName(i)||'Vaba lapp')+' · '+herdText(herd),()=>{})
  const n=next(herd,t),hungryN=herd.filter(a=>hungry(a,t)).length
  // B1565: with everyone in, the hens' door still wants shutting against the fox (farm-events-rules.js).
  if(n==='wait'&&evening(t)&&count(herd,'kana')&&!doorShut(farm.view.sets[i]?.ev,t))return ask('E','Sulge lauda uks · rebane luurab kanu',()=>farm.send({home:true}))
  return ask('E',label(herd,t)+(n==='feed'&&varud().have.hein>0?' heinaga':'')+' · '+herdText(herd)+(n!=='feed'&&hungryN?' · '+hungryN+' ootab sööta':''),step)
})
farm.hear.push(receive)

// Test hooks: world spots, the herds as the client has them, the step and the farm clock.
testApi({animals:{
  stall:()=>world(stallSpot.x,stallSpot.z),trough:i=>{const q=troughSpot(i);return world(q.x,q.z)},
  paddock:(u,v)=>world(u,v),herd:i=>herdOf(i),next:()=>next(herdOf(farm.mine),farm.now()),label:()=>label(herdOf(farm.mine),farm.now()),
  get cash(){return stats.money},clock:()=>clockOf(farm.now()),evening:()=>evening(farm.now()),get goods(){return lastGoods},get built(){return !!root},
  shown:()=>[...flock.values()].map(o=>({x:+o.position.x.toFixed(1),z:+o.position.z.toFixed(1)})),prompt:()=>G.action?.label}})
