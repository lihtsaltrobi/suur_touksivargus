// B2111: the city's sorting plant (sites.jaam of waste-story-places.js), how it looks: a tin hall open to the street with a belt through it, and four
// machines that each stand on rails and are moved to where the owner wants them. The hall is baked by waste-story-art.js; what moves is
// waste-plant.js. u along the belt, the way the rubbish goes; v to the street.
import {box,cyl,orb,group,bake,sign} from './art.js'
import {hall,belt,desk} from './waste-plant-rules.js'
const dark=0x2b3038,steel=0x8e979f,concrete=0x9b988f,signal=0xffa21f,white=0xf4f1e8,wood=0x9a6f45,black=0x17191d,PI=Math.PI
export function plantHall(m,y,o,shell,floor){
  const {w,d,h,gate}=hall,W=w/2,D=d/2,tin=0x7d9488,rib=0x6f867a
  box(floor,0xa09d94,0,y(0,0)+.03,0,w,.12,d);for(const v of [-.6,-4.3])box(floor,signal,0,y(0,0)+.1,v,26.6,.02,.12);for(const u of [-6,0,6])box(floor,0x8c8980,u,y(0,0)+.095,0,.06,.02,d)
  // Walls of tin on a concrete foot, a band of windows, the roof.
  box(m,concrete,0,.5,-D,w,1,.34);box(m,tin,0,h/2+.4,-D,w,h-.8,.2);box(m,0xbfd6de,0,5.6,-D+.12,w-3,1,.04);for(let i=0;i<16;i++)box(m,rib,-W+1+i*2.13,h/2+.4,-D+.13,.14,h-.8,.08)
  for(const e of [-1,1]){box(m,concrete,e*W,.5,0,.34,1,d);box(m,tin,e*W,h/2+.4,0,.2,h-.8,d);for(let i=0;i<7;i++)box(m,rib,e*(W-.13),h/2+.4,-D+1.2+i*2.27,.08,h-.8,.14)
    const c=(W+gate)/2,l=W-gate;box(shell,concrete,e*c,.5,D,l,1,.34);box(shell,tin,e*c,h/2+.4,D,l,h-.8,.2);box(shell,0xbfd6de,e*c,3.4,D+.12,l-3,1.3,.05);for(let i=0;i<4;i++)box(shell,white,e*c-(l-3)/2+i*(l-3)/3,3.4,D+.15,.09,1.4,.05);box(shell,signal,e*(gate+.12),2.6,D+.06,.26,5.2,.34)}
  box(shell,tin,0,6.1,D,gate*2,1.8,.2);box(shell,0x39424a,0,h+.12,0,w+.8,.24,d+1);for(let i=0;i<12;i++)box(shell,0x465059,-W+1.4+i*2.83,h+.3,0,.12,.14,d+1)
  for(const u of [-11,-3.6,3.6,11]){box(shell,steel,u,h-.35,0,.22,.34,d);box(shell,0xfff3c9,u,h-.6,-1,1.8,.08,.34)}
  // The belt on its legs, a hopper with the day's load at its head, and where each sort goes at its end.
  const L=belt.to-belt.from;box(m,black,0,belt.h,belt.v,L,.1,1.25);for(const e of [-1,1])box(m,0x2f7a55,0,belt.h+.02,belt.v+e*.7,L,.26,.12)
  for(let i=0;i<12;i++)for(const e of [-1,1])box(m,steel,belt.from+.6+i*2.36,belt.h/2,belt.v+e*.62,.12,belt.h,.12)
  {const g=group(m,-14.7,y(0,0),belt.v);for(const e of [-1,1]){const q=box(g,0xd9a21b,0,2.1,e*1.35,2.7,1.9,.12);q.rotation.x=e*.3;for(const u of [-1.2,1.2])box(g,dark,u,.7,e*1.1,.16,1.4,.16)}box(g,0xd9a21b,-1.3,2.1,0,.12,1.9,2.9);for(let i=0;i<26;i++){const a=i*2.4,r=Math.sqrt(i/26);orb(g,[0x23262b,0x3b4a5a,0xd8d4c4,0x6b4a2f,0x2f6db3][i%5],Math.cos(a)*r*1.05,2.7+.5*(1-r),Math.sin(a)*r*1.1,.8,.6,.75)}}
  for(const [i,c] of [0x2f6db3,0x8e979f,0x3b7f4a,0xd9a21b].entries()){const g=group(m,13.9+(i%2)*1.55,y(0,0),-4.4+Math.floor(i/2)*2.3+(i>1?.6:0));for(const e of [-1,1]){box(g,c,e*.62,.75,0,.08,1.4,1.7);box(g,c,0,.75,e*.82,1.3,1.4,.08)}box(g,dark,0,.1,0,1.3,.12,1.7);for(let k=0;k<7;k++)box(g,[[0xb78d5c,0xc49a69],[0x8d99a6,0xa65f3a],[0x9fd0b0,0x4f8f6a],[0xe8d9a8,0xf4f1e8]][i][k%2],Math.sin(k*2.2)*.36,1.3+(k%3)*.09,Math.cos(k*2.2)*.5,.5,.24,.42).rotation.set(k*.3,k,0)}
  // The desk one starts it from, a clock, a calendar, a table where four people have their break.
  {const g=group(m,desk.u,y(0,0),desk.v);box(g,0x465059,0,.55,0,1.3,1.1,.6);const t=box(g,0x5c6870,0,1.16,.04,1.36,.1,.74);t.rotation.x=.18;for(const [a,c] of [[-.4,0x3b9f4a],[0,0xffa21f],[.4,0xc9302c]])cyl(g,c,a,1.25,.06,.16,.08,.16)}
  {const g=group(m,12.8,y(0,0),4.8);box(g,wood,0,.74,0,1.9,.06,.9);for(const a of [-.85,.85])box(g,dark,a,.37,0,.08,.74,.8);for(const a of [-.5,.5])for(const e of [-1,1])cyl(g,0x3f6b8c,a,.23,e*.85,.36,.46,.36);for(let i=0;i<4;i++)cyl(g,[white,0xc0504d,0x4a90c2,0xd9a21b][i],-.6+i*.4,.83,(i%2)*.3-.15,.1,.12,.1)}
  // The boiler house beside it with its chimney.
  {const g=group(m,W+3.6,y(W+3.6,-3),-3);box(g,0xa8583f,0,2.1,0,6.4,4.4,7);box(g,0x39424a,0,4.4,0,6.8,.22,7.4);box(g,0x4a5a62,0,1.3,3.53,1.6,2.6,.06);box(g,0xffc46b,-2,2.2,3.53,1,.8,.05);box(g,0xffc46b,2,2.2,3.53,1,.8,.05);cyl(g,0xc9c3b6,1.4,7,-1.6,1.3,14,1.3);for(const q of [10,12.6])cyl(g,0xb5483c,1.4,q,-1.6,1.34,1,1.34);cyl(g,steel,-2.6,1.6,-4.1,1,3,1)}
  // Bales by the gate, a post on either side.
  for(let i=0;i<9;i++){const u=-13.6+(i%3)*1.35,r=Math.floor(i/6),v=10.2+(Math.floor(i/3)%2)*1.2;box(m,[0xb78d5c,0x9fc4e0,0xc49a69][i%3],u,y(u,v)+.45+r*.86,v,1.26,.84,1.1);for(const e of [-.34,.34])box(m,0x3f6b8c,u+e,y(u,v)+.45+r*.86,v,.05,.86,1.12)}
  return ()=>{sign(o,'LINNA SORTEERIMISJAAM',0,6.15,D+.14,9.8,.95,'#24313c','#f4f6f8');sign(o,'Klaas · metall · papp · ja see king',0,5.35,D+.13,6.2,.42,'#ffa21f','#17191d')}
}
// ---- The machines, each with the part that moves: {g, tick(t)}. Their feet are on the floor, the belt goes through them.
const feet=(g,c,w=3.4)=>{for(const a of [-1,1])for(const b of [-1,1]){box(g,c,a*w/2,1.5,b*1.15,.2,3,.2);box(g,dark,a*w/2,.08,b*1.15,.46,.16,.4)}}
const make={
  // A drum with holes that turns and drops sand.
  soel(g,on){
    feet(g,0x3f7a9c);for(const a of [-1,1])box(g,0x3f7a9c,a*1.7,2.95,0,.22,.24,2.5);cyl(g,0x34627c,0,.55,1.25,.5,.5,.5)
    const r=group(on,0,1.98,0);for(const a of [-1.45,-.5,.5,1.45]){const q=cyl(r,0x5fa8c9,a,0,0,1.9,.14,1.9);q.rotation.z=PI/2}for(let i=0;i<14;i++){const a=i*PI/7;box(r,i%2?steel:0xb8c0c6,0,Math.cos(a)*.9,Math.sin(a)*.9,3,.07,.16).rotation.x=a}
    return t=>{r.rotation.x=t*1.7}
  },
  // A horseshoe on a chain that goes down and comes up with nails.
  magnet(g,on){
    feet(g,0xc0392b);box(g,0xc0392b,0,3.1,0,3.7,.3,.5);for(const b of [-1,1])box(g,0xc0392b,0,3.02,b*1.15,3.6,.2,.2);box(g,dark,0,3.4,0,.8,.4,.7)
    const r=group(on,0,2.2,0);cyl(r,steel,0,.8,0,.06,.9,.06);box(r,0xd9302c,0,.3,0,1.3,.34,.5);for(const e of [-1,1]){box(r,0xd9302c,e*.5,0,0,.32,.5,.5);box(r,white,e*.5,-.32,0,.32,.2,.5)}for(let i=0;i<7;i++)box(r,[0x8d99a6,0xa65f3a][i%2],-.6+i*.2,-.48-(i%3)*.06,(i%2)*.2-.1,.06,.05,.3).rotation.y=i
    return t=>{r.position.y=2.2+Math.sin(t*1.5)*.32;r.rotation.y=Math.sin(t*.8)*.2}
  },
  // A blower whose paper does not come down again.
  ohk(g,on){
    feet(g,0x2f6db3);box(g,0x2f6db3,0,3.05,0,3.6,.2,2.4);box(g,0x3b7fc9,-.2,1.6,1.75,1.5,1.7,1);cyl(g,dark,-.2,1.7,2.27,1.1,.06,1.1).rotation.x=PI/2;const d=box(g,0x9fc4e0,.4,2.1,1.1,.7,.7,.9);d.rotation.x=-.5;for(const e of [-1,1])box(g,0xcfe3ee,e*1.75,2.4,0,.05,1.1,2.1)
    const r=group(on,-.2,1.7,2.32);for(let i=0;i<4;i++){const q=box(r,0xd8e6ee,Math.cos(i*PI/2)*.24,Math.sin(i*PI/2)*.24,0,.4,.16,.04);q.rotation.z=i*PI/2}
    const l=group(on,.2,2.1,0);for(let i=0;i<6;i++)box(l,i%2?white:0xe8d9a8,Math.cos(i*1.05)*.95,(i%3)*.24,Math.sin(i*1.05)*.55,.3,.015,.22).rotation.set(i*.4,i,.3)
    return t=>{r.rotation.z=t*9;l.rotation.y=-t*1.5;l.position.y=2.1+Math.sin(t*2.6)*.14}
  },
  // A platform for hands, with a radio and a lamp over the belt.
  kasi(g,on){
    for(const b of [-1.55,1.55]){box(g,wood,0,.32,b,3.6,.1,.9);for(const a of [-1.6,1.6])box(g,dark,a,.16,b,.12,.32,.8)}for(const a of [-1.75,1.75])box(g,0xd9a21b,a,1.65,-1.95,.1,2.7,.1);box(g,0xd9a21b,0,3,-1,3.6,.1,.1);for(const a of [-1.75,1.75])box(g,0xd9a21b,a,3,-.95,.1,.1,2.1)
    box(g,dark,0,2.75,0,2.4,.1,.4);box(g,0xfff3c9,0,2.68,0,2.2,.05,.3);{const q=group(g,1.4,1.5,-1.95);box(q,0x8a4b2d,0,0,0,.5,.32,.2);cyl(q,0xe8d9a8,-.12,0,.11,.2,.03,.2).rotation.x=PI/2;cyl(q,steel,.2,.34,0,.02,.5,.02)}
    const r=group(on,1.4,1.95,-1.95);for(let i=0;i<2;i++)orb(r,signal,i*.2,i*.2,0,.09,.09,.05);return t=>{r.position.y=1.95+(t*.5%1)*.35;r.rotation.z=Math.sin(t*4)*.3}
  }
}
export function machine(parent,id,name){
  const g=group(parent),still=group(g),on=group(g),tick=make[id](still,on);bake(still,'waste-plant-'+id);bake2(on,id)
  sign(g,name,0,3.55,1.3,1.9,.46,'#24313c','#ffd34d');return {g,tick}
}
// Each part that turns by itself is a draw of its own.
function bake2(on,id){on.children.forEach((c,i)=>bake(c,'waste-plant-'+id+'-'+i))}
