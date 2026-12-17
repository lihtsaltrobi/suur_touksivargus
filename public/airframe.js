// Both aircraft face +X in their local frame. Bake the rigid shell separately
// from the rotor pivots, lettering and the pilot's transparent canopy.
import {T,bake,group,box,orb,cyl,sign,ink,white} from './art.js'

const canopy=new T.MeshStandardMaterial({color:0x9fdcff,transparent:true,opacity:.46,roughness:.2})

export function airframe(frame,rescue){
  const paint=rescue?0xef4e39:0x1d8a99,trim=rescue?white:0xffc21a
  const key=rescue?'rescue':'kiil'
  orb(frame,paint,0,0,0,4.4,2.1,2.35)
  box(frame,paint,-3,.29,0,4,.46,.49)
  box(frame,trim,-4.7,.76,0,.71,1.58,.26).rotation.z=.28
  box(frame,paint,-4.36,.41,0,.51,.092,2.04)
  box(frame,ink,0,1.1,0,.21,.94,.21)
  cyl(frame,ink,0,1.38,0,.42,.119,.42)
  box(frame,trim,-.22,.96,0,1.63,.32,.82)
  for(const s of [-1,1]){
    box(frame,ink,0,-1.36,s*.78,3.54,.12,.14)
    box(frame,ink,1.9,-1.267,s*.78,.41,.122,.14).rotation.z=.49
    for(const x of [-1,1])box(frame,ink,x,-1,s*.78,.13,.8,.14)
    box(frame,trim,-.32,-.382,s*1.042,2.15,.152,.091)
    box(frame,ink,-.69,.294,s*1.052,.684,.51,.066)
    box(frame,0x44698a,-.69,.294,s*1.093,.575,.412,.035)
    box(frame,trim,-.066,.262,s*1.121,.094,.87,.082).rotation.z=.18
    box(frame,ink,-.497,-.09,s*1.148,.244,.056,.055)
    box(frame,trim,-3.692,.286,s*.25,.205,.48,.034).rotation.z=.28
    cyl(frame,ink,-1.332,.68,s*.476,.286,.632,.286).rotation.z=1.57
    if(rescue){
      box(frame,white,-1.303,.032,s*.959,.175,.633,.096)
      box(frame,white,-1.303,.032,s*.959,.619,.175,.096)
    }
  }
  if(rescue){
    orb(frame,0x36688b,1,.26,0,2.68,1.52,2.28)
    orb(frame,0x2f7fff,.44,1.223,0,.35,.29,.35)
  }
  orb(frame,white,1.766,-.404,0,.354,.266,.348)
  bake(frame,key+'-frame')
  if(!rescue)orb(frame,paint,1,.26,0,2.68,1.52,2.28).material=canopy
  for(const s of [-1,1]){
    const label=rescue?sign(frame,'PÄÄSTE',-2.71,.295,s*.261,1.57,.412,'#ffffff','#d94f38')
      :sign(frame,'KIIL',-2.525,.295,s*.261,1.158,.407,'#1d8a99','#ffc21a')
    label.rotation.y=s>0?0:Math.PI
  }
  const rotor=group(frame,0,1.57,0),tail=group(frame,-4.9,.9,.217)
  for(const angle of [0,Math.PI/2]){
    const blade=group(rotor,0,0,0,angle)
    box(blade,ink,0,0,0,8.35,.07,.29)
    for(const d of [-1,1])box(blade,trim,d*4.33,0,0,.34,.07,.29)
  }
  cyl(rotor,0xb4c1cc,0,.044,0,.43,.13,.43)
  box(tail,ink,0,0,0,1.2,.16,.054)
  for(const d of [-1,1])box(tail,trim,d*.68,0,0,.16,.16,.054)
  cyl(tail,paint,0,0,0,.219,.242,.219).rotation.x=1.57
  bake(rotor,key+'-rotor')
  bake(tail,key+'-tail')
  return {rotor,tail}
}
