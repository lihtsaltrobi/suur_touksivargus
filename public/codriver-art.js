// B1953: Kaardi-Heldur with his paper map, one drawn object like everybody else (person-art.js figure): the map is a part
// of him, so it costs no draw call of its own. In the seat he holds it before him, and his arms show his mood.
import {T,box,person,faceOf} from './art.js'
import {look} from './codriver-rules.js'
import {setHead} from './head-turn-rules.js'

const paper=0xf3ead2
export function navigator(g){
  const o=person(g,look.index,look.profile,false,faceOf(look.index,look.profile)),{body}=o.userData.joints
  // The sheet in two leaves, folded a little, held out before the chest; the roads, a lake and a wood on it.
  for(const s of [-1,1]){
    const leaf=new T.Group();leaf.position.set(0,1.27,-.47);leaf.rotation.set(-.55,s*.16,0);body.add(leaf)
    box(leaf,paper,s*.15,0,0,.3,.34,.008)
    for(const [c,x,y,w,h,a] of s<0
      ?[[0xd5493f,.16,.03,.26,.018,.25],[0x6fb0d8,.09,-.1,.1,.07,0],[0x9a9a92,.14,.1,.2,.01,-.5]]
      :[[0xd5493f,.14,.06,.25,.018,.1],[0x86b76a,.2,-.08,.13,.12,0],[0x9a9a92,.1,-.03,.22,.01,1.2]])
      for(const z of [-.006,.006])box(leaf,c,s*x,y,z,w,h,.004).rotation.z=a
  }
  o.userData.join()
  return o
}
// Where his arms are, after animate(): the map in both hands; hurt he shakes his head over it, shouting he waves an arm,
// sulking he sits with the arms crossed and looks out of the window. speaking: a line stands in his bubble.
export function pose(o,mood,t,speaking,seated=true){
  const {body,arms,forearms,head}=o.userData.joints,wave=mood===2&&speaking?Math.sin(t*13):0
  if(mood>=3){
    for(const i of [0,1]){const s=i?-1:1;arms[i].rotation.set(.62,0,s*.28);forearms[i].rotation.set(.75,0,s*1.15)}
    if(seated)body.rotation.y=-.35
    if(head)setHead(head,-.75,0)
    return
  }
  for(const i of [0,1]){const s=i?-1:1;arms[i].rotation.set(.78,0,s*.05);forearms[i].rotation.set(.72,0,s*.12)}
  if(wave||mood===2&&speaking){arms[0].rotation.set(1.75+wave*.3,0,-.35);forearms[0].rotation.set(.5+wave*.25,0,0)}
  body.rotation.z=mood&&speaking?Math.sin(t*9)*.03*mood:0
  if(head)setHead(head,speaking?.55+(mood===1?Math.sin(t*6)*.18:0):Math.sin(t*.7)*.12,speaking?0:-.22) // about the neck: the joint stands at the feet
}
