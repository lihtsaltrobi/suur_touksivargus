// B988: the shapes every model is built from, and the caches they share (one material per colour, one geometry per
// silhouette or baked model). person-art.js and vehicles-art.js build on these; art.js re-exports all three.
import * as T from './kit/shaded.js'
import {releaseMaterial} from './material-release.js'
import {speak} from './voice-rules.js'
import {shine,lampRow} from './car-shine.js'
import {HEAD,TAIL,GLASS,SIGNAL,lensCorners,cabinCorners} from './car-shine-rules.js'
import {glassOf} from './car-lamps-rules.js'
import {gain,roomLight,ROOM,LAMP} from './lit-rules.js'
import {lampGlsl} from './light-kit-rules.js' // B2410
import {grimy} from './grime.js'
import {varied} from './material-variety.js'
import {seedOf} from './material-variety-rules.js'
import {THINGS} from './grime-rules.js'
import {worn} from './wear.js'
import {spot,quadOf,materialOf,hold as holdSpots,release as releaseSpots,take as takeSpots,spotsOf,spriteTexture,holdSprite,releaseSprite} from './sign-atlas.js'
import {signPixels,inColour} from './sign-atlas-rules.js'
import {together} from './batch-rules.js'
import {late,finish,offPage} from './build-steps.js'
import {ghost} from './hung.js'
export {T}
export const ink=0x202838, yellow=0xffbc18, mint=0x0ae08b, white=0xfff9e9
const boxGeo=new T.BoxGeometry(),ballGeo=new T.DodecahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.5,1,8)
const mats=new Map()
export const simple=[boxGeo,ballGeo,tube,cone];simple.forEach((g,k)=>{g.simple=k}) // B1982: by these numbers loose-pieces.js draws all the loose ones in one go
function part(g,geo,c,x,y,z,w,h,d){
  if(!mats.has(c)){const m=new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.92});m.simple=true;mats.set(c,m)}
  const o=new T.Mesh(geo,mats.get(c))
  o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=o.receiveShadow=true
  g.add(o);return o
}
export const box=(g,c,...args)=>part(g,boxGeo,c,...args)
export const orb=(g,c,...args)=>part(g,ballGeo,c,...args)
export const cyl=(g,c,...args)=>part(g,tube,c,...args)
export const spire=(g,c,...args)=>part(g,cone,c,...args)
export const piece=(g,geo,c)=>part(g,geo,c,0,0,0,1,1,1) // B1823: a shape made elsewhere
// B1542: a box that glows after dark (lit-rules.js kinds). Drawn alone it is a plain box; batch() gathers the lit
// boxes of a cell into one instanced mesh, puts the kind in the red of the instance colour, and its material glows
// by litLevel, which night.js sets every frame.
const litGeo=new T.BoxGeometry(),tint=new T.Color()
export const litLevel={value:0}
const f=v=>v.toFixed(3)
const litMat=new T.MeshStandardMaterial({flatShading:true,roughness:.92})
litMat.onBeforeCompile=s=>{
  s.uniforms.litLevel=litLevel
  // B2410: a lamp is a glass with a tube or a bulb behind it, off by day, and no flat bright box.
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLitAt,vLitSize;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
mat4 litM=modelMatrix*instanceMatrix;
#else
mat4 litM=modelMatrix;
#endif
vLitAt=position*2.;vLitSize=vec3(length(litM[0].xyz),length(litM[1].xyz),length(litM[2].xyz))*.5;`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float litLevel;varying vec3 vLitAt,vLitSize;'+lampGlsl)
    .replace('#include <color_fragment>',`float litKind=floor(vColor.r*.5),litRoom=1.-step(.5,abs(litKind-${ROOM}.));
vec3 litOwn=vec3(vColor.r-2.*litKind,vColor.gb);diffuseColor.rgb*=litOwn;
float litShare=1.;
if(litKind>${LAMP-.5}){
  vec3 litA=abs(vLitAt),litP=vLitAt*vLitSize;vec2 litUv=vLitAt.xy,litS=vLitSize.xy;float litSrc,litBody,litRim;
  if(litA.x>litA.y&&litA.x>litA.z){litUv=vLitAt.zy;litS=vLitSize.zy;}else if(litA.y>litA.z){litUv=vLitAt.xz;litS=vLitSize.xz;}
  kitLamp(litUv,litS,max(length(dFdx(litP)),length(dFdy(litP))),0.,litSrc,litBody,litRim);
  litShare=(.9*litBody+.65*litSrc)*(1.-litRim);diffuseColor.rgb*=(.55+.5*litBody)*(1.-litRim);
}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,litRoom);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float litGain=litKind<.5?${f(gain[0])}:litKind<1.5?${f(gain[1])}:${f(gain[2])};
totalEmissiveRadiance+=litLevel*litGain*litShare*mix(litOwn,vec3(${roomLight.map(f).join(',')}),litRoom);`)
}
litMat.customProgramCacheKey=()=>'b2410-lit'
export function lit(g,c,kind,...args){
  const o=part(g,litGeo,c,...args);o.userData.lit=kind;return o
}
export function group(g,x=0,y=0,z=0,a=0){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=a;g.add(o);return o
}
// B1982: the shapes batch() gathers, by their number; the instanced mesh of one's parts from finished lists of numbers: matrix,
// colour, and with a ground foot (its height and grime) and seeds; casting: how many of them cast, those first. What it was
// made from stays with it where a worker makes it, for the page to make it again (street-side.js).
const SHAPES=[boxGeo,ballGeo,tube,cone,litGeo]
export const shapeOf=geo=>SHAPES.indexOf(geo)
export function gathered(q){
  const {shape,casting,matrix,colour,foot,seeds,ball}=q,geo=SHAPES[shape],n=matrix.length/16
  if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
  // B1385: a shape of its own. Two of these on one shape make the graphics card set up all their data again
  // for each other, every frame.
  const mesh=new T.InstancedMesh(geo.clone(),geo===litGeo?litMat:foot?grimed:mats.get(0xffffff),0)
  mesh.count=n;mesh.instanceMatrix=new T.InstancedBufferAttribute(matrix,16);mesh.instanceColor=new T.InstancedBufferAttribute(colour,3)
  mesh.userData.tileGeometry=true;mesh.receiveShadow=true;mesh.castShadow=casting>0
  if(casting&&casting<n){
    let whole=0
    mesh.onBeforeShadow=()=>{whole=mesh.count;mesh.count=Math.min(whole,casting)}
    mesh.onAfterShadow=()=>{mesh.count=whole}
  }
  if(foot)mesh.geometry.setAttribute('grime',new T.InstancedBufferAttribute(foot,2))
  if(seeds)mesh.geometry.setAttribute('variety',new T.InstancedBufferAttribute(seeds,1))
  if(foot&&wearShapes.has(geo))mesh.geometry.setAttribute('wearShape',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(wearShapes.get(geo)),1))
  if(ball)mesh.boundingSphere=new T.Sphere(new T.Vector3(ball[0],ball[1],ball[2]),ball[3]) // B2302: the core has measured it (tuum-join.js)
  if(offPage())mesh.userData.gathered=q
  return mesh
}
// The seed of the whole thing a part of g belongs to (the group right under g), so a bench's slats share a tone (B1238).
// seedAt: where that stands, for a part sent on its own to a worker.
export function seedIn(o,g){
  let r=o;while(r.parent&&r.parent!==g)r=r.parent
  const at=r.userData.seedAt
  return at?seedOf(at[0],at[1]):seedOf(r.matrixWorld.elements[12],r.matrixWorld.elements[14])
}
// A part of such a shape, or of a street model (street-model.js place()), on its own: for the parts the page sends along.
export function loosePart(g,shape,colour,matrix){
  const [r,gr,b]=colour,key='rgb'+colour.join()
  if(!mats.has(key)){const m=new T.MeshStandardMaterial({flatShading:true});m.color.r=r;m.color.g=gr;m.color.b=b;mats.set(key,m)}
  const o=new T.Mesh(SHAPES[shape],mats.get(key));setPlace(o,matrix);g.add(o);return o
}
export function setPlace(o,matrix){o.matrixAutoUpdate=false;o.matrix.fromArray(matrix);o.matrixWorldNeedsUpdate=true}
// B1385: with a cell (metres) the squares of that size get meshes of their own, so that those behind the camera or
// beyond the fog are not sent to the graphics card at all (unseen.js). B1704: neighbouring squares with little in them
// share one (batch-rules.js); most: the corners such a mesh may have, 0 keeps every square apart.
// B1243: with ground(x,z) (the tile's terrain) each part carries the ground under it, so the foot of a post, a shelter
// or a kiosk gets the grime band (grime.js); a part up in the air is too high for it.
const grimed=varied(grimy(new T.MeshStandardMaterial({flatShading:true})),'thing') // B1238: each thing its own tone, wear and gloss
worn(grimed,'thing') // B1235: edges of boxes worn lighter, of posts and rails darker steel
// B1235: which shape a batched part is, for its worn edges (wear-rules.js edgeDistance): 1 a box, 2 a post.
const wearShapes=new Map([[boxGeo,1],[tube,2]])
// B1825: street-model.js hangs its gather() here: the models of a tile (userData.street) become one mesh.
export const street={gather:null,fold:0}
// B1828: and furniture-model.js its own: the furniture of a room (userData.kit) becomes one mesh.
export const kit={gather:null,fold:0}
export function batch(g,cell,ground,most){return finish(batching(g,cell,ground,most))}
// B1837: the same as steps of the tile build (build-steps.js), for a whole tile's things, which are not shown yet.
export function* batching(g,cell=0,ground=null,most){
  g.updateWorldMatrix(true,false)
  for(const o of g.children){if(late())yield;o.updateWorldMatrix(false,true)} // B1982: with a pause
  // B1350: the 300 m city tiles are centred on multiples of 300. Centre
  // the 100 m cells too, so both tile edges are cuts instead of half cells.
  const half=cell/2
  const inv=g.matrixWorld.clone().invert(),bins=new Map(),models=[],pieces=[],clear=[]
  const sort=o=>{
    if(o.userData.street){models.push(o);return}
    if(o.userData.kit)pieces.push(o)
    if(!o.isMesh||o.isInstancedMesh||![boxGeo,ballGeo,tube,cone,litGeo].includes(o.geometry))return
    if(o.userData.glass&&street.gather){clear.push(o);return} // B1245: panes one sees through go into the models' mesh, whose glass is one
    const {12:x,14:z}=o.matrixWorld.elements,i=cell?Math.floor((x+half)/cell):0,j=cell?Math.floor((z+half)/cell):0
    if(!bins.has(o.geometry))bins.set(o.geometry,new Map())
    const cells=bins.get(o.geometry),key=i+','+j
    if(!cells.has(key))cells.set(key,{i,j,n:0,list:[]})
    const c=cells.get(key);c.n++;c.list.push(o)
  }
  sort(g);for(const o of g.children){if(late())yield;o.traverse(sort)}
  // A shape with few parts left goes along into the models' mesh instead of a draw of its own; not a lit one, nor what
  // somebody looks up in its instances (a petrol pump: a thing without meshes).
  const along=most=>{
    const more=[]
    for(const [geo,cells] of bins){
      const list=[...cells.values()].flatMap(c=>c.list)
      if(geo===litGeo||list.length*geo.attributes.position.count>most||list.some(o=>o.userData.thing&&!o.userData.thing.meshes))continue
      more.push(...list);bins.delete(geo)
    }
    return more
  }
  if(late())yield
  if(models.length||clear.length)yield* street.gather(g,inv,models,[...models.length?along(street.fold):[],...clear],ground)
  if(pieces.length)yield* kit.gather(g,inv,pieces,along(kit.fold))||[]
  const lists=[...bins].flatMap(([geo,cells])=>{
    const all=[...cells.values()]
    return together(all,geo.attributes.position.count,most).map(ks=>ks.flatMap(k=>all[k].list))
  })
  for(const all of lists){
    // B1816: what is marked castShadow=false (the trolley wires, shelter glass) cast here all the same, once merged: the
    // wires laid two dotted grey stripes on every bus roof. They go last, and the shadow maps draw only what is before them.
    const list=[...all.filter(o=>o.castShadow),...all.filter(o=>!o.castShadow)],casting=all.filter(o=>o.castShadow).length
    const geo=list[0].geometry
    if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
    const dirty=ground&&geo!==litGeo,foot=dirty?new Float32Array(list.length*2):null,seeds=dirty?new Float32Array(list.length):null
    const matrix=new Float32Array(list.length*16),colour=new Float32Array(list.length*3),mesh=gathered({shape:SHAPES.indexOf(geo),casting,matrix,colour,foot,seeds})
    for(let i=0;i<list.length;i++){
      if(late())yield
      const o=list[i]
      // The world height of the ground under the part's middle: the shader compares world heights.
      if(foot){const {12:x,14:z}=o.matrixWorld.elements;foot[2*i]=ground(x,z);foot[2*i+1]=THINGS}
      if(seeds)seeds[i]=seedIn(o,g)
      o.matrixWorld.premultiply(inv).toArray(matrix,i*16)
      ;(geo===litGeo?tint.copy(o.material.color).setRGB(tint.r+2*(o.userData.lit||0),tint.g,tint.b):o.material.color).toArray(colour,i*3)
      o.userData.thing?.parts.push({mesh,i}) // B1384: to find a lamp post again when a car hits it
      o.removeFromParent()
    }
    g.add(mesh)
  }
  if(late())yield
  mergeSigns(g,cell,inv)
}
// B1737: the instanced mesh batch() makes for n boxes or orbs, to be filled by whoever knows their places (places.js),
// without a mesh for each part first.
export function parts(shape,n){
  if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
  const mesh=new T.InstancedMesh((shape==='orb'?ballGeo:boxGeo).clone(),mats.get(0xffffff),n)
  mesh.userData.tileGeometry=true;mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
// B1706: the atlas signs of g become one mesh for each page, kind (see-through or solid) and square of cell metres (the
// solid ones, which need no sorting, for all of g: B1704). Left alone: a hidden sign, one drawn in an order of its own
// or with children, and one of something that is not a street thing (a pump).
// B1704: the boards of a street thing that can be knocked over (the bus stops', two sides each) go along too: the thing
// keeps its range of the mesh as one of its plates, as with a road sign's face, and things.js takes it out from there.
const corner=new T.Vector3(),corners=[0,2,1,3]
function thingOf(o,g){
  for(let r=o;r&&r!==g;r=r.parent)if(r.userData.thing)return r.userData.thing
  return null
}
// B2318: the same for a thing that moves or changes: its signs in one draw.
export function joinSigns(g){g.updateWorldMatrix(true,true);mergeSigns(g,0,g.matrixWorld.clone().invert());return g}
export function mergeSigns(g,cell,inv){
  const half=cell/2,bins=new Map()
  g.traverse(o=>{
    const list=o.isMesh&&spotsOf(o),s=list?.length===1&&list[0]
    if(!s||o.geometry!==s.geo||o.material!==materialOf(s)||o.renderOrder||o.children.length)return
    for(let r=o;r&&r!==g;r=r.parent)if(!r.visible)return
    const thing=thingOf(o,g)
    if(thing&&!thing.meshes)return
    const {12:x,14:z}=o.matrixWorld.elements,key=o.material.id+(cell&&!s.solid?','+Math.floor((x+half)/cell)+','+Math.floor((z+half)/cell):'')
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  })
  for(const list of bins.values()){
    if(list.length<2)continue
    // The corners in g's space; the texture coordinates and the colours as they are. Top left, bottom left, top right,
    // bottom right: the order of every shared mesh of plates (things.js pieces()).
    const pos=new Float32Array(list.length*12),index=[],m=new T.Matrix4(),mid=new T.Vector3()
    const kept=['uv','signInk','signBack'].map(name=>{const n=list[0].geometry.attributes[name].itemSize;return {name,n,array:new Float32Array(list.length*4*n)}})
    list.forEach((o,i)=>{
      m.multiplyMatrices(inv,o.matrixWorld)
      const p=o.geometry.attributes.position
      for(let k=0;k<4;k++){corner.fromBufferAttribute(p,corners[k]).applyMatrix4(m).toArray(pos,i*12+k*3);mid.add(corner)}
      for(const {name,n,array} of kept)for(let k=0;k<4;k++)for(let c=0;c<n;c++)array[(i*4+k)*n+c]=o.geometry.attributes[name].array[corners[k]*n+c]
      const b=i*4;index.push(b,b+1,b+2,b+2,b+1,b+3)
    })
    // Placed at the middle of its signs, so a see-through mesh is sorted against the others from there.
    mid.divideScalar(list.length*4)
    for(let i=0;i<pos.length;i+=3){pos[i]-=mid.x;pos[i+1]-=mid.y;pos[i+2]-=mid.z}
    const geo=new T.BufferGeometry();geo.setIndex(index)
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    for(const a of kept)geo.setAttribute(a.name,new T.BufferAttribute(a.array,a.n))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,list[0].material);mesh.position.copy(mid);mesh.name='signs';mesh.userData.tileGeometry=true
    holdSpots(mesh,list.flatMap((o,i)=>{
      const thing=thingOf(o,g)
      if(thing){(thing.plates??=[]).push({mesh,from:i*4,count:4});thing.meshes=thing.meshes.filter(q=>q!==o)}
      o.removeFromParent();return takeSpots(o)
    }))
    g.add(mesh)
  }
}
export function dispose(g){g.removeFromParent();g.traverse(letGo)}
// B1982: a whole tile left behind took some 20 ms (on a console three times that) in one picture. It goes out of the
// scene at once, and its things are thrown away a millisecond a picture (city.js update()); four when several wait.
const left=[]
let waiting=0
// Its things let go of it and of each other: whoever still remembers one (a program made for it, the last one drawn) kept the whole tile.
export function leave(g){
  g.removeFromParent();left.push(g);waiting++
  for(const q of g.children){q.parent=null;left.push(q)}
  g.children.length=0
}
export const leftOver=()=>left.length
export function clearing(ms=1){
  if(!left.length)return
  const until=performance.now()+(waiting>4?ms*4:ms)
  do{const o=left.pop();for(const q of o.children)left.push(q);letGo(o)}while(left.length&&performance.now()<until)
  if(!left.length)waiting=0
}
function letGo(o){
  // B1360: release shot targets with their tile or actor, even if nobody fires.
  if(o.userData.shell)shells.delete(o)
  if(o.userData.figure||o.userData.rolls)o.skeleton.dispose() // B1739, B1982
  if(o.userData.held)heldGuns.delete(o)
  if(o.userData.dent){o.userData.dent.users--;delete o.userData.dent} // B1783: a bent body, shared (dents.js)
  if(o.isInstancedMesh)o.dispose()
  if(o.isSkinnedMesh&&o.userData.walker){
    o.skeleton.dispose()
    if(!o.userData.off){o.userData.off=true;takeOff(o.geometry)} // B1837: once, however often it is thrown away
  }
  if(o.userData.model&&!o.userData.off){o.userData.off=true;takeOff(o.userData.model)} // B1982: bake()'s, whatever shape it shows now
  if(o.userData.tileGeometry)o.geometry.dispose()
  // B1706: a sign of the atlas gives its spots back (their quad goes with the last); a shared sprite canvas likewise.
  releaseSpots(o)
  if(releaseSprite(o))releaseMaterial(o.material)
  if(o.userData.own){
    if(!o.userData.sharedMap)o.material.map?.dispose()
    releaseMaterial(o.material)
    if(!o.isSprite)o.geometry.dispose()
  }
}
// B1312: a text that faces the camera (names, bubbles) takes the picture's alpha away where it lies, by which the depth of field
// (focus.js) leaves it sharp; its colours blend as ever. Its empty corners are left out, or they would hold a depth of their
// own. The canvas has no alpha (renderer.js).
const words=map=>new T.SpriteMaterial({map,alphaTest:.02,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor})
const plate=new T.PlaneGeometry()
// A text sign of w × h metres: a plane, or with sprite a pill that always faces the camera. B1706: the plane is a spot
// of the shared sign atlas (sign-atlas.js) and the sprite's canvas is shared by equal sprites, both sized by the
// sign's size in the world (sign-atlas-rules.js). own: a canvas, texture and material of its own, as every sign had
// before, for a sign whose canvas or material is changed afterwards (the bus station screens, the health bars); a plane
// with an emoji on it gets one too, as the atlas has only two colours for a sign.
export function sign(g,label,x,y,z,w,h,bg='#172537',fg='#ffffff',sprite=false,{own=false}={}){
  // sign-atlas.js asks for it in two colours of its own, to read its masks off them.
  const paint=(ctx,W,H,back=bg,ink=fg)=>{
    ctx.fillStyle=back;ctx.beginPath();ctx.roundRect(0,0,W,H,sprite?H/2:Math.max(1,6*W/768));ctx.fill();ctx.fillStyle=ink
    ctx.font='1000 '+H*.65+'px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(label,W/2,H*.52,W*.88)
  }
  let mesh
  if(offPage()){mesh=ghost(plate,{sign:[label,w,h,bg,fg,sprite,own]});mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh} // B1982: written on the page
  if(own||!sprite&&inColour(label)){
    const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
    paint(c.getContext('2d'),c.width,c.height)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    mesh=sprite?new T.Sprite(words(map)):new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true}))
    mesh.userData.own=true
  }else{
    const [W,H]=signPixels(w,h,sprite),key=[label,W,H,bg,fg,sprite?1:0].join('|')
    if(sprite){
      const s=spriteTexture(key,W,H,paint)
      mesh=new T.Sprite(words(s.tex));holdSprite(mesh,s)
    }else{
      const s=spot(key,W,H,paint,{back:bg,ink:fg})
      mesh=new T.Mesh(quadOf(s),materialOf(s));holdSpots(mesh,[s])
    }
  }
  mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh)
  if(sprite)speak(label,mesh) // B1517: a bubble over someone may be a voiced line
  return mesh
}
// B1704: a plate of w × h metres d in front of its middle and the same d behind it, facing away: one mesh, not two.
export function twoSided(w,h,d){
  const front=new T.PlaneGeometry(w,h).translate(0,0,d),geo=new T.BufferGeometry()
  const back=new T.PlaneGeometry(w,h).translate(0,0,d).rotateY(Math.PI)
  for(const name of ['position','normal','uv']){
    const a=front.attributes[name],b=back.attributes[name]
    geo.setAttribute(name,new T.Float32BufferAttribute([...a.array,...b.array],a.itemSize))
  }
  const own=[...front.index.array];geo.setIndex([...own,...own.map(i=>i+4)])
  return geo
}
export function tree(g,x,y,z,s=1){
  const root=group(g,x,y,z);root.scale.setScalar(s)
  cyl(root,0x69423a,0,1.71,0,.329,3.42,.329)
  for(let i=0;i<5;i++){
    const a=2.4*i,x=Math.sin(a),z=Math.cos(a)
    const b=cyl(root,0x724636,x*.43,2.88,z*.43,.166,1.86,.166)
    b.rotation.set(.56*z,0,-.56*x)
    orb(root,i%2?0x437a38:0x608f31,x*.981,3.81+.13*i,z*.981,2.47,2.37,2.48)
    orb(root,i%2?0x99be32:0x80ae29,x*.917,4.773+.18*i,z*.871,2.034,1.982,2.183)
  }
  orb(root,0xb4cd36,0,5.69,0,2.53,1.981,2.219)
}
export const colors=[yellow,0xff5469,0x13d09e,0x4988ff]
// Each ring gives height, width, depth and optional forward offset in metres.
// Cache the silhouettes. Animated joints keep their own transforms.
// B1507: side -1 or 1 gives only that half (x<0 or x>0), closed by a flat wall at x=0, from n points per ring.
// A negative n is a car's section: eight points make a box with cut corners; B1537: more make it round at the corners.
const shapes=new Map()
export function form(parent,color,rings,n=8,side=0){
  return part(parent,formShape(rings,n,side),color,0,0,0,1,1,1)
}
// The shape of a form(), made once; it keeps what it was made from (B1647: car-lite.js makes it again with fewer points).
export function formShape(rings,n=8,side=0){
  const car=n<0,round=n<-8,key=JSON.stringify([rings,n,side]),given=n;n=Math.abs(n)
  if(!shapes.has(key)){
    const vertices=[],faces=[]
    for(const [y,w,d,z=0] of rings){
      const base=vertices.length/3
      for(let i=0;i<n;i++){
        const a=side?(side<0?Math.PI:0)+i*Math.PI/(n-1):(i+.5)*Math.PI*2/n
        const corner=t=>round?Math.sign(t)*Math.abs(t)**.45:car?Math.sign(t)*(Math.abs(t)>.7?1:.87):t
        vertices.push(w*.5*corner(Math.sin(a)),y,z+d*.5*corner(Math.cos(a)))
        const j=base+i,k=base+(i+1)%n
        if(base)faces.push(j-n,k-n,j,k-n,k,j)
      }
    }
    const last=vertices.length/3-n
    for(let i=1;i<n-1;i++)faces.push(0,i+1,i,last,last+i,last+i+1)
    const geo=new T.BufferGeometry()
    geo.setIndex(faces);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.computeVertexNormals();geo.computeBoundingBox();geo.userData.form=[rings,given,side];shapes.set(key,geo)
  }
  return shapes.get(key)
}
// The normals of loose triangles, as computeVertexNormals() has them.
function flat(p){
  const out=new Float32Array(p.length)
  for(let k=0;k+8<p.length;k+=9){
    const bx=p[k+3],by=p[k+4],bz=p[k+5],cx=p[k+6]-bx,cy=p[k+7]-by,cz=p[k+8]-bz,ax=p[k]-bx,ay=p[k+1]-by,az=p[k+2]-bz
    const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax,l=Math.sqrt(x*x+y*y+z*z)||1
    out[k]=out[k+3]=out[k+6]=x/l;out[k+1]=out[k+4]=out[k+7]=y/l;out[k+2]=out[k+5]=out[k+8]=z/l
  }
  return out
}
// B2427: the panes of a car as one bent sheet: the corners that lie together of faces that turn less than `most` from one another share
// their normal, so that what a pane mirrors does not break at every facet. Between a windscreen and a side window the edge stays.
const bend=Math.cos(38*Math.PI/180)
export function smoothPanes(at,out,panes,most=bend){
  const spots=new Map()
  for(const [from,to] of panes)for(let i=from;i<to;i++){
    const k=i*3,key=Math.round(at[k]*500)+'|'+Math.round(at[k+1]*500)+'|'+Math.round(at[k+2]*500),l=spots.get(key);if(l)l.push(i);else spots.set(key,[i])
  }
  const was=out.slice()
  for(const l of spots.values())if(l.length>1)for(const i of l){
    const x=was[i*3],y=was[i*3+1],z=was[i*3+2];let u=0,v=0,w=0
    for(const j of l){
      const a=was[j*3],b=was[j*3+1],c=was[j*3+2];if(a*x+b*y+c*z<most)continue
      // By the corner's angle in its face, or a long thin triangle counts for as much as a broad one.
      const f=j-j%3,p=f+(j+1)%3,q=f+(j+2)%3
      const ax=at[p*3]-at[j*3],ay=at[p*3+1]-at[j*3+1],az=at[p*3+2]-at[j*3+2],bx=at[q*3]-at[j*3],by=at[q*3+1]-at[j*3+1],bz=at[q*3+2]-at[j*3+2]
      const s=Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by+az*bz)/(Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz)||1))))
      u+=a*s;v+=b*s;w+=c*s
    }
    const n=Math.hypot(u,v,w);if(n>1e-9){out[i*3]=u/n;out[i*3+1]=v/n;out[i*3+2]=w/n}
  }
  return out
}
// Merge rigid parts and reuse their geometry across the city.
// B1537: a part marked by car-shine.js lenses() keeps its kind in the red of its colour, which painted reads back.
export const models=new Map(),painted=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
// B1982: the same paint for what turns on a car (pieces.js): one paint on a skinned mesh and a plain one in the same picture makes
// WebGL look for the program again at each change (weld.js lidPaint).
const paintedToo=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
// A wreck's and a broken car's are this paint too but for the lamps and the glass (userData.sheet, vehicles-art.js), of which there is
// none on a wheel or a wiper: one program less to wait for as a car is hit.
export const turned=(material,lamps=false)=>material===painted||material.userData.sheet&&!lamps?paintedToo:material
const back=new T.Matrix4(),whole=new T.Matrix4()
// B1982: the numbers of a figure in the making are 1.4 MB for a car, used for some milliseconds: they are written into the same
// lists again, or the many cars and walkers of a drive fill the memory with them. Several figures may be in the making at once.
const spare=[]
const scratch=n=>{const i=spare.findIndex(l=>l.length>=n);return i<0?new Float64Array(Math.max(n,60000)):spare.splice(i,1)[0]}
export const bakedGeometry=parts=>finish(baking(parts))
// B1982: in steps (build-steps.js) for a figure that is not needed at once (person-art.js walkerSteps). The parts stay as they are meanwhile.
// B2423: the corners of one mesh moved into the figure's place and painted. By itself and with one kind of list each: as a loop among the
// other cases it stayed in the engine's slow kind of code, where every number is an object, some hundred kilobytes a picture on a drive.
function movedCorners(p,ix,count,e,k,coords,colors,r,g,b){
  const e0=e[0],e1=e[1],e2=e[2],e4=e[4],e5=e[5],e6=e[6],e8=e[8],e9=e[9],e10=e[10],e12=e[12],e13=e[13],e14=e[14]
  for(let i=0;i<count;i++,k+=3){
    const c=(ix?ix[i]:i)*3,x=p[c],y=p[c+1],z=p[c+2]
    coords[k]=e0*x+e4*y+e8*z+e12;coords[k+1]=e1*x+e5*y+e9*z+e13;coords[k+2]=e2*x+e6*y+e10*z+e14
    colors[k]=r;colors[k+1]=g;colors[k+2]=b
  }
}
export function* baking(parts){
  // B1837: counted first and written straight into arrays: a walker's ten thousand numbers went one by one through
  // vectors and growing lists, a good part of the frame it came in.
  const list=[],pieces=[],ends=[],held=[],v=new T.Vector3()
  const panes=[]
  let lamps=false,total=0
  for(const o of parts){
    o.updateMatrixWorld()
    const inv=o.matrixWorld.clone().invert()
    o.traverse(m=>{
      if(!m.isMesh)return
      const mat=inv.clone().multiply(m.matrixWorld),count=(m.geometry.index||m.geometry.attributes.position).count
      // B1381: a group with userData.part may move on its own close by (parts.js), so remember its vertices.
      const own=m.parent.userData.part
      if(own&&pieces.at(-1)?.group===m.parent)pieces.at(-1).count+=count
      else if(own)pieces.push({...own,group:m.parent,matrix:inv.clone().multiply(m.parent.matrixWorld),from:total,count})
      list.push({m,mat:mat.elements,from:total,count});total+=count
    })
    ends.push(total)
  }
  const n=total*3,coords=scratch(n),colors=scratch(n)
  // One part's corners, in a function of its own: in the steps themselves every number became an object.
  const lay=q=>{
    const {m,mat:e,from,count}=q,{index,attributes:{position}}=m.geometry,{r,g,b}=m.material.color,kind=m.userData.shine||0,{hold,moves,matrixOf}=m.userData
    const p=position.isInterleavedBufferAttribute||position.normalized||position.itemSize!==3?null:position.array,ix=index?.array
    // Nearly all: numbers straight from the lists.
    if(!hold&&p)movedCorners(p,ix,count,Float64Array.from(e),from*3,coords,colors,r+2*kind,g,b)
    else for(let i=0,k=from*3;i<count;i++,k+=3){
      const c=ix?ix[i]:i,x=p?p[c*3]:position.getX(c),y=p?p[c*3+1]:position.getY(c),z=p?p[c*3+2]:position.getZ(c)
      coords[k]=e[0]*x+e[4]*y+e[8]*z+e[12];coords[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];coords[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
      if(moves){ // B1962 (shoulders.js): the corner goes into the space of the limb it hangs on; in a figure baked whole, where that limb has it now
        const bone=hold(v.set(x,y,z).applyMatrix4(m.matrix),c,m.geometry),limb=parts.indexOf(bone)
        if(limb<0||parts.length===1)v.applyMatrix4(matrixOf(bone)).applyMatrix4(back.copy(m.matrixWorld).multiply(whole.fromArray(e).invert()).invert()).toArray(coords,k)
        else held.push([from+i,limb,v.x,v.y,v.z])
      }else if(hold)held.push([from+i,parts.indexOf(hold(v.fromArray(coords,k)))]) // B1823, as in weld.js
      colors[k]=r+2*kind;colors[k+1]=g;colors[k+2]=b
    }
    // B2410: what each lamp is: a car's glass knows it (sport-model.js), another's goes by its size and shape.
    const glass=m.userData.lens??(kind===HEAD||kind===TAIL?glassOf(null,kind===HEAD?'head':'tail'):null)
    if(glass){lensCorners(coords,colors,from,from+count,glass,kind?0:2*SIGNAL);lamps=true}
    if(kind===GLASS&&m.userData.cab)for(let i=from;i<from+count;i++){colors[i*3+1]+=2*m.userData.cab[0];colors[i*3+2]+=2*m.userData.cab[1]} // B2006
    else if(kind===GLASS)panes.push([from,from+count])
  }
  for(let i=0;i<list.length;i++){if(late())yield;lay(list[i])}
  if(parts.length<2)cabinCorners(coords,colors,panes) // B1245
  if(late())yield
  const geo=new T.BufferGeometry(),at=new Float32Array(coords.subarray(0,n));if(late())yield
  const tints=new Float32Array(colors.subarray(0,n))
  spare.push(coords,colors);if(spare.length>6)spare.splice(0,2)
  if(late())yield
  geo.setAttribute('position',new T.BufferAttribute(at,3))
  const out=flat(at);if(late())yield
  if(panes.length&&parts.length<2){smoothPanes(at,out,panes);if(late())yield}
  geo.setAttribute('color',new T.BufferAttribute(tints,3));geo.setAttribute('normal',new T.BufferAttribute(out,3))
  if(lamps)geo.userData.lamps=true
  if(pieces.length)geo.userData.pieces=pieces.map(({group,...piece})=>piece)
  if(parts.length>1){
    if(late())yield
    // Each vertex belongs to just one rigid limb, in that limb's local space.
    const index=new Uint8Array(4*ends.at(-1)),weight=new Uint8Array(index.length)
    let k=0
    ends.forEach((end,i)=>{for(;k<end;k++){index[4*k]=i;weight[4*k]=1}})
    for(const [k,i,x,y,z] of held){index[4*k]=i;if(x!==undefined){at[3*k]=x;at[3*k+1]=y;at[3*k+2]=z}}
    geo.setAttribute('skinIndex',new T.BufferAttribute(index,4))
    geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  }
  return geo
}
export function bake(o,key){
  const geo=wear(key,()=>bakedGeometry([o]))
  o.clear()
  const mesh=new T.Mesh(geo,painted);mesh.userData.model=geo
  if(mesh.geometry.userData.lamps)mesh.onBeforeRender=lampRow // B1772
  mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);return o
}
// B1837: a street walker's shape is a third of a megabyte and there are thousands of looks, so a long drive kept hundreds
// of megabytes of people nobody wears any more. Each shape counts its wearers; of those without one the last `idleShapes` stay,
// for a walker who comes back, and the older ones go. dispose() gives a wearer back.
// B1982: the same for whatever bake() makes: a car's body is 0.7 MB for each of its paints, and all that had ever driven by
// were kept, in the page and again on the graphics card. The idle ones take `idleBytes` of the page at most, and nothing on
// the card: one that is worn again is only sent there anew. A shape whose wearer was dropped without dispose() stays, as before.
export const idleShapes=60,idleBytes=24*1048576,unworn=new Map()
let idle=0
const shapeBytes=geo=>{
  let n=geo.index?.array.byteLength||0
  for(const a of Object.values(geo.attributes))n+=a.array?.byteLength||0
  return n+(geo.userData.lite?shapeBytes(geo.userData.lite):0)
}
const offCard=geo=>{geo.dispose();geo.userData.lite?.dispose()}
const rest=(key,geo)=>{unworn.set(key,geo);idle+=geo.userData.bytes=shapeBytes(geo)}
const rise=(key,geo)=>{if(unworn.delete(key))idle-=geo.userData.bytes}
export function wear(key,make){
  let geo=models.get(key)
  if(!geo){geo=make();models.set(key,geo)}
  geo.userData.key=key;geo.userData.wearers=(geo.userData.wearers||0)+1;rise(key,geo)
  return geo
}
// The same for a shape made in steps: job() is asked for them only when nobody has it yet.
export function* wearing(key,job){
  if(!models.has(key)){const geo=yield* job();if(models.has(key))geo.dispose();else models.set(key,geo)}
  return wear(key)
}
export function takeOff(geo){
  const {key}=geo.userData
  if(key===undefined||models.get(key)!==geo||--geo.userData.wearers>0)return
  geo.userData.wearers=0;rise(key,geo);rest(key,geo);offCard(geo)
  while(unworn.size>idleShapes||idle>idleBytes&&unworn.size>1){const [old,g]=unworn.entries().next().value;rise(old,g);models.delete(old)}
}
// B2127: those of the idle ones that will not be worn soon.
export function forgetIdle(which){for(const [key,geo] of unworn)if(which(geo)){rise(key,geo);models.delete(key)}}
// Live targets for shot rays. A model can be nested under the group being disposed.
export const shells=new Set(),heldGuns=new Set()
