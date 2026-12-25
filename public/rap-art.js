// B1654: what stands before Linnahall while a rap battle is on (rap-rules.js): the deck with its step, posts, lamps, boxes
// and the name on a cloth, baked into one mesh; the light cones, one mesh; the microphones, one instanced mesh; and the
// crowd, seventeen ordinary figures (person-art.js) sewn into one skinned mesh, so all of them are one draw and one more
// for their shadow, and yet each nods and lifts its arms by its own joints. The board by the lane stands always, in its tile.
import {T,group,box,cyl,orb,lit,sign,pedestrian,dispose,bake,batch,bakedGeometry,painted,ink} from './art.js'
import {LAMP} from './lit-rules.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {Limbs} from './weld.js'
import {wardrobe} from './crowd.js'
import {site,deck,speakers,poster,stand,crowd,middle} from './rap-rules.js'

const plank=0x8c6a48,post=0x2a2d36,cloth=0x1d1f2b,amber=0xffb648,concrete=0xb9b3a4
export const title='RÄPILAHING',when='IGA PÄEV 15.00 JA 21.00'
// The board, and room for it all: no tree, bench or parked scooter on the spot.
floors.push(t=>{
  if(Math.round(site.x/300)*300!==t.x||Math.round(site.z/300)*300!==t.z)return
  const q=site.world(poster.x,poster.z),y=t.height(q.x,q.z),g=group(t.g),b=group(g,q.x,y,q.z,site.a)
  for(const s of [-1,1])cyl(b,post,s*1.05,.95,0,.09,1.9,.09)
  box(b,cloth,0,1.45,0,2.3,.9,.07)
  t.keep.push([middle.x,middle.z,10],[q.x,q.z,2]);t.solids.push(solid(q.x,q.z,2.3,.25,y+1.9,site.a))
  batch(g,0,t.height)
  sign(b,title,0,1.62,.045,2.1,.4,'#1d1f2b','#ffb648');sign(b,when,0,1.24,.045,2.1,.26,'#1d1f2b','#f4efe2')
})

// How high the deck lies: over the highest ground under it.
export function deckTop(height){
  let top=-Infinity
  for(const x of [-1,0,1])for(const z of [-1,0,1]){const q=site.world(x*deck.w/2,z*deck.d/2);top=Math.max(top,height(q.x,q.z))}
  return top+deck.over
}
const lampsAt=[-2.1,-.7,.7,2.1],high=3.5
export function stage(outside,height){
  const top=deckTop(height),g=group(outside,site.x,top,site.z,site.a);g.name='Räpilahing'
  const things=group(g),down=(x,z)=>{const q=site.world(x,z);return height(q.x,q.z)-top}
  // The deck reaches into the ground: that falls half a metre from one corner to the other.
  box(things,plank,0,-.06,0,deck.w,.12,deck.d);box(things,0x3a332c,0,-.65,0,deck.w-.12,1.06,deck.d-.12)
  for(let i=0;i<9;i++)box(things,i%2?0x9a7650:0x80603f,-deck.w/2+(i+.5)*deck.w/9,.003,0,deck.w/9-.04,.012,deck.d-.02)
  const s=deck.step,foot=down(0,s.z+s.d);box(things,concrete,0,foot/2-.35,s.z+s.d/2,s.w,.7,s.d)
  for(const x of [-1,1]){cyl(things,post,x*2.75,high/2,-1.36,.08,high,.08);const b=box(things,post,x*2.75,.03,-1.2,.5,.06,.5);b.position.z=-1.2}
  box(things,post,0,high,-1.36,5.6,.09,.09);box(things,cloth,0,1.75,-1.42,5.3,2.5,.04)
  for(const x of lampsAt){const l=box(things,0x15171d,x,high-.12,-1.2,.24,.24,.3);l.rotation.x=.5}
  // The box the beat comes from, and the two loudspeakers on the grass.
  box(things,0x15171d,-1.95,.35,-1,.8,.7,.45);box(things,0x4a4f5c,-1.95,.72,-1,.72,.05,.38);for(const x of [-2.12,-1.78])cyl(things,0x8b93a3,x,.755,-1,.24,.02,.24)
  for(const q of speakers){
    const y=down(q.x,q.z);box(things,0x15171d,q.x,y+.75,q.z,.75,1.9,.6)
    for(const [h,r] of [[1.32,.34],[.55,.58]]){const c=cyl(things,0x4a4f5c,q.x,y+h,q.z+.31,r,.04,r);c.rotation.x=Math.PI/2;const d=cyl(things,0x24262e,q.x,y+h,q.z+.33,r*.45,.04,r*.45);d.rotation.x=Math.PI/2}
  }
  bake(things,'rap-stage')
  const bulbs=group(g);for(const x of lampsAt){const l=lit(bulbs,0xffe2a8,LAMP,x,high-.2,-1.06,.17,.17,.05);l.rotation.x=.5}
  batch(bulbs);bulbs.traverse(o=>{o.castShadow=false})
  sign(g,title,0,2.4,-1.39,4.6,.8,'#1d1f2b','#ffb648')
  // The cones of light, together one mesh; the colour and how bright they are is set every frame.
  const cones=lampsAt.map((x,i)=>{const c=new T.ConeGeometry(.95,3.9,14,1,true).toNonIndexed().translate(0,-1.95,0);c.rotateX(-.42).rotateZ((i-1.5)*.1).translate(x,high-.2,-1.05);return c})
  // And the light on the boards, rings of it one over another so that it is brightest in the middle.
  for(const x of [-1.65,0,1.65])for(const r of [1.2,.9,.6])cones.push(new T.CircleGeometry(r,16).toNonIndexed().rotateX(-Math.PI/2).translate(x,.02+.004*r,x?.15:-.1))
  const at=new Float32Array(cones.reduce((n,c)=>n+c.attributes.position.count*3,0));let n=0
  for(const c of cones){at.set(c.attributes.position.array,n);n+=c.attributes.position.array.length;c.dispose()}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(at,3))
  const beams=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))
  beams.userData.own=true;beams.visible=false;beams.renderOrder=3;g.add(beams)
  return {g,top,beams}
}
export const light={k:new T.Color(0xffb648),t:new T.Color(0xff5f9e),h:new T.Color(0xcfe0ff),g:new T.Color(0x7dffb0)}

// ---- The microphones, one instanced mesh; the last is the player's.
let micGeo=null
export function mics(g,n){
  if(!micGeo){const o=new T.Group();cyl(o,ink,0,0,0,.045,.2,.045);orb(o,0x9aa3ad,0,.13,0,.085,.1,.085);micGeo=bakedGeometry([o])}
  const m=new T.InstancedMesh(micGeo,painted,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false
  for(let i=0;i<n;i++)m.setMatrixAt(i,none)
  g.add(m);return m
}
export const none=new T.Matrix4().makeScale(0,0,0)

// ---- The crowd. One figure a frame (each costs some milliseconds); the last step sews them together.
export function* gather(g){
  const list=[]
  for(let i=0;i<crowd.length;i++){
    const a=pedestrian(g,i%4,{...wardrobe(1654+i*37),bag:3},false);a.visible=false
    list.push(a);yield null
  }
  const bones=[],pieces=[]
  for(const a of list){
    const {body,head,arms,forearms,legs,shins,flaps=[],feet=[]}=a.userData.joints
    a.userData.eyes?.lids?.removeFromParent()
    for(const limb of new Set([body,...head?[head]:[],...arms,...forearms,...legs,...shins,...flaps,...feet,...a.children.filter(q=>q.userData.cloth)])){
      const own=limb.children.filter(q=>q.isMesh);if(!own.length)continue
      for(const m of own)pieces.push({m,bone:bones.length})
      bones.push(limb)
    }
  }
  const total=pieces.reduce((n,{m})=>n+m.geometry.attributes.position.count,0),geo=new T.BufferGeometry()
  const arrays={position:new Float32Array(total*3),normal:new Float32Array(total*3),color:new Float32Array(total*3)},index=new Uint16Array(total*4),weight=new Uint8Array(total*4)
  let n=0
  for(const {m,bone} of pieces){
    const {position}=m.geometry.attributes
    for(const k of Object.keys(arrays))arrays[k].set(m.geometry.attributes[k].array,n*3)
    for(let i=0;i<position.count;i++){index[(n+i)*4]=bone;weight[(n+i)*4]=1}
    n+=position.count;dispose(m)
  }
  for(const [k,a] of Object.entries(arrays))geo.setAttribute(k,new T.BufferAttribute(a,3))
  geo.setAttribute('skinIndex',new T.BufferAttribute(index,4));geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  const mesh=new T.SkinnedMesh(geo,painted);mesh.bind(new Limbs(bones),new T.Matrix4());mesh.castShadow=mesh.receiveShadow=true;mesh.name='räpilahingu rahvas'
  mesh.position.copy(g.worldToLocal(new T.Vector3(middle.x,0,middle.z)));mesh.position.y=0
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),24) // the ways in and out too
  g.add(mesh)
  yield {list,mesh,bones:bones.length,drop(){mesh.skeleton.dispose();geo.dispose();mesh.removeFromParent();for(const a of list)dispose(a)}}
}
export {stand}
