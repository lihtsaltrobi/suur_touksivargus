// B1543: the far traffic cars in one draw (far-cars-rules.js). One instanced mesh of a plain car, each instance scaled
// to its car's hull and painted in its colour; glass, tyres and lamps keep their own colours and the lamps glow by the
// shared car-shine.js levels, so a far car's headlamps light up at dusk with the near ones. Its shadow is one draw more.
import {T} from './art.js'
import {shine} from './car-shine.js'
import {parts,size} from './far-cars-rules.js'

export const farCars={count:0}
export function carGeometry(){
  const coords=[],colors=[],c=new T.Color()
  for(const [kind,hex,x,y,z,w,h,d] of parts){
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed(),p=g.attributes.position
    c.setHex(hex)
    for(let i=0;i<p.count;i++){coords.push(p.getX(i),p.getY(i),p.getZ(i));colors.push(c.r+2*kind,c.g,c.b)}
    g.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}
// The kind rides in the red of the colour as in a baked car (prims-art.js bakedGeometry); the paint takes the instance's.
const decode='vShine=floor(color.r*.5);vColor=color;vColor.r-=2.*vShine;if(abs(vShine-4.)<.5)vColor=instanceColor;'
export function standIns(max=256){
  const look=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),decode,'b1543-far-cars')
  const mesh=new T.InstancedMesh(carGeometry(),look,max)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name='far cars'
  const m=new T.Matrix4(),s=new T.Vector3(),c=new T.Color()
  return {mesh,max,
    clear(){mesh.count=0;mesh.visible=false;farCars.count=0},
    // Places a car's stand-in at its actor; false when full, so the caller draws the car itself.
    add(car){
      const a=car.actor,i=mesh.count
      if(i>=max)return false
      a.updateMatrix()
      m.multiplyMatrices(a.parent?a.parent.matrixWorld:m.identity(),a.matrix)
      m.scale(s.fromArray(size(car.type)))
      mesh.setMatrixAt(i,m)
      mesh.setColorAt(i,c.setHex(car.color??0x3458ee))
      mesh.count=farCars.count=i+1;mesh.visible=true
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
      return true
    }}
}
