// B1824: the other animals made in Blender (tools/blender/wildlife.py, models/wildlife.glb): the hare and the squirrel of the
// pavements, the pigeon, the five fish of the ponds (animals.js) and the cow, the sheep and the hen of Lapitalu
// (farm-animals.js). The file holds the shapes by area and the joints; the colours are here. Without the file wildlife()
// is false and the callers build them of balls and boxes as before.
import * as T from './vendor/three.module.min.js'
import {group,bake,bakedGeometry,models} from './art.js'
import {parsed} from './animal-model.js'
import {still} from './still.js'

let shapes=null
// The file's corners are whole steps under a scaled node; here they become metres.
export function metres(o){
  const q=o.geometry.attributes.position,index=o.geometry.index,v=new T.Vector3(),out=new Float32Array(index.count*3)
  for(let i=0;i<index.count;i++)v.fromBufferAttribute(q,index.getX(i)).applyMatrix4(o.matrixWorld).toArray(out,i*3)
  return new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(out,3))
}
try{
  const scene=await parsed('wildlife.glb'),found=new Map()
  const of=name=>{if(!found.has(name))found.set(name,{pieces:new Map(),at:{}});return found.get(name)}
  scene.traverse(o=>{
    const [shape,piece,area]=o.name.split('_')
    if(shape==='at')of(piece).at[area]=o
    else if(o.isMesh){const {pieces}=of(shape);if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push([area,metres(o)])}
  })
  shapes=found
}catch(e){console.warn('The Blender wildlife did not load, the hand-built animals stand in:',e?.message||e)}
export const wildlife=()=>!!shapes
export const wildShapes=()=>[...shapes?.keys()||[]]

// ---- The colour of each area.
const common={ink:0x1b1a22,glint:0xffffff,inner:0xf2a58f,tip:0x33292a}
const looks={
  hare:{bib:0xf3e3ca,sock:0xf0dfc4},
  squirrel:{bib:0xf6e6cd,sock:0xf3e0c4},
  pigeon:{fur:0x9095aa,wing:0x9da2b8,head:0x666d8c,green:0x2f9484,violet:0x8f74ad,dark:0x41424f,cere:0xe9e6e4,foot:0xe8573a},
  cow:{black:0x2f2b2c,white:0xf0e9dd,leg:0xf0e9dd,pink:0xef9c9c,nostril:0x9c5a5e,horn:0xe9dcc4,hoof:0x453d3d},
  sheep:{wool:0xf0e6d5,face:0x363132,hoof:0x514846},
  hen:{fur:0xa9552a,wing:0x9a4a22,dark:0x853c1a,comb:0xe23a2c,beak:0xf0b429},
  roach:{back:0x8fb0cf,flank:0xaec8de,belly:0xf4f1e6,fin:0xe2512f},
  perch:{back:0x7c9444,flank:0x94a951,belly:0xefeacb,bar:0x3f5230,dorsal:0x4f6638,fin:0xf07a2a},
  tench:{back:0x757032,flank:0x857d3b,belly:0xdcc794,fin:0x7d5736},
  pike:{back:0x4f7a4d,flank:0x5b8757,belly:0xf0ead0,spot:0xf6e79a,fin:0xdba638,iris:0xe6b346},
  carp:{back:0xb8842f,flank:0xd39a3b,belly:0xf0d09a,fin:0x9b6238,lip:0xf3d3a0}
}
const paints=new Map()
const paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
function put(g,shape,name,coat){
  for(const [area,geo] of shapes.get(shape).pieces.get(name))g.add(new T.Mesh(geo,paint(coat?.[area]??looks[shape][area]??common[area])))
  return g
}
// The left one of a pair: the right one mirrored, its triangles turned round so that they still look outwards.
const mirrored=new WeakMap()
function mirror(g){
  for(const m of g.children){
    if(!mirrored.has(m.geometry)){
      const geo=m.geometry.clone(),a=geo.attributes.position.array
      for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const s=k?1:-1,b=a[i+3+k];a[i+k]*=s;a[i+3+k]=a[i+6+k]*s;a[i+6+k]=b*s}
      mirrored.set(m.geometry,geo)
    }
    m.geometry=mirrored.get(m.geometry)
  }
}
const place=(o,joint)=>{o.position.copy(joint.position);o.quaternion.copy(joint.quaternion);return o}
function piece(g,key,fill){if(!models.has(key))fill(g);return still(bake(g,key).children[0])}
function shapeOf(key,fill){
  if(!models.has(key)){const g=new T.Group();fill(g);models.set(key,bakedGeometry([g]))}
  return models.get(key)
}

// ---- A hare or a squirrel facing -z in the coat colour fur. userData as animals.js says: ground, tail, ears, animate, rest.
export function wild(parent,kind,fur){
  const {at}=shapes.get(kind),hare=kind==='hare',key='wild:'+kind+':'+fur+':',coat={fur,shade:new T.Color(fur).multiplyScalar(.8).getHex()}
  const o=group(parent),torso=group(o),tail=place(group(o),at.tail),ears=[],legs=[]
  const trunk=(name,head)=>g=>{put(g,kind,name,coat);put(place(group(g),at[head]),kind,'head',coat)}
  const body=piece(torso,key+'body',trunk('body','head'))
  piece(tail,key+'tail',g=>put(g,kind,'tail',coat))
  for(const d of [-1,1]){
    const ear=group(o);ear.rotation.z=-d*(hare?.2:.12);ears.push(ear)
    piece(ear,key+'ear'+d,g=>{put(g,kind,'ear',coat);if(d<0)mirror(g)})
    for(const end of [-1,1]){
      const leg=group(o),name=end<0?'fore':'hind',{x,y,z}=at[name].position
      leg.position.set(d*x,y,z);piece(leg,key+name+d,g=>{put(g,kind,name,coat);if(d<0)mirror(g)});legs.push({leg,end,side:d})
    }
  }
  const u=o.userData
  // Sitting up is a trunk of its own, with the folded hind legs in it: the head higher, a squirrel's paws at its chest.
  const pose=sits=>{
    if(u.resting===sits)return
    u.resting=sits;body.geometry=shapeOf(key+(sits?'sit':'body'),trunk(sits?'sit':'body',sits?'headsit':'head'))
    const head=at[sits?'headsit':'head'].position,fore=at[sits?'foresit':'fore']
    ears.forEach((ear,i)=>ear.position.set((i?1:-1)*at.ear.position.x,at.ear.position.y,at.ear.position.z).add(head))
    place(tail,at[sits?'tailsit':'tail'])
    for(const {leg,end,side} of legs)if(end>0)leg.visible=!sits;else{leg.position.set(side*fore.position.x,fore.position.y,fore.position.z);leg.rotation.x=fore.rotation.x}
  }
  pose(false)
  return Object.assign(u,{ground:0,tail,ears,animate(phase){
    pose(false)
    const step=Math.sin(phase),lift=Math.abs(step),reach=Math.sin(2*phase)
    o.rotation.x=0
    // A hare leaps once in half a turn of the phase: both hind legs push off backwards and the forelegs reach out, then the
    // hind ones swing forwards past them for the landing. A squirrel trots on diagonal paws.
    for(const {leg,end,side} of legs)leg.rotation.x=hare?-end*reach*(end>0?.62:.5):end*side*step*.6
    o.position.y=u.ground+lift*(hare?.18:.03)
    for(const ear of ears)ear.rotation.x=(hare?.32:.08)+lift*.23
    tail.rotation.set(step*(hare?.12:.2),step*(hare?.06:.2),0)
  },
  // B1186: a rest on its way: it sits up on its haunches, ears up, a squirrel with its tail raised behind it.
  rest(t){
    pose(true)
    o.rotation.x=0;o.position.y=u.ground
    for(const ear of ears)ear.rotation.x=(hare?.05:-.1)+.06*Math.sin(t*(hare?3:7))
    tail.rotation.y=hare?0:.12*Math.sin(t*2)
  }}),o
}

// ---- A catch: the trunk, and the tail round where it bends.
const fish={'särg':'roach',ahven:'perch',linask:'tench',haug:'pike',karpkala:'carp',latikas:'carp',koha:'perch','säinas':'roach',luts:'tench','räim':'roach',tuulehaug:'pike',meriforell:'roach',lest:'tench','ümarmudil':'perch'}
// B1943: the fish of the sea and the river are the same five shapes in other colours (animals.js gives their build).
const coats={
  latikas:{back:0x76796a,flank:0xa9a287,belly:0xe6dfc6,fin:0x55534d,lip:0xc9bd9c},
  koha:{back:0x6e7a62,flank:0x9aa387,belly:0xf0eedd,bar:0x4f5a48,dorsal:0x5f6b58,fin:0xb9b08c},
  'säinas':{back:0x5f7480,flank:0xb9c3c4,belly:0xf6f3ea,fin:0xc8402c},
  luts:{back:0x4b4230,flank:0x6f6140,belly:0xd8cba4,fin:0x4f4430},
  'räim':{back:0x2f6e86,flank:0xc3d3da,belly:0xf7f8f6,fin:0x9fb4bd},
  tuulehaug:{back:0x1f7f79,flank:0xa9d2cf,belly:0xf4f8f6,spot:0xa9d2cf,fin:0x3f8f88,iris:0xe9e3b0},
  meriforell:{back:0x4d6070,flank:0xc2cbd2,belly:0xf8f8f5,fin:0x6d7a84},
  lest:{back:0x7c6a45,flank:0x8d7a50,belly:0xeee6d2,fin:0x9c7f45},
  'ümarmudil':{back:0x5d5646,flank:0x857b63,belly:0xd9cfb4,bar:0x413b30,dorsal:0x4a4437,fin:0x6d6450},
}
export function caught(body,tail,name){
  const shape=fish[name];tail.position.copy(shapes.get(shape).at.tail.position)
  put(body,shape,'body',coats[name]);put(tail,shape,'tail',coats[name])
}

// ---- The pigeon, one mesh. fly(on,time): on its wings it is another shape, four steps a wing beat, in the same draw.
const beat=[.72,.2,-.38,.2]
export function bird(parent){
  const o=group(parent),{at}=shapes.get('pigeon')
  bake(put(o,'pigeon','body'),'wild:pigeon')
  const mesh=o.children[0],stands=mesh.geometry
  const flies=beat.map(a=>shapeOf('wild:pigeon:'+a,g=>{
    put(g,'pigeon','fly')
    for(const d of [-1,1]){const w=group(g);w.position.copy(at.wing.position);w.position.x*=d;w.rotation.z=d*a;put(w,'pigeon','wing');if(d<0)mirror(w)}
  }))
  o.userData.fly=(on,time)=>{mesh.geometry=on?flies[Math.floor(time*20)&3]:stands}
  return o
}

// ---- A farm animal facing +z into g, its ear tag (a hen's leg rings) in the colour tag.
const beasts={lehm:'cow',lammas:'sheep',kana:'hen'}
export function beast(g,k,tag){
  const o=group(g);o.rotation.y=Math.PI
  put(o,beasts[k],'body',{tag});return g
}
