// B1823: the people made in Blender (tools/blender/people.py, models/people.glb): every cut, hat, garment and shoe of
// appearance.js for men and women. ?oldfolk in the address leaves the file out, to compare; without the file
// everybody is built by hand as before.
// person-art.js hangs the pieces on its joints as ordinary meshes, so weld.js joins them like the hand-built ones.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {piece} from './prims-art.js'
import {vertexNormals} from './vertex-normals.js'
import {finish} from './build-steps.js'
import {ringsOf,ringsLike} from './shoulders.js'

export const wanted=search=>!new URLSearchParams(search||'').has('oldfolk')
// Each colour of the file: which of the figure's colours (or a fixed one) and how much of it (red, green and blue
// apart where the shade is warmer).
export const shades={
  skin:['skin',1],skind:['skin',[.84,.7,.57]],skine:['skin',[.9,.7,.53]],mouth:['skin',[.22,.11,.09]],lip:['skin',[.78,.52,.44]],crease:['skin',[.74,.56,.46]],stub:['skin',[.78,.66,.56]],stubd:['skin',[.62,.47,.36]],
  hair:['hair',1],hairm:['hair',.74],hairs:['hair',.54],hairu:['hair',.38],hairb:['hair',.42],
  coat:['coat',1],coatl:['coat',1.18],coatm:['coat',.87],coatd:['coat',.74],coatk:['coat',.42],stripe:['stripe',1],inset:[0x553728,1],belt:[0x5c3a2b,1],metal:[0xd6d5d2,1],zip:[0xc4cbc0,1],
  under:['under',1],upper:['upper',1],sock:['sock',1],low:['low',1],lowm:['low',.87],lowl:['low',1.22],lowh:['low',1.4],lowd:['low',.7],shoe:['shoe',1],shoed:['shoe',.72],shoek:['shoe',.5],sole:[0xd9a669,1],
  hat:['hat',1],hatl:['hat',1.18],hatd:['hat',.7],band:['band',1],frame:[0x30282d,1],scarf:['scarf',1],scarfd:['scarf',.72],scarfw:['scarfw',1],tie:[0x282639,1],gold:[0xffbc18,1],gem:[0xd8f3ff,1],
  white:[0xfffaf4,1],whited:[0xe9e4e0,1],lid:[0x221c1e,1],iris:[0x232952,1],pupil:[0x12142a,1]
}
// By the start of a piece's name: made once for his left and mirrored; without an outline of its own.
const sided=/^(arm|fore|hand|thigh|shin|sock|shoe|flap|iris|pupil)/,drawn=/^(face|lids|iris|pupil)/
const colour=new T.Color(),part=new T.Color()
const tone=(look,name)=>{const [c,k]=shades[name];return colour.set(typeof c==='string'?look[c]:c).multiply(part.setRGB(...k.length?k:[k,k,k])).getHex()}
// The other side's piece: x turned round, and with it the way the corners run.
function mirror(geo){
  const g=geo.clone().scale(-1,1,1),i=g.index.array
  for(let k=0;k<i.length;k+=3)[i[k],i[k+1]]=[i[k+1],i[k]]
  return g
}
// The dark outline of a whole piece: every corner 6 mm out, as weld.js does, along the mean of the faces that
// meet in it. (weld.js grows a part about its own middle, which only suits a ball or a box.)
const edge=.006
function grown(parts){
  const at=new Map(),index=[],points=[],v=[0,1,2].map(()=>new T.Vector3()),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  for(const g of parts){
    const p=g.attributes.position,i=g.index.array
    for(let k=0;k<i.length;k+=3){
      v.forEach((q,j)=>q.fromBufferAttribute(p,i[k+j]));n.subVectors(v[1],v[0]).cross(a.subVectors(v[2],v[0])).normalize()
      v.forEach((q,j)=>{
        const key=((Math.round(q.x*2e4)+65536)*131072+Math.round(q.y*2e4)+65536)*131072+Math.round(q.z*2e4)+65536
        if(!at.has(key)){at.set(key,points.length);points.push({q:q.clone(),n:new T.Vector3()})}
        const o=points[at.get(key)];index.push(at.get(key))
        o.n.addScaledVector(n,a.subVectors(v[(j+1)%3],q).angleTo(b.subVectors(v[(j+2)%3],q)))
      })
    }
  }
  const geo=new T.BufferGeometry();geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(({q,n})=>q.addScaledVector(n.normalize(),edge).toArray()),3))
  geo.computeVertexNormals();return geo
}
async function bytes(){
  const url=new URL('./models/people.glb',import.meta.url)
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);return r.arrayBuffer()
}
// One side of a piece: parts [[colour, geometry]] and its outline, made when somebody first wears it.
class Piece{
  constructor(parts,edged){this.parts=parts;this.edged=edged}
  get edge(){ // without the hollow of the ear
    if(!this.rim&&this.edged){this.rim=grown(this.parts.filter(q=>q[0]!=='skine').map(q=>q[1]));if(this.parts[0][1].userData.rings)ringsLike(this.rim,this.parts)}
    return this.rim??null
  }
}
// The file keeps its corners as whole numbers (hand.py pack()).
function plain({index,attributes:{position:p}}){
  const g=new T.BufferGeometry(),at=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){at[3*i]=p.getX(i);at[3*i+1]=p.getY(i);at[3*i+2]=p.getZ(i)}
  g.setIndex(new T.BufferAttribute(index.array.slice(),1));g.setAttribute('position',new T.BufferAttribute(at,3));return g
}
const ready=g=>{finish(vertexNormals(g));g.computeBoundingBox();return g}
// {pieces: Map(name → [his left or the only one, the mirrored one]), at}, null without the file.
export async function load(read=bytes){
  try{
    const {scene}=await new GLTFLoader().parseAsync(await read(),''),pieces=new Map(),at={}
    scene.updateMatrixWorld(true)
    scene.traverse(o=>{
      const [name,what]=o.name.split('_')
      if(name==='at')at[what]=new T.Vector3().setFromMatrixPosition(o.matrixWorld)
      if(!o.isMesh||!shades[what])return
      if(!pieces.has(name))pieces.set(name,[new Piece([],!drawn.test(name))])
      pieces.get(name)[0].parts.push([what,ready(plain(o.geometry).applyMatrix4(o.matrixWorld))])
    })
    for(const [name,list] of pieces)if(sided.test(name))list.push(new Piece(list[0].parts.map(([what,geo])=>[what,ready(mirror(geo))]),list[0].edged))
    for(const [name,list] of pieces)if(/^arm/.test(name))list.forEach((p,side)=>ringsOf(p.parts,side)) // B1962
    if(!pieces.has('head')||!at.eye)throw Error('no head in it')
    return {pieces,at}
  }catch(e){
    console.warn('The people made in Blender did not load, the hand-built ones stand in:',e?.message||e);return null
  }
}
let folk=null
export const use=made=>{const old=folk;folk=made;return old} // the tests
if(typeof document!=='undefined'&&wanted(location.search))folk=await load() // the server loads this file too

// What each slot wears: the pieces' names by the indices of appearance.js. A name with w at its end is a woman's own.
// Sleeves of a top: the piece of the upper arm and that of the forearm, 3 is the bare one.
const sleeves=[[0,0],[1,3],[1,3],[3,3],[4,3],[5,5],[6,6],[7,7],[1,3],[9,9],[6,10]]
// Null for anybody the file has not every piece for: he is built by hand as before.
// How a woman's body differs from the man's the clothes are cut for: [height, width, depth in front, depth behind]. The waist
// counts by how close a top is cut (fits); the shoulders and the hips always do. Her limbs are thinner about their bones.
const hers=[[.55,1,1,1],[.80,1.03,1.02,1.04],[.91,1.01,1.02,1.03],[.98,.95,.99,1],[1.05,.85,.93,.90],[1.16,.93,1.04,.95],[1.27,.99,1.18,1.02],[1.38,.94,1.05,.98],[1.455,.93,.98,.97],[1.6,.93,.98,.97]]
const fits=[.35,.55,.6,.6,.45,.9,.4,.4,1,.85,.75],thin={arm:.88,fore:.90,hand:.93,shin:.95,sock:.95,shoe:.95}
const figureOf=top=>({key:'w'+fits[top],fn(v){
  if(v.y<=hers[0][0])return
  let i=1;while(i<hers.length-1&&hers[i][0]<v.y)i++
  const a=hers[i-1],b=hers[i],t=Math.min(1,(v.y-a[0])/(b[0]-a[0])),at=j=>a[j]+(b[j]-a[j])*t,waist=v.y>.9&&v.y<1.3,k=waist?1-(1-fits[top])*Math.min(1,(v.y-.9)/.08,(1.3-v.y)/.08):1
  const x=at(1),z=at(v.z<0?2:3);v.x*=x<1?1-(1-x)*k:x;v.z*=z<1?1-(1-z)*k:z
}})
const thinner=Object.fromEntries(Object.entries(thin).map(([slot,k])=>[slot,{key:'thin'+k,fn(v){v.x*=k;v.z*=k}}]))
const slim={key:'slim',fn(v){const k=.9+.1*Math.min(1,Math.max(0,(v.y-1.45)/.12));v.x*=k;v.z*=k}} // her neck, as wide as his under the jaw
// face: which of the faces, 0 for the common one.
export const faces=[7,3]
export function folkFor({woman,style,gear,top,bottom,feet,scarf,face=0}){
  if(!folk)return null
  const has=name=>folk.pieces.has(name),own=name=>woman&&has(name+'w')?name+'w':name,[arm,fore]=sleeves[top]
  const leg=top===10?10:top===8||bottom>2?3:bottom,skirt=top===8?8:top===10||bottom<3||top===9&&bottom===3?0:bottom // a short skirt is not seen under the long coat
  const wear={head:'head',neck:'neck',jaw:'jaw'+(woman?'w':'')+(face||''),face:'face'+(woman?'w':'')+(face||''),hair:own('hair'+style),torso:own('torso'+top),arm:'arm'+arm,fore:'fore'+fore,
    thigh:own('thigh'+(top!==9?leg:leg===2?3:leg||1)),shin:own('shin'+(leg===2?3:leg)),shoe:'shoe'+feet,...skirt&&{skirt:own((top===9?'hem':'skirt')+skirt)},...(top===2||woman&&top===5&&bottom>2)&&{waist:bottom<3?'waist':'band'},...top===9&&{flap:'flap9',tail:'tail9'},...gear&&{gear:'gear'+gear},...scarf&&{scarf:'scarf'}}
  if(!Object.values(wear).every(has))return null
  for(const more of ['high','knot'])if(has(own(more+style)))wear[more]=own(more+style)
  // A woman's head is a little smaller, about the foot of the neck.
  const k=woman?.95:1,small=v=>v.set(v.x*k,1.5+(v.y-1.5)*k,v.z*k)
  return {...folk,wear,...woman&&{thin:thinner,body:figureOf(top)},head:woman?{key:'w',fn:small}:null,at:woman?{eye:small(folk.at.eye.clone()),look:small(folk.at.look.clone())}:folk.at}
}
// The meshes of a piece (or of what a slot wears), hung on g. side: 0 his left, 1 his right. bend: a change of the shape (the torso's weight), its name
// is the key it is kept under.
// B1982: the town's walkers have some 700 between them, of 50 corners each: with room for 400 two bends of three were of a shape let go before.
const bent=new Map(),most=1600
export function hang(g,made,slot,look,side=0,bend){
  // B1982: of a walker whose shape is there only what the joints of the face, the lids and the shoulders are measured by.
  if(made.shaped&&slot!=='face'&&slot!=='arm'&&slot!=='lids')return []
  if(made.thin?.[slot])bend=chain(made.thin[slot],bend)
  const name=made.wear?.[slot]||slot,list=made.pieces.get(name),p=list[side]||list[0],own=name+(p===list[0]?'':'right ')
  return p.parts.map(([what,geo],i)=>{
    const m=piece(g,bend?.key?bentOf(geo,own+what,bend):geo,tone(look,what))
    m.userData.edge=i||!p.edge?null:bend?.key?bentOf(p.edge,own+'edge',bend):p.edge
    return m
  })
}
function bentOf(geo,name,{key,fn}){
  key=name+key
  if(!bent.has(key)){
    // B1837: the corners' numbers themselves; the normals are worked out anew, so the old ones are not copied.
    const g=new T.BufferGeometry(),at=geo.attributes.position.array.slice(),v=new T.Vector3()
    for(let i=0;i<at.length;i+=3){v.x=at[i];v.y=at[i+1];v.z=at[i+2];fn(v);at[i]=v.x;at[i+1]=v.y;at[i+2]=v.z}
    g.setIndex(new T.BufferAttribute(geo.index.array.slice(),1));g.setAttribute('position',new T.BufferAttribute(at,3))
    g.userData.rings=geo.userData.rings
    bent.set(key,ready(g));if(bent.size>most)bent.delete(bent.keys().next().value)
  }
  return bent.get(key)
}
// The head with its hair and what it wears on it. A hat covers the high locks, sits looser on a full head of hair and puts a
// bun under its brim; long hair lies over a hood.
export const earsAt=[1.985,1.95,1.93,1.92,1.95,1.99,1.95,1.935] // the middle of a cat's ear on each cut
const loose=[1,1.04,1,1,1.05,1.07,1.01,1],hats=new Set([1,3,5,6])
export const chain=(...list)=>{const on=list.filter(Boolean);return on.length?{key:on.map(b=>b.key).join(),fn:v=>{for(const b of on)b.fn(v)}}:undefined}
// head: the joint that turns; the neck, a chain and a scarf stay on the body (B1109). Answers what may move on its own:
// the meshes of the face by their colours (B1293), those of the hair, the earrings and the scarf (B1290).
export function headOf(head,body,made,look,{style,gear,hood,jewel,wide}){
  const hat=hats.has(gear),lie=(hood||wide)&&(style===4||style===6||style===2)&&{key:'lie'+(hood?1:0)+(wide?.key||''),fn(v){
    const t=Math.min(1,Math.max(0,(1.56-v.y)/.14)),{x,z}=v
    if(wide&&t){wide.fn(v);v.x=x+(v.x-x)*t;v.z=z+(v.z-z)*t}
    if(hood)v.z+=t*(style===4?.075:style===6?-.03:.02)
  }}
  // The foot of the neck is as wide as the neckline round it.
  const foot=wide&&{key:'foot'+wide.key,fn(v){if(v.y<1.42)wide.fn(v)}}
  for(const slot of ['head','neck','jaw'])hang(slot==='neck'?body:head,made,slot,look,0,slot==='neck'?chain(made.thin&&slim,foot,made.head):made.head)
  const face={},hung={face};hang(head,made,'face',look,0,made.head).forEach((m,i)=>{face[made.pieces.get(made.wear.face)[0].parts[i][0]]=m})
  // The tips that reach above the line of a hat are pressed under it, and (B1965) those that stand out past its rim are laid
  // against the head: the swept fringe stuck out from under a knitted hat like the peak of a cap.
  const press=hat&&(!style||style===5)&&{key:'press'+style,fn(v){
    const top=1.782-.1*v.z,rim=(.214+.6*Math.max(0,1.7-v.y))*(loose[style]||1),r=Math.hypot(v.x,v.z)
    if(r>rim){v.x*=rim/r;v.z*=rim/r}
    if(v.y>top)v.y=top+(v.y-top)*.12
  }}
  hung.hair=hang(head,made,'hair',look,0,chain(press,lie,made.head))
  if(!hat&&made.wear.high)hung.high=hang(head,made,'high',look,0,chain(lie,made.head))
  if(made.wear.knot)hang(head,made,'knot',look,0,chain(hat&&{key:'hat'+style,fn(v){if(style===3){v.y-=.235;v.z+=.150}else{v.y-=.215;v.z+=.10}}},made.head))
  if(made.wear.gear)hang(head,made,'gear',look,0,chain(hat&&loose[style]!==1&&{key:'loose'+style,fn(v){v.x*=loose[style];v.z*=loose[style]}},made.head))
  if(jewel&1)hung.jewel1=hang(head,made,'jewel1',look,0,made.head)
  for(const slot of ['jewel2',...made.wear.scarf?['scarf']:[]])if(slot!=='jewel2'||jewel&2)hung[slot]=hang(body,made,slot,look,0,wide)
  return hung
}
// Where an iris stands (side 0: his left eye) for a look x to the side and y up, -1 to 1: it slides over the face there,
// which is turned a little outwards.
export function gaze({at:{eye,look}},side,x,y,m){
  const d=side?-1:1,out=(look.z-eye.z)/(look.x-eye.x)
  m.position.set(d*eye.x+x*.0055,eye.y+y*.003,eye.z+d*x*.0055*out)
}
