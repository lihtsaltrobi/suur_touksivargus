// B1982: what is handed to three.js r182 for a picture and for the sun's near shadow map, without the way there. It walks each
// thing down to the last finger to find what in it draws (a walker is a dozen joints and one mesh), looks into every list of
// numbers of every shape for something new, and works out again whether it is in the picture. Here:
// - a branch in which nothing draws is found once and passed over from then on (barren; freeze.js add() takes the mark off
//   again all the way up when something is put into it);
// - what is as the graphics card has it (known: the shape, its lists and those of its instances, by their versions) goes
//   straight into three.js's list of the picture; anything else three.js takes in hand itself once, as ever;
// - a map of the sun's is handed what casts and nothing round it.
import {T} from './art.js'
import {none} from './put-away.js'
import {boxOutside} from './boxes.js'
import './stamps.js'
import {kind} from './straight-rules.js'

// What a thing is, in one number, asked of it once: seven questions of some 500 things a picture, most of them about what the thing does not have
// at all, and that is looked for the longest.
export const LIGHT=1,SPRITE=2,LOD=4,DRAWS=8,GROUP=16
export const natureOf=o=>o.nature=(o.isLight?LIGHT:0)|(o.isSprite?SPRITE:0)|(o.isLOD?LOD:0)|(o.isMesh||o.isLine||o.isPoints?DRAWS:0)|(o.isGroup?GROUP:0)
let known=new WeakMap()
export function forget(){known=new WeakMap()} // the graphics card has lost all it had
{const {dispose}=T.InstancedMesh.prototype;T.InstancedMesh.prototype.dispose=function(){known.delete(this);return dispose.call(this)}}
// Whether three.js has seen to o since anything of it changed.
export function settled(o){
  const {geometry}=o,q=known.get(o)
  if(!q||q.geometry!==geometry||q.stamp!==geometry.stamp||q.many!==o.instanceMatrix||q.colour!==o.instanceColor)return false
  const {lists,versions}=q
  for(let i=0;i<lists.length;i++)if(lists[i].version!==versions[i])return false
  return true
}
// three.js sees to o in this picture, which must be certain: it does so only to what it finds in the picture itself.
export function note(o){
  const {geometry}=o,q=known.get(o)
  if(q===null)return
  if(q&&q.geometry===geometry&&q.stamp===geometry.stamp&&q.many===o.instanceMatrix&&q.colour===o.instanceColor){
    for(let i=0;i<q.lists.length;i++)q.versions[i]=q.lists[i].version
    return
  }
  const lists=Object.values(geometry.attributes)
  if(o.isSkinnedMesh||o.isBatchedMesh||o.morphTexture||!lists.length||lists.some(a=>!a.isBufferAttribute)){known.set(o,null);return} // three.js does more for these
  if(o.isInstancedMesh){lists.push(o.instanceMatrix);if(o.instanceColor)lists.push(o.instanceColor)}
  known.set(o,{geometry,stamp:geometry.stamp,many:o.instanceMatrix,colour:o.instanceColor,lists,versions:lists.map(a=>a.version)})
}
// Sorts out one moving thing: what may go straight in is told to direct(o), what three.js is to look at itself goes to rest.
// Says whether anything in it draws or may do so.
export function sortOut(o,frustum,camera,direct,rest,planes=null){
  if(o.barren)return false
  if(!o.visible)return true
  const is=o.nature??natureOf(o)
  if(is&(LIGHT|SPRITE|LOD)||is&GROUP&&o.renderOrder){rest.push(o);return true}
  const {children}=o
  let some=children===none
  if(is&DRAWS&&o.geometry){
    some=true
    if(o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o))&&!(planes&&o.userData.byBox&&boxOutside(o,planes))){
      if(settled(o))direct(o)
      else{note(o);rest.push(o);return true}
    }
  }
  for(let i=0;i<children.length;i++)if(sortOut(children[i],frustum,camera,direct,rest,planes))some=true
  if(!some&&o.parent?.isObject3D)o.barren=true
  return some
}
// The same for a shadow map: what in o may cast goes to list.
export function casting(o,list){
  if(o.barren)return false
  if(!o.visible)return true
  const {children}=o,is=o.nature??natureOf(o)
  let some=children===none||(is&(LIGHT|SPRITE|LOD))!==0
  if(is&DRAWS&&o.geometry){
    if(children.length||o.castShadow)list.push(o) // with what hangs on it
    return true
  }
  for(let i=0;i<children.length;i++)if(casting(children[i],list))some=true
  if(!some&&o.parent)o.barren=true
  return some
}
// Puts those that cast in runs of one program (straight-rules.js kind, the sides drawn, whether holes are cut into it): figures
// and plain things came by turns, each with a change of program. A map has only the nearest depth, whatever comes first.
// B1982: written over, not emptied: an emptied list gives its memory away, and gets it anew each picture. What is left of a longer one
// from before (filled) is let go: such a rest kept the meshes of tiles taken down, for good where nothing of that kind came again.
export const heaps=[]
const sizes=[],filled=[]
export function inRuns(list){
  if(list.length<3)return list
  for(let i=0;i<list.length;i++){
    const o=list[i],{material:m}=o,k=kind(o)+(m&&!Array.isArray(m)?4*(m.shadowSide??m.side)+(m.alphaTest>0?12:0):0);
    if(!heaps[k]){heaps[k]=[];sizes[k]=filled[k]=0}
    heaps[k][sizes[k]++]=o
  }
  let n=0
  for(let k=0;k<heaps.length;k++){const h=heaps[k];if(h){
    const size=sizes[k];for(let i=0;i<size;i++)list[n++]=h[i]
    for(let i=size;i<filled[k];i++)h[i]=null
    if(h.length>size*2+64)h.length=size
    filled[k]=size;sizes[k]=0
  }}
  return list
}
// Puts o into three.js's list of the picture as its own search does; e: the numbers of camera.projection × camera.inverse.
export function enter(o,to,e){
  const {geometry,material}=o,own=o.boundingSphere!==undefined
  if(own){if(o.boundingSphere===null)o.computeBoundingSphere()}else if(geometry.boundingSphere===null)geometry.computeBoundingSphere()
  const c=(own?o:geometry).boundingSphere.center,m=o.matrixWorld.elements
  const z=e[2]*(m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12])+e[6]*(m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13])+e[10]*(m[2]*c.x+m[6]*c.y+m[10]*c.z+m[14])+e[14]
  if(Array.isArray(material))for(const g of geometry.groups){const q=material[g.materialIndex];if(q&&q.visible)to.push(o,geometry,q,0,z,g)}
  else if(material.visible)to.push(o,geometry,material,0,z,null)
}
