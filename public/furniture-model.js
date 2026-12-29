// B1828: the furniture and fittings of the rooms one walks into, made in Blender (tools/blender/furniture.py,
// models/furniture.glb), one collection for all of them. place() puts a piece into a room; prims-art.js batch() hands all of
// a room's to gather() here, which makes one shape of them and of the room's own boxes, posts and balls: one draw a room.
// The file is fetched when the first room is needed (want), not with the game. A room that opens before it has come stands
// with its walls, people and doors at once and gets its furniture when the file is there; if it cannot be had, a plain box
// of each piece's size stands in, and the next room asks again. Sizes and colours: furniture-rules.js.
import * as T from './vendor/three.module.min.js'
import {kit} from './prims-art.js'
import {late as overdue,finish} from './build-steps.js'
import {bits} from './bit-by-bit.js'
import {pieces as shared,glossOf as sharedGloss,packGloss,MATT,FAR,METAL,COAT} from './furniture-rules.js'

// B2075: a plugin with furniture of its own adds its table: {name: {pack, size, colours, shiny}}, whose models are in
// models/home-<pack>.glb. A pack is fetched when the first of its pieces is placed, so nobody loads what no home here has.
const pieces={...shared}
export const extend=table=>{Object.assign(pieces,table)}
const packOf=name=>pieces[name]?.pack||''
const glossOf=(name,area)=>pieces[name].shiny?.[area]??sharedGloss(name,area)
export const FOLD=14000 // corners of a shape of a room's plain parts, at most, that go into its mesh
const DEEP=1.5 // how strongly the shade in the corners shows
const f=v=>v.toFixed(3)
export const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:MATT});paint.name='furniture'
// B1248: the fourth number of a corner's colour is its gloss (furniture-rules.js packGloss), not how clear it is. Bare
// metal only where there is a picture to mirror: without one it would be black.
paint.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
#ifdef USE_COLOR_ALPHA
diffuseColor.a=opacity;
#endif`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_COLOR_ALPHA
float glossMetal=1.-step(.5,vColor.a),glossRough=(vColor.a*2.-1.+glossMetal)*${f(MATT)};
roughnessFactor=max(glossRough,mix(glossRough,${f(FAR.rough)},smoothstep(${f(FAR.from)},${f(FAR.to)},length(vViewPosition))*step(${f(FAR.large)},glossRough)));
#endif`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
#if defined(USE_COLOR_ALPHA)&&defined(USE_ENVMAP)
metalnessFactor=mix(${f(COAT)}*(1.-smoothstep(.2,.7,glossRough)),${f(METAL)},glossMetal);
#endif`)
}
paint.customProgramCacheKey=()=>'b1248-gloss'
// The gloss a plain part (box, post) has once it is folded into the furniture: a name of furniture-rules.js gloss.
export const glossy=(o,kind)=>{o.userData.gloss=kind;return o}

const packs=new Map() // pack -> {models, asked, again}; '' is the shared collection
const packed=p=>{let q=packs.get(p);if(!q)packs.set(p,q={models:null,asked:null,again:0});return q}
let missing=false
const late=new Set() // what waits for the files: functions that fill a mesh and then say true
export const ready=(pack='')=>!missing&&!!packed(pack).models
export const names=(pack='')=>[...packed(pack).models?.keys()||[]]
export const model=name=>missing?undefined:packed(packOf(name)).models?.get(name)
// Asks for a file; the promise says whether it is there. After a failure not again for 20 s.
export function want(pack=''){
  const q=packed(pack)
  if(q.models)return Promise.resolve(true)
  if(q.asked)return q.asked
  if(missing||performance.now()<q.again)return Promise.resolve(false)
  return q.asked=load(pack).then(async m=>{q.models=m;await settle();return true},async e=>{
    console.warn('The furniture did not load, plain boxes stand in:',e?.message||e)
    q.asked=null;q.again=performance.now()+20000;await settle();return false
  })
}
export const wantFor=names=>Promise.all([...new Set(names.map(packOf))].map(want))
// Whether a piece can be drawn for good: its model is there, or could not be had.
const settled=name=>{if(missing)return true;const q=packed(packOf(name));return !!q.models||q.again>performance.now()}
// B1982: a room's furniture is joined a little in each picture; what waits is told by a promise, or false where a file is still to come.
const settle=()=>Promise.all([...late].map(fill=>{const q=fill();if(q)late.delete(fill);return q}))
async function load(pack){
  const url=new URL(pack?'./models/home-'+pack+'.glb':'./models/furniture.glb',import.meta.url);let data
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
  return bits(pause=>reading(data,pause))
}
// The file's meshes as plain lists. It is an ordinary glb, but its corners carry a shade beside the normal and its colour
// areas stand in extras.areas (furniture_kit.py write), so it is read here: a few milliseconds, no loader.
export const read=data=>finish(reading(data,()=>false))
function* reading(data,pause){
  const head=new DataView(data),long=head.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,long))),at=28+long
  const [points,faces]=j.bufferViews,scale=j.nodes.at(-1).scale[0],out=new Map()
  for(const node of j.nodes){
    if(node.mesh===undefined)continue
    if(pause())yield
    const {attributes,indices}=j.meshes[node.mesh].primitives[0],p=j.accessors[attributes.POSITION],f=j.accessors[indices],n=p.count
    const from=at+(points.byteOffset||0)+p.byteOffset,xyz=new Int16Array(data,from,n*6),way=new Int8Array(data,from,n*12)
    const m={n,pos:new Float32Array(n*3),way:new Float32Array(n*3),shade:new Float32Array(n),index:new Uint16Array(data,at+faces.byteOffset+f.byteOffset,f.count),area:[]}
    for(let i=0;i<n;i++){
      for(let k=0;k<3;k++){m.pos[i*3+k]=xyz[i*6+k]*scale;m.way[i*3+k]=way[i*12+8+k]/127}
      m.shade[i]=(way[i*12+11]/127)**DEEP
    }
    let next=0;for(const [name,count] of node.extras.areas){m.area.push({name,from:next,count});next+=count}
    out.set(node.name,m)
  }
  return out
}
// A piece without the file: one box of its size in its first colour.
const plain=new Map(),cube=new T.BoxGeometry()
function stand(name){
  if(!plain.has(name)){
    const {size:[w,h,d],colours}=pieces[name],n=cube.attributes.position.count,pos=new Float32Array(cube.attributes.position.array)
    for(let i=0;i<n;i++){pos[i*3]*=w;pos[i*3+1]=(pos[i*3+1]+.5)*h;pos[i*3+2]*=d}
    plain.set(name,{n,pos,way:cube.attributes.normal.array,shade:new Float32Array(n).fill(1),index:cube.index.array,area:[{name:Object.keys(colours)[0],from:0,count:n}]})
  }
  return plain.get(name)
}
const shapeOf=name=>model(name)||stand(name)
// Tests and pictures: runs fn as if the file could not be had.
export function without(fn){missing=true;try{return fn()}finally{missing=false}}

// Puts the piece `name` into g: written down there (userData.kit) until g is batched, as a mesh of its own for each of the
// hundreds of goods in a shop would take longer than all the rest of the room. colours: {area: colour} in place of the
// piece's own; turn: [x, y, z] in place of a. want() is asked for here, so no room has to think of it.
const euler=new T.Euler(),full=new T.Matrix4(),one=[1,1,1]
export function place(g,name,{x=0,y=0,z=0,a=0,turn,scale=1,colours=null}={}){
  if(!pieces[name])throw Error('no piece '+name)
  if(!packed(packOf(name)).models)want(packOf(name))
  const [sx,sy,sz]=typeof scale==='number'?scale===1?one:[scale,scale,scale]:scale;let e
  if(turn)e=[...full.makeRotationFromEuler(euler.set(...turn)).scale(new T.Vector3(sx,sy,sz)).setPosition(x,y,z).elements]
  else{const c=a?Math.cos(a):1,s=a?Math.sin(a):0;e=[c*sx,0,-s*sx,0, 0,sy,0,0, s*sz,0,c*sz,0, x,y,z,1]}
  (g.userData.kit??=[]).push({name,colours,e})
}
const times=(a,b)=>{ // a*b of two matrices without a bottom row
  const e=[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0] // not new Array(16): quick-numbers.js
  for(let k=0;k<16;k+=4)for(let i=0;i<3;i++)e[k+i]=a[i]*b[k]+a[i+4]*b[k+1]+a[i+8]*b[k+2]+(k===12?a[i+12]:0)
  return e
}

const colour=new T.Color(),known=new Map(),v=new T.Vector3()
function linear(hex){
  if(!known.has(hex)){colour.setHex(hex);known.set(hex,[colour.r*65535,colour.g*65535,colour.b*65535])}
  return known.get(hex)
}
// The items as one shape, their places counted from ox, oy, oz: {name, colours: a piece, or geometry, colour: a plain part;
// e: the numbers of its matrix, casts}. What casts a shadow comes first; cast: how many corners of the index that is.
export const merge=(...a)=>finish(merging(...a))
// B1982: in steps: a shop's few hundred goods took 11 ms of one picture on a computer and 43 on a console.
function* merging(items,ox,oy,oz){
  const list=items.some(q=>q.casts===false)?[...items.filter(q=>q.casts!==false),...items.filter(q=>q.casts===false)]:items
  let corners=0,faces=0,cast=0
  for(const q of list){
    if(q.name){q.m=shapeOf(q.name);corners+=q.m.n;faces+=q.m.index.length}
    else{const n=q.geometry.attributes.position.count;corners+=n;faces+=q.geometry.index?.count??n}
    if(q.casts!==false)cast=faces
  }
  const pos=new Float32Array(corners*3),way=new Int8Array(corners*4),tint=new Uint16Array(corners*4).fill(65535),index=new (corners>65535?Uint32Array:Uint16Array)(faces)
  let at=0,next=0
  // One item, in a function of its own: in the steps themselves its numbers would be objects.
  const lay=q=>{
    const {m,geometry:g}=q,P=m?m.pos:g.attributes.position.array,N=m?m.way:g.attributes.normal.array,n=P.length/3,e=q.e,from=at
    // The normals turn with the cofactors of the matrix, which also does for a stretched piece.
    const a=e[0],b=e[1],c=e[2],d=e[4],f=e[5],h=e[6],i=e[8],j=e[9],k=e[10],tx=e[12]-ox,ty=e[13]-oy,tz=e[14]-oz
    const n0=f*k-h*j,n1=h*i-d*k,n2=d*j-f*i,n3=c*j-b*k,n4=a*k-c*i,n5=b*i-a*j,n6=b*h-c*f,n7=c*d-a*h,n8=a*f-b*d,mirror=a*n0+b*n1+c*n2<0,unit=mirror?-127:127
    for(let s=0,o=at*3,u=at*4,end=n*3;s<end;s+=3,o+=3,u+=4){
      const X=P[s],Y=P[s+1],Z=P[s+2],x=N[s],y=N[s+1],z=N[s+2]
      pos[o]=a*X+d*Y+i*Z+tx;pos[o+1]=b*X+f*Y+j*Z+ty;pos[o+2]=c*X+h*Y+k*Z+tz
      const nx=n0*x+n3*y+n6*z,ny=n1*x+n4*y+n7*z,nz=n2*x+n5*y+n8*z,l=unit/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
      way[u]=nx*l;way[u+1]=ny*l;way[u+2]=nz*l
    }
    at+=n
    if(m){
      const own=q.colours,plain=pieces[q.name].colours,shade=m.shade
      for(const {name,from:s,count} of m.area){
        const c=linear(own?.[name]??plain[name]),r=c[0],g=c[1],b=c[2],w=packGloss(glossOf(q.name,name))*65535
        for(let i=s,t=(from+s)*4,end=s+count;i<end;i++,t+=4){const k=shade[i];tint[t]=r*k;tint[t+1]=g*k;tint[t+2]=b*k;tint[t+3]=w}
      }
    }else{const [r,g,b]=linear(q.colour),w=packGloss(q.gloss)*65535;for(let t=from*4;t<at*4;t+=4){tint[t]=r;tint[t+1]=g;tint[t+2]=b;tint[t+3]=w}}
    const own=m?m.index:g.index?.array,count=own?.length??n
    if(own&&!mirror)for(let s=0;s<count;s++)index[next++]=from+own[s]
    else for(let s=0;s<count;s++){const t=mirror?s-s%3+2-s%3:s;index[next++]=from+(own?own[t]:t)}
  }
  for(const q of list){if(overdue())yield;lay(q)}
  const geometry=new T.BufferGeometry();geometry.setIndex(new T.BufferAttribute(index,1))
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));geometry.setAttribute('normal',new T.BufferAttribute(way,4,true));geometry.setAttribute('color',new T.BufferAttribute(tint,4,true))
  // The sphere round its box, good enough to know what is out of sight.
  let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2]
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z
  }
  geometry.boundingSphere=corners?new T.Sphere(new T.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),Math.hypot(x1-x0,y1-y0,z1-z0)/2):new T.Sphere()
  return {geometry,cast}
}
const empty=new T.BufferGeometry();empty.setAttribute('position',new T.Float32BufferAttribute([],3));empty.boundingSphere=new T.Sphere(new T.Vector3(),0)
// The pieces written down in the groups of g (list) and the plain parts that go along (more) as one mesh of g; inv: from
// the world into g.
kit.gather=function*(g,inv,list,more){
  const items=[]
  for(const o of list){
    if(overdue())yield
    const m=full.multiplyMatrices(inv,o.matrixWorld).elements
    for(const q of o.userData.kit)items.push({name:q.name,colours:q.colours,e:times(m,q.e)})
    delete o.userData.kit
  }
  for(const o of more){items.push({geometry:o.geometry,colour:o.material.color.getHex(),gloss:o.userData.gloss,e:[...full.multiplyMatrices(inv,o.matrixWorld).elements],casts:o.castShadow});o.removeFromParent()}
  // Counted from their middle: far from the centre of the map a single number is too coarse for them.
  let x=0,y=0,z=0;for(const {e} of items){x+=e[12];y+=e[13];z+=e[14]}
  x/=items.length;y/=items.length;z/=items.length
  const mesh=new T.Mesh(empty,paint),fill=({geometry,cast})=>{
    mesh.geometry=geometry;mesh.userData.tileGeometry=true
    if(cast<geometry.index.count){mesh.onBeforeShadow=()=>geometry.setDrawRange(0,cast);mesh.onAfterShadow=()=>geometry.setDrawRange(0,Infinity)}
  }
  mesh.position.set(x,y,z);mesh.name='Sisustus';mesh.receiveShadow=true;mesh.castShadow=items.some(q=>q.casts!==false)
  g.add(mesh)
  const whole=()=>items.every(q=>!q.name||settled(q.name))
  if(whole())fill(yield* merging(items,x,y,z))
  else{
    // The walls, the floor and what is here already stand at once, the rest of the furniture comes with its files.
    const first=items.filter(q=>!q.name||settled(q.name)),{geometry}=yield* merging(first,x,y,z)
    if(first.length)mesh.geometry=geometry,mesh.userData.tileGeometry=true
    const rest=()=>{if(!whole())return false;return bits(()=>merging(items,x,y,z)).then(m=>{if(first.length)geometry.dispose();fill(m)})}
    if(!rest())late.add(rest) // they may have come meanwhile
  }
  return mesh
}
kit.fold=FOLD
