// B1825: the street furniture made in Blender (tools/blender/street.py, models/street.glb): lamps, benches, bins, bollards,
// the bus shelter and the stop's post, the lights at the crossings, the signs' poles, cabinets, the advertising pillar and
// the boards. place() leaves one mesh where a thing stands; prims-art.js batch() hands all of a tile's to gather() here,
// which makes one shape of them: one draw a tile, whatever stands there. The few boxes, posts and balls left in such a tile
// go into it too when there are not many (FOLD). A thing keeps its corners and faces of it as its plate, so things.js can
// knock it over and put it back. Without the file place() gives null and the builders make their boxes and posts as before.
import * as T from './kit/shaded.js'
import {readGlb} from './kit/glb.js'
import {litLevel,street,seedIn} from './prims-art.js'
import {grimy} from './grime.js'
import {varied} from './material-variety.js'
import {THINGS} from './grime-rules.js'
import {bareMetal} from './car-shine.js'
import {late,finish,offPage} from './build-steps.js'
import {clearGlass,ORDER} from './clear-glass.js'
import {lampGlsl,GLASSES} from './light-kit-rules.js'

// The colour of each area of the models; a builder may give its own (place() colours): the paints of the benches and bins.
export const looks={
  steel:0x35424b,lip:0x202a31,socket:0x273138,glow:0xffe9b0,band:0xe5edf2,frame:0x35424b,seat:0xcd8748,back:0xcd8748,top:0xd89a5c,
  shell:0x414d55,rib:0x515e67,lid:0x414d55,toe:0x252e35,hole:0x10171b,ash:0xbfc7ca,slat:0xd48b49,
  roof:0x303d46,teal:0x00a98a,glass:0xa9d4e4,timber:0xd48b49,paper:0xfff9ec,print:0x7f919f,blue:0x216ba5,field:0xf8faf9,
  black:0x191d22,white:0xf4f6f5,button:0xffca10,pole:0x929ea8,case:0x838f89,cover:0x929e98,dark:0x39434a,vent:0x202629,warn:0xf2c230,
  bolt:0xb4bcc4,neck:0x263038,drum:0xf5f0e7,face:0xfff9f0,foot:0x303a42
}
export const FOLD=6000 // corners of a shape left over in a tile, at most, that go into the same mesh
const GLOW=1.05 // how much the lit panes shine at night (litLevel), next to a petrol station's signs (lit-rules.js gain)

let models=null
async function load(){
  const url=new URL('./models/street.glb',import.meta.url);let data
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
  const scene=readGlb(data),found=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(m=>{
    if(!m.isMesh)return
    const [name,area]=m.name.split('_'),geo=m.geometry.clone().applyMatrix4(m.matrixWorld)
    if(!(area in looks))throw Error('no colour '+m.name)
    if(!found.has(name))found.set(name,[])
    found.get(name).push([area,geo])
  })
  models=new Map([...found].map(([name,areas])=>[name,shape(areas)]))
}
// B2410: the glass of a lamp: each corner says where in it it lies (its colour is always the same) instead of a colour: red and green, blue: whose
// glass it is, and alpha 1 for it. An area for each such run of corners, as the core (tuum-join.js) knows one colour an area. Seen from below a street lamp is a bowl, a path's lantern has its panes all round.
function inGlass(pos,name,from,count){
  const b=[9,-9,9,-9,9,-9];for(let i=from;i<from+count;i++)for(let a=0;a<3;a++){const v=pos[i*3+a];b[a*2]=Math.min(b[a*2],v);b[a*2+1]=Math.max(b[a*2+1],v)}
  const out=[],street=b[3]-b[2]<.1
  for(let i=0;i<count;i++){
    const [x,y,z]=pos.subarray((from+i)*3,(from+i)*3+3),at=(v,a)=>(v-b[a*2])/(b[a*2+1]-b[a*2]||1)
    const tone=[Math.round((street?at(x,0):.5)*255),Math.round((street?at(z,2):at(y,1))*255),(street?GLASSES.street:GLASSES.lantern)*40,1],last=out.at(-1)
    if(last&&String(last.tone)===String(tone))last.count++
    else out.push({name,from:from+i,count:1,tone})
  }
  return out
}
// One thing as plain lists: what casts a shadow first, then the glass, which casts none.
function shape(areas){
  areas.sort(([a],[b])=>(a==='glass')-(b==='glass'))
  const n=areas.reduce((s,[,g])=>s+g.attributes.position.count,0),pos=new Float32Array(n*3),way=new Float32Array(n*3),area=[],index=[]
  let at=0,cast=0,castFaces=0
  for(const [name,g] of areas){
    g.computeVertexNormals()
    pos.set(g.attributes.position.array,at*3);way.set(g.attributes.normal.array,at*3)
    for(let i=0;i<g.index.count;i++)index.push(at+g.index.getX(i))
    const count=g.attributes.position.count;area.push(...name==='glow'?inGlass(pos,name,at,count):[{name,from:at,count}]);at+=count
    if(name!=='glass'){cast=at;castFaces=index.length}
  }
  const feet=[];for(let i=0;i<n;i++)if(pos[i*3+1]<1e-4)feet.push(i)
  return {n,pos,way,area,index,cast,castFaces,feet}
}
try{await load()}catch(e){console.warn('The street models did not load, the plain things stand in:',e?.message||e)}
export const modelled=()=>!!models
export const names=()=>[...models?.keys()||[]]
export const model=name=>models?.get(name)
// How thick a lamp post is at the height y, for the scraps stuck on it (decals.js).
export const shaft={lamp:y=>.078-.042*Math.max(0,Math.min(1,(y-.135)/4.805)),parklamp:()=>.055}
// Tests and pictures of today's things: runs fn as if the file could not be had.
export function without(fn){const had=models;models=null;try{return fn()}finally{models=had}}

// Dark steels would lose their hue in 8 bits of linear light, so the corners carry the root of the colour. Alpha 0: it glows,
// half: bare metal (B1228).
const colour=new T.Color(),known=new Map()
export function bytes(hex,alpha=255){
  const key=hex*256+alpha
  if(!known.has(key)){colour.setHex(hex);known.set(key,[colour.r,colour.g,colour.b].map(v=>Math.round(Math.sqrt(v)*255)).concat(alpha))}
  return known.get(key)
}
// The colour of an area of a model, with the paints a thing was given.
export const toneOf=({name,tone},colours)=>tone||bytes(colours?.[name]??looks[name],name==='bolt'?128:255)
export const paint=varied(grimy(new T.MeshStandardMaterial({vertexColors:true,flatShading:true})),'thing');paint.name='street'
{
  const before=paint.onBeforeCompile,key=paint.customProgramCacheKey()
  paint.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    s.uniforms.litLevel=litLevel
    s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor=vec4(vColor.a>.002&&vColor.a<.01?vColor.rgb:vColor.rgb*vColor.rgb,vColor.a);')
    s.fragmentShader='uniform float litLevel;\n'+lampGlsl+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.a=opacity;
vec3 glassOwn=vColor.rgb;float glassShare=1.;
if(vColor.a>.002&&vColor.a<.01){ // inGlass
  vec3 glassUp=viewMatrix[1].xyz,glassN=cross(dFdx(vViewPosition),dFdy(vViewPosition)),glassV=vViewPosition;
  glassN-=glassUp*dot(glassN,glassUp);glassV-=glassUp*dot(glassV,glassUp);float glassTurn=dot(glassN,glassV)/max(1e-9,length(glassN)*length(glassV)); // how far round its lantern a pane stands
  vec2 glassAt=vColor.b>.4?vColor.rg*2.-1.:vec2(sqrt(max(0.,1.-glassTurn*glassTurn)),vColor.g*2.-1.),glassSize=vColor.b>.4?vec2(.13,.26):vec2(.18,.24);float glassSrc,glassBody,glassRim;
  kitLamp(glassAt,glassSize,max(length(dFdx(glassAt*glassSize)),length(dFdy(glassAt*glassSize))),floor(vColor.b*6.375+.5),glassSrc,glassBody,glassRim);
  glassOwn=vec3(${new T.Color(looks.glow).toArray().map(v=>v.toFixed(4)).join(',')});glassShare=(.95*glassBody+.8*glassSrc)*(1.-glassRim);
  diffuseColor.rgb=glassOwn*(.35+.5*glassBody)*(1.-.8*glassRim);
}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=litLevel*${GLOW.toFixed(2)}*step(vColor.a,.25)*glassShare*glassOwn;`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+bareMetal('step(.25,vColor.a)*step(vColor.a,.75)'))
  }
  paint.customProgramCacheKey=()=>'b2410'+key
}

// The name of a model, and how far the ground lies below each of its feet: what is told of a thing sent to a worker (street-side.js).
export const nameOf=m=>{for(const [name,q] of models||[])if(q===m)return name;return null}
export const dropsOf=({m,foot})=>foot?m.feet.map(i=>foot(m.pos[i*3],m.pos[i*3+2])||0):null
const single=new Map(),still=new T.Matrix4()
// Puts the thing `name` into g. colours: {area: colour}; foot(x, z): how far the ground lies below a foot there (contact-rules.js).
// Returns its mesh, drawn alone until the tile is batched, or null when there is no model.
export function place(g,name,{x=0,y=0,z=0,a=0,scale,colours=null,foot=null}={}){
  const m=models?.get(name)
  if(!m)return null
  const key=name+(colours?JSON.stringify(colours):'')
  if(!single.has(key))single.set(key,merge([{m,colours,matrix:still,ground:0,grime:0,seed:0}],0,0,0).geometry)
  const o=new T.Mesh(single.get(key),paint)
  o.position.set(x,y,z);o.rotation.y=a;if(scale)o.scale.set(...scale)
  o.castShadow=o.receiveShadow=true;o.userData.street={m,colours,foot};g.add(o)
  return o
}

const v=new T.Vector3(),w=new T.Vector3(),turn=new T.Matrix3()
// B1837: the colour of a corner goes in as one number, its place and heading without a vector of its own.
const four=new Uint8Array(4),one=new Uint32Array(four.buffer)
const fill=(whole,c,from,to)=>{four.set(c);whole.fill(one[0],from,to)}
// One item into the lists `into`; returns its stretches of them. In the steps themselves every number became an object, and
// as a function made anew for each tile (B1982) it began each time as code not yet compiled, with an object for every fraction:
// 10 MB of garbage a tile.
// B2423: the corners and the ways they face, each in a function of its own with one kind of list: as above, but for good.
function placed(P,n,e,pos,from,ox,oy,oz){
  const a=e[0],b=e[1],c=e[2],d=e[4],f=e[5],g=e[6],h=e[8],i=e[9],j=e[10],x=e[12]-ox,y=e[13]-oy,z=e[14]-oz
  for(let k=0,at=from*3;k<n*3;k+=3,at+=3){const X=P[k],Y=P[k+1],Z=P[k+2];pos[at]=a*X+d*Y+h*Z+x;pos[at+1]=b*X+f*Y+i*Z+y;pos[at+2]=c*X+g*Y+j*Z+z}
}
function turnedTo(N,n,s,way,from){
  for(let i=0,at=from*4;i<n;i++,at+=4){
    const a=N[i*3],b=N[i*3+1],c=N[i*3+2],u=s[0]*a+s[3]*b+s[6]*c,h=s[1]*a+s[4]*b+s[7]*c,d=s[2]*a+s[5]*b+s[8]*c,l=127/(Math.sqrt(u*u+h*h+d*d)||1)
    way[at]=Math.round(u*l);way[at+1]=Math.round(h*l);way[at+2]=Math.round(d*l)
  }
}
function lay(q,into){
  const {m,geometry:g}=q,{pos,way,dirt,seeds,index,ox,oy,oz}=into,P=m?m.pos:g.attributes.position.array,N=m?m.way:g.attributes.normal.array,n=P.length/3,from=into.at
  const e=Float64Array.from(q.matrix.elements),s=Float64Array.from(turn.getNormalMatrix(q.matrix).elements)
  const drop=q.foot?new Map(m.feet.map(i=>[i,q.foot(P[i*3],P[i*3+2])])):q.drops?new Map(m.feet.map((i,k)=>[i,q.drops[k]])):null
  placed(P,n,e,pos,from,ox,oy,oz);turnedTo(N,n,s,way,from)
  if(drop)for(const [i,y] of drop)if(y){const at=(from+i)*3;pos[at]-=e[4]*y;pos[at+1]-=e[5]*y;pos[at+2]-=e[6]*y}
  for(let at=from;at<from+n;at++){dirt[at*2]=q.ground;dirt[at*2+1]=q.grime;seeds[at]=q.seed}
  into.at=from+n
  if(m)for(const a of m.area)fill(into.whole,toneOf(a,q.colours),from+a.from,from+a.from+a.count)
  else fill(into.whole,bytes(q.colour),from,from+n)
  // The faces: what casts first in the shape, the rest behind it, B1245: the glass last.
  const see=!!m||q.glass,list=m?m.index:g.index?.array,k=m?list.length:list?.length??n,solid=m?m.castFaces:q.casts&&!q.glass?k:0,a=into.next,b=see?into.pane:into.last
  for(let i=0;i<solid;i++)index[a+i]=from+(list?list[i]:i)
  for(let i=solid;i<k;i++)index[b+i-solid]=from+(list?list[i]:i)
  into.next+=solid;if(see)into.pane+=k-solid;else into.last+=k-solid
  const own=[]
  if(solid)own.push({from,count:m?m.cast:n,faces:[a,solid]})
  if(solid<k)own.push({from:from+(m?m.cast:0),count:m?n-m.cast:n,faces:[b,k-solid],glass:see})
  return own
}
// The items as one shape, their places counted from ox, oy, oz: {m: a model, or geometry and colour: a plain part;
// matrix, ground, grime, seed}. Returns the shape, how many corners of the index cast, and each item's stretches.
function* merging(items,ox,oy,oz){
  let corners=0,cast=0,open=0,clear=0
  for(const q of items){
    if(q.m){corners+=q.m.n;cast+=q.m.castFaces;clear+=q.m.index.length-q.m.castFaces}
    else{const n=q.geometry.attributes.position.count,f=q.geometry.index?.count??n;corners+=n;if(q.glass)clear+=f;else if(q.casts)cast+=f;else open+=f}
  }
  const pos=new Float32Array(corners*3),way=new Int8Array(corners*4),tint=new Uint8Array(corners*4),dirt=new Float32Array(corners*2),seeds=new Float32Array(corners)
  const index=new (corners>65535?Uint32Array:Uint16Array)(cast+open+clear),plates=[]
  const into={pos,way,dirt,seeds,index,whole:new Uint32Array(tint.buffer),at:0,next:0,last:cast,pane:cast+open,ox,oy,oz}
  for(const q of items){if(late())yield;plates.push(lay(q,into))}
  if(late())yield
  const geo=new T.BufferGeometry();geo.setIndex(new T.BufferAttribute(index,1))
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(way,4,true));geo.setAttribute('color',new T.BufferAttribute(tint,4,true))
  geo.setAttribute('grime',new T.BufferAttribute(dirt,2));geo.setAttribute('variety',new T.BufferAttribute(seeds,1))
  geo.computeBoundingSphere();if(late())yield
  return {geometry:geo,cast,open,clear,plates}
}
const merge=(...a)=>finish(merging(...a))
// The mesh of such a shape, its middle at x, y, z, and its glass: cast corners of the index cast, then come open ones that do
// not and clear ones that are glass.
export function furniture(geometry,q){
  const {x,y,z,cast,open,clear}=q,mesh=new T.Mesh(geometry,paint)
  mesh.position.set(x,y,z);mesh.name='Tänavamööbel';mesh.userData.tileGeometry=true;mesh.receiveShadow=true;mesh.castShadow=cast>0
  const solid=cast+open
  if(clear)geometry.setDrawRange(0,solid)
  if(cast&&open){mesh.onBeforeShadow=()=>geometry.setDrawRange(0,cast);mesh.onAfterShadow=()=>geometry.setDrawRange(0,clear?solid:Infinity)}
  const glass=clear?panes(mesh,solid,clear):null
  if(offPage()){mesh.userData.furniture=q;if(glass)glass.userData.glassOf=mesh}
  return {mesh,glass}
}
// The part o is in the mesh now, its corners and faces those of `plates`; its thing finds them there. solid: where the glass's faces begin.
export function joined(o,plates,mesh,glass,solid){
  const thing=o.userData.thing
  if(thing?.meshes){
    thing.meshes=thing.meshes.filter(q=>q!==o);thing.plates??=[]
    for(const p of plates){
      // The parts of one thing lie side by side: one stretch of the shape.
      const {glass:see,...own}=p,on=see?glass:mesh
      if(see)own.faces=[p.faces[0]-solid,p.faces[1]]
      const was=thing.plates.at(-1)
      if(was?.mesh===on&&on===mesh&&was.from+was.count===p.from&&was.faces[0]+was.faces[1]===p.faces[0]){was.count+=p.count;was.faces[1]+=p.faces[1]}
      else thing.plates.push({mesh:on,...own})
    }
  }
  o.removeFromParent()
}
// All the models in g (list) and the plain parts that go along (more) as one mesh of g; inv: from the world into g;
// ground(x, z): the terrain, for the grime at their feet.
function* gather(g,inv,list,more,ground){
  const items=[]
  for(const o of [...list,...more]){
    if(late())yield
    const s=o.userData.street,{12:x,14:z}=o.matrixWorld.elements
    const q={matrix:new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),ground:ground?ground(x,z):0,grime:ground?THINGS:0,seed:seedIn(o,g)}
    items.push(s?Object.assign(q,s):Object.assign(q,{geometry:o.geometry,colour:o.material.color.getHex(),casts:o.castShadow,glass:!!o.userData.glass}))
  }
  // Counted from their middle: far from the centre of the map a single number is too coarse for them.
  v.set(0,0,0);for(const q of items)v.add(w.setFromMatrixPosition(q.matrix));v.divideScalar(items.length)
  const {x,y,z}=v,{geometry,cast,open,clear,plates}=yield* merging(items,x,y,z),{mesh,glass}=furniture(geometry,{x,y,z,cast,open,clear}),solid=cast+open
  const parts=[...list,...more]
  parts.forEach((o,i)=>joined(o,plates[i],mesh,glass,solid))
  g.add(mesh);if(glass)g.add(glass)
  return mesh
}
// B1245: the glass of the shape as a mesh of its own, seen through (clear-glass.js), with the same corners: what things.js takes
// out of them is gone from both.
function panes(mesh,from,count){
  const whole=mesh.geometry,geo=new T.BufferGeometry(),index=whole.index.array.slice(from,from+count),{array}=whole.attributes.position,box=new T.Box3()
  for(const [name,a] of Object.entries(whole.attributes))if(name==='position'||name==='normal')geo.setAttribute(name,a)
  geo.setIndex(new T.BufferAttribute(index,1))
  for(const i of index)box.expandByPoint(v.fromArray(array,i*3))
  geo.boundingBox=box;geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const o=new T.Mesh(geo,clearGlass());o.position.copy(mesh.position);o.name='Tänavaklaas';o.userData.tileGeometry=true;o.renderOrder=ORDER
  return o
}
street.gather=gather;street.fold=FOLD
