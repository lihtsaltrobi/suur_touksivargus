// B1543: the far traffic cars in a few draws (far-cars-rules.js). B1647: each type has one instanced mesh of its own
// thinned-out model (car-lite.js), in the parked cars' material (parked-cars.js look): its paint in the car's colour,
// glass and lamps as in its own model, the lamps glowing by the shared car-shine.js levels, so a far car's headlamps
// light up at dusk with the near ones. Over the cross-fade band each instance carries its share of the pixels
// (fade-art.js), and so does its shadow.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {look} from './parked-cars.js'
import {whenIn} from './sport-model.js'
import {liteShape,forgetLite} from './car-lite.js'
import {types,standIn} from './far-cars-rules.js'
import {hailed} from './bolt-rules.js'
import {vanPaint} from './van-rules.js'
import './patrol.js' // B1820: its car and van, and the MUPO's, likewise
import './mupo.js'
import './hatch-art.js' // its hand-built bodies, for when the Blender file cannot be had
import {limitPaint,defaultPaint} from './vehicles-art.js'
import {fadeAttribute,fadeDepth} from './fade-art.js'
import {shades} from './shadow-rules.js'
import {lampsNow} from './car-shine.js'
import {withLamps} from './car-shine-rules.js'
import {crowds} from './put-away.js'

export const farCars={count:0}
// The highest a car stands, and how far a body goes from its middle (m).
const HIGH=4.5,reach=g=>{if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;return s.radius+Math.hypot(s.center.x,s.center.z)}
export function standIns(max=128){
  const group=new T.Group();group.name='far cars'
  const meshes=new Map(),all=crowds(group)
  // B1884, B2127: the mesh of a body comes with its file and goes with it; without it the car draws itself (add: false).
  for(const type of [...types,...hailed,'PatrolVan','Patrol','Mupo','TruckTeal'])whenIn(type,()=>{
    const mesh=new T.InstancedMesh(liteShape(type).clone(),look,max)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
    mesh.userData.fade=fadeAttribute(mesh,max)
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.castShadow=mesh.receiveShadow=true;mesh.name='far cars'
    mesh.customDepthMaterial=fadeDepth()
    all.add(mesh);meshes.set(type,mesh);return mesh
  },()=>{
    const mesh=meshes.get(type);meshes.delete(type);all.drop(mesh);mesh.geometry.dispose();mesh.dispose();forgetLite(type)
  })
  const m=new T.Matrix4(),c=new T.Color()
  let cast=true,box=null,mid=null
  return {mesh:group,meshes,max,
    // B1837: whether they cast into the near shadow map (shadow-rules.js farCarsCast).
    // B1674: and, given the map's box round `at` (nearBox), only a mesh one of whose cars can shade what the map holds:
    // they stand 50 m off or more, so with the sun up none does, and each style was drawn into it in every picture.
    casts(on,lit=null,at=null){cast=on;box=lit;mid=at;for(const mesh of meshes.values())mesh.castShadow=on&&(!box||mesh.count>0)},
    clear(){all.clear();for(const mesh of meshes.values()){mesh.count=0;mesh.visible=false;if(box)mesh.castShadow=false}farCars.count=0},
    // Places a car's stand-in at its actor with the share v of its pixels (fade-art.js: 0 all of them, < 0 coming in);
    // false when full, so the caller draws the car itself.
    add(car,v=0){
      const a=car.actor,mesh=meshes.get(standIn(car)),i=mesh?.count
      if(!mesh||i>=max)return false
      a.updateMatrix()
      m.multiplyMatrices(a.parent?a.parent.matrixWorld:m.identity(),a.matrix)
      const worn=a.userData.worn;if(worn){m.elements[7]=worn[0];m.elements[11]=worn[1]} // B2188
      mesh.setMatrixAt(i,m)
      if(cast&&box&&!mesh.castShadow){const e=m.elements;mesh.castShadow=shades(box,e[12]-mid.x,e[13]-mid.y,e[14]-mid.z,HIGH,mesh.userData.long??=reach(mesh.geometry),4,true)}
      mesh.setColorAt(i,c.setHex(car.type==='Van'?vanPaint(limitPaint('Van',car.color??defaultPaint)):limitPaint(car.type,car.color??defaultPaint)))
      mesh.userData.fade.setX(i,withLamps(v,lampsNow(a))) // B1772
      mesh.count=i+1;all.use(mesh);farCars.count++
      sendUsed(i+1,mesh.instanceMatrix,mesh.instanceColor,mesh.userData.fade)
      return true
    }}
}
