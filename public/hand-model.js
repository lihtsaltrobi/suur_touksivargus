// B1826: what a hand holds, made in Blender (tools/blender/hand.py, models/hand.glb): the weapons, the grenade, the drone with
// its bomb and remote, and the food. thing() hangs one mesh, a shape made once and shared, in the paint of the cars
// (prims-art.js painted), so nothing is built or compiled when somebody draws a gun or takes a bite. The food's bites are
// made here from the whole one: pieces go one by one (eaten), a drink sinks in its cup (deep), a bottle turns pale from the
// top, and the rest gets a bite cut out of it with the inside showing (bitten). Without the file thing() gives null and the
// callers draw their boxes and balls as before.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {painted} from './prims-art.js'

// The colour of each area; <thing>_<area> wins over <area>.
export const looks={
  steel:0x4b5160,ink:0x202838,hole:0x0b0e15,wood:0x8a5632,groove:0x633922,grip:0x684636,cover:0x303f54,olive:0x47543f,lens:0x55ccca,amber:0xffb33e,
  green:0x5d6f38,belt:0x71823f,dark:0x4b5a2f,collar:0x373942,lever:0x747b8b,ring:0xc5ccda,red:0xd5262b,fin:0x3a4152,
  shell:0x6f86a8,belly:0x2b3140,blade:0x2b3140,screen:0x28c4c8,
  bun:0xe39a3c,seed:0xfff0bd,patty:0x512b20,cheese:0xffc31a,tomato:0xd62923,lettuce:0x78a327,carton:0xd8261f,inside:0xd9c9b2,fry:0xffbf09,tip:0xffdc47,
  paper:0xf6e8d0,sleeve:0xbc8251,lid:0x38353a,slot:0x17151a,rim:0xf6e8d0,drink:0x4a2a18,berry:0xdf4167,straw:0xffece7,
  low:0xaa410d,mid:0xaa410d,high:0xaa410d,label:0xffbc00,cap:0xffce13,mouth:0x2a1a12,metal:0x969399,tea:0xb95009,glass:0xf1e6d9,
  dough:0xeda333,crimp:0xcf7a22,vent:0x934509,rye:0x653b28,back:0x647c94,eye:0x263444,egg:0xfffaeb,yolk:0xffce0b,dill:0x528127,
  fold:0xdcc599,blue:0x208be1,yellow:0xffcd06,cone:0xd99022,vanilla:0xffe8ba,mint:0x8cec9e,crust:0xcf7a22,icing:0xff719a,gold:0xffce0a,sky:0x2a9beb,cream:0xfff0c1,
  cinnamon:0x8a3a16,fish:0xd98322,rind:0xffde0b,pith:0xfff7c6,salmon:0xff8a55,potato:0xf7d45d,spoon:0xb7bec5,pepperoni:0xd12822,tray:0x282b2d,nori:0x14331f,rice:0xfff6df,
  bomb_red:0xd5262b,sweets_red:0xf52929,sweets_paper:0xf3deb3,soda_lid:0xfff6f4,soda_rim:0xfff6f4,soda_drink:0xf5a3b5,soda_inside:0xe9c3cc,beer_cap:0xdea82c,glass_drink:0xc4641a,glass_rim:0xffffff,
  fries_inside:0xae201f,sandwich_belly:0xcad3de,icecream_berry:0xff7796,fish_eye:0x4f281b,fish_fin:0xbd6513,fish_paper:0xffeac3,bowl_blue:0x183f82,bowl_rim:0x2a57a5,bowl_inside:0x23498f,bowl_drink:0xffe9bb,
  pizza_rim:0xd77921,pizza_crust:0xe0a04a,ring_crust:0xc9761f,ring_seed:0xffeab3
}
// The pieces from the first one eaten to the last (their middles, as hand.py has them before it scales by k and moves up by y).
const pieces=(k,y,list)=>list.map(p=>[p[0]*k,p[1]*k+y,p[2]*k])
export const eaten={
  fries:{areas:['fry','tip'],at:pieces(1.25,-.115,[[.006,.14,-.021],[-.029,.13,-.024],[.043,.13,-.023],[-.058,.12,.004],[.063,.12,.007],[.025,.12,.021],[-.025,.12,.023],[0,.10,.025],[.035,.11,0]])},
  sweets:{areas:['red','blue','yellow'],at:pieces(1.25,-.115,[[-.057,.13,-.016],[.027,.13,-.028],[.001,.115,.024],[-.022,.13,-.025],[.057,.13,0]])},
  icecream:{areas:['mint','berry','vanilla'],at:pieces(1.3,-.17,[[0,.286,0],[0,.223,0],[0,.161,0]])},
  sushi:{areas:['nori','rice','salmon'],at:pieces(1.1,-.055,[[-.092,.07,.046],[0,.07,.046],[.092,.07,.046],[-.092,.07,-.046],[0,.07,-.046],[.092,.07,-.046]])},
  // The lemon, then the three fish; behind them the fishes' tails and eyes.
  fish:{areas:['rind','pith','fish','fin','eye'],at:pieces(1.1,-.055,[[.092,.04,.07],[-.010,.057,-.004],[-.008,.031,.044],[.004,.033,-.052]]),more:pieces(1.1,-.055,[[.105,.057,-.034],[.108,.031,.02],[.121,.033,-.068],[-.105,.063,.021],[-.104,.037,.064],[-.093,.039,-.038]])},
  bowl:{areas:['salmon','potato'],at:pieces(1.1,-.065,[[-.04,.1,-.028],[.03,.1,-.012],[.008,.1,.038],[-.022,.1,.01]])}
}
// How far a drink sinks by the time it is gone, metres; with a lid (the first sip takes it off) it shows only then.
export const deep={cup:.10,soda:.10,glass:.09,bowl:.055}
const sinks={drink:1,inside:1,tea:1,glass:1,salmon:2,potato:2,dill:2} // 1: the edge that lies at the drink's height, 2: what floats
const lidded={cup:['lid','slot'],soda:['lid']},shut=['inside','rim','drink']
const paled={mid:.5,high:1} // a bottle's glass over the drink: from this share left on it is empty
// What is cut open: along which axis the bite goes in (the other one across it is x), the inside's colour of each area that
// has one, and round: a ring, which loses an arc.
export const bitten={
  burger:{axis:1,cut:{bun:0xf3d9a0,patty:0x7a4432,cheese:0xffd84f,tomato:0xf0685c,lettuce:0x9cc24a}},
  double:{axis:1,cut:{bun:0xf3d9a0,patty:0x7a4432,cheese:0xffd84f,tomato:0xf0685c,lettuce:0x9cc24a}},
  pasty:{axis:2,cut:{'dough crimp':0x9c5a34}},
  sandwich:{axis:1,cut:{rye:0x8a5a3f,back:0xe6b7a0,egg:0xffffff,yolk:0xffce0b}},
  roll:{axis:1,cut:{'dough cinnamon':0xf9dfa6}},
  pizza:{axis:1,cut:{'crust cheese':0xf3d9a0,rim:0xf3d9a0}},
  ring:{axis:2,round:true,cut:{crust:0xf3d9a0}},
  donut:{axis:2,round:true,cut:{'dough icing':0xf9e0a8}}
}

let things=null
async function load(){
  const url=new URL('./models/hand.glb',import.meta.url);let data
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
  const {scene}=await new GLTFLoader().parseAsync(data,''),found=new Map(),v=new T.Vector3()
  scene.updateMatrixWorld(true)
  scene.traverse(m=>{
    if(!m.isMesh)return
    const [name,area]=m.name.split('_'),{index,attributes:{position}}=m.geometry,pos=new Float32Array(index.count*3)
    if(!(name+'_'+area in looks||area in looks))throw Error('no colour '+m.name)
    for(let i=0;i<index.count;i++)v.fromBufferAttribute(position,index.getX(i)).applyMatrix4(m.matrixWorld).toArray(pos,i*3)
    if(!found.has(name))found.set(name,[])
    found.get(name).push({area,pos})
  })
  things=found
}
try{await load()}catch(e){console.warn('The models for the hand did not load, the plain ones stand in:',e?.message||e)}
export const modelled=()=>!!things
export const names=()=>[...things?.keys()||[]]
// Tests and pictures of the plain shapes: runs fn as if the file could not be had.
export function without(fn){const had=things;things=null;try{return fn()}finally{things=had}}

// ---- The bites.
const key=(p,i)=>Math.round(p[i]*2e4)+','+Math.round(p[i+1]*2e4)+','+Math.round(p[i+2]*2e4)
// The triangles of an area by the pieces that hang together.
function apart(pos){
  const root=[],at=new Map(),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},out=new Map()
  for(let t=0;t<pos.length/9;t++){
    root.push(t)
    for(let c=0;c<3;c++){const k=key(pos,t*9+c*3);if(at.has(k))root[find(t)]=find(at.get(k));else at.set(k,t)}
  }
  for(let t=0;t<root.length;t++){const r=find(t);if(!out.has(r))out.set(r,[]);for(let i=0;i<9;i++)out.get(r).push(pos[t*9+i])}
  return [...out.values()]
}
function middle(pos){const b=[0,0,0];for(let i=0;i<pos.length;i++)b[i%3]+=pos[i]*3/pos.length;return b}
// Only the pieces that are left: n of them at least one, each corner with the piece it lies nearest to.
function rest({areas,at,more=[]},parts,f){
  const gone=at.length-Math.max(1,Math.ceil(at.length*f-1e-6))
  if(!gone)return parts
  const whose=p=>{let best=0,d=Infinity;[...at,...more].forEach((q,i)=>{const e=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<d){d=e;best=i}});return best<at.length?best:(best-at.length)%3+1}
  return parts.map(p=>areas.includes(p.area)?{...p,pos:apart(p.pos).filter(c=>whose(middle(c))>=gone).flat()}:p).filter(p=>p.pos.length)
}
// The drink f full: its edge slides down the wall of the cup.
function sink(name,parts,f){
  const {pos}=parts.find(p=>p.area==='drink'),wall=parts.find(p=>p.area==='inside').pos,y0=pos[1]
  let top=y0,r0=0,r1=0
  for(let i=0;i<wall.length;i+=3){const r=Math.hypot(wall[i],wall[i+2]);if(wall[i+1]>top+1e-4){top=wall[i+1];r1=r}else if(Math.abs(wall[i+1]-y0)<1e-4)r0=r}
  const down=(1-f)*deep[name],k=1-down*(r1-r0)/(top-y0)/r0
  return parts.map(p=>{
    const how=sinks[p.area];if(!how||!down)return p
    const q=Float32Array.from(p.pos)
    for(let i=0;i<q.length;i+=3)if(how===2){q[i]*=k;q[i+1]-=down;q[i+2]*=k}else if(Math.abs(q[i+1]-y0)<2e-4){q[i]*=k;q[i+1]-=down;q[i+2]*=k}
    return {...p,pos:q}
  })
}
// The triangles on the side of the line where side(corner) is not negative.
function clip(pos,side){
  const out=[]
  for(let t=0;t<pos.length;t+=9){
    const p=[0,3,6].map(i=>[pos[t+i],pos[t+i+1],pos[t+i+2]]),s=p.map(side),ring=[]
    for(let i=0;i<3;i++){
      const j=(i+1)%3
      if(s[i]>=0)ring.push(p[i])
      if(s[i]>=0!==s[j]>=0){const k=s[i]/(s[i]-s[j]);ring.push(p[i].map((v,c)=>v+(p[j][c]-v)*k))}
    }
    for(let i=1;i<ring.length-1;i++)out.push(...ring[0],...ring[i],...ring[i+1])
  }
  return out
}
// The outline [(s, h)] round the points.
function hull(points){
  const p=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=list=>{const h=[];for(const q of list){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(q[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(q[0]-h.at(-2)[0])<=1e-9)h.pop();h.push(q)}h.pop();return h}
  return p.length<3?[]:[...half(p),...half([...p].reverse())]
}
// A bite out of the left end: a wedge open to the left, its point where the next bite begins. Two halves, above and below
// the line through the point, are each cut along one side of the wedge, and the cut is closed by the outline of what it met.
const WIDE=1.12 // half the wedge of an ordinary bite, radians
function bite({axis,cut,round},parts,f){
  let lo=Infinity,hi=-Infinity
  for(const {pos} of parts)for(let i=0;i<pos.length;i+=3){lo=Math.min(lo,pos[i]);hi=Math.max(hi,pos[i])}
  const up=axis===1?2:1 // the direction across x in which the wedge opens
  let mid=0;if(!round){let a=Infinity,b=-Infinity;for(const {pos} of parts)for(let i=up;i<pos.length;i+=3){a=Math.min(a,pos[i]);b=Math.max(b,pos[i])}mid=(a+b)/2}
  const half=round?(1-f)*Math.PI:WIDE,x0=round?0:lo+(hi-lo)*Math.min(.86,(1-f)*.84+.13),c=-Math.cos(half),s=Math.sin(half)
  const out=[]
  // Kept: turned from the wedge's side towards +x. A triangle that the wedge does not touch stays whole.
  const away=h=>p=>(p[0]-x0)*s-h*(p[up]-mid)*c,open=half<Math.PI/2
  for(const {area,pos} of parts){
    const whole=[],torn=[]
    for(let t=0;t<pos.length;t+=9){
      const p=[0,3,6].map(i=>[pos[t+i],pos[t+i+1],pos[t+i+2]]),[a,b]=[1,-1].map(h=>p.every(q=>away(h)(q)>=0))
      ;((open?a||b:a&&b)?whole:torn).push(...pos.slice(t,t+9))
    }
    const kept=[1,-1].reduce((l,h)=>[...l,...clip(clip(torn,p=>h*(p[up]-mid)),away(h))],whole)
    if(kept.length)out.push({area,pos:kept})
  }
  for(const [areas,colour] of Object.entries(cut)){
    const own=areas.split(' '),all=parts.filter(p=>own.includes(p.area)).flatMap(p=>[...p.pos])
    for(const h of [1,-1])for(const body of own.length>1?[all]:apart(all)){
      // Where the plane of this side meets the body: (metres along it from the point, height).
      const met=[]
      for(let t=0;t<body.length;t+=9){
        const p=[0,3,6].map(i=>[body[t+i],body[t+i+1],body[t+i+2]]),d=p.map(q=>(q[0]-x0)*s-h*(q[up]-mid)*c)
        for(let i=0;i<3;i++){const j=(i+1)%3;if(d[i]>=0===d[j]>=0)continue;const k=d[i]/(d[i]-d[j]),q=p[i].map((v,n)=>v+(p[j][n]-v)*k);met.push([(q[0]-x0)*c+h*(q[up]-mid)*s,q[axis]])}
      }
      let line=hull(round?met.filter(q=>q[0]>0):met)
      // Up to the point of the wedge only.
      line=line.flatMap((a,i)=>{const b=line[(i+1)%line.length],o=a[0]>=0?[a]:[];if(a[0]>=0!==b[0]>=0)o.push([0,a[1]+(b[1]-a[1])*a[0]/(a[0]-b[0])]);return o})
      if(line.length<3)continue
      const place=([a,y])=>{const q=[x0+c*a,0,0];q[up]=mid+h*s*a;q[axis]=y;return q},pts=line.map(place),face=[]
      // It looks into the wedge.
      const [a,b,e]=pts,u=b.map((v,i)=>v-a[i]),w=e.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
      if(-n[0]*s+n[up]*h*c<0)pts.reverse()
      for(let i=1;i<pts.length-1;i++)face.push(...pts[0],...pts[i],...pts[i+1])
      out.push({area:own[0],pos:face,colour})
    }
  }
  return out
}

// ---- The shapes.
const colour=new T.Color(),empty=new T.Color(0xe8efe6),made=new Map()
// The shape of a thing with the share f of it left; colours: {area: its own colour}.
export function shape(name,f=1,colours=null){
  const eats=name in eaten||name in deep||name in bitten||looks[name+'_cap']||name==='icetea',share=eats?Math.max(1,Math.round(Math.min(1,f)*12)):12
  const id=name+','+share+(colours?JSON.stringify(colours):'')
  if(made.has(id))return made.get(id)
  let parts=things.get(name);f=share/12
  const lid=lidded[name]
  if(lid)parts=parts.filter(p=>!(f<1?lid:shut).includes(p.area))
  if(f<1){
    if(name in eaten)parts=rest(eaten[name],parts,f)
    if(name in deep)parts=sink(name,parts,f)
    if(name in bitten)parts=bite(bitten[name],parts,f)
    if(eats)parts=parts.filter(p=>p.area!=='cap')
  }
  const n=parts.reduce((s,p)=>s+p.pos.length,0),pos=new Float32Array(n),tint=new Float32Array(n)
  let at=0
  for(const p of parts){
    colour.setHex(p.colour??colours?.[p.area]??looks[name+'_'+p.area]??looks[p.area])
    if(f<(paled[p.area]??0)&&eats)colour.lerp(empty,.62)
    pos.set(p.pos,at);for(let i=0;i<p.pos.length;i+=3)colour.toArray(tint,at+i)
    at+=p.pos.length
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(tint,3));geo.computeVertexNormals();geo.computeBoundingSphere()
  made.set(id,geo);return geo
}
// Hangs the thing on g as one mesh, or gives null when there is no model of it.
export function thing(g,name,{f=1,colours=null}={}){
  if(!things?.has(name))return null
  const o=new T.Mesh(shape(name,f,colours),painted);o.castShadow=o.receiveShadow=true;o.userData.hand=name;g.add(o);return o
}
// Several things that stay where they are (the food on a counter) as one mesh of g instead of one each.
export function gather(g){
  const list=[];g.updateWorldMatrix(true,true);g.traverse(o=>{if(o.userData.hand)list.push(o)})
  if(list.length<2)return
  const inv=g.matrixWorld.clone().invert(),m=new T.Matrix4(),v=new T.Vector3(),n=list.reduce((s,o)=>s+o.geometry.attributes.position.array.length,0),pos=new Float32Array(n),tint=new Float32Array(n)
  let at=0
  for(const o of list){
    const p=o.geometry.attributes.position;m.multiplyMatrices(inv,o.matrixWorld);tint.set(o.geometry.attributes.color.array,at)
    for(let i=0;i<p.count;i++,at+=3)v.fromBufferAttribute(p,i).applyMatrix4(m).toArray(pos,at)
    o.removeFromParent()
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(tint,3));geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,painted);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true;g.add(mesh);return mesh
}
