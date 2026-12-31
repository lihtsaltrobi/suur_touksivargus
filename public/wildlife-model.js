// B1824: the other animals made in Blender (tools/blender/wildlife.py, models/wildlife.glb): the hare and the squirrel of the
// pavements, the pigeon, the five fish of the ponds (animals.js) and the cow, the sheep and the hen of Lapitalu
// (farm-animals.js). The file holds the shapes by area and the joints; the colours are here. Without the file wildlife()
// is false and the callers build them of balls and boxes as before.
import * as T from './kit/shaded.js'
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
  for(const [area,geo] of shapes.get(shape).pieces.get(name)){const m=new T.Mesh(geo,paint(coat?.[area]??looks[shape][area]??common[area]));m.userData.area=area;g.add(m)}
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
const fish={'särg':'roach',ahven:'perch',linask:'tench',haug:'pike',karpkala:'carp',latikas:'roach',koha:'perch','säinas':'roach',luts:'tench','räim':'roach',tuulehaug:'pike',meriforell:'roach',lest:'tench','ümarmudil':'perch',
  'rääbis':'roach','peipsi tint':'roach',siig:'roach',angerjas:'tench',vimb:'roach','lõhe':'roach',silm:'tench','jõeforell':'roach',koger:'roach','hõbekoger':'roach','roosärg':'roach',kiisk:'perch',turb:'roach',harjus:'perch','tõugjas':'roach','säga':'tench'}
// B1943: the fish of the sea and the river are the same five shapes in other colours (animals.js gives their build).
const coats={
  latikas:{back:0x76796a,flank:0xa9a287,belly:0xe6dfc6,fin:0x55534d},
  koha:{back:0x6e7a62,flank:0x9aa387,belly:0xf0eedd,bar:0x4f5a48,dorsal:0x5f6b58,fin:0xb9b08c},
  'säinas':{back:0x5f7480,flank:0xb9c3c4,belly:0xf6f3ea,fin:0xc8402c},
  luts:{back:0x4b4230,flank:0x6f6140,belly:0xd8cba4,fin:0x4f4430},
  'räim':{back:0x2f6e86,flank:0xc3d3da,belly:0xf7f8f6,fin:0x9fb4bd},
  tuulehaug:{back:0x1f7f79,flank:0xa9d2cf,belly:0xf4f8f6,spot:0xa9d2cf,fin:0x3f8f88,iris:0xe9e3b0},
  meriforell:{back:0x4d6070,flank:0xc2cbd2,belly:0xf8f8f5,fin:0x6d7a84},
  lest:{back:0x7c6a45,flank:0x8d7a50,belly:0xeee6d2,fin:0x9c7f45},
  'ümarmudil':{back:0x5d5646,flank:0x857b63,belly:0xd9cfb4,bar:0x413b30,dorsal:0x4a4437,fin:0x6d6450},
  // B2105
  'rääbis':{back:0x3f6d6a,flank:0xd2dde0,belly:0xf8f9f7,fin:0xa9b9c2},
  'peipsi tint':{back:0x8fa58e,flank:0xdbe3da,belly:0xf9faf6,fin:0xc3cbbd},
  siig:{back:0x546c78,flank:0xcdd6d8,belly:0xf7f7f3,fin:0x7d8a90},
  angerjas:{back:0x3a3f2b,flank:0x575a3c,belly:0xd9cf9c,fin:0x444830},
  vimb:{back:0x2c3338,flank:0x8d9598,belly:0xe0793a,fin:0xd96a35},
  'lõhe':{back:0x3d566b,flank:0xc9d3da,belly:0xfafaf8,fin:0x55636e},
  silm:{back:0x33403f,flank:0x6b7a77,belly:0xd8dcd2,fin:0x4c5856},
  'jõeforell':{back:0x5f5a2c,flank:0xb79a4a,belly:0xf0dfae,fin:0xb5703a},
  koger:{back:0x7d6428,flank:0xc49a3e,belly:0xe9c878,fin:0x8a4f28},
  'hõbekoger':{back:0x6d7674,flank:0xb4bcb8,belly:0xecece2,fin:0x707876},
  'roosärg':{back:0x6e6a35,flank:0xd2b25c,belly:0xf5e9c4,fin:0xd8341d},
  kiisk:{back:0x6b6a42,flank:0x9c9864,belly:0xe9e3c6,bar:0x4c4b30,dorsal:0x77744c,fin:0x8d8960},
  turb:{back:0x4d5a57,flank:0xb3b9a8,belly:0xf3efdf,fin:0xd0603a},
  harjus:{back:0x56636f,flank:0x9fabb0,belly:0xecebe2,bar:0x6b7480,dorsal:0x9a4f86,fin:0x8b5f86},
  'tõugjas':{back:0x4a666f,flank:0xc6d0d0,belly:0xf8f8f3,fin:0x9c6a58},
  'säga':{back:0x2f332c,flank:0x565b4d,belly:0xc9c5af,fin:0x34372f},
}
// B2105: the spots of the trouts and the salmon, the seven gill holes of the lamprey: [colour, half a spot's width, [along 0 (nose)..1, up 0..1] …].
const row=(n,a,b,up,dy)=>Array.from({length:n},(_,i)=>[a+(b-a)*i/(n-1),up+dy*(i%3-1)])
const spots={
  'jõeforell':[[0xc8372d,.0068,...row(7,.36,.94,.5,.1)],[0x3a3420,.0058,...row(9,.28,.96,.76,.07)]],
  'lõhe':[[0x2b3a46,.0052,...row(9,.3,.94,.74,.09)]],meriforell:[[0x2b3338,.0058,...row(11,.28,.95,.66,.13)]],
  silm:[[0x1b1a22,.0075,...row(7,.2,.36,.5,0)]]
}
// A spot is five corners laid on the trunk's side where [z, y] meets it, on both sides.
function dots(body,shape,[color,r,...at]){
  const sides=['flank','back','belly'].flatMap(area=>shapes.get(shape).pieces.get('body').filter(q=>q[0]===area).map(q=>q[1].attributes.position)),out=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
  let z0=9,z1=-9,y0=9,y1=-9;for(const q of sides)for(let i=0;i<q.count;i++){z0=Math.min(z0,q.getZ(i));z1=Math.max(z1,q.getZ(i));y0=Math.min(y0,q.getY(i));y1=Math.max(y1,q.getY(i))}
  for(const [u,v] of at)for(const s of [-1,1]){
    const z=z0+(z1-z0)*u,y=y0+(y1-y0)*v;let hit=null
    for(const q of sides)for(let i=0;i<q.count;i+=3){
      a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,i+1);c.fromBufferAttribute(q,i+2)
      const d=(b.z-a.z)*(c.y-a.y)-(c.z-a.z)*(b.y-a.y);if(Math.abs(d)<1e-9)continue
      const j=((z-a.z)*(c.y-a.y)-(c.z-a.z)*(y-a.y))/d,k=((b.z-a.z)*(y-a.y)-(z-a.z)*(b.y-a.y))/d;if(j<0||k<0||j+k>1)continue
      const x=a.x+j*(b.x-a.x)+k*(c.x-a.x);if(x*s>(hit?hit.x*s:0)){n.crossVectors(b.sub(a),c.sub(a)).normalize();hit={x,n:n.clone()}}
    }
    if(!hit)continue
    const {x,n:m}=hit,ring=[];if(m.x*s<0)m.negate()
    for(let i=0;i<5;i++){const w=i*1.2566,dz=Math.cos(w)*r,dy=Math.sin(w)*r;ring.push([x+m.x*.0012-(m.y*dy+m.z*dz)/(m.x||1),y+dy+m.y*.0012,z+dz+m.z*.0012])}
    for(let i=1;i<4;i++)out.push(...ring[0],...ring[s>0?i+1:i],...ring[s>0?i:i+1])
  }
  if(out.length)body.add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(out),3)),paint(color)))
}
// The feelers of a catfish: two long ones from the mouth, two short ones under it.
function feelers(body,color){
  for(const s of [-1,1])for(const [long,x,y,turn,tip] of [[.17,.045,.006,1.02,.12],[.07,.022,-.03,.4,.5]]){
    const m=new T.Mesh(new T.BoxGeometry(.005,.005,long),paint(color)),g=new T.Group();g.position.set(s*x,y,-.185);g.rotation.set(-tip,s*turn,0);m.position.z=-long/2;g.add(m);body.add(g)
  }
}
export function caught(body,tail,name){
  const shape=fish[name];tail.position.copy(shapes.get(shape).at.tail.position)
  put(body,shape,'body',coats[name]);put(tail,shape,'tail',coats[name])
  for(const s of spots[name]||[])dots(body,shape,s)
  if(name==='säga')feelers(body,0x2f332c)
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
