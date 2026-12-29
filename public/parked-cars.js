// B1459: cars that only stand in a car park, hundreds at a time. Each body style keeps the outline, lamps and wheels of
// its driveable model (vehicles-art.js, porsas-art.js) in about a quarter of the triangles; all of one style are one mesh.
// Far from the player they go without wheels and lamps, and the few beside him are swapped for real ones, to be driven
// off like any other (parked-real.js).
import {T,ink,white,box,cyl,form,group,baking} from './prims-art.js'
import {wheelSpots} from './tyres.js'
import {cars,table} from './car-types.js'
import {slab} from './props-rules.js'
import {late,finish} from './build-steps.js'
import {hulls} from './thing-rules.js'
import {roadPitch} from './motion.js'
import {roadRoll} from './ground-contact-rules.js'
import {lenses,shine} from './car-shine.js'
import {blender,addParts,isIn,whenIn} from './sport-model.js'
import {plainBody} from './estonian-cars-art.js'
import {rawModel} from './vehicles-art.js'
import {paint,markPaint} from './car-lite.js'
import {fadeByInstance,fadeAttribute,fadeDepth} from './fade-art.js'
import {sendUsed} from './effect-view.js'
import {wornOf,rowOf,standId} from './car-wear-rules.js'
const glass=0x26384a,red=0xd2262c,tail=0xff2a34,under=0x16171a
// Stands for the car's own paint (car-lite.js), the mesh swaps it for the colour of each car.
const code=new T.Color(paint).toArray()
const bodies={
  Car(o,n){
    // B1819: only when car.glb cannot be had, as wide as that and as vehicles-art.js makes it then.
    form(o,paint,[[.22,1.68,4.28],[.4,1.79,4.49],[.74,1.8,4.42],[.9,1.68,4.17]],n)
    form(o,glass,[[.89,1.66,2.98,.13],[1.4,1.38,1.74,.2]],n);form(o,paint,[[1.38,1.41,1.81,.21],[1.46,1.33,1.69,.2]],n)
  },
  Estate(o,n){
    o=group(o);o.scale.x=.97 // B1819: this, the SUV, the Coupe and the Crossover only without their Blender files, on the wheels of those
    form(o,paint,[[.24,1.79,4.5],[.4,1.9,4.7],[.76,1.9,4.62],[.92,1.8,4.4]],n)
    form(o,glass,[[.9,1.77,3.45,.44],[1.4,1.5,2.75,.6]],n);form(o,paint,[[1.37,1.53,2.82,.6],[1.46,1.42,2.65,.6]],n)
  },
  SUV(o,n){
    o=group(o);o.scale.x=.97
    form(o,paint,[[.4,1.88,4.4],[.56,2,4.55],[1.02,2,4.5],[1.16,1.9,4.3]],n)
    form(o,glass,[[1.14,1.86,3.3,.42],[1.74,1.64,2.75,.5]],n);form(o,paint,[[1.7,1.68,2.85,.5],[1.82,1.56,2.65,.5]],n)
    cyl(o,ink,0,1.02,2.34,.72,.2,.72).rotation.x=1.57
  },
  Sport(o,n){
    form(o,paint,[[.14,1.8,4.35],[.31,1.99,4.54],[.55,1.99,4.4],[.76,1.85,3.54,.33]],n)
    form(o,glass,[[.74,1.76,2.77,.27],[1.22,1.31,1.25,.36]],n);form(o,paint,[[1.19,1.36,1.36,.35],[1.27,1.2,1.13,.37]],n)
    box(o,ink,0,1.036,1.98,1.89,.06,.33);for(const d of [-1,1])box(o,ink,d*.68,.87,1.98,.062,.36,.19)
  },
  Coupe(o,n){
    o=group(o);o.scale.x=.92
    form(o,paint,[[.15,1.7,4.2],[.3,1.86,4.46],[.52,1.9,4.44],[.68,1.82,4.2],[.82,1.6,2.85,.48]],n)
    form(o,glass,[[.8,1.6,2.35,.33],[1.03,1.43,1.72,.22],[1.22,1.2,1.12,.16]],n);form(o,paint,[[1.19,1.23,1.16,.17],[1.285,1.02,.74,.15]],n)
    form(o,paint,[[.7,1.56,1.5,1.42],[1.04,1.24,.7,.92],[1.2,1.1,.3,.62]],n)
    box(o,glass,0,1.07,1.15,.98,.025,.82).rotation.x=.42
    box(o,tail,0,.69,2.2,1.6,.07,.05)
  },
  Crossover(o,n){
    o=group(o);o.scale.x=.94
    form(o,paint,[[.36,1.84,4.5],[.52,1.98,4.76],[.86,2,4.72],[1.02,1.9,4.5]],n)
    form(o,glass,[[1,1.84,3.4,.42],[1.36,1.66,2.75,.38],[1.6,1.46,2,.24]],n);form(o,paint,[[1.57,1.5,2.1,.26],[1.69,1.34,1.7,.22]],n)
    box(o,tail,0,.985,2.32,1.68,.07,.05)
  },
}
// B2127: every other car of the street stands in as it does in the traffic (B1884: estonian-cars-art.js).
for(const {type,street} of cars)if(street&&!bodies[type])bodies[type]=(o,n)=>plainBody(o,type,paint,glass,n)
const round=table(c=>c.round),square=table(c=>c.square)
// B1537: flat pieces for the baked shape (only their colour is read): a pane and a hexagon in four triangles, facing +z.
const sheet=new T.PlaneGeometry(),rim=0xc3ced8,colours=new Map()
const disc=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:6},(_,i)=>[.5*Math.cos(i*Math.PI/3),.5*Math.sin(i*Math.PI/3),0]).flat(),3)).setIndex([0,1,2,0,2,3,0,3,4,0,4,5])
function flat(o,color,geo,x,y,z,w,h,ax,ay){
  if(!colours.has(color))colours.set(color,new T.MeshBasicMaterial({color}))
  const m=new T.Mesh(geo,colours.get(color));m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(ax,ay,0);o.add(m)
}
// B2132: the wheels of a car as short as the two-seater lie where lenses() looks for head lamps: a pale rim is none.
const noLamp=o=>o.traverse(m=>{if(m.isMesh)m.userData.kind=0})
function* shaping(type,far){
  const o=group(new T.Group()),[track,front,rear,size]=wheelSpots[type]
  // B1619: the plainer Blender bodies (sport-model.js), each with its own lamps.
  const own=blender[type]
  // B1537: near by the body is round at the corners (prims-art.js form), from afar a box with cut ones will do.
  if(own)addParts(o,own,far?'lod2_':'lod1_',paint,glass);else bodies[type](o,far?-8:-12)
  if(late())yield
  if(far){
    // From afar one six-sided tyre through each axle with a flat rim on both ends (B1537: no longer a dark box), and
    // the lamps as flat panes, so they light up at night too.
    for(const z of [front,rear]){
      const axle=group(o,0,size/2,z);axle.rotation.z=1.57
      form(axle,ink,[[-track-.13,size,size],[track+.13,size,size]],6)
      for(const d of [-1,1])flat(axle,rim,disc,0,d*(track+.135),0,size*.62,size*.62,-d*1.57,0)
      noLamp(axle)
    }
    if(!own)for(const d of [-1,1]){
      const [x,y,z,w,h]=square[type]||(([x,y,z,s])=>[x,y,-z,s*1.1,s*.9])(round[type])
      flat(o,white,sheet,d*x,y,-z-.04,w,h,0,Math.PI)
      if(square[type])flat(o,red,sheet,d*(x+.08),y+.08,z+.06,w*.7,h*1.2,0,0)
    }
    // B964: the dark ground under the body, as the shade there looks (these cars cast no shadow of their own): a pane
    // just over the asphalt, a little inside the body, so it shows only between the wheels and under the sills.
    const [w,l]=hulls[type].size
    flat(o,under,sheet,0,.005,0,w*.9,l*.93,-Math.PI/2,0)
  }else for(const d of [-1,1]){
    for(const z of [front,rear]){
      // An eight-sided wheel lying on its side: the tyre and the rim a little outside it, a dark hub in the rim.
      const hub=group(o,d*track,size/2,z);hub.rotation.z=1.57
      form(hub,ink,[[-.13,size,size],[.13,size,size]],8);form(hub,rim,[[-.14,size*.6,size*.6],[.14,size*.6,size*.6]],8)
      flat(hub,0x444253,disc,0,-d*.145,0,size*.26,size*.26,d*1.57,0)
      noLamp(hub)
    }
    if(own)continue
    if(round[type]){
      const [x,y,z,s]=round[type],eye=group(o,d*x,y,z);eye.rotation.x=.45-1.57
      form(eye,paint,[[-.35,s*1.2,s*1.3],[.01,s*1.2,s*1.3]],8);form(eye,0xf4fbff,[[0,s,s*1.1],[.03,s,s*1.1]],8)
    }else{
      const [x,y,z,w,h]=square[type]
      box(o,white,d*x,y,-z,w,h,.07);box(o,red,d*(x+.08),y+.08,z+.02,w*.7,h*1.2,.07)
    }
  }
  // B1537: windows and lamps (car-shine.js); the paint is found by its stand-in colour below.
  if(late())yield
  lenses(o)
  if(late())yield
  const geo=yield* baking([o]),c=geo.attributes.color
  if(late())yield
  for(let i=0;i<c.count;i++)if(c.getX(i)===Math.fround(code[0])&&c.getY(i)===Math.fround(code[1]))c.setX(i,-1)
  return geo
}
const shape=(type,far)=>finish(shaping(type,far))
// B1027: the near shape of a style on its own, for stickers.js to find the back window and bumper on.
export const bodyShape=type=>shape(type)
// B1640: closest to the camera a standing car is the very body a driven one has (vehicles-art.js), its paint marked
// as in shape() so each car takes its own colour. Made once a style; the meshes clone it. B2127: in steps, and the clone has the very
// same numbers (0.7 MB), not a second set of them.
const wholes=new Map() // type -> {from: the parts it was made of, geo}: one that stood in goes when the real one has come
function* wholing(type){
  const from=blender[type]
  if(wholes.get(type)?.from!==from){
    // Its paint carries the kind 4 (car-shine.js lenses), red + 8.
    const o=rawModel(type,paint);yield
    const geo=markPaint(yield* baking([o]))
    delete geo.userData.pieces
    wholes.set(type,{from,geo})
  }
  return wholes.get(type).geo
}
export const wholeShape=type=>finish(wholing(type))
const again=geo=>{const g=new T.BufferGeometry();for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);Object.assign(g.userData,geo.userData);return g}
// The paint (red below 0) takes each car's own colour; the other parts carry their kind (car-shine.js). B1647: each
// instance its share of the pixels over a cross-fade (fade-art.js), so every mesh drawn with it has standFade.
const shapes=new Map()
export const look=fadeByInstance(shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8}),
  'vShine=color.r<0.?4.:floor(color.r*.5);vColor=color.r<0.?instanceColor:vec3(color.r-2.*vShine,color.g,color.b);','b1459-b1537',undefined,null,'floor((standFade+2.)*.25)')) // B1772: the lamps' state, 0 (dark) for every standing car
export const styles=Object.keys(bodies)
const at=new T.Matrix4(),place=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler(0,0,0,'YXZ'),size=new T.Vector3(),c=new T.Color()
// B2188: how worn the car is, the same as when it is driven off, in the last row of its place (car-shine.js wornVertex).
const wornRow=q=>q.worn===undefined?q.worn=rowOf(q.type,wornOf(standId(q.x,q.z),q.type,q.color)):q.worn
function pose(q,on){
  at.compose(place.set(q.x,q.y,q.z),turn.setFromEuler(lean.set(q.tilt||0,q.a,q.roll||0)),size.setScalar(on?1:0))
  const row=wornRow(q);if(row){at.elements[7]=row[0];at.elements[11]=row[1]}
  return at
}
// Shows or hides one standing car; B1647: v, its share of the pixels (fade-art.js).
export function show(q,on=true,v=0){
  q.mesh.setMatrixAt(q.i,pose(q,on));q.mesh.instanceMatrix.needsUpdate=true
  share(q,v)
}
// B1773: only the share, while a cross-fade runs.
export function share(q,v){
  const fade=q.mesh.geometry.attributes.standFade
  if(fade&&fade.getX(q.i)!==v){fade.setX(q.i,v);fade.needsUpdate=true}
}
// The cars nearest to the player with their wheels and lamps: one mesh a style for the whole city. fill() returns the
// cars it has no room for. B1640: build, the shape of a style (wholeShape for the closest ones). B1647: share(q), each
// car's share of the pixels (fade-art.js), its shadow fading with it.
export function closeUps(g,most=200,build=shape,name='Pargitud autod lähedal'){
  const meshes=new Map(),places=new Map(),had=new Map(),pose16=new Float32Array(16),tone3=new Float32Array(3)
  // Whether what goes to place i of an attribute is other than what stands there; it is written.
  const differs=(a,i,v)=>{const b=a.array,n=v.length,at=i*n;let other=false;for(let k=0;k<n;k++)if(b[at+k]!==v[k]){b[at+k]=v[k];other=true}return other}
  // B1884, B2127: the mesh of a body comes with its file and goes with it; its cars keep the plain shape without it.
  const own=build===shape
  for(const type of styles)whenIn(type,function*(){
    const made=own?yield* shaping(type):build===wholeShape?yield* wholing(type):build(type)
    if(late())yield
    const mesh=new T.InstancedMesh(own?made:again(made),look,most);mesh.name=name
    mesh.count=0;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.castShadow=mesh.receiveShadow=true;mesh.setColorAt(0,c.set(0));g.add(mesh)
    fadeAttribute(mesh,most);mesh.customDepthMaterial=fadeDepth()
    mesh.updateMatrix();mesh.matrixAutoUpdate=false // B1674: it stands, so its shadow is in the kept part of the near map (nearcast.js), not drawn anew in every picture
    meshes.set(type,mesh);return mesh
  },()=>{
    const mesh=meshes.get(type);meshes.delete(type);mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose()
    for(const q of places.keys())if(q.type===type)places.delete(q)
    shapes.delete(type);if(!own)wholes.delete(type)
  })
  // B1773: share(q,v) sets one car's share between two fills.
  return {meshes,share(q,v){
    const i=places.get(q);if(i===undefined||!meshes.has(q.type))return
    const fade=meshes.get(q.type).geometry.attributes.standFade;fade.setX(i,v);fade.needsUpdate=true
  },fill(list,share=()=>0){
    // B1982: it is filled for each metre driven, but most styles have the same cars as before: those stand (webgpu-bundles.js records them).
    places.clear();had.clear();const over=[];for(const mesh of meshes.values()){had.set(mesh,mesh.count);mesh.count=0}
    for(const q of list){
      const mesh=meshes.get(q.type);if(!mesh||mesh.count===most){over.push(q);continue}
      const i=mesh.count++,fade=mesh.geometry.attributes.standFade,v=Math.fround(share(q))
      places.set(q,i);pose(q,true).toArray(pose16);c.set(q.color).toArray(tone3)
      let other=differs(mesh.instanceMatrix,i,pose16);if(differs(mesh.instanceColor,i,tone3))other=true
      if(fade.getX(i)!==v){fade.setX(i,v);other=true}
      if(other)had.set(mesh,-1)
    }
    for(const mesh of meshes.values()){mesh.visible=mesh.count>0;if(mesh.count&&mesh.count!==had.get(mesh))sendUsed(mesh.count,mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.standFade)}
    return over
  }}
}
// B1693: the cars of a tile's mesh that are there (not off, parked-hours.js) take its first instances, and only those
// are drawn.
export function seat(mesh){
  let i=0
  for(const q of mesh.userData.cars)if(!q.off){q.i=i++;show(q,q.farOn,q.farV);mesh.setColorAt(q.i,c.set(q.color))}
  mesh.count=i;mesh.instanceColor.needsUpdate=true
}
// B1142: how the cars of a list lean with the ground; B1837: as steps of the tile build (build-steps.js).
export function* leaning(list,height){
  for(const q of list){if(late())yield;q.tilt=roadPitch(q.type,q.x,q.z,q.a,height);q.roll=roadRoll(q.type,q.x,q.z,q.a,height)}
}
// list: [{x,y,z,a,type,color}] in the frame of g. Adds one mesh a style and notes in each car where it is drawn.
// height: of the ground, when the cars should lean with it.
export const standing=(g,list,height=null)=>finish(placing(g,list,height))
export function* placing(g,list,height=null){ // B1982: a body style a step
  if(height)yield* leaning(list,height)
  for(const type of styles){
    const cars=list.filter(q=>q.type===type);if(!cars.length)continue
    if(late())yield
    const geo=shapes.get(type)||(yield* shaping(type,true));if(isIn(type))shapes.set(type,geo)
    if(late())yield
    // B1385: a shape of its own for every mesh.
    const mesh=new T.InstancedMesh(geo.clone(),look,cars.length);mesh.userData.tileGeometry=true;mesh.userData.join='car '+type+(isIn(type)?'':'~') // a stand-in is another shape; B1708: tile-join.js
    mesh.name='Pargitud autod';mesh.receiveShadow=true;g.add(mesh);fadeAttribute(mesh,cars.length)
    cars.forEach((q,i)=>{q.mesh=mesh;q.i=i;show(q);mesh.setColorAt(i,c.set(q.color))})
    mesh.userData.cars=cars
    // B1693: the sphere holds them all, also those away for now.
    if(cars.some(q=>q.off)){mesh.computeBoundingSphere();seat(mesh)}
  }
  return list
}
// The tile's cars that may be driven off: each stands in the way as a small solid until it is taken.
export function park(t,list){
  for(const q of list){
    const {size:[w,l],high}=hulls[q.type]
    q.id=standId(q.x,q.z);q.slab=slab(q.x,q.z,w-.1,l-.2,q.y+high,q.a);t.standing||=[];(t.berths||=[]).push(q.slab) // B1795: berths: of all, there or away
    if(!q.off){t.props.push(q.slab);t.standing.push(q)}
  }
}
// B1693: a car comes into its bay or leaves it; seat() its mesh after. Those on a deck have no slab.
export function shift(t,q){
  const lists=q.slab?[[t.standing,q],[t.props,q.slab]]:[[t.decked,q]]
  q.off=!q.off;q.is=q.farOn=q.farV=undefined;t.shifts=(t.shifts||0)+1 // B1982: parked-table.js
  for(const [list,v] of lists){const i=list.indexOf(v);if(q.off){if(i>=0)list.splice(i,1)}else if(i<0)list.push(v)}
  if(q.slab)t.props.version=(t.props.version||0)+1
}
