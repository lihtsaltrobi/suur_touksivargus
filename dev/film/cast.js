// B1999: the people of the film „Viimane laeng“: how each looks in the game's own figure (appearance.js names the numbers).
// All of them are made up. dress: pieces of our own hung on the joints, {head, body, arms, forearms}.
import {T,box,cyl,orb} from '/art.js'

const cloth=(g,color,x,y,z,w,h,d)=>{const m=box(g,color,x,y,z,w,h,d);return m}
export const cast={
  // A thin man in a washed-out dark green coat; the mustard hat is what one finds him by in the dark.
  rasmus:{look:0,profile:{model:0,skin:0,hair:0,hairColor:0,gear:1,bag:3,tall:5,mass:5,coat:0xe0a526,fit:[6,8,0,2,2,10]}},
  // Rasmus's friend: broad, a long dark coat, always gloves.
  tauri:{look:1,profile:{model:0,skin:0,hair:0,hairColor:4,gear:0,bag:3,tall:7,mass:10,coat:0x2c4a63,scarf:1,fit:[9,2,1,2,2,2]},gloves:0x1b1a1f},
  liis:{look:0,profile:{model:1,skin:0,hair:1,hairColor:5,gear:4,bag:2,jewel:0,tall:4,mass:3,coat:0xa63a32,fit:[9,6,0,2,2,2]}},
  // Rasmus's mother, who drives the night tram.
  helve:{look:2,profile:{model:1,skin:0,hair:3,hairColor:6,gear:0,bag:3,jewel:3,coat:0x2d5a86,fit:[5,3,1,2,1,2]}},
  // The old lady of Soo street.
  linda:{look:2,profile:{model:1,skin:2,hair:3,hairColor:6,gear:0,bag:3,jewel:1,coat:0xc46a8c,tall:1,mass:6,fit:[7,0,4,10,1,10]}},
}
// Gloves on the hands: the figure is one skinned mesh (weld.js); its corners that hang on a lower arm and have the skin's
// colour are painted. A figure is made anew when it changes, so every mesh is looked at once.
export function dressUp(q,o){
  if(!q.gloves)return
  const dark=new T.Color(q.gloves),fore=o.body.userData.joints.forearms
  o.body.traverse(m=>{
    if(!m.isSkinnedMesh||m.userData.glove)return
    m.userData.glove=true
    const c=m.geometry.attributes.color,on=m.geometry.attributes.skinIndex,bones=m.skeleton.bones.map(b=>fore.includes(b));if(!c||!on)return
    m.geometry=m.geometry.clone();const k=m.geometry.attributes.color
    for(let i=0;i<k.count;i++)if(bones[on.getX(i)]&&k.getX(i)>.2&&k.getX(i)>k.getZ(i)*1.25)k.setXYZ(i,dark.r,dark.g,dark.b)
  })
}
