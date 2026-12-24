// B1249: what stands and drives close by, for the wet ground's mirror (street-mirror-rules.js). contact.js, which goes
// through everything on the ground round the camera each frame anyway, hands it in; the nearest go into uniforms that
// the wet ground and the puddles share. Nothing is gathered while the ground is dry or on the tiers without the
// panorama of the houses. B1265: by the water the same boxes are mirrored in it at any time, and boats.js and ships.js add
// their boats, posts and jetties (sources, thing()).
import * as T from './vendor/three.module.min.js'
import {cityMirror} from './city-mirror.js'
import {hulls} from './thing-rules.js'
import {BOXES,MOST,REACH,SIZE,FOLK,THIN,shelf,windows,walls} from './street-mirror-rules.js'

export const street={...cityMirror,cityShare:{value:new T.Vector2(0,1)},boxes:{value:0},boxAt:{value:new Float32Array(BOXES*4)},boxTurn:{value:new Float32Array(BOXES*4)},boxLook:{value:new Float32Array(BOXES*4)},
  folkAt:{value:new Float32Array(BOXES*4).fill(-1)},folkPose:{value:new Float32Array(BOXES*4)}} // B1961
const figures=[] // B1961: the people handed in this frame, by the number their boxes keep
const list=shelf(),paint=new T.Color(),state={on:true,cap:BOXES,open:false}
let eye=null,fx=0,fz=0
// A new frame: camera, whether the ground is wet, the quality level.
export function begin(camera,wet,level,lit=0,day=1){
  list.clear();figures.length=0
  state.cap=MOST[level]??0
  state.open=state.on&&wet&&state.cap>0&&cityMirror.cityOn.value>0
  if(!state.open)return
  const e=camera.matrixWorld.elements
  street.cityShare.value.set(windows(lit),walls(day))
  eye=camera.position;fx=-e[8];fz=-e[10]
}
// Called with the camera's place while the boxes are gathered.
export const sources=[]
function put(x,y,z,h,a,hw,hl,kind,who=-1){
  const dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz)-Math.abs(hl)
  // What stands behind the camera is mirrored nowhere it looks.
  if(d>REACH||dx*fx+dz*fz<-Math.abs(hl)-4)return
  list.put(x,y,z,h,a,hw,hl,paint.r,paint.g,paint.b,kind,d,state.cap,who)
}
export function vehicle(type,x,y,z,a,colour,length){
  if(!state.open)return
  const h=hulls[type],thin=THIN[type],big=type==='Bus'||type==='Tram'
  colour=thin?.[2]??colour
  if(colour==null)paint.setRGB(.28,.3,.33);else paint.set(colour)
  put(x,y,z,big?3.1:thin?.[1]??h?.high??1.45,a,big?1.25:thin?.[0]??(h?.size[0]??1.8)*.47,big?(length||12)/2:(h?.size[1]??4.4)*.48,h&&h.size[0]<1.1?-1:1)
}
// A thing in or over the water: a post, a hull, a jetty's deck (hangs: nothing of it under y).
export function thing(x,y,z,h,a,hw,hl,colour,hangs=false){
  paint.set(colour);put(x,y,z,h,a,hw,hangs?-hl:hl,-1)
}
// o: where they stand and how they are turned; body: the figure itself (person-art.js), if it is not o. The wet road and the
// water show them as a box in the colour of their clothes, a puddle in their shape. up: how high they stand on what they ride.
const plain=[0x2b2f3a,0xc58254,0x4a5568,0x2f3440],coat=new T.Color()
export function person(o,body=o,up=0){
  if(!state.open)return
  const {x,z}=o.position,y=o.position.y+up,f=body.userData,scale=body.scale.y,[,,top,low]=f.palette||plain
  paint.set(low).lerp(coat.set(top),.55)
  // Lying after a fall: low and long.
  if(Math.abs(o.rotation.x)+Math.abs(o.rotation.z)+Math.abs(body.rotation.x)+Math.abs(body.rotation.z)>.8)return put(x,y,z,.35,o.rotation.y,.25,.85,-1)
  figures.push(f);put(x,y,z,FOLK.size*scale,o.rotation.y+(body===o?0:body.rotation.y),.2,.14,-1,figures.length-1)
}
export function end(){
  if(state.open)for(const f of sources)f(eye)
  const n=street.boxes.value=state.open?list.fill(street.boxAt.value,street.boxTurn.value,street.boxLook.value,state.cap):0
  const at=street.folkAt.value,pose=street.folkPose.value
  for(let i=0,j=0;i<n;i++,j+=4){
    const f=figures[list.data[i*SIZE+13]];at[j]=-1
    if(!f)continue
    const [hair,skin,top,low]=f.palette||plain,q=f.joints
    at[j]=top;at[j+1]=low;at[j+2]=skin;at[j+3]=hair
    pose[j]=q?.legs?.[0]?.rotation.x||0;pose[j+1]=q?.legs?.[1]?.rotation.x||0;pose[j+2]=q?.arms?.[0]?.rotation.x||0;pose[j+3]=q?.arms?.[1]?.rotation.x||0
  }
}
export {state as mirrorState}
