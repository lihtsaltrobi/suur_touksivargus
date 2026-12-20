// B988: the shapes every model is built from, and the caches they share (one material per colour, one geometry per
// silhouette or baked model). person-art.js and vehicles-art.js build on these; art.js re-exports all three.
import * as T from './vendor/three.module.min.js'
import {releaseMaterial} from './material-release.js'
import {speak} from './voice-rules.js'
import {shine} from './car-shine.js'
import {gain,roomLight,ROOM} from './lit-rules.js'
import {grimy} from './grime.js'
import {varied} from './material-variety.js'
import {seedOf} from './material-variety-rules.js'
import {THINGS} from './grime-rules.js'
import {worn} from './wear.js'
export {T}
export const ink=0x202838, yellow=0xffbc18, mint=0x0ae08b, white=0xfff9e9
const boxGeo=new T.BoxGeometry(),ballGeo=new T.DodecahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.5,1,8)
const mats=new Map()
function part(g,geo,c,x,y,z,w,h,d){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.92}))
  const o=new T.Mesh(geo,mats.get(c))
  o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=o.receiveShadow=true
  g.add(o);return o
}
export const box=(g,c,...args)=>part(g,boxGeo,c,...args)
export const orb=(g,c,...args)=>part(g,ballGeo,c,...args)
export const cyl=(g,c,...args)=>part(g,tube,c,...args)
export const spire=(g,c,...args)=>part(g,cone,c,...args)
// B1542: a box that glows after dark (lit-rules.js kinds). Drawn alone it is a plain box; batch() gathers the lit
// boxes of a cell into one instanced mesh, puts the kind in the red of the instance colour, and its material glows
// by litLevel, which night.js sets every frame.
const litGeo=new T.BoxGeometry(),tint=new T.Color()
export const litLevel={value:0}
const f=v=>v.toFixed(3)
const litMat=new T.MeshStandardMaterial({flatShading:true,roughness:.92})
litMat.onBeforeCompile=s=>{
  s.uniforms.litLevel=litLevel
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float litLevel;')
    .replace('#include <color_fragment>',`float litKind=floor(vColor.r*.5),litRoom=1.-step(.5,abs(litKind-${ROOM}.));
vec3 litOwn=vec3(vColor.r-2.*litKind,vColor.gb);diffuseColor.rgb*=litOwn;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,litRoom);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float litGain=litKind<.5?${f(gain[0])}:litKind<1.5?${f(gain[1])}:${f(gain[2])};
totalEmissiveRadiance+=litLevel*litGain*mix(litOwn,vec3(${roomLight.map(f).join(',')}),litRoom);`)
}
litMat.customProgramCacheKey=()=>'b1542'
export function lit(g,c,kind,...args){
  const o=part(g,litGeo,c,...args);o.userData.lit=kind;return o
}
export function group(g,x=0,y=0,z=0,a=0){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=a;g.add(o);return o
}
// B1385: with a cell (metres) every square of that size gets meshes of its own, so that the squares behind the camera
// or beyond the fog are not sent to the graphics card at all (unseen.js).
// B1243: with ground(x,z) (the tile's terrain) each part carries the ground under it, so the foot of a post, a shelter
// or a kiosk gets the grime band (grime.js); a part up in the air is too high for it.
const grimed=varied(grimy(new T.MeshStandardMaterial({flatShading:true})),'thing') // B1238: each thing its own tone, wear and gloss
worn(grimed,'thing') // B1235: edges of boxes worn lighter, of posts and rails darker steel
// B1235: which shape a batched part is, for its worn edges (wear-rules.js edgeDistance): 1 a box, 2 a post.
const wearShapes=new Map([[boxGeo,1],[tube,2]])
export function batch(g,cell=0,ground=null){
  g.updateWorldMatrix(true,true)
  // B1350: the 300 m city tiles are centred on multiples of 300. Centre
  // the 100 m cells too, so both tile edges are cuts instead of half cells.
  const half=cell/2
  const inv=g.matrixWorld.clone().invert(),bins=new Map()
  g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||![boxGeo,ballGeo,tube,cone,litGeo].includes(o.geometry))return
    const {12:x,14:z}=o.matrixWorld.elements,key=cell?o.geometry.id+','+Math.floor((x+half)/cell)+','+Math.floor((z+half)/cell):o.geometry.id
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  })
  for(const list of bins.values()){
    const geo=list[0].geometry
    if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
    // B1385: a shape of its own. Two of these on one shape make the graphics card set up all their data again
    // for each other, every frame.
    const dirty=ground&&geo!==litGeo,mesh=new T.InstancedMesh(geo.clone(),geo===litGeo?litMat:dirty?grimed:mats.get(0xffffff),list.length);mesh.userData.tileGeometry=true
    mesh.castShadow=mesh.receiveShadow=true
    const foot=dirty&&new Float32Array(list.length*2),seeds=dirty&&new Float32Array(list.length)
    list.forEach((o,i)=>{
      // The world height of the ground under the part's middle: the shader compares world heights.
      if(foot){const {12:x,14:z}=o.matrixWorld.elements;foot[2*i]=ground(x,z);foot[2*i+1]=THINGS}
      // B1238: the seed of the whole thing the part belongs to (the group under g), so a bench's slats share a tone.
      if(seeds){let r=o;while(r.parent&&r.parent!==g)r=r.parent;const {12:x,14:z}=r.matrixWorld.elements;seeds[i]=seedOf(x,z)}
      mesh.setMatrixAt(i,o.matrixWorld.premultiply(inv));mesh.setColorAt(i,geo===litGeo?tint.copy(o.material.color).setRGB(tint.r+2*(o.userData.lit||0),tint.g,tint.b):o.material.color)
      o.userData.thing?.parts.push({mesh,i}) // B1384: to find a lamp post again when a car hits it
      o.removeFromParent()
    })
    if(foot)mesh.geometry.setAttribute('grime',new T.InstancedBufferAttribute(foot,2))
    if(seeds)mesh.geometry.setAttribute('variety',new T.InstancedBufferAttribute(seeds,1))
    if(dirty&&wearShapes.has(geo))mesh.geometry.setAttribute('wearShape',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(wearShapes.get(geo)),1))
    g.add(mesh)
  }
}
export function dispose(g){
  g.removeFromParent()
  g.traverse(o=>{
    // B1360: release shot targets with their tile or actor, even if nobody fires.
    if(o.userData.shell)shells.delete(o)
    if(o.userData.held)heldGuns.delete(o)
    if(o.isInstancedMesh)o.dispose()
    if(o.isSkinnedMesh&&o.userData.walker)o.skeleton.dispose()
    if(o.userData.tileGeometry)o.geometry.dispose()
    if(o.userData.own){
      if(!o.userData.sharedMap)o.material.map?.dispose()
      releaseMaterial(o.material)
      if(!o.isSprite)o.geometry.dispose()
    }
  })
}
export function sign(g,label,x,y,z,w,h,bg='#172537',fg='#ffffff',sprite=false){
  const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,c.width,c.height,sprite?c.height/2:6);ctx.fill()
  ctx.fillStyle=fg;ctx.font='1000 '+c.height*.65+'px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(label,c.width/2,c.height*.52,c.width*.88)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=sprite?new T.Sprite(new T.SpriteMaterial({map})):new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true}))
  mesh.userData.own=true;mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh)
  if(sprite)speak(label,mesh) // B1517: a bubble over someone may be a voiced line
  return mesh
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
// Merge rigid parts and reuse their geometry across the city.
// B1537: a part marked by car-shine.js lenses() keeps its kind in the red of its colour, which painted reads back.
export const models=new Map(),painted=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
export function bakedGeometry(parts){
  const coords=[],colors=[],v=new T.Vector3(),pieces=[],ends=[]
  for(const o of parts){
    o.updateMatrixWorld()
    const inv=o.matrixWorld.clone().invert()
    o.traverse(m=>{
      if(!m.isMesh)return
      const {index,attributes:{position}}=m.geometry,mat=inv.clone().multiply(m.matrixWorld)
      // B1381: a group with userData.part may move on its own close by (parts.js), so remember its vertices.
      const held=m.parent.userData.part,count=(index||position).count,kind=m.userData.shine||0
      if(held&&pieces.at(-1)?.group===m.parent)pieces.at(-1).count+=count
      else if(held)pieces.push({...held,group:m.parent,matrix:inv.clone().multiply(m.parent.matrixWorld),from:coords.length/3,count})
      for(let i=0;i<(index||position).count;i++){
        v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mat)
        coords.push(v.x,v.y,v.z);m.material.color.toArray(colors,colors.length)
        if(kind)colors[colors.length-3]+=2*kind
      }
    })
    ends.push(coords.length/3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  if(pieces.length)geo.userData.pieces=pieces.map(({group,...piece})=>piece)
  if(parts.length>1){
    // Each vertex belongs to just one rigid limb, in that limb's local space.
    const index=new Uint8Array(4*ends.at(-1)),weight=new Uint8Array(index.length)
    let k=0
    ends.forEach((end,i)=>{for(;k<end;k++){index[4*k]=i;weight[4*k]=1}})
    geo.setAttribute('skinIndex',new T.BufferAttribute(index,4))
    geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  }
  return geo
}
export function bake(o,key){
  if(!models.has(key))models.set(key,bakedGeometry([o]))
  o.clear()
  const mesh=new T.Mesh(models.get(key),painted)
  mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);return o
}
// Live targets for shot rays. A model can be nested under the group being disposed.
export const shells=new Set(),heldGuns=new Set()
