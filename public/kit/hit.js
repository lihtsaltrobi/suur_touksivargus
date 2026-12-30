// What a straight line through the world meets, and where (B2299): for the pointer, the sight and the camera's walls.
// Apart from scene.js because it is a job of its own; the meshes there call in here from their raycast.
import {Layers,Matrix4,Ray,Sphere,Triangle,Vector2,Vector3} from './math.js'
import {BackSide,FrontSide} from './constants.js'

const back=new Matrix4(),ray=new Ray(),ball=new Sphere(),first=new Vector3()
const a=new Vector3(),b=new Vector3(),c=new Vector3(),at=new Vector3(),inWorld=new Vector3()

// ---- meshes ----
function triangle(mesh,material,caster,line,uv,uv1,normal,i,j,k){
  mesh.getVertexPosition(i,a)
  mesh.getVertexPosition(j,b)
  mesh.getVertexPosition(k,c)
  const met=material.side===BackSide?line.intersectTriangle(c,b,a,true,at):line.intersectTriangle(a,b,c,material.side===FrontSide,at)
  if(met===null)return null
  inWorld.copy(at).applyMatrix4(mesh.matrixWorld)
  const distance=caster.ray.origin.distanceTo(inWorld)
  if(distance<caster.near||distance>caster.far)return null
  const hit={distance,point:inWorld.clone(),object:mesh},share=new Vector3()
  Triangle.getBarycoord(at,a,b,c,share)
  if(uv)hit.uv=Triangle.getInterpolatedAttribute(uv,i,j,k,share,new Vector2())
  if(uv1)hit.uv1=Triangle.getInterpolatedAttribute(uv1,i,j,k,share,new Vector2())
  if(normal){
    hit.normal=Triangle.getInterpolatedAttribute(normal,i,j,k,share,new Vector3())
    if(hit.normal.dot(line.direction)>0)hit.normal.multiplyScalar(-1)
  }
  hit.face={a:i,b:j,c:k,normal:Triangle.getNormal(a,b,c,new Vector3()),materialIndex:0}
  hit.barycoord=share
  return hit
}
function triangles(mesh,caster,hits,line){
  const g=mesh.geometry,material=mesh.material,index=g.index,{position,uv,uv1,normal}=g.attributes,range=g.drawRange
  if(index===null&&position===undefined)return
  const all=index!==null?index.count:position.count
  const run=(m,start,end,group)=>{
    for(let i=start;i<end;i+=3){
      const hit=index!==null?triangle(mesh,m,caster,line,uv,uv1,normal,index.getX(i),index.getX(i+1),index.getX(i+2)):triangle(mesh,m,caster,line,uv,uv1,normal,i,i+1,i+2)
      if(!hit)continue
      hit.faceIndex=Math.floor(i/3)
      if(group)hit.face.materialIndex=group.materialIndex
      hits.push(hit)
    }
  }
  if(Array.isArray(material)){
    for(const q of g.groups)run(material[q.materialIndex],Math.max(q.start,range.start),Math.min(all,Math.min(q.start+q.count,range.start+range.count)),q)
  }else run(material,Math.max(0,range.start),Math.min(all,range.start+range.count),null)
}
export function hitMesh(mesh,caster,hits){
  const g=mesh.geometry
  if(mesh.material===undefined)return
  if(g.boundingSphere===null)g.computeBoundingSphere()
  ball.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld)
  // only the stretch between near and far counts, so begin at near
  ray.copy(caster.ray).recast(caster.near)
  if(ball.containsPoint(ray.origin)===false){
    if(ray.intersectSphere(ball,first)===null)return
    if(ray.origin.distanceToSquared(first)>(caster.far-caster.near)**2)return
  }
  back.copy(mesh.matrixWorld).invert()
  ray.copy(caster.ray).applyMatrix4(back)
  if(g.boundingBox!==null&&ray.intersectsBox(g.boundingBox)===false)return
  mesh._computeIntersections(caster,hits,ray)
}
export {triangles as hitTriangles}
export function hitSkin(mesh,caster,hits){
  if(mesh.material===undefined)return
  if(mesh.boundingSphere===null)mesh.computeBoundingSphere()
  ball.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)
  if(caster.ray.intersectsSphere(ball)===false)return
  back.copy(mesh.matrixWorld).invert()
  ray.copy(caster.ray).applyMatrix4(back)
  if(mesh.boundingBox!==null&&ray.intersectsBox(mesh.boundingBox)===false)return
  mesh._computeIntersections(caster,hits,ray)
}
// each copy in turn, by one stand-in mesh that takes its place
const place=new Matrix4(),placeInWorld=new Matrix4(),of=[]
let standIn
export const setStandIn=mesh=>{standIn=mesh}
export function hitInstances(mesh,caster,hits){
  standIn.geometry=mesh.geometry
  standIn.material=mesh.material
  if(standIn.material===undefined)return
  if(mesh.boundingSphere===null)mesh.computeBoundingSphere()
  ball.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)
  if(caster.ray.intersectsSphere(ball)===false)return
  for(let i=0,n=mesh.count;i<n;i++){
    mesh.getMatrixAt(i,place)
    standIn.matrixWorld=placeInWorld.multiplyMatrices(mesh.matrixWorld,place)
    standIn.raycast(caster,of)
    for(const hit of of){
      hit.instanceId=i
      hit.object=mesh
      hits.push(hit)
    }
    of.length=0
  }
}

// ---- lines and dots: near enough is a hit ----
const p=new Vector3(),q=new Vector3(),onRay=new Vector3(),onLine=new Vector3()
const near=(thing,caster,within)=>{
  const g=thing.geometry
  if(g.boundingSphere===null)g.computeBoundingSphere()
  ball.copy(g.boundingSphere).applyMatrix4(thing.matrixWorld)
  ball.radius+=within
  if(caster.ray.intersectsSphere(ball)===false)return null
  back.copy(thing.matrixWorld).invert()
  ray.copy(caster.ray).applyMatrix4(back)
  const own=within/((thing.scale.x+thing.scale.y+thing.scale.z)/3)
  return own*own
}
function segment(line,caster,within,i,j,index){
  const list=line.geometry.attributes.position
  p.fromBufferAttribute(list,i)
  q.fromBufferAttribute(list,j)
  if(ray.distanceSqToSegment(p,q,onRay,onLine)>within)return
  onRay.applyMatrix4(line.matrixWorld)
  const distance=caster.ray.origin.distanceTo(onRay)
  if(distance<caster.near||distance>caster.far)return
  return {distance,point:onLine.clone().applyMatrix4(line.matrixWorld),index,face:null,faceIndex:null,barycoord:null,object:line}
}
export function hitLine(line,caster,hits){
  const within=near(line,caster,caster.params.Line.threshold)
  if(within===null)return
  const g=line.geometry,index=g.index,list=g.attributes.position,range=g.drawRange,step=line.isLineSegments?2:1,
    start=Math.max(0,range.start),end=Math.min((index!==null?index:list).count,range.start+range.count),nth=i=>index!==null?index.getX(i):i
  for(let i=start;i<end-1;i+=step){
    const hit=segment(line,caster,within,nth(i),nth(i+1),i)
    if(hit)hits.push(hit)
  }
  if(line.isLineLoop){
    const hit=segment(line,caster,within,nth(end-1),nth(start),end-1)
    if(hit)hits.push(hit)
  }
}
export function hitPoints(points,caster,hits){
  const within=near(points,caster,caster.params.Points.threshold)
  if(within===null)return
  const g=points.geometry,index=g.index,list=g.attributes.position,range=g.drawRange
  for(let i=Math.max(0,range.start),end=Math.min((index!==null?index:list).count,range.start+range.count);i<end;i++){
    const n=index!==null?index.getX(i):i
    p.fromBufferAttribute(list,n)
    const off=ray.distanceSqToPoint(p)
    if(off>=within)continue
    const point=new Vector3()
    ray.closestPointToPoint(p,point)
    point.applyMatrix4(points.matrixWorld)
    const distance=caster.ray.origin.distanceTo(point)
    if(distance<caster.near||distance>caster.far)continue
    hits.push({distance,distanceToRay:Math.sqrt(off),point,index:n,face:null,faceIndex:null,barycoord:null,object:points})
  }
}

// ---- a sign that faces the eye ----
const large=new Vector3(),eye=new Matrix4(),middle=new Vector3(),shift=new Vector2(),turned=new Vector2(),uvA=new Vector2(),uvB=new Vector2(),uvC=new Vector2()
const cornerOf=(v,center,sin,cos)=>{
  shift.subVectors(v,center).addScalar(.5).multiply(large)
  if(sin!==undefined){
    turned.x=cos*shift.x-sin*shift.y
    turned.y=sin*shift.x+cos*shift.y
  }else turned.copy(shift)
  v.copy(middle)
  v.x+=turned.x
  v.y+=turned.y
  return v.applyMatrix4(eye)
}
export function hitSprite(sprite,caster,hits){
  const camera=caster.camera
  if(camera===null){console.error('Sprite: the caster needs its camera to meet a sign.');return}
  large.setFromMatrixScale(sprite.matrixWorld)
  eye.copy(camera.matrixWorld)
  sprite.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,sprite.matrixWorld)
  middle.setFromMatrixPosition(sprite.modelViewMatrix)
  if(camera.isPerspectiveCamera&&sprite.material.sizeAttenuation===false)large.multiplyScalar(-middle.z)
  const angle=sprite.material.rotation,sin=angle===0?undefined:Math.sin(angle),cos=angle===0?undefined:Math.cos(angle),center=sprite.center
  cornerOf(a.set(-.5,-.5,0),center,sin,cos)
  cornerOf(b.set(.5,-.5,0),center,sin,cos)
  cornerOf(c.set(.5,.5,0),center,sin,cos)
  uvA.set(0,0)
  uvB.set(1,0)
  uvC.set(1,1)
  let met=caster.ray.intersectTriangle(a,b,c,false,at)
  if(met===null){
    cornerOf(b.set(-.5,.5,0),center,sin,cos)
    uvB.set(0,1)
    met=caster.ray.intersectTriangle(a,c,b,false,at)
    if(met===null)return
  }
  const distance=caster.ray.origin.distanceTo(at)
  if(distance<caster.near||distance>caster.far)return
  hits.push({distance,point:at.clone(),uv:Triangle.getInterpolation(at,a,b,c,uvA,uvB,uvC,new Vector2()),face:null,object:sprite})
}

// ---- the caster ----
const nearestFirst=(m,n)=>m.distance-n.distance
const cast=(thing,caster,hits,deep)=>{
  let further=true
  if(thing.layers.test(caster.layers)&&thing.raycast(caster,hits)===false)further=false
  if(further===true&&deep===true)for(let i=0,list=thing.children,n=list.length;i<n;i++)cast(list[i],caster,hits,true)
}
export class Raycaster{
  constructor(origin,direction,near=0,far=Infinity){
    this.ray=new Ray(origin,direction)
    this.near=near
    this.far=far
    this.camera=null
    this.layers=new Layers()
    this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}
  }
  set(origin,direction){this.ray.set(origin,direction)}
  setFromCamera(spot,camera){
    const ray=this.ray
    if(camera.isPerspectiveCamera){
      ray.origin.setFromMatrixPosition(camera.matrixWorld)
      ray.direction.set(spot.x,spot.y,.5).unproject(camera).sub(ray.origin).normalize()
    }else if(camera.isOrthographicCamera){
      ray.origin.set(spot.x,spot.y,(camera.near+camera.far)/(camera.near-camera.far)).unproject(camera)
      ray.direction.set(0,0,-1).transformDirection(camera.matrixWorld)
    }else{console.error('Raycaster: no such camera: '+camera.type);return}
    this.camera=camera
  }
  intersectObject(thing,deep=true,hits=[]){
    cast(thing,this,hits,deep)
    return hits.sort(nearestFirst)
  }
  intersectObjects(things,deep=true,hits=[]){
    for(let i=0;i<things.length;i++)cast(things[i],this,hits,deep)
    return hits.sort(nearestFirst)
  }
}
