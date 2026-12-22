// B1543: the far traffic cars in a few draws (far-cars-rules.js). B1647: each type has one instanced mesh of its own
// thinned-out model (car-lite.js), in the parked cars' material (parked-cars.js look): its paint in the car's colour,
// glass and lamps as in its own model, the lamps glowing by the shared car-shine.js levels, so a far car's headlamps
// light up at dusk with the near ones. Over the cross-fade band each instance carries its share of the pixels
// (fade-art.js), and so does its shadow.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {look} from './parked-cars.js'
import {whenIn} from './sport-model.js'
import {liteShape} from './car-lite.js'
import {types,standIn} from './far-cars-rules.js'
import {hailed} from './bolt-rules.js'
import {vanPaint} from './van-rules.js'
import './patrol.js' // B1820: its car and van, and the MUPO's, likewise
import './mupo.js'
import './hatch-art.js' // its hand-built bodies, for when the Blender file cannot be had
import {limitPaint,defaultPaint} from './vehicles-art.js'
import {fadeAttribute,fadeDepth} from './fade-art.js'
import {lampsNow} from './car-shine.js'
import {withLamps} from './car-shine-rules.js'

export const farCars={count:0}
export function standIns(max=128){
  const group=new T.Group();group.name='far cars'
  const meshes=new Map()
  // B1884: the mesh of a body whose file is still on its way comes with it; till then the car draws itself (add: false).
  for(const type of [...types,...hailed,'PatrolVan','Patrol','Mupo','TruckTeal'])whenIn(type,()=>{
    const mesh=new T.InstancedMesh(liteShape(type).clone(),look,max)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
    mesh.userData.fade=fadeAttribute(mesh,max)
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.name='far cars'
    mesh.customDepthMaterial=fadeDepth()
    group.add(mesh);meshes.set(type,mesh)
  })
  const m=new T.Matrix4(),c=new T.Color()
  let cast=true
  return {mesh:group,meshes,max,
    // B1837: whether they cast into the near shadow map (shadow-rules.js farCarsCast).
    casts(on){if(on!==cast){cast=on;for(const mesh of meshes.values())mesh.castShadow=on}},
    clear(){for(const mesh of meshes.values()){mesh.count=0;mesh.visible=false}farCars.count=0},
    // Places a car's stand-in at its actor with the share v of its pixels (fade-art.js: 0 all of them, < 0 coming in);
    // false when full, so the caller draws the car itself.
    add(car,v=0){
      const a=car.actor,mesh=meshes.get(standIn(car)),i=mesh?.count
      if(!mesh||i>=max)return false
      a.updateMatrix()
      m.multiplyMatrices(a.parent?a.parent.matrixWorld:m.identity(),a.matrix)
      mesh.setMatrixAt(i,m)
      mesh.setColorAt(i,c.setHex(car.type==='Van'?vanPaint(limitPaint('Van',car.color??defaultPaint)):limitPaint(car.type,car.color??defaultPaint)))
      mesh.userData.fade.setX(i,withLamps(v,lampsNow(a))) // B1772
      mesh.count=i+1;mesh.visible=true;farCars.count++
      sendUsed(i+1,mesh.instanceMatrix,mesh.instanceColor,mesh.userData.fade)
      return true
    }}
}
