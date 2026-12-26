// B1748, B1791: the camera's near plane follows where the camera is (near-plane-rules.js), which makes the depth buffer
// four times finer on the street. Whatever reads the depth (ao.js, volfog.js, taa.js, occlusion.js) takes camera.near or
// the projection of the same frame. After every module has placed the camera (camera-blend.js 595), before the drawing.
import {G,onFrame,testApi,p,w,camera,copter} from './game.js'
import {inside} from './shapes.js'
import {nearby} from './shoulder.js'
import {firstPerson} from './first-person.js'
import {active} from './cutscene.js'
import {NEAR,nearFor} from './near-plane-rules.js'

const state={since:0},look={inside:true,body:0,blocked:false}
function against(list,c){
  const {x,y,z}=c,r=NEAR.room
  if(list?.kept)list=nearby(list,x,z,r*3) // B1982
  if(list)for(let i=0;i<list.length;i++){
    const b=list[i]
    // B1732: by its box or the circle round it first; only what is that near is measured.
    if(b.line){if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)continue}
    else{const reach=(b.w+b.d)/2+2*r;if(Math.abs(x-b.x)>reach||Math.abs(z-b.z)>reach)continue}
    if(b.h>y-r&&!(b.base>y+r)&&inside(b,x,z,r))return true
  }
  return false
}
onFrame(596,()=>{
  if(G.bino)return // the binoculars have their own (boats.js)
  const c=camera.position
  look.inside=!!w.game||p.room!=='city'||!!G.cabin||!!G.indoor||firstPerson()||copter.flying||active()
  look.body=Math.hypot(c.x-p.x,c.y-p.y-1.2,c.z-p.z)
  look.blocked=!look.inside&&look.body>=NEAR.body&&(against(G.solids,c)||against(G.footCars,c))
  const near=nearFor(state,look,performance.now()/1000)
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
})
testApi({nearPlane:{get near(){return camera.near},get look(){return {...look}}}})
