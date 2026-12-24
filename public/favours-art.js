// B1795: the things of the favours (favours-play.js): made of the same simple shapes as the chores' (task-art.js), each
// baked once and shared. favours.js loads this file only when somebody who needs it stands near.
import {group,box,orb,cyl,spire,sign,bake,lit,vehicle,ink,white} from './art.js'
import {LAMP} from './lit-rules.js'

const steel=0x9aa6b2,wood=0xa5703d
const made=(parent,key,draw)=>{const o=group(parent);draw(o);return bake(o,'favour:'+key)}

export function phone(parent){
  const g=group(parent),lie=group(g,0,.05,0);lie.rotation.x=-Math.PI/2+.25
  made(lie,'phone',o=>{box(o,0xe0447a,0,0,0,.19,.36,.035);box(o,ink,0,.005,.019,.165,.32,.006);box(o,ink,-.05,.13,-.021,.06,.06,.01)})
  // Its screen, with who is calling, only while it rings.
  g.userData.face=sign(lie,'EMA',0,.02,.025,.15,.22,'#7ff2c0','#0c3a28')
  return g
}
export function cupOf(parent){
  return made(parent,'cup',o=>{cyl(o,0xf4f0e6,0,.08,0,.11,.16,.11);cyl(o,0x8a4f2a,0,.075,0,.116,.07,.116);cyl(o,0x3a2a22,0,.165,0,.12,.02,.12)})
}
export function hat(parent){
  return made(parent,'hat',o=>{cyl(o,0xc9a063,0,.02,0,.6,.03,.6);cyl(o,0xc9a063,0,.14,0,.35,.22,.37);cyl(o,0xb33a3a,0,.07,0,.365,.06,.385);box(o,0x2f7d5b,.18,.14,-.02,.03,.2,.07).rotation.z=-.3})
}
export function shopping(parent){
  return made(parent,'bag',o=>{box(o,0xd8c3a0,0,-.2,0,.32,.38,.2);for(const d of [-1,1])box(o,0x7b5a34,0,.03,d*.06,.18,.1,.015);orb(o,0xc9a06a,-.08,.01,0,.13,.11,.13);orb(o,0xc9a06a,.05,.02,.03,.12,.1,.12);cyl(o,0xb9773a,.1,.06,-.04,.06,.28,.06).rotation.z=.25})
}
export function parcel(parent){return made(parent,'parcel',o=>{box(o,0xc99a5b,0,0,0,.36,.24,.28);box(o,0xeedfb8,0,.121,0,.06,.004,.29);box(o,white,.08,.122,.05,.12,.004,.08);box(o,0x5c7fb8,.09,.125,.06,.08,.003,.03)})}
// A gull on its feet, wings apart from the body so that they beat.
export function gull(parent,big=false){
  const g=group(parent),body=group(g),wings=[]
  made(body,'gull',o=>{
    orb(o,0xf8f8f4,0,.2,0,.17,.17,.4);orb(o,0xf8f8f4,0,.32,-.17,.13,.14,.15);orb(o,0xf8f8f4,0,.262,-.135,.115,.17,.17);orb(o,0xaab3bd,0,.225,.05,.16,.12,.34);box(o,0x2b2f36,0,.22,.25,.1,.03,.14)
    spire(o,0xf0b429,0,.31,-.28,.045,.13,.045).rotation.x=-Math.PI/2;box(o,0xd6402b,0,.29,-.3,.015,.015,.02)
    for(const d of [-1,1]){orb(o,ink,d*.055,.345,-.215,.022,.026,.022);box(o,0xe8a33b,d*.04,.06,.01,.016,.13,.016);box(o,0xe8a33b,d*.04,.008,-.03,.05,.012,.08)}
  })
  for(const d of [-1,1]){
    const w=group(g,d*.07,.25,.02);wings.push(w)
    made(w,'gullwing'+d,o=>{box(o,0xaab3bd,d*.17,0,.01,.34,.025,.2);box(o,0xaab3bd,d*.42,0,.04,.2,.02,.14);box(o,0x2b2f36,d*.55,0,.06,.1,.02,.1)})
  }
  if(big)g.scale.setScalar(1.55)
  g.userData.flap=(t,fly)=>{for(const [i,w] of wings.entries()){const d=i?1:-1;w.rotation.z=fly?d*.75*Math.sin(t*13):-d*1.35;w.rotation.y=fly?0:d*.9;w.scale.x=fly?1:.55}}
  g.userData.flap(0,false)
  return g
}
export function table(parent,n=10){
  const g=group(parent),pies=[]
  made(g,'table',o=>{box(o,0xf4ead8,0,.82,0,1.9,.05,.8);for(const [x,z] of [[-.85,-.3],[.85,-.3],[-.85,.3],[.85,.3]])box(o,wood,x,.41,z,.06,.82,.06);for(let i=0;i<6;i++)box(o,i%2?0xd8434e:white,-.79+i*.316,.74,-.405,.316,.2,.012)})
  for(let i=0;i<n;i++)pies.push(made(group(g,-.72+(i%5)*.36,.87,i<5?-.17:.19),'pie',o=>{orb(o,0xd08a3e,0,.03,0,.27,.13,.18);orb(o,0xe9b566,0,.07,0,.18,.07,.11);for(const x of [-.06,0,.06])box(o,0x9c5c24,x,.105,0,.012,.01,.08)}).parent)
  sign(g,'PIRUKAD',0,.5,-.42,1.1,.26,'#8a2f3a','#ffffff').rotation.y=Math.PI
  g.userData.pies=pies;return g
}
// A street lamp with its bulb out and a ladder against it. The ladder has its foot at the origin of its own group.
export function lamp(parent){
  const g=group(parent),ladder=group(g,0,0,-.75)
  made(g,'lamp',o=>{cyl(o,0x2e3a46,0,1.9,0,.11,3.8,.11);cyl(o,0x2e3a46,0,.15,0,.26,.3,.26);box(o,0x2e3a46,0,3.8,-.2,.08,.07,.55);cyl(o,0x2e3a46,0,3.86,-.42,.42,.07,.42)})
  const dark=orb(g,0x6b7078,0,3.72,-.42,.26,.24,.26),bulb=lit(g,0xffe9a8,LAMP,0,3.72,-.42,.28,.26,.28)
  const lean=group(ladder);lean.rotation.x=.21
  made(lean,'ladder',o=>{for(const d of [-1,1])box(o,steel,d*.24,1.62,0,.05,3.25,.07);for(let i=0;i<11;i++)cyl(o,0xc3ccd6,0,.2+i*.29,0,.035,.48,.035).rotation.z=Math.PI/2})
  if(bulb)bulb.visible=false
  Object.assign(g.userData,{ladder,lean,on(v){dark.visible=!v;if(bulb)bulb.visible=v}});return g
}
export function kiosk(parent){
  const g=group(parent)
  made(g,'kiosk',o=>{
    box(o,0x2f7d5b,0,.55,0,2.5,1.1,1.7);box(o,0x2f7d5b,0,2.3,0,2.5,.3,1.7);for(const x of [-1.2,1.2])for(const z of [-.8,.8])box(o,0x24614a,x,1.6,z,.12,1.2,.12)
    box(o,0x24614a,0,1.6,.82,2.4,1.2,.05);for(const x of [-1.23,1.23])box(o,0x2f7d5b,x,1.6,.3,.05,1.2,1);box(o,0xf0e6cf,0,1.12,-.95,2.6,.07,.34)
    box(o,0xd8434e,0,2.52,-.25,2.8,.12,2.4);for(let i=0;i<7;i++)box(o,i%2?0xd8434e:white,-1.2+i*.4,2.38,-1.43,.4,.18,.03)
    for(let i=0;i<4;i++)box(o,[0xf2c14e,0x4988ff,0xe58fb0,0x72c472][i],-.95+i*.24,1.27,-.9,.16,.22,.1)
  })
  sign(g,'KIOSK „OOTA VEEL”',0,2.3,-.87,2.2,.26,'#f0e6cf','#24614a').rotation.y=Math.PI
  return g
}
export function streetSign(parent,name){
  const g=group(parent)
  made(g,'post',o=>{cyl(o,steel,0,.99,0,.07,1.98,.07);cyl(o,0x6b7480,0,.03,0,.24,.06,.24)})
  // Street names in blue and white on both sides, on top of the post (B1965: it went up through the middle letters).
  const w=Math.max(1,.3+name.length*.11)
  box(g,0x1b4fa0,0,2.15,0,w+.06,.36,.03)
  sign(g,name,0,2.15,-.02,w,.3,'#1b4fa0','#ffffff').rotation.y=Math.PI;sign(g,name,0,2.15,.02,w,.3,'#1b4fa0','#ffffff')
  return g
}
// What the magnet finds: 0 a rubber boot, 1 an old election poster, 2 the scooter.
export function find(parent,i){
  const g=group(parent)
  if(i===0)made(g,'boot',o=>{cyl(o,0x2f8f4e,0,.26,.04,.17,.36,.18);orb(o,0x2f8f4e,0,.08,-.08,.18,.17,.36);box(o,0xe8d35a,0,.012,-.07,.17,.025,.36);cyl(o,0x24703d,0,.44,.04,.185,.03,.195)})
  else if(i===1){made(g,'poster',o=>{box(o,wood,0,.45,.02,.06,.95,.04);box(o,white,0,.75,0,.95,.66,.03);box(o,0x4a8f5a,.3,.5,-.018,.2,.05,.01)});sign(g,'UJUME VÄLJA!',0,.84,-.02,.86,.2,'#ffffff','#c02b38').rotation.y=Math.PI;sign(g,'nr 317',0,.62,-.02,.4,.13,'#ffffff','#1b4fa0').rotation.y=Math.PI}
  else{vehicle(g,'Bolt',0x29c46a);for(const [x,y,z] of [[.05,.5,-.3],[-.06,.25,.1],[.1,.95,-.42]])orb(g,0x3d6b35,x,y,z,.16,.05,.1)}
  return g
}
export function magnet(parent){return made(parent,'magnet',o=>{cyl(o,0xc02b38,0,.03,0,.2,.06,.2);cyl(o,steel,0,.07,0,.1,.04,.1)})}
// Where to: a slim post of light with a word over it.
export function marker(parent,text){
  const g=group(parent);cyl(g,0xffcf21,0,1.2,0,.05,2.4,.05);sign(g,text,0,2.6,0,Math.max(.9,.4+text.length*.15),.34,'#ffcf21','#2a2014',true);return g
}
