// B2100: the birds one watches, drawn: the shapes of models/birds.glb (tools/blender/birds.py) in the colours below, one mesh a bird,
// and what they sit on: a stork's nest on its post, an owl's old tree, a rowan bush. The file is fetched when the first birds come near.
import * as T from './vendor/three.module.min.js'
import {group,bakedGeometry,models,painted,cyl,orb,box,bake} from './art.js'
import {parsed} from './animal-model.js'
import {metres} from './wildlife-model.js'

const common={ink:0x1b1a22,glint:0xffffff}
// Of one colour unless said: an area without a colour of its own takes the one it is part of.
const parent={side:'back',breast:'belly',belly:'side',cap:'head',face:'head',head:'neck',neck:'side',collar:'neck',wing:'back',bar:'wing',tip:'wing',under:'wing',tail:'back',tailtip:'tail',beaktip:'beak',thigh:'belly',knob:'ink'}
export const looks={
  vares:{back:0x9a9a9e,belly:0xa2a2a5,breast:0x27272d,neck:0x27272d,wing:0x25252b,tail:0x25252b,beak:0x2f2f36,leg:0x2f2f36},
  kajakas:{back:0xa9b4c2,side:0xf4f4f1,belly:0xffffff,neck:0xffffff,wing:0x9fabba,under:0xf0f1f0,tip:0x23242a,tail:0xffffff,beak:0xf2c12e,beaktip:0xd9432a,leg:0xe59a94},
  part:{back:0x8b8a86,side:0xb9b7b1,belly:0xd8d4ca,breast:0x6b3a24,collar:0xf4f2ea,neck:0x17664a,wing:0x8f877c,bar:0x3b5fc0,tip:0x6f6a62,tail:0xefece4,tailtip:0xffffff,beak:0xe2c23c,leg:0xe8842c},
  luik:{back:0xf7f6f1,wing:0xffffff,tail:0xf1efe8,beak:0xe9762c,beaktip:0x2a2526,knob:0x2a2526,leg:0x3a3737,face:0xf7f6f1},
  toonekurg:{back:0xf6f4ee,wing:0xf6f4ee,bar:0x1f1f25,tip:0x1f1f25,tail:0xf6f4ee,beak:0xd8412b,leg:0xd8412b},
  kurg:{back:0x9ba1a8,neck:0x3a3d43,collar:0x8f959c,head:0x34363c,cap:0xb8322a,face:0x34363c,wing:0x9399a1,tip:0x3b3e45,tail:0x5c6067,tailtip:0x34363c,beak:0x8d8a72,leg:0x34363c},
  merikotkas:{back:0x6b4e35,belly:0x5f4530,neck:0xb79a72,wing:0x5d4430,bar:0x6b4e35,tip:0x33271e,tail:0xf4f1ea,beak:0xf0bd35,leg:0xf0bd35},
  leevike:{back:0x8d97a6,side:0xe0573f,belly:0xe8634a,breast:0xe8634a,neck:0xd9563f,cap:0x1f1f27,face:0x1f1f27,head:0xc44c39,wing:0x2a2b33,bar:0xe9e9ee,tail:0x1f1f27,beak:0x26262e,leg:0x57423b},
  kakk:{back:0x9b9184,side:0xc4bbad,belly:0xd8d0c3,wing:0x877c6f,bar:0xbdb3a4,tip:0x6b6157,tail:0x82776a,head:0xb5ab9d,cap:0x91877a,face:0xd9d1c4,beak:0xe6b84a,leg:0xcfc6b8},
  tuvi:{back:0x9095aa,neck:0x2f9484,collar:0x8f74ad,head:0x666d8c,wing:0x9da2b8,bar:0x41424f,tip:0x41424f,tail:0x868ba0,tailtip:0x41424f,beak:0x4b4b57,leg:0xe8573a},
  // B2101
  suitsupaasuke:{back:0x24386b,side:0xe9dcc6,belly:0xf1e8d8,breast:0x24386b,neck:0x24386b,head:0x24386b,cap:0x24386b,face:0xa5432b,wing:0x223058,tip:0x1c2136,tail:0x22305c,beak:0x1d1d24,leg:0x2b2530},
  kaljukotkas:{back:0x4a3425,belly:0x422e21,neck:0xb98b4b,head:0xa87b40,cap:0xc89a58,wing:0x453122,bar:0x7b6044,tip:0x281d16,tail:0x5d4a38,tailtip:0x2a1f18,beak:0x3c3a3e,leg:0xe6b63a},
  jaalind:{back:0x1f8fc4,side:0xe0772f,belly:0xe88538,breast:0xe88538,neck:0xf2ece0,head:0x1c7fb4,cap:0x1c7fb4,face:0xe0772f,wing:0x1b77a8,bar:0x35a9cf,tip:0x17608c,tail:0x1d86c0,beak:0x26242b,leg:0xd9492c},
  rukkiraak:{back:0x8f7750,side:0xa98a64,belly:0xcdb692,breast:0x9b9a94,neck:0x9a9488,head:0x8d7a59,cap:0x6f5b3d,wing:0x9c5a33,bar:0xa8623a,tip:0x7a5a3c,tail:0x82693f,beak:0xc99a80,leg:0xb79c86},
  rasvatihane:{back:0x7f9150,side:0xe5cf3f,belly:0xead64a,breast:0xe5cf3f,neck:0x1d1e27,head:0xf3f3ee,cap:0x1d1e27,face:0x1d1e27,wing:0x6f8496,bar:0xe8ecee,tip:0x4b5a69,tail:0x5a6c7c,beak:0x22222a,leg:0x6b7787},
  koduvarblane:{back:0x8a5c38,side:0xb9b0a3,belly:0xcac2b6,breast:0x34302f,neck:0xb9b2a7,head:0xc4bdb2,cap:0x7e7f83,face:0x34302f,wing:0x7d5434,bar:0xe6ddcd,tip:0x4b3a2c,tail:0x5a4736,beak:0x33302f,leg:0xb98a70},
  kuldnokk:{back:0x2f3b45,side:0x3a3550,belly:0x33303c,breast:0x2e4a44,neck:0x3d3560,head:0x2b3f3f,wing:0x3c3a3c,bar:0x4c4238,tip:0x2a2829,tail:0x34302f,beak:0xe9bf3a,leg:0xb3603f},
  mustrastas:{back:0x202026,belly:0x26262c,wing:0x1d1d23,tip:0x18181d,tail:0x1b1b21,beak:0xf0a02c,leg:0x4c3b33},
  harakas:{back:0x1c1f2a,side:0xf5f5f1,belly:0xfafaf6,breast:0x1c1f2a,neck:0x1c1f2a,wing:0x1f3f66,bar:0xf5f5f1,tip:0x1b2a44,tail:0x1d4a4c,beak:0x1c1c22,leg:0x1c1c22},
  kirjurahn:{back:0x1e1f25,side:0xe9e0d0,belly:0xd3362c,breast:0xefe7d8,neck:0xefe7d8,head:0xf0e9dc,cap:0x1e1f25,face:0xf0e9dc,wing:0x1e1f25,bar:0xf4f1ea,tip:0x34343a,tail:0x1e1f25,beak:0x44434b,leg:0x55525a},
  hallhaigur:{back:0x8f98a5,side:0xb7bdc5,belly:0xe9e9e6,breast:0xe9e9e6,neck:0xe6e6e3,head:0xf1f1ee,cap:0x24252d,face:0xf1f1ee,wing:0x87909e,tip:0x32353e,tail:0x8b94a1,beak:0xe0a93c,leg:0x8a7a58},
  laululuik:{back:0xf8f7f3,wing:0xffffff,tail:0xf2f0ea,face:0xf8f7f3,beak:0xf0c535,beaktip:0x1f1d1f,leg:0x2c2a2b},
  aul:{back:0x4a3a33,side:0xe4e1da,belly:0xf4f2ed,breast:0x4a3530,neck:0xf0eee8,head:0xf0eee8,cap:0xe6e3dc,face:0x8d7468,wing:0x40332d,tip:0x342a26,tail:0x2a2422,beak:0xe08a90,beaktip:0x2c2628,leg:0x6d747c},
  kiivitaja:{back:0x2f5a4a,side:0xf4f3ee,belly:0xfbfaf6,breast:0x1b1e26,neck:0x1b1e26,head:0xf0efe9,cap:0x1b1e26,face:0x1b1e26,wing:0x2a4f45,bar:0x3f3a63,under:0xf0efe9,tip:0x1b1e26,tail:0xf4f3ee,tailtip:0x1b1e26,beak:0x1f1f25,leg:0xb0594a},
  metsis:{back:0x3c3a3d,side:0x34343a,belly:0x2c2c32,breast:0x1f4f47,neck:0x33363d,head:0x2b2d34,cap:0xd23a2c,wing:0x5d422f,bar:0x6b4d37,tip:0x3b2b21,tail:0x2a2a2f,beak:0xe6ddc4,leg:0x6d6257},
  teder:{back:0x1f2740,side:0x20222c,belly:0x20222c,breast:0x223560,neck:0x213262,head:0x20253a,cap:0xdc3a2c,wing:0x33292a,bar:0xf0efea,under:0xefeee9,tip:0x2a2426,tail:0x1d1f29,tailtip:0xf2f1ec,beak:0x26252b,leg:0x5c554f},
  kassikakk:{back:0x6d4e30,side:0xb98a52,belly:0xc79a62,wing:0x644729,bar:0xa07745,tip:0x44311f,tail:0x7a5a38,head:0x8f6a40,cap:0x5b4128,face:0xc29c68,beak:0x2c2828,leg:0xc49a66,glint:0xf08a24},
  siidisaba:{back:0xa8867a,side:0xb59a90,belly:0xbca79f,breast:0xb48d80,neck:0xb98a78,head:0xc18e76,cap:0xb57c62,face:0x2a2326,wing:0x5a5358,bar:0xc9372f,tip:0xe8c63c,tail:0x6b6469,tailtip:0xf0cc3e,beak:0x2c2a2e,leg:0x2f2b2d},
  valgeposklagle:{back:0x8a919b,side:0xd5d6d6,belly:0xecece9,breast:0x1c1c22,neck:0x1c1c22,head:0xf5f3ec,cap:0x1c1c22,face:0xf5f3ec,wing:0x868e99,bar:0x2f3239,tip:0x25262c,tail:0x1c1c22,beak:0x1c1c22,leg:0x26262c},
  oobik:{back:0x86654a,side:0xb5a18a,belly:0xd6c9b6,breast:0xb7a692,neck:0x9b7f66,head:0x84654b,wing:0x7f5d43,tip:0x6a4d38,tail:0x9a5a38,beak:0x5a4739,leg:0xb08e78}
}
const colourOf=(kind,area)=>{let a=area;for(let i=0;i<8&&a;i++){const c=looks[kind][a]??common[a];if(c!=null)return c;a=parent[a]}return 0x888888}
let shapes=null,asked=null
export const loaded=()=>!!shapes
export function load(){
  return asked||(asked=parsed('birds.glb').then(scene=>{
    const found=new Map(),of=n=>{if(!found.has(n))found.set(n,{pieces:new Map(),at:{}});return found.get(n)}
    scene.traverse(o=>{
      const [kind,piece,area]=o.name.split('_')
      if(kind==='at')of(piece).at[area]=o.position.clone()
      else if(o.isMesh){const {pieces}=of(kind);if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push([area,metres(o)])}
    })
    shapes=found
  }).catch(e=>{asked=null;console.warn('The birds did not load:',e?.message||e)}))
}
const paints=new Map(),paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
function mirror(geo){
  const g=geo.clone(),a=g.attributes.position.array
  for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const s=k?1:-1,b=a[i+3+k];a[i+k]*=s;a[i+3+k]=a[i+6+k]*s;a[i+6+k]=b*s}
  return g
}
const put=(g,kind,piece,flip)=>{for(const [area,geo] of shapes.get(kind).pieces.get(piece))g.add(new T.Mesh(flip?mirror(geo):geo,paint(colourOf(kind,area))));return g}
function shapeOf(key,fill){if(!models.has(key)){const g=new T.Group();fill(g);models.set(key,bakedGeometry([g]))}return models.get(key)}
// The wings at one of six angles; the last is the stretched one of a bird that soars.
const beat=[.75,.35,-.15,-.5,-.15,.35],SOAR=6
const flight=(kind,i)=>shapeOf('bird:'+kind+':fly'+i,g=>{
  put(g,kind,'fly');const at=shapes.get(kind).at.wing
  for(const d of [1,-1]){const w=new T.Group();w.position.set(d*at.x,at.y,at.z);w.rotation.z=d*(i===SOAR?.10:beat[i]);put(w,kind,'wing',d<0);g.add(w)}
})
// A bird facing -z, its feet (or the water) at y 0. pose('stand') or ('fly',time,beats a second) or ('soar').
export function bird(parent,kind){
  const stand=shapeOf('bird:'+kind,g=>put(g,kind,'body')),mesh=new T.Mesh(stand,painted)
  mesh.castShadow=true;mesh.userData.kind=kind;parent?.add(mesh)
  mesh.userData.pose=(how,t=0,rate=3)=>{const g=how==='stand'?stand:flight(kind,how==='soar'?SOAR:Math.floor(t*rate*beat.length)%beat.length);if(mesh.geometry!==g)mesh.geometry=g}
  return mesh
}
// ---- What they sit on. top: how high a bird stands on it.
export const seats={nest:{top:8.75,r:.17},snag:{top:4.2,r:.28},bush:{top:0,r:0},stick:{top:1.12,r:0},wire:{top:4.62,r:0},thicket:{top:0,r:0}}
export function seat(parent,kind,snow){
  const g=group(parent)
  if(kind==='nest'){
    cyl(g,0x7a6a58,0,4.1,0,.30,8.2,.30)
    for(let i=0;i<16;i++){const a=i*2.4,s=box(g,i%3?0x6d5a44:0x8a745a,Math.cos(a)*.42,8.28+(i%4)*.11,Math.sin(a)*.42,1.15,.07,.07);s.rotation.set((i%5-2)*.07,a+1.3,(i%3-1)*.1)}
    orb(g,0x5e4d3b,0,8.45,0,1.35,.55,1.35);orb(g,0x9b8a63,0,8.62,0,.9,.22,.9)
    if(snow)orb(g,0xf4f7fb,0,8.70,0,1.0,.22,1.0)
  }else if(kind==='stick'){
    // A dead branch over the bank: a fisher's look-out.
    const a=cyl(g,0x6b5848,0,.5,0,.07,1.24,.07);a.rotation.z=.08;const b=cyl(g,0x5d4c3e,.18,.86,.04,.04,.7,.04);b.rotation.z=-1.1;const c=cyl(g,0x5d4c3e,-.16,.66,0,.035,.5,.035);c.rotation.z=1.0
    if(snow)orb(g,0xf4f7fb,.2,.95,.04,.4,.05,.08)
  }else if(kind==='wire'){
    // A yard's old line between two posts.
    for(const x of [-2.6,2.6]){cyl(g,0x74624f,x,2.4,0,.18,4.8,.18);box(g,0x5d4e40,x,4.55,0,.08,.08,.5)}
    for(const z of [-.2,.2])cyl(g,0x2b2b31,0,4.6,z,.025,5.2,.025).rotation.z=Math.PI/2
  }else if(kind==='snag'){
    cyl(g,0x5b4c3f,0,1.6,0,.56,3.2,.56);cyl(g,0x65564a,.06,3.55,0,.42,1.3,.42).rotation.z=-.06
    const b=cyl(g,0x5b4c3f,.62,2.9,.1,.14,1.3,.14);b.rotation.z=-1.05;const c=cyl(g,0x5b4c3f,-.5,2.2,-.12,.12,1.0,.12);c.rotation.z=1.0
    orb(g,0x2b221c,0,2.55,-.24,.24,.34,.12)
    if(snow){orb(g,0xf4f7fb,.1,4.2,0,.40,.08,.40);orb(g,0xf4f7fb,.62,3.0,.1,.9,.08,.16)}
  }else if(kind==='thicket'){
    for(let i=0;i<7;i++){const a=i*2.4,s=cyl(g,0x5f5140,Math.cos(a)*.3,.8,Math.sin(a)*.3,.05,1.8,.05);s.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35)}
    for(let i=0;i<13;i++){const a=i*2.4,r=.3+(i%4)*.2;orb(g,i%3?0x4f7a3c:0x628c46,Math.cos(a)*r,.75+(i%5)*.2,Math.sin(a)*r,.62,.42,.62)}
  }else{
    for(let i=0;i<9;i++){const a=i*2.4,s=cyl(g,0x5a4636,Math.cos(a)*.35,1.1,Math.sin(a)*.35,.05,2.4,.05);s.rotation.set(Math.sin(a)*.32,0,-Math.cos(a)*.32)}
    for(let i=0;i<26;i++){const a=i*2.4,r=.35+(i%5)*.13,y=1.25+(i%7)*.17;orb(g,i%4?0xd2362b:0xb92c25,Math.cos(a)*r,y,Math.sin(a)*r,.15,.12,.15)}
    if(snow)for(let i=0;i<7;i++){const a=i*2.4;orb(g,0xf4f7fb,Math.cos(a)*.6,1.6+(i%3)*.25,Math.sin(a)*.6,.3,.07,.2)}
  }
  return bake(g,'bird-seat:'+kind+(snow?':snow':''))
}
