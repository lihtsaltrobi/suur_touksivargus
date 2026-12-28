// B2063: walking out of a room through its door. A way out stands on a wall: x,z the middle of the opening at the wall's
// inner face, a the way it faces into the room (local +z), half its half width. One is out after pushing against it for a
// moment; not by the key still held from walking in, and in the middle of a round only by leaning on it. Pure, for rooms.js,
// dev/doors-out.mjs and the tests.
export const reach=.62,hold=.14,lean=1.3,calm=.5,margin=.12
export const inTheRound='Voor käib · lükka ust edasi, kui tahad lahkuda'
// How far along the wall and off it a point is: along() and off() instead of an object, for they are asked every frame.
export const along=(d,x,z)=>(x-d.x)*Math.cos(d.a)-(z-d.z)*Math.sin(d.a)
export const off=(d,x,z)=>(x-d.x)*Math.sin(d.a)+(z-d.z)*Math.cos(d.a)
// Whether a wish to go (gx,gz) points at the door's wall, and whether it is made at the door itself.
export const toward=(d,gx,gz)=>-(gx*Math.sin(d.a)+gz*Math.cos(d.a))>.5*Math.hypot(gx,gz)&&(gx!==0||gz!==0)
export const pushing=(d,x,z,gx,gz)=>toward(d,gx,gz)&&Math.abs(along(d,x,z))<d.half+margin&&off(d,x,z)<reach&&off(d,x,z)>-1
export const fresh=()=>({age:0,armed:false,held:0,told:false})
// One frame: '' nothing, 'hint' say that a round is on, 'out' go. Who is against the door already when the first half second
// is over (the key held since walking in) lets go of it first.
export function step(s,dt,push,busy){
  s.age+=dt
  if(!s.armed){if(s.age>calm&&!push)s.armed=true;return ''}
  if(!push){s.held=0;s.told=false;return ''}
  s.held+=dt
  if(s.held<hold)return ''
  if(busy&&s.held<lean){if(s.told)return '';s.told=true;return 'hint'}
  s.armed=false;s.held=0;s.age=0
  return 'out'
}
// The way to face outside: away from the walls round the spot, or null when none is near. hit(x,z): is a wall there.
export function outward(x,z,hit){
  for(let r=.4;r<=6;r+=.4){
    let u=0,v=0
    for(let i=0;i<24;i++){const a=i/24*Math.PI*2,s=Math.sin(a),c=Math.cos(a);if(hit(x+s*r,z+c*r)){u+=s;v+=c}}
    if(Math.hypot(u,v)>.5)return Math.atan2(u,v)
  }
  return null
}
// The games with no door on purpose, and how one leaves them besides X.
export const open={duel:'poksiring tänaval, värav viib välja',hiphop:'festival väljas, eemale kõndides oled väljas',laulupidu:'laululava väljas',jaakeegel:'jää tiigil',
  lembitu:'lahinguväli 1217, hüpe lõpeb ise',race:'sõidurada autos',skate:'rulapark rulal',tehvandi:'hüppemägi suuskadel',kaevandus:'rong, lõppjaamas E üles',tunnel:'trepid tänavale'}
