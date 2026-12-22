// B1888: whoever rides a lift, the player and everyone else alike: sitting on a chair of their own that hangs from the
// cable, or standing on the snow and holding the T-bar or the button bar, its rope going up to the cable. slopes.js calls
// it for every figure near a slope; ski-crowd.js leaves out the empty chair or bar that would hang in the same place.
import {T} from './prims-art.js'
import {skier} from './ski-pose.js'
import {shape,material,has,collector} from './ski-model.js'
import {hills} from './ski-park.js'
import {kindOf,cable,feet,types,beside} from './ski-lift-rules.js'

const shapes=new Map()
const shared=(key,make)=>{if(!shapes.has(key))shapes.set(key,make());return shapes.get(key)}
export const accentOf=area=>({accent:hills[area.name].accent})
// The rope from the bar up to the grip: 1 m along y, stretched.
export const ropeShape=()=>{const c=collector();c.bar([0,0,0],[0,1,0],.016,0x2b323d,3);return c.geometry()}
export const ropeFrom=[2.02,-.74],ropeAhead=1.3 // metres up and along from the skis where it starts; how far ahead the grip is
const up=new T.Vector3(0,1,0),way=new T.Vector3()
function part(o,key,make){
  const m=new T.Mesh(shared(key,make),material);m.castShadow=m.receiveShadow=true;m.userData.tileGeometry=false;o.add(m);return m
}
// on: {q, d} from ski-lift-rules.js riding(), or null. s: the skis' angles (ski-tricks-rules.js unpack). area: the hill.
export function onLift(o,on,s,ride,area,ground){
  const gear=o.liftGear,kind=on&&has()?kindOf(on.q):''
  if(gear&&gear.key!==(kind&&kind+area.name)){for(const m of gear.list)m.removeFromParent();o.liftGear=null;if(o.poles)for(const g of o.poles)g.visible=true}
  if(!on)return
  const k=kindOf(on.q),body=o.body,j=body.userData.joints,skis=o.bike
  if(kind&&kind!=='carpet'&&!o.liftGear){
    const name=area.name,list=kind==='chair'?[part(o,'chair'+name,()=>shape('chair',accentOf(area)))]
      :[part(o,kind+name,()=>shape(kind==='tbar'?'tgear':'pgear',accentOf(area))),part(o,'rope',ropeShape)]
    o.liftGear={key:kind+name,list}
  }
  if(k==='chair'){
    // The hips on the seat, thighs forward, the shins down, the skis under the feet, the hands on the bar.
    const hang=types.chair.seat+feet
    if(o.liftGear)o.liftGear.list[0].position.set(0,hang,0)
    if(skis){skis.rotation.set(0,0,0);skis.position.set(0,0,-.40)}
    body.position.y=feet+.12-.91*body.scale.y;body.position.z=.06+(skis?.40:0);body.rotation.set(0,0,0)
    for(let i=0;i<2;i++){
      const side=i?1:-1
      j.legs[i].rotation.set(1.45,0,side*.04);j.shins[i].rotation.set(-1.45,0,0)
      j.arms[i].rotation.set(.72,0,side*.05);j.forearms[i].rotation.set(.75,0,0)
    }
    j.body.rotation.set(-.02,0,0);if(o.poles)for(const g of o.poles)g.visible=false
    return
  }
  const a=beside(on.q,Math.max(0,on.d-1),0),b=beside(on.q,Math.min(on.q.length,on.d+1),0),pitch=Math.atan2(ground(b.x,b.z)-ground(a.x,a.z),Math.hypot(b.x-a.x,b.z-a.z)||1)
  if(skis)skier(o,ride,{...s,pitch,yaw:0,lean:0,crouch:0,grab:0})
  if(k==='carpet')return
  j.body.rotation.set(-.02,0,0)
  if(k==='plate')for(let i=0;i<2;i++){const side=i?1:-1;j.arms[i].rotation.set(i?1.25:.95,0,-side*.30);j.forearms[i].rotation.set(i?1.05:1.15,0,0)}
  else{j.arms[1].rotation.set(.95,0,.08);j.forearms[1].rotation.set(1.25,0,0);j.arms[0].rotation.set(.3,0,-.2);j.forearms[0].rotation.set(.5,0,0)}
  if(o.poles)for(const g of o.poles)g.visible=false
  if(!o.liftGear)return
  const [bar,rope]=o.liftGear.list,c=Math.cos(pitch),n=Math.sin(pitch),y=ropeFrom[0]*c-ropeFrom[1]*n,z=ropeFrom[0]*n+ropeFrom[1]*c
  bar.rotation.x=pitch;rope.position.set(0,y,z)
  way.set(0,cable(on.q,Math.min(on.q.length,on.d-z+ropeAhead))-o.position.y-y,-ropeAhead)
  rope.scale.y=way.length();rope.quaternion.setFromUnitVectors(up,way.normalize())
}
