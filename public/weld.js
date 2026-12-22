// B1385: a player's figure is built of about sixty small pieces, each with its dark outline. Drawn one by one
// they cost the graphics card 160 orders a frame for every player in sight. weld() joins the pieces of each limb
// that never move against each other into one mesh and their outlines into a second. The look stays the same.
import * as T from './vendor/three.module.min.js'
import {still} from './still.js'
import {shine} from './car-shine.js'

// Coloured by the corners, otherwise the same paint as the single pieces (art.js part()).
export const paint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92})
// B1716: the people's: the same with the walkers' own light at night (car-shine-rules.js FIGURE), in the walkers' program.
export const skinPaint=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92}))
const edge=.012,kept=new Map(),most=400
// The outline is the piece grown by 12 mm to every side, about its own middle.
function grown(m){
  const bounds=m.geometry.boundingBox,centre=new T.Vector3(),size=new T.Vector3(1,1,1)
  if(bounds){bounds.getSize(size);bounds.getCenter(centre)}
  const delta=new T.Vector3(edge,edge,edge).divide(size).divide(m.scale)
  return new T.Matrix4().compose(centre.multiply(delta).negate(),new T.Quaternion(),delta.addScalar(1))
}
// list: {m, matrix} with the piece's place inside the limb.
export function join(list,coloured=true){
  const corners=list.reduce((n,{m})=>n+m.geometry.attributes.position.count,0)
  const at=new Float32Array(corners*3),way=new Float32Array(corners*3),tint=coloured&&new Float32Array(corners*3),index=[]
  const v=new T.Vector3(),turn=new T.Matrix3();let n=0
  for(const {m,matrix} of list){
    const {position,normal}=m.geometry.attributes,own=m.geometry.index,c=m.material.color;turn.getNormalMatrix(matrix)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(at,(n+i)*3)
      v.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().toArray(way,(n+i)*3)
      if(tint)c.toArray(tint,(n+i)*3)
    }
    for(let i=0,k=own?own.count:position.count;i<k;i++)index.push(n+(own?own.getX(i):i))
    n+=position.count
  }
  const geo=new T.BufferGeometry();geo.setIndex(index)
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(way,3))
  if(tint)geo.setAttribute('color',new T.BufferAttribute(tint,3))
  geo.computeBoundingSphere();return geo
}
// limb: a group that turns as a whole. loose: the groups and pieces in it that move on their own.
function pieces(limb,loose){
  const list=[]
  const walk=(o,matrix)=>{
    for(const q of o.children){
      if(loose.has(q))continue
      q.updateMatrix();const own=matrix.clone().multiply(q.matrix)
      if(q.isMesh)list.push({m:q,matrix:own})
      walk(q,own)
    }
  }
  walk(limb,new T.Matrix4());return list
}
// name: the same for figures that look the same, so they share their meshes. Without an outline only the skin.
export function weld(name,limbs,loose,outline){
  let made=kept.get(name)
  if(!made){
    made=limbs.map(limb=>{
      const list=pieces(limb,loose),rim=outline?list.filter(({m})=>m.scale.y>.12):[]
      return {skin:list.length&&join(list),rim:rim.length&&join(rim.map(({m,matrix})=>({m,matrix:matrix.clone().multiply(grown(m))})),false)}
    })
    kept.set(name,made)
    // Looks nobody has worn for long make room. A figure that still wears one simply keeps its meshes.
    if(kept.size>most)kept.delete(kept.keys().next().value)
  }else{kept.delete(name);kept.set(name,made)}
  limbs.forEach((limb,i)=>{
    limb.remove(...limb.children.filter(q=>!loose.has(q)))
    const {skin,rim}=made[i]
    // B1710: they sit still on their limb, so the frame's walk does not compose their matrices (still.js).
    if(skin){const m=still(new T.Mesh(skin,skinPaint));m.castShadow=m.receiveShadow=true;limb.add(m)}
    if(rim){const m=still(new T.Mesh(rim,outline));m.name='outline';limb.add(m)}
  })
}
