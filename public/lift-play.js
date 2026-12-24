// What playing with a lift's buttons needs in every house (office-core.js, mall-lift.js): where a button is on the screen,
// and a finger on it.
import {T} from './art.js'
import {camera,canvas,ui,down} from './game.js'

const spot=new T.Vector3()
// The place (x,y,z) of the world on the screen, or null when it is behind the camera.
export function onScreen(x,y,z,box=canvas.getBoundingClientRect()){
  spot.set(x,y,z).project(camera)
  return spot.z>1?null:{x:box.left+(spot.x+1)/2*box.width,y:box.top+(1-spot.y)/2*box.height}
}
// A finger on one of list(): the nearest one to where it touched, unless it was turning the view. at(o,box): its place on
// the screen; run(o).
export function tapped(list,at,run,most=44){
  let tap=null
  // On the picture itself or on the thumb stick's half of it, not on a button of the page.
  addEventListener('pointerdown',e=>{tap=e.pointerType==='touch'&&(e.target===canvas||e.target.classList?.contains('stick'))?{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}:null})
  addEventListener('pointerup',e=>{
    if(!tap||tap.id!==e.pointerId||performance.now()-tap.t>450||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>14||ui.modal||down())return
    const all=list();if(!all?.length)return
    const box=canvas.getBoundingClientRect();let best=null,d=most
    for(const o of all){const q=at(o,box),far=q&&Math.hypot(q.x-e.clientX,q.y-e.clientY);if(q&&far<d){d=far;best=o}}
    if(best)run(best)
  })
}
