// B883: what stands at the spring bonfire on Stroomi rand (kevadtuli-rules.js). Between the fires only the ring of
// stones and the board by the path, built with their tile; while one is on also the stack of wood, benches, the sausage
// stall, the wood pile, poles with pennants and the fire. Still things are batched; the fire, its sparks and embers are
// one instanced mesh of plain bright cones and its light on the ground a pool like the lamps' (lamps.js), so nothing
// adds a light or makes a shader program during play. Colours: docs/art-direction.md.
import {T,group,box,cyl,orb,spire,lit,sign,batch,bake} from './art.js'
import {LAMP} from './lit-rules.js'
import {hinge} from './hinge.js'
import {headingOf} from './facing.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {layer,lie,texture} from './lamps.js'
import {site,board,pile,stall,stage,benches,spot,name} from './kevadtuli-rules.js'

const bark=0x6a4934,cut=0xd9b47c,plank=0xb98a56,sand=0xd8c08c,char=0x2a2320
const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
// The ring's own block: as high as what stands in it, so the bare stones are stepped over and the stack is not.
export const pit={solid:null,y:0}
floors.push(t=>{
  if(!owns(t,site.x,site.z))return
  const g=group(t.g),y=t.height(site.x,site.z),f=group(g,site.x,y,site.z);g.name=name+' · lõkkease'
  cyl(f,sand,0,-.08,0,6.6,.3,6.6);cyl(f,0x4a4340,0,.09,0,3.3,.06,3.3)
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2,k=i%3
    orb(f,[0x8d8983,0x77746f,0xa29d94][k],Math.cos(a)*1.95,.18,Math.sin(a)*1.95,.78-k*.07,.5+k*.07,.6).rotation.y=-a
  }
  const b=group(g,board.x,t.height(board.x,board.z),board.z,board.a)
  for(const s of [-1,1])cyl(b,bark,s*1.5,1.05,0,.14,2.1,.14)
  box(b,plank,0,1.62,-.02,3.1,1.1,.08);box(b,bark,0,2.24,0,3.5,.1,.4)
  t.keep.push([site.x,site.z,13],[board.x,board.z,2.5],[pile.x,pile.z,3],[stall.x,stall.z,4])
  pit.y=y;pit.solid=solid(site.x,site.z,3.4,3.4,y+.3,0);t.solids.push(pit.solid,solid(board.x,board.z,3.2,.3,y+2.2,board.a))
  batch(g,0,t.height)
  sign(b,name.toUpperCase(),0,1.9,.03,2.7,.42,'#8f2f1c','#ffe9b8');sign(b,name.toUpperCase(),0,1.6,-.07,2.7,.5,'#8f2f1c','#ffe9b8').rotation.y=Math.PI
})

// The stack: a square crib of logs, poles leaning over it, then boards. The parts are in the order they are brought, so
// drawing the first n of each shape draws the stack as high as the wood that came.
function stack(g){
  for(let l=0;l<9;l++){
    const long=2.9-l*.13,gap=long/2-.3,n=l<6?3:2
    for(let k=0;k<n;k++){
      const o=cyl(g,(l+k)%2?bark:0x7d583c,0,.3+l*.29,0,.3,long,.3),u=(k/(n-1)*2-1)*gap
      if(l%2){o.rotation.x=Math.PI/2;o.position.x=u}else{o.rotation.z=Math.PI/2;o.position.z=u}
    }
  }
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.2,l=group(g,Math.cos(a)*.78,1.95,Math.sin(a)*.78,-a);cyl(l,i%2?0x8a6242:bark,0,0,0,.15,4,.15).rotation.z=.34}
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+.5,l=group(g,Math.cos(a)*1.35,.95,Math.sin(a)*1.35,-a)
    const p=group(l);p.rotation.z=.3;box(p,[plank,0xc79c68,0xa67c4c][i%3],0,0,0,.07,1.7,.95)
    for(const s of [-1,1])box(p,0x8f6a40,.07,s*.55,0,.07,.13,1.05)
  }
  batch(g)
  return g.children.filter(o=>o.isInstancedMesh).map(mesh=>{
    mesh.computeBoundingSphere();mesh.computeBoundingBox() // of the whole, before it is cut down
    return {mesh,n:mesh.count,colours:mesh.instanceColor.array.slice()}
  })
}
function pennants(g,height){
  // Eight tall poles in a ring round the dancers, the one before the stall left out, with lines of pennants between them.
  const poles=[0,45,90,135,180,225,270].map(d=>{const q=spot(d,12);return {...q,y:height(q.x,q.z)-pit.y}})
  poles.forEach((q,i)=>{
    const x=q.x-site.x,z=q.z-site.z
    cyl(g,0xefe6d2,x,q.y+1.75,z,.11,3.5,.11);cyl(g,0x5d8c3c,x,q.y+3.55,z,.24,.14,.24)
    lit(g,0xffc06a,LAMP,x,q.y+3.1,z,.24,.32,.24);cyl(g,bark,x,q.y+3.29,z,.34,.05,.34)
    const n=poles[i+1];if(!n)return
    const X=n.x-site.x,Z=n.z-site.z,at=f=>[x+(X-x)*f,q.y+3.4+(n.y-q.y)*f-1.7*f*(1-f),z+(Z-z)*f],a=headingOf(x-X,z-Z)
    for(let k=0;k<10;k++){
      const [u,v,w]=at((k+.5)/10),[u0,v0,w0]=at(k/10),[u1,v1,w1]=at((k+1)/10),d=Math.hypot(u1-u0,w1-w0)
      const s=group(g,(u0+u1)/2,(v0+v1)/2,(w0+w1)/2,a);box(s,0xefe6d2,0,0,0,.025,.025,d+.03).rotation.x=-Math.atan((v1-v0)/d)
      const f=spire(group(g,u,v-.2,w,a),[0xe8c04a,0x5d8c3c,0xb8523a,0xadc2cf][(i+k)%4],0,0,0,.05,.38,.36);f.rotation.x=Math.PI
    }
  })
}
function bench(g){
  for(const s of [-1,1])cyl(g,0x5c3d2b,s*.8,.18,0,.36,.42,.36)
  box(g,0x9c7650,0,.43,0,2.4,.1,.48);cyl(g,bark,0,.33,0,.42,2.4,.42).rotation.z=Math.PI/2
}
function shop(g){
  box(g,0xefe6d2,0,.5,0,3,1,.9);box(g,plank,0,1.04,.02,3.2,.08,1.1)
  for(const x of [-1.55,1.55])for(const z of [-.7,.6])cyl(g,bark,x,1.25,z,.09,2.5,.09)
  for(let i=0;i<8;i++){const o=box(g,i%2?0xefe6d2:0xb8523a,-1.54+i*.44,2.55,0,.44,.06,1.9);o.rotation.x=.16}
  // Raw sausages on their sticks in a crate, a pot of mustard, and a bucket of water by the leg.
  box(g,0x8f6a40,-.7,1.16,.1,1,.16,.6);for(let i=0;i<6;i++)cyl(g,0xd98a72,-1.08+i*.15,1.27,.12,.08,.36,.08).rotation.x=Math.PI/2
  cyl(g,0xe8c04a,.75,1.18,.2,.2,.24,.2);cyl(g,0xadc2cf,2,.2,.4,.42,.4,.42);cyl(g,0x5f86a8,2,.39,.4,.36,.03,.36)
}
function logs(g){
  // Split firewood, as thick as what an armful holds, stacked between two posts.
  for(let r=0;r<6;r++)for(let k=0;k<11-r%2;k++){
    const x=(k-(10-r%2)/2)*.23,y=.13+r*.195,z=.03*Math.sin(k*5+r*3)
    cyl(g,[0x7a5236,0x8a5e3c,bark][(k+r*2)%3],x,y,z,.225,1.05,.225).rotation.x=Math.PI/2
    cyl(g,(k+r)%3?cut:0xc79c68,x,y,z+.53,.19,.02,.19).rotation.x=Math.PI/2
  }
  for(const s of [-1,1])cyl(g,bark,s*1.36,.75,0,.12,1.5,.12)
}
// Everything of the festival, in one group round the fire. height(x,z): the ground.
export function build(outside,height){
  pit.y||=height(site.x,site.z)
  const g=group(outside,site.x,pit.y,site.z);g.name=name
  const put=(q,draw,face=q.a)=>{const o=group(g,q.x-site.x,height(q.x,q.z)-pit.y,q.z-site.z,face);draw(o);return bake(o,name+' '+draw.name)} // B2318: one draw each
  const wood=group(g,0,.02,0),parts=stack(wood)
  const ash=group(g,0,.02,0);for(let i=0;i<9;i++){const a=i*2.4,l=group(ash,Math.cos(a)*.75,.2,Math.sin(a)*.75,-a*1.7);cyl(l,i%3?char:0x3b302a,0,0,0,.24,1.5,.24).rotation.z=Math.PI/2-.12}
  bake(ash,name+' ash')
  const things=[...benches.map(q=>put(q,bench)),put(stall,shop),put(pile,logs,pile.a),put(stage,function floor(o){
    for(let i=0;i<5;i++)box(o,i%2?plank:0xa67c4c,-.8+i*.4,.14,0,.38,.08,1.8);for(const s of [-1,1])box(o,bark,0,.05,s*.7,2,.1,.14)
  },0)]
  const poles=group(g);pennants(poles,height);things.push(bake(poles,name+' pennants '+pit.y.toFixed(1)))
  sign(things[4],'VORST PULGA OTSA · €2',0,.55,.47,2.7,.4,'#8f2f1c','#ffe9b8')
  sign(things[5],'VÕTA SÜLETÄIS!',0,1.85,.3,1.9,.36,'#efe6d2','#5c3d2b',true)
  return {g,wood,parts,ash,things,shown:-1,dark:-1}
}
// n: how much of the stack is there (0..1), left: how much of it has not burnt down (1..0), dark: how charred (0..1).
const tone=new T.Color()
export function pose(c,n,left,dark){
  c.wood.visible=left>.03;c.wood.scale.y=Math.max(.03,left);c.ash.visible=dark>.55
  const shown=Math.round(n*40),black=Math.round(dark*12)
  if(shown!==c.shown){c.shown=shown;for(const q of c.parts)q.mesh.count=Math.max(1,Math.round(q.n*shown/40))}
  if(black!==c.dark){
    c.dark=black;const k=1-.86*black/12
    for(const q of c.parts){for(let i=0;i<q.n;i++)q.mesh.setColorAt(i,tone.fromArray(q.colours,i*3).multiplyScalar(k));q.mesh.instanceColor.needsUpdate=true}
  }
}

// ---- The fire: cones in three circles, the outer ones dark orange and low, the middle ones yellow and high; sparks
// that climb out of it; and the coals. One mesh, made at the start and empty until a fire burns.
const tongues=36,sparkles=22,coals=16,all=tongues+sparkles+coals
let mesh=null,pool=null,halo=null
const m4=new T.Matrix4(),v=new T.Vector3(),q4=new T.Quaternion(),e=new T.Euler(),s3=new T.Vector3(),paint=new T.Color()
const hot=[0xff5a17,0xff8b1f,0xffc93d].map(c=>new T.Color(c)),ember=new T.Color(0xff4a12),sparkle=new T.Color(0xffd27a)
const luck=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)}
export function kindle(parent){
  mesh=new T.InstancedMesh(new T.ConeGeometry(.5,1,6),new T.MeshBasicMaterial({color:0xffffff}),all)
  mesh.setColorAt(0,paint.set(0));mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.name=name+' · tuli'
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;parent.add(mesh)
  const soft=p=>texture(64,64,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r)**p})
  pool=layer(soft(1.6),1,name+' · kuma maas',true);halo=layer(soft(2.6),1,name+' · kuma')
  pool.visible=halo.visible=false
}
export function out(){if(mesh?.visible){mesh.count=0;mesh.visible=pool.visible=halo.visible=false}}
// power 0..1 how it burns, size .4..1 how much wood, glow 0..1 the coals, night 0..1, t seconds.
export function burn(power,size,glow,night,t,camera){
  if(!mesh)return
  if(power<=.01&&glow<=.01)return out()
  let n=0
  const put=(x,y,z,w,h,rx,rz,c,k)=>{
    m4.compose(v.set(site.x+x,pit.y+y,site.z+z),q4.setFromEuler(e.set(rx,0,rz)),s3.set(w,h,w))
    mesh.setMatrixAt(n,m4);mesh.setColorAt(n++,paint.copy(c).multiplyScalar(k))
  }
  const high=(1.4+5.2*size)*(.18+.82*power),wide=.55+.65*size
  if(power>.01)for(let i=0;i<tongues;i++){
    const ring=i<19?0:i<30?1:2,a=i*2.399+.15*Math.sin(t*1.3+i),r=[1.2,.72,.25][ring]*wide*(.35+.65*Math.min(1,power*1.5))
    const beat=.72+.2*Math.sin(t*(7+luck(i)*5)+i*1.7)+.12*Math.sin(t*(15+luck(i+40)*6)+i),h=high*[.42,.74,1][ring]*(.6+.7*luck(i+9))*beat
    const w=[.62,.66,.62][ring]*wide*(.5+.5*power),x=Math.cos(a)*r,z=Math.sin(a)*r,lean=.16+.1*Math.sin(t*3+i)
    put(x*(1-lean*.4),.15+h/2,z*(1-lean*.4),w,h,-Math.sin(a)*lean,Math.cos(a)*lean,hot[ring],1.05+.25*ring)
  }
  if(power>.3)for(let i=0;i<sparkles;i++){
    const life=2+1.4*luck(i),f=((t/life+luck(i+70))%1),a=i*2.1+f*2,r=.4+f*(.7+luck(i+5)),k=.075*(1-f)*(.6+.4*power)
    put(Math.cos(a)*r+f*f*1.4,high*.55+f*(3+2.6*luck(i+20)),Math.sin(a)*r+f*f*.6,k,k*1.6,a,a,sparkle,1.6*(1-f)+.3)
  }
  const live=Math.max(glow,power*.8)
  if(live>.01)for(let i=0;i<coals;i++){
    const a=i*2.399,r=1.25*Math.sqrt((i+.5)/coals),k=.6+.4*Math.sin(t*(1.1+luck(i))+i*2)
    put(Math.cos(a)*r,.2,Math.sin(a)*r,.34,.2,0,0,ember,live*(.55+.6*k))
  }
  mesh.count=n;mesh.visible=true;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  // Its light: the ground round it lit up, wide at night and hardly seen by day, and a soft glow in the air.
  const flick=.93+.05*Math.sin(t*9)+.04*Math.sin(t*14.3),light=Math.max(power*(.55+.45*size),glow*.18)*flick
  const wideAt=16+18*size*Math.max(.3,power)
  m4.compose(v.set(site.x,pit.y+.12,site.z),q4.setFromEuler(e.set(-Math.PI/2,0,0)),s3.set(wideAt,wideAt,1))
  lie(pool,0,m4,.12);pool.setMatrixAt(0,m4);pool.setColorAt(0,paint.set(0xff8a3a).multiplyScalar(light*(.15+3.4*night)));pool.count=1
  const s=(4+7*size)*(.4+.6*power)
  m4.compose(v.set(site.x,pit.y+high*.42,site.z),camera.quaternion,s3.set(s,s,s))
  halo.setMatrixAt(0,m4);halo.setColorAt(0,paint.set(0xff7a28).multiplyScalar(light*(.08+.5*night)));halo.count=1
  for(const o of [pool,halo]){o.visible=true;o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true}
  for(const a of pool.userData.lies)a.needsUpdate=true
}
// An armful of firewood, or a pallet with boards on it, for whoever carries it: carried before the chest, on the back,
// or on the roof of the car. Its middle is at the origin.
export function load(parent,kind){
  const g=group(parent)
  if(kind==='big'){
    for(const y of [0,.16])for(let i=0;i<5;i++)box(g,i%2?plank:0xc79c68,-.44+i*.22,y,0,.18,.035,1.15)
    for(const z of [-.5,0,.5])box(g,0x8f6a40,0,.08,z,1.08,.1,.1)
    for(let i=0;i<3;i++)box(g,0xa67c4c,-.25+i*.25,.23+i*.012,.05,.2,.04,1.5)
  }else for(let i=0;i<6;i++){const y=i<3?0:i<5?.13:.25,z=i<3?(i-1)*.15:i<5?(i-3.5)*.15:0;cyl(g,i%2?bark:0x8a5e3c,(i%3-1)*.05,y,z,.14,.8+.1*(i%2),.14).rotation.z=Math.PI/2}
  batch(g);return g
}
// The ring dance: hands out to the neighbours, a step to the side and a hop on every beat (joints of person-art.js).
export function ring({body,legs,shins,arms,forearms},beat,k=1){
  const b=beat*Math.PI,s=Math.sin(b),up=Math.abs(s)
  body.position.y=.07*up*k;body.rotation.set(-.03*k,0,.05*s*k);hinge(body)
  for(let i=0;i<2;i++){
    const side=i?1:-1,lift=Math.max(0,side*s)
    legs[i].rotation.set(.42*lift*k,0,side*(.067+.13*Math.abs(Math.cos(b))*k));shins[i].rotation.set(-.055-.75*lift*k,0,0)
    arms[i].rotation.set(.12*k,0,side*(.129+(1.2+.12*s)*k));forearms?.[i]?.rotation.set(.1*k,0,0)
  }
}

