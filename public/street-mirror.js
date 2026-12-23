// B1249: what stands and drives close by, for the wet ground's mirror (street-mirror-rules.js). contact.js, which goes
// through everything on the ground round the camera each frame anyway, hands it in; the nearest go into uniforms that
// the wet ground and the puddles share. Nothing is gathered while the ground is dry or on the tiers without the
// panorama of the houses. B1265: by the water the same boxes are mirrored in it at any time, and boats.js and ships.js add
// their boats, posts and jetties (sources, thing()).
import * as T from './vendor/three.module.min.js'
import {cityMirror} from './city-mirror.js'
import {hulls} from './thing-rules.js'
import {BOXES,MOST,REACH,shelf,windows,walls} from './street-mirror-rules.js'

export const street={...cityMirror,cityShare:{value:new T.Vector2(0,1)},boxes:{value:0},boxAt:{value:new Float32Array(BOXES*4)},boxTurn:{value:new Float32Array(BOXES*4)},boxLook:{value:new Float32Array(BOXES*4)}}
const list=shelf(),paint=new T.Color(),state={on:true,cap:BOXES,open:false}
let eye=null,fx=0,fz=0
// A new frame: camera, whether the ground is wet, the quality level.
export function begin(camera,wet,level,lit=0,day=1){
  list.clear()
  state.cap=MOST[level]??0
  state.open=state.on&&wet&&state.cap>0&&cityMirror.cityOn.value>0
  if(!state.open)return
  const e=camera.matrixWorld.elements
  street.cityShare.value.set(windows(lit),walls(day))
  eye=camera.position;fx=-e[8];fz=-e[10]
}
// Called with the camera's place while the boxes are gathered.
export const sources=[]
function put(x,y,z,h,a,hw,hl,kind){
  const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz)-Math.abs(hl)
  // What stands behind the camera is mirrored nowhere it looks.
  if(d>REACH||dx*fx+dz*fz<-Math.abs(hl)-4)return
  list.put(x,y,z,h,a,hw,hl,paint.r,paint.g,paint.b,kind,d,state.cap)
}
export function vehicle(type,x,y,z,a,colour,length){
  if(!state.open)return
  const h=hulls[type],big=type==='Bus'||type==='Tram'
  if(colour==null)paint.setRGB(.28,.3,.33);else paint.set(colour)
  put(x,y,z,big?3.1:h?.high??1.45,a,big?1.25:(h?.size[0]??1.8)*.47,big?(length||12)/2:(h?.size[1]??4.4)*.48,h&&h.size[0]<1.1?-1:1)
}
// A thing in or over the water: a post, a hull, a jetty's deck (hangs: nothing of it under y).
export function thing(x,y,z,h,a,hw,hl,colour,hangs=false){
  paint.set(colour);put(x,y,z,h,a,hw,hangs?-hl:hl,-1)
}
export function person(x,y,z){
  if(!state.open)return
  paint.setRGB(.13,.13,.16);put(x,y,z,1.72,0,.17,.17,-1)
}
export function end(){
  if(state.open)for(const f of sources)f(eye)
  street.boxes.value=state.open?list.fill(street.boxAt.value,street.boxTurn.value,street.boxLook.value,state.cap):0
}
export {state as mirrorState}
