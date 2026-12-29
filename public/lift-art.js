// The parts of a lift's picture that every house's has (office-core-art.js, mall-lift-art.js), in a frame with x = u, z = v:
// the panel with its buttons, the number of the floor, and one mesh each for all the leaves and all the lamps.
import {T,group,box,sign,ink,white,batch,bakedGeometry,painted} from './art.js'

const dark=0x2f4654,steel=0xb9c3c8,quarter=Math.PI/2
const many=(g,geo,mat,n)=>{
  const m=new T.InstancedMesh(geo,mat,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.userData.byBox=true;m.castShadow=false
  for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(0xffffff))
  g.add(m);return m
}
let unit=null,round=null
const lampMat=new T.MeshBasicMaterial(),M=new T.Matrix4(),at=new T.Vector3(),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),quarter),none=new T.Quaternion(),size=new T.Vector3(),tone=new T.Color()
// n leaves of doors: set(i,u,y,v,h,w) puts one up, y its lower edge, v its middle.
export function leaves(g,n,colours=[0xb7c4ca,0xa9b7be]){
  unit??=(()=>{const o=new T.Group();box(o,white,0,0,0,1,1,1);return bakedGeometry([o])})()
  const m=many(g,unit,painted,n)
  for(let i=0;i<n;i++)m.setColorAt(i,tone.set(colours[i%2]))
  return {set(i,u,y,v,h,w){m.setMatrixAt(i,M.compose(at.set(u,y+h/2,v),none,size.set(.05,h,w)))},done(){m.instanceMatrix.needsUpdate=true}}
}
// n round lamps that look along +u: set(i,u,y,v,size,colour).
export function lamps(g,n){
  round??=new T.CylinderGeometry(.5,.5,1,18)
  const m=many(g,round,lampMat,n)
  return {set(i,u,y,v,big,colour){m.setMatrixAt(i,M.compose(at.set(u,y,v),turn,size.set(big,.05,big)));m.setColorAt(i,tone.set(colour))},done(){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}
}
export const lit={on:0xffb52e,off:0xdfe6e8}
// The colour and size of a button b of the car; looked: the one meant.
export const buttonLook=(b,looked,on)=>[b===looked?.21:.17,on?lit.on:b===looked?0xffffff:b.said?0x7f8b91:b.bell?0xe0705c:lit.off]
// The floors' numbers as signs of which one is seen: show(text).
export function digits(g,shown,x,y,z){
  const all=shown.map(t=>{const s=sign(g,t,x,y,z,.3,.26,'#101418','#ffb347');s.rotation.y=quarter;s.visible=false;return s})
  return text=>all.forEach((s,i)=>{s.visible=shown[i]===text})
}
// The plate on the car's wall and what each button is, into g (merged by the caller). wide: of a floor's name.
export function plate(g,panel,buttons,note,wide=.34,narrow=.34){
  box(g,steel,panel.u-.01,panel.y,panel.v,.03,panel.h,panel.w);box(g,dark,panel.u+.008,panel.y,panel.v,.01,panel.h-.08,panel.w-.08)
  for(const b of buttons){
    const small=b.open||b.bell,w=small?narrow:wide
    sign(g,b.open?'LAHTI':b.bell?'KELL':b.text,panel.u+.02,panel.y+b.y,panel.v-b.v-.11-w/2,w,.11,'#2f4654',b.said?'#8fa0a9':'#ffffff').rotation.y=quarter
  }
  if(note)sign(g,note,panel.u+.02,panel.y+(panel.note??-.57),panel.v,Math.min(1.05,panel.w-.1),.105,'#2f4654','#ffd98a').rotation.y=quarter
}
// The numbers on the buttons, before their lamps; a group of its own.
export function faces(g,panel,buttons){
  const f=group(g)
  for(const b of buttons)sign(f,b.open?'‹›':b.bell?'♪':b.id,panel.u+.066,panel.y+b.y,panel.v-b.v,.13,.13,'#00000000','#1b2329').rotation.y=quarter
  batch(f)
}
// The plate behind a call button.
export const callPlate=(g,u,y,v)=>box(g,ink,u,y,v,.04,.34,.16)
