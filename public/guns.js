import {group,box,cyl,ink} from './art.js'

// Weapons in the right hand. The arm hangs along -y, so the barrel follows it
// down and points ahead once the arm is raised. The sights face -z.
const steel=0x4b5160,wood=0x8a5632
const shapes=[
  g=>{box(g,ink,0,-.02,.03,.07,.11,.19);box(g,steel,0,-.15,-.05,.07,.32,.08)},
  g=>{box(g,ink,0,-.02,.04,.07,.1,.2);box(g,steel,0,-.15,-.05,.09,.55,.11);box(g,ink,0,-.2,.08,.06,.1,.26);box(g,ink,0,-.53,-.05,.04,.28,.04);box(g,ink,0,.2,-.02,.07,.22,.12)},
  g=>{box(g,wood,0,.17,0,.08,.36,.13);box(g,steel,0,-.12,-.05,.09,.3,.12);for(const d of [-1,1])box(g,steel,d*.028,-.55,-.07,.05,.66,.05);box(g,wood,0,-.45,-.02,.1,.24,.07)},
  g=>{box(g,0x47543f,0,.15,0,.08,.4,.14);box(g,0x47543f,0,-.18,-.04,.09,.4,.11);box(g,ink,0,-.72,-.06,.045,.75,.045);cyl(g,ink,0,-.12,-.15,.08,.32,.08)}
]
export function holdGun(body,index){
  const g=group(body.userData.joints.forearms[1],0,-.37,-.1)
  shapes[index]?.(g)
  return g
}
// Both hands come up and follow the view.
export function raiseArms(body,long){
  const {arms}=body.userData.joints
  arms[1].rotation.set(1.5,0,-.06)
  arms[0].rotation.set(long?1.35:1.42,0,long?.42:.36)
}
