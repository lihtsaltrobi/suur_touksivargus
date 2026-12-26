// B1982: what three.js looks through for a picture. It walks the whole scene each time (some 1900 things in the centre, of
// which 240 are in the picture), asking its frustum about every mesh, and walks past the seven hundred empty groups the
// tiles' merged meshes left. Here the scene is laid out in a flat list instead: each still thing that draws by itself
// (freeze.js: its matrix and its parents' are kept) and each group that moves, as one. For a picture the list is gone
// through once, each a ball against the camera's planes in plain numbers, and three.js is handed the ones left, in the
// same order, as the scene's children: it asks its own questions about those as ever, so the picture is the same.
// The list is handed over between the scene's onBeforeRender (its matrices are made by then) and the shadow maps
// (csm.js), which walk the real scene, so nothing but three.js's own search sees it.
// It is laid out anew when something was added to a kept thing (freeze.js layout) and every so many pictures.
import {T} from './art.js'
import {G,canvas,onSetup,renderer,scene,testApi} from './game.js'
import {layout,sleep,walks} from './freeze.js'
import {away} from './put-away.js'
import {isWebGPU} from './renderer-rules.js'
import {cut} from './slices.js'
import {again,room,asleep} from './draw-list-rules.js'
import {sized} from './tiny.js'
import {settled,note,sortOut,enter,forget} from './gathered.js'

const draws=o=>o.isMesh||o.isLine||o.isPoints
// what: 0 a still thing that draws, 1 always handed over, 2 a group (or thing) that moves, 3 still instances, whose ball changes
// with them. 4: a group that moves and draws nothing itself.
const all=[],what=[],parents=[],marks=[],sure=[], // sure: whether pick() has found this very thing in the picture
  reach=new WeakMap(),out=[]
// B1982: the balls of the still things in the world, four numbers each: some 1500, and only the few in the picture are looked
// at themselves. Measured anew after each walk of the whole scene (freeze.js: that is when a kept thing's place in the
// world can have changed, and every so many pictures) and when any shape's ball was.
let balls=new Float64Array(0),balled=-1,measured=0
const {computeBoundingSphere}=T.BufferGeometry.prototype
T.BufferGeometry.prototype.computeBoundingSphere=function(){measured++;return computeBoundingSphere.call(this)}
const begun=new WeakSet()
const planes=new Float64Array(24),view=new T.Matrix4(),frustum=new T.Frustum()
const stats={on:true,spread:true,all:0,given:0,laid:0,balls:0,direct:0,rest:0}
let laid=-1,left=0,own=null,turn=0

function ballOf(o){
  if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere?.();return o.boundingSphere}
  const g=o.geometry
  if(g&&!g.boundingSphere)g.computeBoundingSphere()
  return g?g.boundingSphere:null
}
function lay(){
  all.length=what.length=parents.length=marks.length=0;balled=-1
  const put=(o,k)=>{all.push(o);what.push(k);parents.push(o.parent)}
  const walk=o=>{
    const list=away.get(o)||o.children
    for(let i=0;i<list.length;i++){
      const c=list[i]
      if(c.isLight){put(c,1);continue}
      if(c.matrixAutoUpdate){put(c,c.geometry||c.isLOD?2:4);continue}
      const kids=away.get(c)||c.children
      // With things hung on it three.js goes on to those by itself; a group's own order holds for all in it.
      if((draws(c)||c.isSprite)&&(kids.length||!c.frustumCulled||c.isSprite)||c.isLOD||c.isGroup&&c.renderOrder){put(c,1);continue}
      if(draws(c)){put(c,c.isInstancedMesh||c.isBatchedMesh?3:0);continue}
      if(kids.length)walk(c)
    }
  }
  walk(scene)
  if(balls.length<all.length*4)balls=new Float64Array(all.length*5)
  laid=layout.version;left=again;stats.laid++;stats.all=all.length
}
// The farthest a part of a moving thing has been from its origin in metres; Infinity when that cannot be told.
function farthest(o,known){
  const e=o.matrixWorld.elements,x=e[12],y=e[13],z=e[14]
  let far=known
  const walk=q=>{
    if(q.isSprite||q.isLight||q.isInstancedMesh||q.isBatchedMesh||draws(q)&&!q.frustumCulled){far=Infinity;return}
    if(draws(q)){
      const s=ballOf(q)
      if(!s||!(s.radius>=0)){if(!s||s.radius!==-1)far=Infinity}
      else{
        const m=q.matrixWorld.elements,c=s.center
        const dx=m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12]-x,dy=m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13]-y,dz=m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14]-z
        const d=Math.sqrt(dx*dx+dy*dy+dz*dz)+s.radius*q.matrixWorld.getMaxScaleOnAxis()
        if(d>far)far=d
      }
    }
    for(let i=0;i<q.children.length&&far!==Infinity;i++)walk(q.children[i])
  }
  walk(o)
  return far
}
function ballsOf(){
  // First the shapes that have none yet: those count as measured too.
  for(let i=0;i<all.length;i++)if(what[i]===0)ballOf(all[i])
  for(let i=0,k=0;i<all.length;i++,k+=4){
    if(what[i])continue
    const o=all[i],s=ballOf(o)
    if(!s){balls[k]=balls[k+1]=balls[k+2]=0;balls[k+3]=Infinity;continue}
    const m=o.matrixWorld.elements,q=s.center
    balls[k]=m[0]*q.x+m[4]*q.y+m[8]*q.z+m[12];balls[k+1]=m[1]*q.x+m[5]*q.y+m[9]*q.z+m[13];balls[k+2]=m[2]*q.x+m[6]*q.y+m[10]*q.z+m[14]
    balls[k+3]=s.radius*Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]))
  }
  balled=walks.full+measured;stats.balls++
}
const outside=(x,y,z,r)=>{
  for(let i=0;i<24;i+=4)if(planes[i]*x+planes[i+1]*y+planes[i+2]*z+planes[i+3]<-r)return true
  return false
}
// Still in the scene where it was, and shown.
function shown(o,parent){
  if(o.parent!==parent)return false
  for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true}
  return false
}
function pick(camera){
  if(laid!==layout.version||--left<=0)lay()
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<6;i++){const p=frustum.planes[i];planes[i*4]=p.normal.x;planes[i*4+1]=p.normal.y;planes[i*4+2]=p.normal.z;planes[i*4+3]=p.constant}
  if(balled!==walks.full+measured)ballsOf()
  const c=camera.matrixWorld.elements
  out.length=sure.length=0;turn++
  for(let i=0;i<all.length;i++){
    const k=what[i]
    if(k===0){const j=i*4;if(outside(balls[j],balls[j+1],balls[j+2],balls[j+3]))continue}
    const o=all[i]
    if(!o.visible)continue
    if(k===3){
      if(o.isInstancedMesh&&!o.count)continue
      const s=o.frustumCulled?ballOf(o):null
      if(s){
        const m=o.matrixWorld.elements,q=s.center
        const r=s.radius*Math.sqrt(Math.max(m[0]*m[0]+m[1]*m[1]+m[2]*m[2],m[4]*m[4]+m[5]*m[5]+m[6]*m[6],m[8]*m[8]+m[9]*m[9]+m[10]*m[10]))
        if(outside(m[0]*q.x+m[4]*q.y+m[8]*q.z+m[12],m[1]*q.x+m[5]*q.y+m[9]*q.z+m[13],m[2]*q.x+m[6]*q.y+m[10]*q.z+m[14],r))continue
      }
    }else if(k===2||k===4){
      // An actor unseen.js has put away for this picture has nothing to draw.
      if(!o.children.length&&(k===4||!draws(o)&&!o.isSprite))continue
      const m=o.matrixWorld.elements
      let q=marks[i]??=reach.get(o)
      // Measured when first seen, and again now and then: it keeps the farthest it has been.
      if(!q)reach.set(o,marks[i]=q={far:farthest(o,-1),at:turn%again})
      else if(q.at===turn%again&&q.far!==Infinity)q.far=farthest(o,q.far)
      if(q.far!==Infinity&&q.far>=0){
        const r=room(q.far),x=m[12],y=m[13],z=m[14],off=outside(x,y,z,r)
        sleep(o,off&&asleep(Math.hypot(x-c[12],y-c[13],z-c[14])-r))
        if(off)continue
      }else sleep(o,false)
    }
    if(shown(o,parents[i])){out.push(o);sure.push(k===0||k===3)}
  }
  stats.given=out.length
  return out
}
// B1674: three.js's search below one thing, by its own rules, for what the game has.
const middle=new T.Vector4()
function hand(o,camera,order,to,clip,seen=false){
  if(!o.visible)return
  if(o.layers.test(camera.layers)){
    if(o.isGroup)order=o.renderOrder
    else if(o.isLight)to.pushLight(o)
    else if(o.isSprite){
      if(!o.frustumCulled||frustum.intersectsSprite(o)){
        middle.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view)
        if(o.material.visible)to.push(o,o.geometry,o.material,order,middle.z,null,clip)
      }
    }else if(draws(o)&&(seen||!o.frustumCulled||frustum.intersectsObject(o))){
      const {geometry,material}=o
      const c=ballOf(o)?.center??middle.set(0,0,0),m=o.matrixWorld.elements,v=view.elements
      const deep=v[2]*(m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12])+v[6]*(m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13])+v[10]*(m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14])+v[14]
      if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,order,deep,g,clip)}
      else if(material.visible)to.push(o,geometry,material,order,deep,null,clip)
    }
  }
  const kids=o.children
  for(let i=0;i<kids.length;i++)hand(kids[i],camera,order,to,clip)
}
// The same for a map of the sun's: only what casts, and in no order (a map has only the nearest depth).
function throws(o,camera,to,clip){
  if(!o.visible)return
  if(o.castShadow&&draws(o)&&o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o))){
    const {geometry,material}=o
    if(Array.isArray(material))for(const g of geometry.groups){const m=material[g.materialIndex];if(m&&m.visible)to.push(o,geometry,m,0,0,g,clip)}
    else if(material.visible)to.push(o,geometry,material,0,0,null,clip)
  }
  const kids=o.children
  for(let i=0;i<kids.length;i++)throws(kids[i],camera,to,clip)
}
// B1982: only what lights the city, for the piece of a picture that draws the shadows (slices.js).
function lights(){
  if(laid!==layout.version)lay()
  out.length=0
  for(let i=0;i<all.length;i++)if(all[i].isLight&&all[i].visible&&shown(all[i],parents[i]))out.push(all[i])
  return out
}
// B1982: WebGL: the things handed over, in two: those three.js's list of the picture takes as they are (ready, put in when
// it begins the list), and those it is to search through itself (gathered.js). found: of what pick() gave, the still things
// it found in the picture itself, also for the later pieces of a picture (slices.js).
const ready=[],rest=[],found=new Set(),direct=o=>{ready.push(o)}
function spread(list,camera){
  ready.length=rest.length=0
  if(!stats.spread||sized())return list
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
  for(let i=0;i<list.length;i++){
    const o=list[i]
    if(o.matrixAutoUpdate)sortOut(o,frustum,camera,direct,rest)
    else if(!draws(o)||o.children.length)rest.push(o)
    else if(o.layers.test(camera.layers)){
      if(settled(o)&&(found.has(o)||!o.frustumCulled||frustum.intersectsObject(o)))ready.push(o)
      else if(!o.frustumCulled||frustum.intersectsObject(o)){note(o);rest.push(o)}
    }
  }
  stats.direct=ready.length;stats.rest=rest.length
  return rest
}
// The scene as it is, for whatever comes after three.js's search.
export function whole(){if(own){scene.children=own;own=null}}
onSetup(()=>{
  if(!scene.onBeforeRender)return
  if(isWebGPU(renderer)){
    // B1674: here three.js's search is a method, so it is given the list itself and the scene is left as it is. The sun's maps
    // are drawn from scenes of their own (webgpu-shadows.js) before it.
    const search=renderer._projectObject
    if(!search)return
    renderer._projectObject=function(o,camera,order,to,clip){
      if(!stats.on||camera.isArrayCamera||o!==scene&&!o.isShadowStage)return search.call(this,o,camera,order,to,clip)
      if(o!==scene){
        frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth)
        for(let i=0;i<o.children.length;i++)throws(o.children[i],camera,to,clip)
        return
      }
      const list=pick(camera),size=sized()
      for(let i=0;i<list.length;i++)hand(list[i],camera,0,to,clip,!size&&sure[i])
    }
    renderer.standing?.(scene) // webgpu-bundles.js
    return
  }
  scene.onBeforeRender=(r,s,camera)=>{
    whole()
    if(!stats.on||r!==renderer||camera.isArrayCamera)return
    const picking=!(cut.open&&(cut.shading||cut.rest&&!cut.fresh))
    const list=cut.open&&cut.shading?lights():cut.open&&cut.rest&&!cut.fresh?cut.given:pick(camera)
    if(cut.open&&!cut.shading&&(!cut.rest||cut.fresh))cut.given=list.slice()
    if(picking){found.clear();for(let i=0;i<list.length;i++)if(sure[i])found.add(list[i])}
    own=scene.children;scene.children=cut.open&&cut.shading?list:spread(list,camera)
  }
  canvas?.addEventListener?.('webglcontextrestored',forget)
  const {renderLists}=renderer,get=renderLists?.get
  if(get)renderLists.get=function(root,depth){
    const list=get.call(this,root,depth)
    if(root===scene&&!begun.has(list)){
      begun.add(list)
      const init=list.init
      // three.js empties the list just before it searches the scene.
      list.init=function(){init.call(this);for(let i=0;i<ready.length;i++)enter(ready[i],list,view.elements);ready.length=0}
    }
    return list
  }
})
testApi({drawList:stats})
