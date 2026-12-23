// B1770: the dogs and the cat made in Blender (tools/blender/animals.py, models/animals.glb): a shepherd, a retriever, a
// terrier, a dachshund and a cat, on the pavements (animals.js), as the players' pets and on the leashes of the walkers
// (daypart.js). The file holds the pieces by the part of the coat they belong to and the joints; the colours are here and
// in pet-rules.js. Without the file animals.js makes them of balls as before.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {box,orb,group,bake,bakedGeometry,models,painted} from './art.js'
import {still} from './still.js'
import {THIN} from './car-shine-rules.js'

let shapes=null
// The scene of a file in models/, its places worked out; wildlife-model.js reads its own with it.
export async function parsed(file){
  const url=new URL('./models/'+file,import.meta.url);let data
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
  const {scene}=await new GLTFLoader().parseAsync(data,'')
  scene.updateMatrixWorld(true)
  return scene
}
async function load(){
  const scene=await parsed('animals.glb'),found=new Map()
  const of=name=>{if(!found.has(name))found.set(name,{pieces:new Map(),at:{}});return found.get(name)}
  scene.traverse(o=>{
    const name=o.name.split('_')
    if(name[0]==='at'){of(name[1]).at[name[2]]=o;return}
    if(!o.isMesh)return
    const {pieces}=of(name[0]),geo=o.geometry.clone().applyMatrix4(o.matrixWorld)
    if(!pieces.has(name[1]))pieces.set(name[1],[])
    pieces.get(name[1]).push([name[2],geo])
  })
  shapes=found
}
try{await load()}catch(e){console.warn('The Blender animals did not load, the hand-built ones stand in:',e?.message||e)}
export const modelled=()=>!!shapes
export const shapeNames=()=>[...shapes?.keys()||[]]

// ---- The coats. Each part of a coat: fur, saddle (a dog's back, a cat's stripes and brow), mask (the muzzle), bib (throat and
// belly), sock (the feet), ear, tip (of the tail), tail (all of it, when it differs).
const ink=0x1b1a22,fixed={ink,glint:0xffffff,tongue:0xf0707a,collar:0xcd3832,tag:0xffbc2c,inner:0xd99a86}
const shade=(c,k)=>new T.Color(c).multiplyScalar(k).getHex()
// The street's, by seed.
export const street={
  dog:[
    {shape:'shepherd',fur:0xb67d43,saddle:0x36302f,mask:0x36302f,bib:0xdcb988,sock:0xcfa36c,ear:0x36302f,tip:0x36302f},
    {shape:'terrier',fur:0xf0e9d8,saddle:0x9c5f33,mask:0xf0e9d8,bib:0xf7f2e6,sock:0xf7f2e6,ear:0x8a5029,tip:0xf7f2e6},
    {shape:'retriever',fur:0xdcaf67,saddle:0xd09f55,mask:0xeacb93,bib:0xefd8a9,sock:0xe6c589,ear:0xb98343,tip:0xefd8a9}
  ],
  cat:[
    {shape:'cat',fur:0x34343b,saddle:0x26262c,mask:0xe9e4da,bib:0xe9e4da,sock:0xe9e4da,ear:0x2b2b31,tip:0xe9e4da},
    {shape:'cat',fur:0xd98c3a,saddle:0xb4661f,mask:0xf6e3c4,bib:0xf6e3c4,sock:0xf6e3c4,ear:0xc97a2c,tip:0xb4661f},
    {shape:'cat',fur:0xf0ece3,saddle:0x9a948d,mask:0xf7f4ee,bib:0xf7f4ee,sock:0xf7f4ee,ear:0x9a948d,tip:0x9a948d}
  ]
}
// A pet's: from its breed's colour and patch, with what its breed says itself (pet-rules.js coat).
export function breedCoat(kind,{colour,patch,shape,coat}){
  const cat=kind==='cat'
  return {shape:shape||(cat?'cat':'retriever'),fur:colour,saddle:shade(colour,cat?.6:.88),mask:patch,bib:patch,sock:patch,ear:shade(colour,cat?.82:.68),tip:cat?shade(colour,.5):patch,...coat}
}

// ---- One mesh for each joint, made once for a look.
const paints=new Map()
const paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
const thinParts=new Set(['earl','earr','smalll','smallr'])
function put(g,{pieces},name,coat){
  for(const [role,geo] of pieces.get(name)||[]){
    const m=new T.Mesh(geo,paint(fixed[role]??(name==='tail'&&role!=='tip'?coat.tail:null)??coat[role]))
    if(thinParts.has(name))m.userData.shine=THIN // B1251
    g.add(m)
  }
}
const ears=(coat,small)=>small&&coat.shape==='cat'?['smalll','smallr']:['earl','earr']
// The head with its face; for a pet without its ears, which turn by themselves.
function face(g,s,coat,mood,joint,own,small,tongue){
  const at=s.at,h=group(g);h.position.copy(at[joint].position);h.quaternion.copy(at[joint].quaternion)
  put(h,s,'head',coat)
  const eye=at.eye.position,mouth=at.mouth.position,cat=coat.shape==='cat',u=eye.x/(cat?.036:.046)
  ;[-1,1].forEach((d,i)=>{
    const e=group(h,d*eye.x,eye.y,eye.z);e.scale.y=mood.eye??1;put(e,s,'eye',coat)
    if(mood.brow)box(h,shade(coat.saddle,.6),d*eye.x*1.02,eye.y+.031*u,eye.z-.007*u,.042*u,.009*u,.012*u).rotation.z=d*mood.brow
    if(!own){const q=group(h,d*at.ear.position.x,at.ear.position.y,at.ear.position.z);put(q,s,ears(coat,small)[i],coat)}
  })
  if(tongue){const t=group(h,mouth.x,mouth.y,mouth.z);put(t,s,cat?'':'tongue',coat);if(cat)box(t,fixed.tongue,0,-.004,-.012,.015,.02,.006)}
  if(mood.mouth==='teeth'){box(h,ink,0,mouth.y+.004*u,mouth.z-.010*u,.050*u,.020*u,.012*u);box(h,0xffffff,0,mouth.y+.004*u,mouth.z-.014*u,.042*u,.010*u,.012*u)}
  if(mood.mouth==='small')orb(h,ink,0,mouth.y,mouth.z-.012*u,.016*u,.018*u,.014*u)
}
// The geometry of a look's piece, made at its first use.
function shapeOf(key,fill){
  if(!models.has(key)){const g=new T.Group();fill(g);models.set(key,bakedGeometry([g]))}
  return models.get(key)
}
function piece(g,key,fill){if(!models.has(key))fill(g);return still(bake(g,key).children[0])}

// How far a leg swings, and what the walk needs of it: the feet of the pair on the ground stay on it, the others are lifted.
export const swing=.46
const legs=[[-1,-1],[-1,1],[1,-1],[1,1]]
function limbs(o,at){
  return legs.map(([side,end])=>{
    const p=at[end<0?'fore':'hind'].position,leg=group(o,side*p.x,p.y,p.z)
    return {leg,side,end,y:p.y,long:p.y}
  })
}
// Returns how much lower the trunk is than when it stands.
function stride(list,phase,much){
  const s=Math.sin(phase)*much,c=Math.cos(phase)*much,long=list[0].long,a=Math.abs(s)*swing
  for(const q of list){const d=q.side*q.end;q.leg.rotation.x=d*s*swing;q.leg.position.y=q.y+Math.max(0,d*c)*.11*q.long}
  return Math.max(0,long*(1-Math.cos(a))-.1*long*Math.sin(a))
}

// A street animal (no breed) or a pet, facing -z. userData as in animals.js: ground, tail, ears, animate, pleased, calm, rest,
// and sit, lie, belly for the pets, girth for the hand that strokes it, look for its one-piece double.
export function pet(parent,kind,seed,breed,mood={}){
  const cat=kind==='cat',n=Math.abs(seed)%street[kind].length,coat=breed?breedCoat(kind,breed):street[kind][n],s=shapes.get(coat.shape),{at}=s
  const size=breed?.size??1,small=breed?.ears==='small',own=!!breed
  const look='animal:'+kind+':'+(breed?[breed.name,mood.label].join():n)+':'
  const o=group(parent),torso=group(o),list=[]
  const grin=breed?mood.mouth==='grin':!cat
  const trunk=(g,name)=>{put(g,s,name,coat);face(g,s,coat,mood,name==='sniff'?'headdown':'head',own,small,grin)}
  const body=piece(torso,look+'body',g=>trunk(g,'body'))
  if(own){
    const head=at.head,p=new T.Vector3()
    ;[-1,1].forEach((d,i)=>{
      p.copy(at.ear.position);p.x*=d;p.applyQuaternion(head.quaternion).add(head.position)
      const ear=group(o,p.x,p.y,p.z);list.push(ear)
      piece(ear,look+'ear'+d,g=>{const q=group(g);q.quaternion.copy(head.quaternion);put(q,s,ears(coat,small)[i],coat)})
    })
  }
  const tail=group(o);tail.position.copy(at.tail.position);piece(tail,look+'tail',g=>put(g,s,'tail',coat))
  tail.scale.setScalar(breed?.tail??1)
  const feet=limbs(o,at)
  for(const {leg,end} of feet)piece(leg,look+(end<0?'fore':'hind'),g=>put(g,s,end<0?'fore':'hind',coat))
  o.scale.setScalar(size)
  // On the street the phase runs 6 rad a metre (road-art.js): shorter legs take more steps, so that no foot slides.
  const rate=breed?1:.435/at.fore.position.y,hang=cat||coat.shape==='terrier'?0:.3
  if(!breed)tail.rotation.x=hang
  let stance='body'
  const u=o.userData
  const take=name=>{
    if(stance===name)return
    stance=name;body.geometry=shapeOf(look+name,g=>trunk(g,name));u.resting=name!=='body'
    tail.position.copy(at[name==='sit'?'tailsit':'tail'].position)
    if(!breed)tail.rotation.x=name==='sit'?.15:hang
    for(const {leg,end} of feet)if(end>0)leg.visible=name!=='sit'
  }
  const stand=()=>{take('body');o.rotation.x=0;for(const q of feet){q.leg.rotation.x=0;q.leg.position.y=q.y}o.position.y=u.ground}
  const hold=name=>{stand();take(name)}
  const {x:wide,y:back,z}=at.girth.position
  Object.assign(u,{ground:0,tail,ears:list,resting:false,look,belly:at.belly.position.y*size,
    girth:{back:back*size,long:-z*size,wide:wide*size},
    animate(phase){
      if(!phase){stand();return}
      take('body');o.rotation.x=0
      o.position.y=u.ground-stride(feet,phase*rate,1)*size
      if(!breed)tail.rotation.y=.27*Math.sin(phase*rate)
    },
    // B1082: petted it stands still, leans up into the hand and swings its tail, a cat slowly.
    pleased(t){stand();tail.rotation.y=(cat?.22:.55)*Math.sin(t*(cat?2.2:13));torso.rotation.z=.045*Math.sin(t*2.6)},
    calm(){torso.rotation.z=0},
    // B1186: a rest on its way (animal-ways-rules.js): a cat sits and sways its tail slowly, a dog has its nose on the ground and wags.
    rest(t){hold(cat?'sit':'sniff');tail.rotation.y=cat?.3*Math.sin(t*1.3):.5*Math.sin(t*12)},
    sit(){hold('sit')},
    // On its belly, the legs stretched out ahead; o hangs on something that is lowered by `belly` (pets.js).
    lie(){stand();for(const {leg,end,y} of feet){leg.rotation.x=end<0?1.5:1.35;leg.position.y=y+Math.max(0,at.belly.position.y+.035-y)}}
  })
  return o
}

// ---- The dog on a walker's leash: one skinned mesh, so one draw, in the walkers' own program. hand: where the leash is held,
// in the frame of parent. step(phase, speed, time): phase turns with the metres walked, once a stride.
export function leashed(parent,seed,x,z,hand){
  if(!shapes)return null
  const n=Math.abs(seed)%street.dog.length,coat=street.dog[n],s=shapes.get(coat.shape),{at}=s,key='animal:leash:'+n+':'+[x,z,...hand]
  const o=group(parent,x,0,z),body=group(o),tail=group(o);tail.position.copy(at.tail.position)
  const feet=limbs(o,at),parts=[body,tail,...feet.map(q=>q.leg)]
  if(!models.has(key)){
    put(body,s,'body',coat);face(body,s,coat,{},'head',false,false,true);put(tail,s,'tail',coat)
    for(const {leg,end} of feet)put(leg,s,end<0?'fore':'hind',coat)
    // The leash hangs a little between the hand and the collar.
    const a=at.collar.position,b=new T.Vector3(hand[0]-x,hand[1],hand[2]-z),along=k=>new T.Vector3().lerpVectors(a,b,k).add(new T.Vector3(0,-.16*4*k*(1-k),0))
    for(let i=0;i<5;i++){
      const p=along(i/5),q=along((i+1)/5),m=box(body,fixed.collar,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,.016,.016,p.distanceTo(q)+.006)
      m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),q.sub(p).normalize())
    }
    models.set(key,bakedGeometry(parts))
    for(const part of parts)part.clear()
  }
  const mesh=still(new T.SkinnedMesh(models.get(key),painted))
  mesh.bind(new T.Skeleton(parts,parts.map(()=>new T.Matrix4())),new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.5,.5),1.4)
  o.add(mesh)
  // The dog takes two strides, a small one three, to the walker's one.
  const times=at.fore.position.y>.3?2:3,hang=coat.shape==='terrier'?0:.3
  return {o,mesh,step(phase,speed,time){
    const much=Math.min(1,speed/.9)
    body.position.y=-stride(feet,phase*times,much)
    tail.position.y=at.tail.position.y+body.position.y
    for(const q of feet)q.leg.position.y+=body.position.y
    tail.rotation.set(hang,.32*Math.sin(time*(7+3*much)),0)
  }}
}
