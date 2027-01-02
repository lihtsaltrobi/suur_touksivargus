// B1821: the buses, trams, coaches and trains made in Blender (tools/blender/bus.py, tram.py, coach.py, train.py). Each file
// comes after the start, which does not wait for it: until then, or when one cannot be had, the hand-built models drive, and
// buses.js builds those near again when the file is in. A section is put together here from its named parts (docs/blender-models.md),
// coloured and baked into one mesh like every vehicle, with two plainer shapes for afar in the same mesh (doorway.js doorsOn).
import * as T from './kit/shaded.js'
import {readGlb} from './kit/glb.js'
import {bytes} from './sport-model.js'
import {group,wheel,box,bake,models as baked,bakedGeometry} from './art.js'
import {shapes} from './transit-kinds-rules.js'
import {glassOf} from './car-lamps-rules.js' // B2410
import {PLAIN,GLASS,HEAD,TAIL,PAINT,LIT,seatBox} from './car-shine-rules.js'
import {tramCabs} from './tram-cab-rules.js'
import {platesIn} from './plates-rules.js'

const files={bus:'bus.glb',tram:'tram.glb',coach:'coach.glb',train:'train.glb'},parts={}
// The colours of the city's lines; trim: the belt under the windows.
export const paints={1:{color:0x1f9e89,trim:0xf3efe2},2:{color:0x2d6fc8,trim:0xf3efe2},4:{color:0xd8432b,trim:0xf6d64a},old:{color:0xd8432b,trim:0xf3efe2}}
// What each part is: its colour and its kind for the shared car material (car-shine-rules.js).
const looks={
  glass:[0x305477,LIT],screen:[0x1b2735,GLASS],cabscreen:[0x1b2735,GLASS],cabside:[0x1b2735,GLASS],head:[0xfff9e9,HEAD],tail:[0xff3638,TAIL],black:[0x1a1f28,PLAIN],dark:[0x3a4048,PLAIN],
  grey:[0x8d949c,PLAIN],chrome:[0xdce9f6,PLAIN],white:[0xfff9e9,PLAIN],amber:[0xffad29,PLAIN],yellow:[0xffcb32,PLAIN],seam:[0x59636e,PLAIN],
  roof:[0xe9e5d8,PLAIN],well:[0x16171a,PLAIN],fold:[0x5f666e,PLAIN],fold2:[0x959ba2,PLAIN],tyre:[0x202329,PLAIN],rim:[0xc6ced6,PLAIN],hub:[0x59626c,PLAIN],
  lamp:[0xffffff,PLAIN],red:[0xd3202c,PLAIN],teal:[0x2fa9a8,PLAIN],door:[0xd8dad6,PLAIN]
}
// Each body: its file, the parts of each section [name, packs worn over it]; the wheels ([how far out, radius, holes in the rim]) stand as transit-kinds-rules.js has the axles.
const bodies={
  1:{file:'bus',sections:[['Bus','gas']]},2:{file:'bus',sections:[['Bus','troll']]},
  long:{file:'bus',sections:[['Long0'],['Long1']]},
  4:{file:'tram',sections:[['New0'],['New1'],['New2']]},old:{file:'tram',sections:[['Old0'],['Old1']]},
  8:{file:'coach',sections:[['Coach']],wheel:[1.12,.5,10]},
  16:{file:'train'},32:{file:'train'} // trains-art.js puts these together
}
export const wipes={1:[1.42,-6,.153,.85],2:[1.42,-6,.153,.85],long:[1.42,-4.4,.153,.85],4:[1.25,-4.71,.47,.62],old:[1.21,-4.43,.24,.58],8:[1.5,-6.8,.17,.95]}
// B2006: the panes round a tram's driver as parts of their own (cabscreen, cabside), so that the shared car material shows the
// cab and the driver in them (car-shine.js) and not a saloon's lit window. tram.py has the side ones among the saloon's glass:
// the triangles before the cab's own back edge.
function cabPanes(name,g){
  const [,section,lod='',what]=/^(\w+?)_(lod\d_)?(\w+)$/.exec(name)||[],cab=tramCabs[section]
  if(!cab||what!=='screen'&&what!=='glass')return [[name,g]]
  if(what==='screen')return [[section+'_'+lod+'cabscreen',g]]
  const flat=g.index?g.toNonIndexed():g,p=flat.attributes.position,rest=[],side=[]
  for(let i=0;i<p.count;i+=3)(Math.max(p.getZ(i),p.getZ(i+1),p.getZ(i+2))<cab.side?side:rest).push(...p.array.slice(i*3,i*3+9))
  const shape=list=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(list,3))
  return [[name,rest],[section+'_'+lod+'cabside',side]].filter(([,l])=>l.length).map(([n,l])=>[n,shape(l)])
}
async function load(file){
  try{
    const scene=readGlb(await bytes(files[file])),own=new Map()
    scene.updateMatrixWorld(true)
    scene.traverse(m=>{if(m.isMesh){const g=m.geometry.clone().applyMatrix4(m.matrixWorld);g.deleteAttribute('normal');for(const [name,shape] of cabPanes(m.name,g))own.set(name,shape)}})
    parts[file]=own;came.set(file,++models.count)
  }catch(e){console.warn('A Blender model ('+files[file]+') did not load, the hand-built one stands in:',e?.message||e)}
}
const came=new Map()
// B2443: the driver of a bus behind its windscreen: who it is says the number the bus wears (bus-take-rules.js driverOf, car-shine.js seatPeople).
const busCabs={Bus:seatBox({belt:1.2,top:2.4,front:-5.95,back:-4.75}),Long0:seatBox({belt:1.2,top:2.4,front:-4.35,back:-3.15})}
// count: how many files have come. fresh(body, was): whether that of a body came after the count was `was`.
export const models={count:0,fresh:(body,was)=>(came.get(bodies[body]?.file)||0)>was,has:body=>came.has(bodies[body]?.file),drop(file){came.delete(file);delete parts[file]}}
const materials=new Map()
const material=hex=>{if(!materials.has(hex))materials.set(hex,new T.MeshStandardMaterial({color:hex}));return materials.get(hex)}
// B2410: whose lamps a section has (car-lamps-rules.js otherStyles).
const lampKinds={Bus:'bus',Long:'long',New:'tram',Old:'old',Coach:'coach'}
// Adds to o the parts named prefix + what. own: colours of this one's own by what, {paint, trim …}.
export function add(o,file,prefix,own){
  for(const [name,geo] of parts[file]){
    if(!name.startsWith(prefix))continue
    const what=name.slice(prefix.length);if(what.includes('_'))continue
    const [colour,kind]=looks[what]||[0,PLAIN],m=new T.Mesh(geo,material(own?.[what]??colour))
    m.userData.kind=what==='paint'?PAINT:kind;m.userData.shine=m.userData.kind;if(what==='cabscreen'||what==='cabside')m.userData.cab=tramCabs[prefix.split('_')[0]].box
    else if(what==='screen'&&busCabs[prefix.split('_')[0]])m.userData.cab=busCabs[prefix.split('_')[0]]
    if(kind===HEAD||kind===TAIL)m.userData.lens=glassOf(lampKinds[/^[A-Za-z]+/.exec(prefix)[0]]??null,kind===HEAD?'head':'tail')
    o.add(m)
  }
  return o
}
// One section with its wheels, ready to bake; lod: 0 near, 1 and 2 for afar.
export function assemble(o,file,[name,...packs],own,lod=0,wheels=[],[track,size,holes]=[1.10,.48,8],wipe=null){
  const at=name+'_'+(lod?'lod'+lod+'_':'')
  add(o,file,at,own);for(const pack of packs)add(o,file,at+pack+'_',own)
  // Two arms at the foot of the windscreen (parts.js wipes with them): height, z, how it leans, their length.
  if(!lod&&wipe){
    const [y,z,slope,long]=wipe
    for(const x of [-long*1.02,long*.06]){const arm=group(o,x,y,z);arm.rotation.x=slope;arm.userData.part={kind:'wiper',way:1};box(arm,0x1a1f28,long/2,0,0,long,.032,.02);box(arm,0x1a1f28,0,0,0,.07,.07,.03)}
  }
  if(!lod)for(const [z,front] of wheels)for(const d of [-1,1]){
    const hub=add(wheel(o,d*track,size,z,size,Math.PI*2/holes,!!front),file,'wheel_',own);if(d<0)for(const m of hub.children)m.rotation.y=Math.PI
  }
  return o
}
// The mesh of a section in g and its plainer shapes, or null while the file is not there.
export function shaped(g,key,fill){
  const body=group(g)
  if(!baked.has(key))fill(body,0)
  bake(body,key)
  const far=[1,2].map(lod=>{const k=key+'-lod'+lod;if(!baked.has(k)){const o=new T.Group();fill(o,lod);baked.set(k,bakedGeometry([o]))}return baked.get(k)})
  return {mesh:body.children[0],far}
}
// own: its colours, else those of its line; key: what tells its paint from another's.
export function built(g,kind,i=0,own=null,key=''){
  const q=bodies[kind];if(!q||!models.has(kind))return null
  const c=paints[kind]||paints[1]
  own??={paint:c.color,trim:c.trim}
  return shaped(g,'transit-'+kind+'-'+i+key,(o,lod)=>{assemble(o,q.file,q.sections[i],own,lod,shapes[kind].axles?.[i],q.wheel,i?null:wipes[kind]);if(lod===1&&kind!==4&&kind!=='old')sheets(o,baked.get('transit-'+kind+'-'+i+key))})
}
// B2362: the plainer shape has the near one's empty number plates too, a little proud, so that none goes out as it takes over.
function sheets(o,near){
  const {position,color}=near.attributes
  for(const q of platesIn(position.array,color.array,near.index?.array))box(o,looks.white[0],q.x,q.y,q.z+q.way*.012,q.w,q.h,.02).rotation.x=Math.atan(q.lean)
  return o
}
// B2410: the lamps of a train's cab as glass with a lamp behind: white for the end that leads, red for the other. They look along -z as
// every vehicle does (trains-art.js turns them), since the drawing in the glass goes by that.
export function trainLamps(o,kind){
  const as=(hex,shine,part)=>{o.traverse(m=>{if(m.isMesh){m.material=material(hex);m.userData.kind=m.userData.shine=shine;m.userData.lens=glassOf(kind,part)}});return bakedGeometry([o])}
  return {white:as(0xfff9e9,HEAD,'head'),red:as(0xff3638,TAIL,'tail')}
}
// A train car (trains-art.js): the parts of name as a baked shape, turned so that the cab looks
// to +x, length long (base in the file; what lies beyond 5.2 m moves out or in, where train.py lets nothing span it).
export function trainShape(name,packs,own,lod,length,base){
  const at=name+'_'+(lod?'lod'+lod+'_':''),shape=(...prefixes)=>{
    const o=new T.Group();for(const q of prefixes)add(o,'train',q,own)
    if(!o.children.length)return null
    const g=bakedGeometry([o]).rotateY(-Math.PI/2),p=g.attributes.position,d=(length-base)/2
    if(d)for(let i=0;i<p.count;i++){const x=p.getX(i);if(Math.abs(x)>5.2)p.setX(i,x+Math.sign(x)*d)}
    g.computeBoundingSphere();return g
  }
  const glass=add(new T.Group(),'train',at+'lamp_',own),lamps=glass.children.length?trainLamps(glass,name.startsWith('Skoda')?'skoda':'flirt'):null,d=(length-base)/2
  if(d)for(const g of Object.values(lamps||{})){const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);if(Math.abs(z)>5.2)p.setZ(i,z+Math.sign(z)*d)}g.computeBoundingSphere()}
  return {skin:shape(at,...packs.map(q=>at+q+'_')),lamps}
}
const loading=Promise.all(Object.keys(files).map(load))
if(new URL(import.meta.url).protocol==='file:')await loading // the node tests want them all
export const ready=loading
