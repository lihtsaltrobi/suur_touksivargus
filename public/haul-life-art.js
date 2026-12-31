// B2116: what stands by the road of a long haul: a spruce felled by a storm, the board of a check point, the escort car's lamps, the board of
// a rest stop. Each is one baked mesh or little more; the words on them are signs.
import {T,box,cyl,spire,orb,group,bake,sign,vehicle} from './art.js'

const steel=0x8e979f,ink=0x202838
// Lies along its own x, its foot at −length/2.
export function spruce(parent,long=9){
  const g=group(parent),bark=0x5d4029;g.name='Mahalangenud kuusk'
  spire(g,bark,0,.42,0,.62,long+.6,.52).rotation.z=-Math.PI/2
  const greens=[0x2f5a3a,0x37684a,0x2a5034];for(let i=0;i<7;i++){const x=-long/2+1.8+i*(long-2)/7,w=3-i*.33,q=spire(g,greens[i%3],x+.5,.62,0,w,1.9,w*.8);q.rotation.z=-Math.PI/2}
  for(let i=0;i<9;i++){const a=i*2.4,x=-long/2+1.4+i*.8,q=cyl(g,bark,x,.6+Math.sin(a)*.35,Math.cos(a)*.6,.08,1.3,.08);q.rotation.set(a,0,.6)}
  // The torn stump end, and chips.
  cyl(g,0xd9a766,-long/2-.32,.42,0,.6,.06,.5).rotation.z=Math.PI/2;for(let i=0;i<5;i++)box(g,0xc8955a,-long/2-.3-i*.12,.06,(i%3-1)*.3,.2,.06,.09).rotation.y=i
  bake(g,'haul-kuusk');return g
}
// A board on two legs with a lamp; faces +z of its own frame.
export function board(parent,text,back='#1f4e8c',ink2='#ffffff'){
  const g=group(parent);for(const x of [-.5,.5])box(g,steel,x,.7,0,.06,1.4,.06);box(g,ink,0,1.25,0,1.3,.62,.05);orb(g,0xf0a020,0,1.66,0,.16,.2,.16)
  for(const x of [-.5,.5])box(g,ink,x,.03,0,.1,.06,.6);bake(g,'haul-tahvel');sign(g,text,0,1.25,.04,1.2,.5,back,ink2);return g
}
export function cone(parent,x,z){const g=group(parent,x,0,z);box(g,0x2a2e33,0,.03,0,.42,.06,.42);spire(g,0xe8641c,0,.38,0,.34,.68,.34);cyl(g,0xf4f4f0,0,.36,0,.21,.12,.21);return bake(g,'haul-koonus')}
// The car that drives before a wide load.
export function escort(parent){
  const g=group(parent);vehicle(g,'Van',0xf2c230);const bar=group(g,0,2.32,-.2);box(bar,ink,0,0,0,1.5,.08,.24);for(const d of [-1,1])cyl(bar,0xf0901c,d*.55,.12,0,.26,.18,.26);box(bar,ink,0,.3,.3,1.7,.5,.05);bake(bar,'haul-saatja')
  sign(g,'LAI VEOS',0,2.62,.14,1.6,.42,'#f2c230','#202838');g.name='Saateauto'
  // The lamps that turn: two small bright ones, lit by turns.
  const lit=[-1,1].map(d=>{const m=new T.Mesh(new T.SphereGeometry(.17,8,6),lamp());m.position.set(d*.55,2.45,-.2);m.userData.own=true;g.add(m);return m})
  return {g,blink(t){lit[0].visible=t%.8<.4;lit[1].visible=!lit[0].visible}}
}
let glow=null;const lamp=()=>glow??=new T.MeshBasicMaterial({color:0xffa21f,toneMapped:false})
