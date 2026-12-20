// B1475: the far street walkers in one draw. Past some 40 m (throng-rules.js far) a walker's limbs are too small to
// see move, so unseen.js leaves its own mesh out of the picture and puts a plain standing figure in its place here:
// legs in its trousers' colour, body and arms in its top's, face and hands in its skin's and a cap of its hair's
// (person-art.js palette). One instanced mesh for all of them, its shadow one more draw.
import {T} from './art.js'
import {fadeByInstance,fadeAttribute,fadeDepth} from './fade-art.js'

// The figure in the walker's own frame (person-art.js: hips at .91, shoulders at 1.455, facing -z), as boxes:
// [part, x, y, z, width, height, depth]; part 0 hair, 1 skin, 2 top, 3 bottom.
const boxes=[
  [3,-.116,.47,0,.2,.9,.22],[3,.116,.47,0,.2,.9,.22],
  [2,0,1.2,0,.5,.66,.28],[2,-.31,1.2,0,.13,.52,.15],[2,.31,1.2,0,.13,.52,.15],
  [1,-.31,.88,0,.11,.13,.12],[1,.31,.88,0,.11,.13,.12],[1,0,1.69,-.01,.26,.3,.27],
  [0,0,1.86,.01,.29,.1,.3]
]
export function figureGeometry(){
  const coords=[],parts=[]
  for(const [part,x,y,z,w,h,d] of boxes){
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed(),p=g.attributes.position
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
export function standIns(max=640){
  const geo=figureGeometry(),colors=slots.map(name=>{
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
  return {mesh,max,
    clear(){mesh.count=0;mesh.visible=false},
    // Places the walker's figure (an actor whose world matrix is its own: its parent stands at the origin) with the
    // share v of its pixels (fade-art.js). False when full, so the caller draws the walker itself.
    add(actor,v=0){
      const palette=actor.userData.palette,i=mesh.count
      if(!palette||i>=max)return false
      actor.updateMatrix()
      mesh.setMatrixAt(i,actor.matrix)
      for(let k=0;k<4;k++){c.setHex(palette[k]);colors[k].setXYZ(i,c.r,c.g,c.b)}
      fade.setX(i,v);fade.needsUpdate=true
      mesh.count=i+1;mesh.visible=true
      mesh.instanceMatrix.needsUpdate=true
      for(const a of colors)a.needsUpdate=true
      return true
    }}
}
