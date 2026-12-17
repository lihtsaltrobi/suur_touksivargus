// B1459: cars that only stand in a car park, hundreds at a time. Each body style keeps the outline, lamps and wheels of
// its driveable model (vehicles-art.js, porsas-art.js) in about a quarter of the triangles; all of one style are one mesh.
// Far from the player they go without wheels and lamps, and the few beside him are swapped for real ones, to be driven
// off like any other (parked-real.js).
import {T,ink,white,box,cyl,form,group,bakedGeometry} from './prims-art.js'
import {wheelSpots} from './tyres.js'
import {slab} from './props-rules.js'
import {hulls} from './thing-rules.js'
import {roadPitch} from './motion.js'
const glass=0x26384a,red=0xd2262c,tail=0xff2a34
// Stands for the car's own paint; the mesh swaps it for the colour of each car.
const paint=0x010203,code=new T.Color(paint).toArray()
const bodies={
  Car(o){
    form(o,paint,[[.22,1.82,4.28],[.4,1.95,4.49],[.74,1.96,4.42],[.9,1.82,4.17]],-8)
    form(o,glass,[[.89,1.8,2.98,.13],[1.4,1.5,1.74,.2]],-8);form(o,paint,[[1.38,1.53,1.81,.21],[1.46,1.44,1.69,.2]],-8)
  },
  Estate(o){
    form(o,paint,[[.24,1.79,4.5],[.4,1.9,4.7],[.76,1.9,4.62],[.92,1.8,4.4]],-8)
    form(o,glass,[[.9,1.77,3.45,.44],[1.4,1.5,2.75,.6]],-8);form(o,paint,[[1.37,1.53,2.82,.6],[1.46,1.42,2.65,.6]],-8)
  },
  SUV(o){
    form(o,paint,[[.4,1.88,4.4],[.56,2,4.55],[1.02,2,4.5],[1.16,1.9,4.3]],-8)
    form(o,glass,[[1.14,1.86,3.3,.42],[1.74,1.64,2.75,.5]],-8);form(o,paint,[[1.7,1.68,2.85,.5],[1.82,1.56,2.65,.5]],-8)
    cyl(o,ink,0,1.02,2.34,.72,.2,.72).rotation.x=1.57
  },
  Sport(o){
    form(o,paint,[[.14,1.8,4.35],[.31,1.99,4.54],[.55,1.99,4.4],[.76,1.85,3.54,.33]],-8)
    form(o,glass,[[.74,1.76,2.77,.27],[1.22,1.31,1.25,.36]],-8);form(o,paint,[[1.19,1.36,1.36,.35],[1.27,1.2,1.13,.37]],-8)
    box(o,ink,0,1.036,1.98,1.89,.06,.33);for(const d of [-1,1])box(o,ink,d*.68,.87,1.98,.062,.36,.19)
  },
  Coupe(o){
    form(o,paint,[[.15,1.7,4.2],[.3,1.86,4.46],[.52,1.9,4.44],[.68,1.82,4.2],[.82,1.6,2.85,.48]],-8)
    form(o,glass,[[.8,1.6,2.35,.33],[1.03,1.43,1.72,.22],[1.22,1.2,1.12,.16]],-8);form(o,paint,[[1.19,1.23,1.16,.17],[1.285,1.02,.74,.15]],-8)
    form(o,paint,[[.7,1.56,1.5,1.42],[1.04,1.24,.7,.92],[1.2,1.1,.3,.62]],-8)
    box(o,glass,0,1.07,1.15,.98,.025,.82).rotation.x=.42
    box(o,tail,0,.69,2.2,1.6,.07,.05)
  },
  Crossover(o){
    form(o,paint,[[.36,1.84,4.5],[.52,1.98,4.76],[.86,2,4.72],[1.02,1.9,4.5]],-8)
    form(o,glass,[[1,1.84,3.4,.42],[1.36,1.66,2.75,.38],[1.6,1.46,2,.24]],-8);form(o,paint,[[1.57,1.5,2.1,.26],[1.69,1.34,1.7,.22]],-8)
    box(o,tail,0,.985,2.32,1.68,.07,.05)
  }
}
const round={Coupe:[.68,.635,-2.17,.31],Crossover:[.72,.9,-2.38,.33]},square={Car:[.611,.69,2.21,.49,.14],Estate:[.64,.64,2.33,.42,.18],SUV:[.74,.88,2.26,.36,.24],Sport:[.667,.54,2.19,.39,.1]}
function shape(type,far){
  const o=group(new T.Group()),[track,front,rear,size]=wheelSpots[type]
  bodies[type](o)
  // From afar the dark under the car is enough.
  if(far)for(const z of [front,rear])box(o,ink,0,size*.36,z,track*2+.22,size*.72,size*.9)
  else for(const d of [-1,1]){
    for(const z of [front,rear]){
      // An eight-sided wheel lying on its side: the tyre and the rim a little outside it.
      const hub=group(o,d*track,size/2,z);hub.rotation.z=1.57
      form(hub,ink,[[-.13,size,size],[.13,size,size]],8);form(hub,0xc3ced8,[[-.14,size*.6,size*.6],[.14,size*.6,size*.6]],8)
    }
    if(round[type]){
      const [x,y,z,s]=round[type],eye=group(o,d*x,y,z);eye.rotation.x=.45-1.57
      form(eye,paint,[[-.35,s*1.2,s*1.3],[.01,s*1.2,s*1.3]],8);form(eye,0xf4fbff,[[0,s,s*1.1],[.03,s,s*1.1]],8)
    }else{
      const [x,y,z,w,h]=square[type]
      box(o,white,d*x,y,-z,w,h,.07);box(o,red,d*(x+.08),y+.08,z+.02,w*.7,h*1.2,.07)
    }
  }
  const geo=bakedGeometry([o]),c=geo.attributes.color
  for(let i=0;i<c.count;i++)if(c.getX(i)===Math.fround(code[0])&&c.getY(i)===Math.fround(code[1]))c.setX(i,-1)
  return geo
}
const shapes=new Map(),look=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8})
look.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor=color.r<0.?instanceColor:color;')
}
look.customProgramCacheKey=()=>'b1459'
export const styles=Object.keys(bodies)
const at=new T.Matrix4(),place=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler(0,0,0,'YXZ'),size=new T.Vector3(),c=new T.Color()
const pose=(q,on)=>at.compose(place.set(q.x,q.y,q.z),turn.setFromEuler(lean.set(q.tilt||0,q.a,0)),size.setScalar(on?1:0))
// Shows or hides one standing car.
export function show(q,on=true){q.mesh.setMatrixAt(q.i,pose(q,on));q.mesh.instanceMatrix.needsUpdate=true}
// The cars nearest to the player with their wheels and lamps: one mesh a style for the whole city. fill() returns the
// cars it has no room for.
export function closeUps(g,most=200){
  const meshes=new Map(styles.map(type=>{
    const mesh=new T.InstancedMesh(shape(type),look,most);mesh.name='Pargitud autod lähedal'
    mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.setColorAt(0,c.set(0));g.add(mesh);return [type,mesh]
  }))
  return {meshes,fill(list){
    const over=[];for(const mesh of meshes.values())mesh.count=0
    for(const q of list){
      const mesh=meshes.get(q.type);if(mesh.count===most){over.push(q);continue}
      mesh.setMatrixAt(mesh.count,pose(q,true));mesh.setColorAt(mesh.count++,c.set(q.color))
    }
    for(const mesh of meshes.values()){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true}
    return over
  }}
}
// list: [{x,y,z,a,type,color}] in the frame of g. Adds one mesh a style and notes in each car where it is drawn.
// height: of the ground, when the cars should lean with it.
export function standing(g,list,height=null){
  if(height)for(const q of list)q.tilt=roadPitch(q.type,q.x,q.z,q.a,height)
  for(const type of styles){
    const cars=list.filter(q=>q.type===type);if(!cars.length)continue
    if(!shapes.has(type))shapes.set(type,shape(type,true))
    // B1385: a shape of its own for every mesh.
    const mesh=new T.InstancedMesh(shapes.get(type).clone(),look,cars.length);mesh.userData.tileGeometry=true
    mesh.name='Pargitud autod';mesh.receiveShadow=true;g.add(mesh)
    cars.forEach((q,i)=>{q.mesh=mesh;q.i=i;show(q);mesh.setColorAt(i,c.set(q.color))})
  }
  return list
}
// The tile's cars that may be driven off: each stands in the way as a small solid until it is taken.
export function park(t,list){
  for(const q of list){
    const {size:[w,l],high}=hulls[q.type]
    q.id='p'+q.x.toFixed(1)+':'+q.z.toFixed(1);q.slab=slab(q.x,q.z,w-.1,l-.2,q.y+high,q.a);t.props.push(q.slab);(t.standing||=[]).push(q)
  }
}
