// B1475: the far street walkers in one draw. Past some 40 m (throng-rules.js far) a walker's limbs are too small to
// see move, so unseen.js leaves its own mesh out of the picture and puts a plain standing figure in its place here:
// legs in its trousers' colour, body and arms in its top's, face and hands in its skin's and a cap of its hair's
// (person-art.js palette). One instanced mesh for all of them, its shadow one more draw.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {fadeByInstance,fadeAttribute,fadeDepth} from './fade-art.js'
import {shades} from './shadow-rules.js'

// The figure in the walker's own frame (person-art.js: hips at .91, shoulders at 1.455, facing -z), as boxes:
// [part, x, y, z, width, height, depth, foot, top]; part 0 hair, 1 skin, 2 top, 3 bottom. foot and top: how wide its
// lower and its upper end are of that, and last how far the lower end stands out to the side and ahead. Cut to the
// people made in Blender (B1823): a narrow waist, sloping shoulders, a head round with hair, the feet in a step.
const boxes=[
  [3,-.1,.47,0,.21,.9,.22,.62,1,-.01,-.13],[3,.1,.47,0,.21,.9,.22,.62,1,.01,.13],
  [2,0,1.2,0,.42,.62,.27,.86,.8,0,0],[2,-.235,1.19,0,.14,.52,.16,.7,1,-.07,.07],[2,.235,1.19,0,.14,.52,.16,.7,1,.07,-.07],
  [1,-.31,.88,.075,.085,.13,.1,.8,1,0,0],[1,.31,.88,-.075,.085,.13,.1,.8,1,0,0],[1,0,1.65,-.035,.21,.3,.2,.62,1.1,0,0],
  [0,0,1.765,.02,.31,.22,.3,.94,.66,0,.03]
]
// list: another figure of the same parts, sitting or with its arms up (B1928).
export function figureGeometry(list=boxes){
  const coords=[],parts=[]
  for(const [part,x,y,z,w,h,d,foot,top,out,ahead] of list){
    const g=new T.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position
    for(let i=0;i<p.count;i++){const up=p.getY(i)>0,k=up?top:foot;p.setXYZ(i,x+p.getX(i)*k+(up?0:out),y+p.getY(i),z+p.getZ(i)*k+(up?0:ahead))}
    for(let i=0;i<p.count;i++){coords.push(p.getX(i),p.getY(i),p.getZ(i));parts.push(part,0,0)}
    g.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  // The part rides in the colour's red channel; the shader picks the instance's colour for it.
  geo.setAttribute('color',new T.Float32BufferAttribute(parts,3))
  geo.computeVertexNormals()
  return geo
}
const slots=['hairColor','skinColor','topColor','lowColor']
export function standIns(max=640,list=boxes){
  const geo=figureGeometry(list),colors=slots.map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,a);return a
  })
  const look=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85})
  look.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 hairColor;\nattribute vec3 skinColor;\nattribute vec3 topColor;\nattribute vec3 lowColor;')
      .replace('#include <color_vertex>','vColor=color.r<.5?hairColor:color.r<1.5?skinColor:color.r<2.5?topColor:lowColor;')
  }
  look.customProgramCacheKey=()=>'b1475'
  // B1647: over the cross-fade band a figure has its share of the walker's pixels (fade-art.js), its shadow too.
  fadeByInstance(look)
  const mesh=new T.InstancedMesh(geo,look,max),fade=fadeAttribute(mesh,max)
  mesh.customDepthMaterial=fadeDepth()
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name='far walkers'
  const c=new T.Color()
  let box=null,mid=null
  return {mesh,max,
    // B1674: given the near shadow map's box round `at` (nearBox), it casts only when somebody in it can shade what the map holds.
    casts(lit,at){box=lit;mid=at;mesh.castShadow=!box||mesh.count>0},
    clear(){mesh.count=0;mesh.visible=false;if(box)mesh.castShadow=false},
    // Places the walker's figure (an actor whose world matrix is its own: its parent stands at the origin) with the
    // share v of its pixels (fade-art.js). False when full, so the caller draws the walker itself.
    add(actor,v=0){
      const palette=actor.userData.palette,i=mesh.count
      if(!palette||i>=max)return false
      actor.updateMatrix()
      mesh.setMatrixAt(i,actor.matrix)
      if(box&&!mesh.castShadow){const e=actor.matrix.elements;mesh.castShadow=shades(box,e[12]-mid.x,e[13]-mid.y,e[14]-mid.z,2.2,1.2,4,true)}
      for(let k=0;k<4;k++){c.setHex(palette[k]);colors[k].setXYZ(i,c.r,c.g,c.b)}
      fade.setX(i,v)
      mesh.count=i+1;mesh.visible=true
      sendUsed(i+1,mesh.instanceMatrix,fade,...colors)
      return true
    }}
}
