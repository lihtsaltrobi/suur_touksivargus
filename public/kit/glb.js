// The game's model files (models/*.glb, made in Blender by tools/blender) read into things of the scene (B2299).
// Only what our own files hold: meshes of triangles with an index, places, turns and sizes of nodes, plain colours. Anything else throws, so that a new kind of file is noticed when it is made.
import {BufferAttribute,BufferGeometry,InterleavedBuffer,InterleavedBufferAttribute} from './geometry.js'
import {Box3,Sphere,Vector3} from './math.js'
import {MeshStandardMaterial} from './materials.js'
import {Group,Mesh,Object3D} from './scene.js'
import {DoubleSide,FrontSide} from './constants.js'

const arrays={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},
  known={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'},packed='KHR_mesh_quantization',whole={5120:127,5121:255,5122:32767,5123:65535}
const no=what=>{throw Error('a model file with '+what+' (kit/glb.js)')}

// data: the file's ArrayBuffer. → the scene, a Group; its matrixWorlds are not worked out yet.
export function readGlb(data){
  const view=new DataView(data)
  if(data.byteLength<20||view.getUint32(0,true)!==0x46546c67)no('no glb in it')
  const length=view.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length))),body=28+length
  for(const e of json.extensionsRequired||[])if(e!==packed)no('the extension '+e)
  for(const k of ['skins','animations','images','cameras'])if(json[k]?.length)no(k)

  // Each list gets memory of its own, so the file itself can go.
  const listOf=n=>{
    const a=json.accessors[n],b=json.bufferViews[a.bufferView],Kind=arrays[a.componentType],size=sizes[a.type]
    if(a.sparse||!b||!Kind||!size)no('a list of an unknown kind')
    const start=body+(b.byteOffset||0),at=a.byteOffset||0,each=Kind.BYTES_PER_ELEMENT,step=b.byteStride,sign=a.normalized===true
    if(!step||step===each*size)return new BufferAttribute(new Kind(data.slice(start+at,start+at+a.count*size*each)),size,sign)
    const first=Math.floor(at/step)*step,full=new Uint8Array(a.count*step)
    full.set(new Uint8Array(data,start+first,Math.min(full.length,b.byteLength-first)))
    return new InterleavedBufferAttribute(new InterleavedBuffer(new Kind(full.buffer),step/each),size,at%step/each,sign)
  }
  const shapeOf=p=>{
    if(p.targets||p.extensions||p.indices===undefined||p.mode!==undefined&&p.mode!==4)no('something else than triangles with an index')
    const g=new BufferGeometry()
    for(const k in p.attributes)g.setAttribute(known[k]||k.toLowerCase(),listOf(p.attributes[k]))
    g.setIndex(listOf(p.indices))
    const {min,max,normalized,componentType}=json.accessors[p.attributes.POSITION],by=normalized?1/whole[componentType]:1
    g.boundingBox=new Box3(new Vector3(...min),new Vector3(...max))
    if(normalized){g.boundingBox.min.multiplyScalar(by);g.boundingBox.max.multiplyScalar(by)}
    g.boundingSphere=new Sphere(g.boundingBox.getCenter(new Vector3()),g.boundingBox.min.distanceTo(g.boundingBox.max)/2)
    return g
  }
  // A shape without normals is lit face by face; one with colours of its own shows them.
  const looks=new Map()
  const lookOf=(n,g)=>{
    const flat=!g.attributes.normal,tinted=!!g.attributes.color,key=n+(flat?'f':'')+(tinted?'t':'')
    if(looks.has(key))return looks.get(key)
    const def=json.materials?.[n]||{},p=def.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1]
    if(def.alphaMode&&def.alphaMode!=='OPAQUE'||p.baseColorTexture||p.metallicRoughnessTexture||def.normalTexture||def.emissiveFactor)no('a surface that is more than a colour')
    const m=new MeshStandardMaterial({metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,side:def.doubleSided?DoubleSide:FrontSide,flatShading:flat,vertexColors:tinted,opacity:c[3]})
    m.name=def.name||''
    m.color.setRGB(c[0],c[1],c[2])
    looks.set(key,m)
    return m
  }

  // Names stay the only ones of their kind: a second 'wheel' is 'wheel_1'. Dots, slashes and brackets go, spaces are underscores (Blender's '.001' too).
  const used=new Map()
  const named=text=>{
    const name=text.replace(/\s/g,'_').replace(/[[\].:/]/g,''),n=used.get(name)
    if(n===undefined){used.set(name,0);return name}
    used.set(name,n+1)
    return name+'_'+(n+1)
  }
  const meshes=new Map()
  const meshOf=n=>{
    if(meshes.has(n))return meshes.get(n).clone()
    const {primitives,extras}=json.meshes[n]
    if(primitives.length!==1)no('a mesh of several surfaces')
    const g=shapeOf(primitives[0]),mesh=new Mesh(g,lookOf(primitives[0].material,g))
    if(extras)Object.assign(mesh.userData,extras)
    meshes.set(n,mesh)
    return mesh
  }
  const nodeOf=n=>{
    const d=json.nodes[n],name=d.name?named(d.name):'',o=d.mesh===undefined?new Object3D():meshOf(d.mesh)
    if(d.matrix)no('a node\'s place as a matrix')
    if(name)o.name=name
    if(d.name)o.userData.name=d.name
    if(d.extras)Object.assign(o.userData,d.extras)
    if(d.translation)o.position.fromArray(d.translation)
    if(d.rotation)o.quaternion.fromArray(d.rotation)
    if(d.scale)o.scale.fromArray(d.scale)
    for(const c of d.children||[])o.add(nodeOf(c))
    return o
  }
  const scene=new Group(),def=json.scenes[json.scene||0]
  if(def.name)scene.name=named(def.name)
  if(def.extras)Object.assign(scene.userData,def.extras)
  for(const n of def.nodes||[])scene.add(nodeOf(n))
  return scene
}
