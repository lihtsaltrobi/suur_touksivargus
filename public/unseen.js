// B1385: the traffic covers nine tiles, but most of its walkers, cars and animals are behind the camera or deep
// in the fog. They keep their routes, yet their limbs are neither posed nor drawn until they can be seen.
// An actor stays in if it, or its shadow, could show up in the picture.
import {T} from './art.js'
import {camera,scene,town,w} from './game.js'

const view=new T.Frustum(),light=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere(),way=new T.Vector3(),none=[]
// Room around an actor: how far its parts reach from the middle, and how high that is above its feet.
const person=[2.4,1],car=[5,1.2],animal=[1.6,.4]
const hidden=[],kids=[]
let counted=0,sun=null
function look(actor,[r,h],far){
  const {x,y,z}=actor.position;ball.center.set(x,y+h,z);ball.radius=r
  const deep=(x-camera.position.x)*way.x+(y-camera.position.y)*way.y+(z-camera.position.z)*way.z-r>far
  const out=deep||!view.intersectsSphere(ball)&&!light.intersectsSphere(ball)
  actor.userData.unseen=out;counted++
  if(out&&actor.children!==none){hidden.push(actor);kids.push(actor.children)}
}
// Draws the picture without the hidden actors' limbs, which are back in place right after it.
export function show(render){
  hidden.length=kids.length=counted=0
  if(!w.game){
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    sun??=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
    // The light's box as it was drawn last, so a little larger than needed.
    light.setFromProjectionMatrix(m.multiplyMatrices(sun.shadow.camera.projectionMatrix,sun.shadow.camera.matrixWorldInverse))
    for(const side of light.planes)side.constant+=3
    camera.getWorldDirection(way)
    const far=scene.fog.far
    for(const t of town.tiles.values()){
      for(const {actor} of t.walkers)look(actor,person,far)
      for(const {actor} of t.cars)look(actor,car,far)
      for(const {actor} of t.animals)look(actor,animal,far)
    }
  }
  for(const actor of hidden)actor.children=none
  try{render()}finally{for(let i=0;i<hidden.length;i++)hidden[i].children=kids[i]}
}
export const counts=()=>({all:counted,hidden:hidden.length})
