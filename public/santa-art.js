// B1937: the look of Santa's sleigh, his four reindeer and himself, made in Blender (tools/blender/santa.py,
// models/santa.glb). Everything is one skinned mesh of rigid parts in the shared painted material, so the whole team is one
// draw, and the lantern and bulbs one more. santa.js loads this module and the file only when he is near.
import {T,group,box,bakedGeometry,models,painted} from './art.js'
import {parsed} from './animal-model.js'
import {metres} from './wildlife-model.js'

export const looks={red:0xc4202b,deep:0x8f1620,gold:0xe3ae3a,white:0xf7f3ea,black:0x201d20,skin:0xf2bd95,rosy:0xe58f78,sack:0xa9814f,green:0x23683f,
  blue:0x2f66a8,fur:0x8d5f3e,dark:0x5a3a28,cream:0xe0cdb0,antler:0xcbb088,hoof:0x2b2422,glow:0xffd98a,bulb:0xffc24d}
const shining=new Set(['glow','bulb'])
let file=null
async function shapes(){
  const scene=await parsed('santa.glb'),pieces=new Map(),at={}
  scene.traverse(o=>{
    const [piece,what]=o.name.split('_')
    if(piece==='at')at[what]=o.position.clone()
    else if(o.isMesh){if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push([what,metres(o)])}
  })
  return {pieces,at}
}
export const ready=()=>file??=shapes().catch(e=>{file=null;throw e})

const paints=new Map()
const paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
const lamp=new T.MeshBasicMaterial({color:looks.glow}),dim=new T.Color(0xb98f45),bright=new T.Color(0xffd98a)
export const shine=night=>lamp.color.lerpColors(dim,bright,Math.min(1,night*1.4))
// Side of the pair, which pair.
export const places=[[-1,0],[1,0],[-1,1],[1,1]],apart=.53
const STRAPS=8 // two reins and two traces to each pair

export async function team(parent){
  const {pieces,at}=await ready(),o=group(parent);o.name='Jõuluvana saan'
  const parts=[],make=(name,where)=>{const g=new T.Group();if(where)g.position.copy(where);for(const [what,geo] of pieces.get(name)||[])if(!shining.has(what))g.add(new T.Mesh(geo,paint(looks[what])));parts.push(g);return g}
  const sleigh=make('sleigh'),santa=make('santa',at.santa),head=make('head',at.head),arms=[1,-1].map(d=>{const g=make('arm',at.arm);g.position.x*=d;return g})
  const deer=places.map(()=>({trunk:make('deer'),legs:[[-1,'fore'],[1,'fore'],[-1,'hind'],[1,'hind']].map(([side,end])=>{
    const upper=make(end+'u',at[end]),lower=make(end+'l',at[end+'l']);upper.position.x*=side;return {upper,lower,end,side}})}))
  const straps=[]
  for(let i=0;i<STRAPS;i++){const g=new T.Group(),m=new T.Mesh(new T.BoxGeometry(.022,.022,1),paint(i<4?looks.black:looks.red));m.position.z=-.5;g.add(m);g.rotation.order='YXZ';parts.push(g);straps.push(g)}
  if(!models.has('santa')){
    // Each part in its own frame: baked before they hang on one another.
    const was=parts.map(g=>g.position.clone());for(const g of parts)g.position.set(0,0,0)
    models.set('santa',bakedGeometry(parts));parts.forEach((g,i)=>g.position.copy(was[i]))
    const shiny=new T.Group();for(const [what,geo] of pieces.get('sleigh'))if(shining.has(what))shiny.add(new T.Mesh(geo,paint(looks[what])))
    models.set('santa:lamps',bakedGeometry([shiny]))
  }
  for(const g of parts)g.clear()
  o.add(sleigh);sleigh.add(santa);santa.add(head,...arms);sleigh.rotation.order='YXZ'
  for(const d of deer){o.add(d.trunk);d.trunk.rotation.order='YXZ';for(const l of d.legs){d.trunk.add(l.upper);l.upper.add(l.lower)}}
  o.add(...straps)
  const mesh=new T.SkinnedMesh(models.get('santa'),painted)
  mesh.bind(new T.Skeleton(parts,parts.map(()=>new T.Matrix4())),new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,-2.7),6.5);o.add(mesh)
  sleigh.add(new T.Mesh(models.get('santa:lamps'),lamp))
  return {o,sleigh,santa,head,arms,deer,straps}
}

// The trot of one reindeer: phase turns once a stride, much 0 (standing) to 1. Diagonal legs together.
export function trot(d,phase,much,t,i){
  for(const {upper,lower,end,side} of d.legs){
    const ph=phase+((side>0)===(end==='fore')?Math.PI:0),swing=Math.max(0,Math.cos(ph))
    upper.rotation.x=much*(end==='fore'?.5*Math.sin(ph)+.25*swing:.46*Math.sin(ph)-.05)
    lower.rotation.x=much*(end==='fore'?-1.05*swing:.55*swing-.1)
  }
  return much*.045*Math.abs(Math.sin(phase))+(1-much)*.006*Math.sin(t*1.7+i)
}
// Santa: the reins in his left hand; wave 0..1 his right one up and swaying, else with the left; look: the way he turns his head.
export function sit(m,t,wave,look,ho){
  m.arms[1].rotation.set(.32+.03*Math.sin(t*5),0,.12)
  m.arms[0].rotation.set(.32+wave*2.2,0,-.12+wave*(.15+.32*Math.sin(t*7)))
  m.head.rotation.set(-.05+.05*ho*Math.sin(t*16),look,0)
  m.santa.scale.y=1+.012*Math.sin(t*2)+.02*ho*Math.sin(t*16)
}
const a=new T.Vector3(),b=new T.Vector3(),into=new T.Matrix4()
function strap(g,o,from,fv,to,tv,fat=1){
  a.set(...fv).applyMatrix4(from.matrixWorld);b.set(...tv).applyMatrix4(to.matrixWorld);a.applyMatrix4(into);b.applyMatrix4(into)
  g.position.copy(a);b.sub(a);const l=b.length()||.01
  g.rotation.set(Math.asin(b.y/l),Math.atan2(-b.x,-b.z),0);g.scale.set(fat,fat,l)
}
// The reins and traces, once everything stands where it does.
export function harness(m){
  m.o.updateWorldMatrix(true,true);into.copy(m.o.matrixWorld).invert() // B1982: once for all the straps
  const [l,r,L,R]=m.deer.map(d=>d.trunk),h=m.arms[1],hand=[.03,-.42,-.33]
  strap(m.straps[0],m.o,h,hand,l,[.17,1.27,-.68]);strap(m.straps[1],m.o,h,hand,r,[-.17,1.27,-.68])
  strap(m.straps[2],m.o,l,[.17,1.27,-.68],L,[.17,1.27,-.68]);strap(m.straps[3],m.o,r,[-.17,1.27,-.68],R,[-.17,1.27,-.68])
  strap(m.straps[4],m.o,m.sleigh,[-.5,.74,-1.6],l,[-.245,.96,.70],1.5);strap(m.straps[5],m.o,m.sleigh,[.5,.74,-1.6],r,[.245,.96,.70],1.5)
  strap(m.straps[6],m.o,l,[-.245,1,-.40],L,[-.245,.96,.70],1.5);strap(m.straps[7],m.o,r,[.245,1,-.40],R,[.245,.96,.70],1.5)
}
// The present that flies to whoever gets it.
export function present(parent,n){
  const g=group(parent),[c,d]=[[looks.red,looks.gold],[looks.green,looks.white],[looks.blue,looks.gold]][n%3]
  box(g,c,0,0,0,.26,.22,.26);box(g,d,0,0,0,.05,.235,.275);box(g,d,0,0,0,.275,.235,.05);for(const x of [-1,1])box(g,d,x*.05,.14,0,.1,.06,.03).rotation.z=x*.5
  return g
}
