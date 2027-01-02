// B2433: what stands about whoever asks for a chore (chores-folk.js): each scene shows what is missing, and fills with what is brought.
// A scene's front is -z, where people come from. Every drawing here becomes one mesh (plea.js bakes it), so count the shapes freely.
//   sets[kind](g): what stands there · stocks[kind](g,n): what n brought things look like there · ends[kind], given[kind]: the same at
//   the other end · solids[kind], endSolids[kind]: [[right, back, wide, deep, high]] that stop a walker (docs/solids.md)
// The legs of things go a little into the ground: a yard is seldom level.
import {group,box,orb,cyl,spire,form,ink,white} from './prims-art.js'
import {draw,mailbox} from './task-art.js'

const wood=0x8a5a34,pale=0xc99a63,dark=0x5b3a24,steel=0x9aa6b2,straw=0xe3b341,red=0xd13f35,green=0x4f8a45,tin=0xc3ccd6
const turn=(o,x=0,y=0,z=0)=>{o.rotation.set(x,y,z);return o}
const at=(g,x,y,z,a=0,s=1)=>{const o=group(g,x,y,z,a);o.scale.setScalar(s);return o}
const wheel=(g,x,y,z,r=.42,c=dark)=>{turn(cyl(g,c,x,y,z,r*2,.09,r*2),Math.PI/2);turn(cyl(g,pale,x,y,z,r*1.5,.1,r*1.5),Math.PI/2);turn(cyl(g,dark,x,y,z,r*.4,.14,r*.4),Math.PI/2)}
const legs=(g,c,x,y,z,w,d,t=.08)=>{for(const i of [-1,1])for(const k of [-1,1])box(g,c,x+i*w/2,y/2-.1,z+k*d/2,t,y+.2,t)}
const bale=(g,x,y,z,a=0)=>draw(at(g,x,y,z,a,1.02),'hay')
const logs=(g,x,y,z,n,len=.62)=>{for(let i=0;i<n;i++){turn(cyl(g,i%3?wood:0x9a6a3e,x+i*.235,y,z,.22,len,.22),Math.PI/2);turn(cyl(g,0xffd79a,x+i*.235,y,z-len/2-.004,.17,.012,.17),Math.PI/2)}}
const basket=(g,x,y,z,r=.34)=>{form(at(g,x,y,z),0xb98a4a,[[0,r*1.5,r*1.5],[.2,r*2,r*2],[.24,r*2.1,r*2.1]],10);cyl(g,0x5d3f20,x,y+.236,z,r*1.8,.02,r*1.8);for(const d of [-1,1])turn(box(g,0x94692f,x+d*r*.86,y+.42,z,.05,.44,.06),0,0,d*.35);box(g,0x94692f,x,y+.63,z,r*1.35,.05,.06)}
const crate=(g,x,y,z,a=0,s=1)=>{const o=at(g,x,y,z,a,s);box(o,0x5d3f20,0,.03,0,.72,.06,.52);for(const d of [-1,1]){for(const h of [.1,.25])for(const [w,l,u,v] of [[.74,.04,0,d*.26],[.04,.52,d*.36,0]])box(o,pale,u,h,v,w,.11,l);for(const k of [-1,1])box(o,wood,d*.33,.17,k*.23,.06,.34,.06)}return o}
const hen=(g,x,y,z,a,c=white)=>{const o=at(g,x,y,z,a);orb(o,c,0,.26,0,.3,.28,.4);orb(o,c,0,.44,-.16,.16,.2,.16);turn(spire(o,c,0,.4,.2,.2,.3,.1),.7);orb(o,red,0,.56,-.16,.05,.1,.13);turn(spire(o,0xf0a02c,0,.44,-.27,.05,.1,.05),-Math.PI/2);for(const d of [-1,1])box(o,0xf0a02c,d*.06,.05,0,.025,.16,.025)}
const awning=(g,y,z,w,d,tilt=.18,a=red)=>{const n=8;for(let i=0;i<n;i++){turn(box(g,i%2?white:a,(i+.5-n/2)*w/n,y,z,w/n,.05,d),tilt);turn(box(g,i%2?white:a,(i+.5-n/2)*w/n,y-d/2*Math.sin(tilt)-.1,z-d/2*Math.cos(tilt),w/n,.2,.03),0)}}
const boot=(g,w,d)=>box(g,0x6f5a3d,0,.01,0,w,.05,d)

// The picture of the concert: an accordion and a star on pink. Also on the easel at the giver's, so that one knows it again.
export const poster=(g,x,y,z,s=1)=>{
  const o=at(g,x,y,z,0,s);box(o,0xff5fa2,0,0,0,.92,1.24,.02);box(o,0xfff3d6,0,-.5,-.014,.8,.1,.01);box(o,0xfff3d6,0,.5,-.014,.6,.1,.01)
  for(const d of [-1,1]){box(o,0x2b2f6b,d*.26,-.05,-.02,.16,.5,.02);for(let i=0;i<4;i++)box(o,white,d*.26,.1-i*.1,-.034,.09,.05,.01)}
  for(let i=0;i<5;i++)box(o,i%2?0xffd34d:red,-.14+i*.07,-.05,-.02,.07,.44,.02)
  for(let i=0;i<4;i++)turn(box(o,0xffd34d,0,.33,-.02-i*.001,.07,.26,.01),0,0,i*Math.PI/4)
}
const noticeBoard=(g,w=1.3)=>{for(const d of [-1,1])box(g,dark,d*(w/2+.02),.95,0,.1,2.3,.1);box(g,pale,0,1.4,0,w,1.45,.06);box(g,0xd9b98a,0,1.4,-.035,w-.12,1.33,.01);turn(box(g,green,0,2.2,-.12,w+.3,.06,.36),.35);turn(box(g,green,0,2.2,.12,w+.3,.06,.3),-.35)}
const plinth=(g,x,z)=>{box(g,0xf3efe6,x,.4,z,.58,.96,.58);box(g,0xdcd5c6,x,.9,z,.68,.07,.68);box(g,0xdcd5c6,x,.06,z,.68,.14,.68);cyl(g,0xb9ae98,x,.941,z,.36,.01,.36)}
const post=(g,x,z)=>{cyl(g,0xd9a520,x,.42,z,.06,1,.06);cyl(g,0xd9a520,x,.02,z,.28,.06,.28);orb(g,0xd9a520,x,.94,z,.12,.12,.12)}
const rope=(g,a,b,c=0xa8283a,y=.84)=>{for(let i=0;i<4;i++){const f=(i+.5)/4,l=Math.hypot(b[0]-a[0],b[1]-a[1]);turn(box(g,c,a[0]+(b[0]-a[0])*f,y-.16*(1-(2*f-1)**2),a[1]+(b[1]-a[1])*f,l/3.7,.05,.05),0,-Math.atan2(b[1]-a[1],b[0]-a[0]),0)}}
const flower=(g,x,y,z,c,s=.13)=>{box(g,green,x,y-.13,z,.02,.28,.02);orb(g,c,x,y,z,s,s*.8,s);orb(g,0xffd34d,x,y+.02,z-s*.35,s*.45,s*.45,s*.45)}
const petals=[0xff7fbf,0xffffff,0xff5469,0xffd166,0xb98cf0]
export const bouquet=g=>{turn(spire(g,0xfff3d6,0,.1,0,.34,.5,.34),Math.PI);for(let i=0;i<9;i++)flower(g,Math.sin(i*2.4)*.05*Math.sqrt(i),.42+.05*(i%3),Math.cos(i*2.4)*.05*Math.sqrt(i),petals[i%5],.14);box(g,0xff7fbf,0,.12,-.1,.2,.06,.04)}
export const caseOf=(g,c=0x2fbf86)=>{box(g,c,0,.33,0,.62,.56,.24);for(const x of [-.2,.2])box(g,0x1f8a60,x,.33,0,.05,.57,.25);box(g,ink,0,.66,0,.22,.04,.05);for(const d of [-1,1]){box(g,ink,d*.1,.63,0,.03,.07,.05);cyl(g,ink,d*.24,.04,0,.08,.08,.08)}box(g,0xffd34d,.1,.42,-.125,.17,.12,.01)}
export const can=g=>{box(g,red,0,.24,0,.4,.48,.2);box(g,0xa82a25,0,.24,-.103,.28,.05,.01);turn(box(g,0xa82a25,0,.24,-.104,.3,.05,.01),0,0,.9);turn(box(g,0xa82a25,0,.24,-.104,.3,.05,.01),0,0,-.9);box(g,red,0,.55,0,.24,.05,.07);for(const d of [-1,1])box(g,red,d*.1,.51,0,.05,.08,.07);turn(cyl(g,0xffd34d,.15,.53,0,.07,.14,.07),0,0,-.5)}
export const parcel=g=>{box(g,0xd9a15a,0,.25,0,.66,.5,.5);box(g,0xf1dfb4,0,.25,0,.13,.505,.505);box(g,red,0,.505,0,.14,.01,.52);box(g,white,.2,.3,-.252,.18,.14,.01);for(const d of [-1,1])turn(orb(g,red,d*.1,.56,0,.2,.1,.1),0,0,d*.4)}
export const lunch=g=>{box(g,0xff9a3c,0,.19,0,.42,.36,.34);box(g,white,0,.19,0,.43,.1,.35);turn(box(g,0xffb56b,0,.43,-.09,.42,.02,.22),.6);turn(box(g,0xffb56b,0,.43,.09,.42,.02,.22),-.6);for(const x of [-.1,.08])orb(g,0xffffff,x,.56,0,.12,.14,.1)}

export const sets={
  hay(g){
    box(g,wood,.3,.74,.7,3.3,.12,1.5);for(const z of [-.02,1.42])for(const x of [-1.25,-.2,.85,1.9]){box(g,dark,x,1.06,z,.07,.66,.07)}for(const z of [-.04,1.44])for(const y of [.98,1.3])box(g,pale,.3,y,z,3.3,.09,.04)
    for(const x of [-.75,1.35])for(const z of [-.12,1.52])wheel(g,x,.42,z,.45)
    turn(box(g,dark,-2.1,.5,.7,1.7,.09,.1),0,0,.28)
    bale(g,1.35,.8,.38);bale(g,1.35,.8,1.02);bale(g,1.35,1.36,.7,.1)
    for(const [x,z] of [[-1.7,-.7],[.9,-1.2],[2,-.6]])for(let i=0;i<3;i++)turn(box(g,straw,x+i*.1,.03,z+i*.07,.3,.03,.04),0,i*1.1)
  },
  eggs(g){
    legs(g,dark,.95,.6,.7,1.3,1);box(g,0xc24a38,.95,1.08,.7,1.6,1,1.3);for(const x of [.2,1.7])box(g,white,x,1.08,.05,.1,1,.03);box(g,white,.95,.6,.05,1.6,.08,.03)
    for(const d of [-1,1])turn(box(g,0x6b4630,.95+d*.48,1.86,.7,1.16,.08,1.6),0,0,-d*.62)
    turn(box(g,0xc24a38,.95,1.55,.7,.92,.92,1.26),0,0,Math.PI/4);box(g,0x2a1a14,.95,.95,.04,.44,.6,.02);turn(box(g,pale,.95,.3,-.42,.4,.05,1.15),-.55)
    for(let i=0;i<4;i++)box(g,dark,.95,.12+i*.15,-.72+i*.24,.42,.04,.05)
    hen(g,.55,0,-1.2,.9);hen(g,1.75,0,-.75,-1,0xb5652f);hen(g,.95,2.08,.7,.4)
    cyl(g,pale,-.2,.17,-1.15,.5,.5,.5);cyl(g,0xe8c894,-.2,.423,-1.15,.44,.01,.44);basket(g,-.2,.43,-1.15,.36)
  },
  wood(g){
    // The empty rack: two sides, a roof, a floor, and one piece left over.
    for(const x of [-.55,2.15])for(const z of [.45,1.25])box(g,dark,x,z<1?1:.85,z,.12,z<1?2.1:1.8,.12);turn(box(g,0x7d4a30,.8,2.02,.85,3.2,.08,1.5),-.2)
    box(g,wood,.8,.16,.85,2.7,.08,.85);for(const y of [.5,.85,1.2])for(const x of [-.55,2.15])box(g,pale,x,y,.85,.05,.1,.8);box(g,0x6b4a33,.8,.95,1.28,2.7,1.5,.05)
    turn(cyl(g,wood,2,.3,.85,.2,.62,.2),Math.PI/2);turn(cyl(g,0xffd79a,2,.3,.535,.16,.012,.16),Math.PI/2)
    cyl(g,wood,-1.75,.22,-.35,.62,.56,.62);cyl(g,0xffd79a,-1.75,.505,-.35,.54,.02,.54);turn(cyl(g,pale,-1.55,.86,-.35,.055,.95,.055),0,0,-.45);turn(box(g,steel,-1.78,.53,-.35,.1,.3,.06),0,0,-.45)
    // The handcart on its side with a wheel off.
    const o=at(g,1.55,.34,-1.2,.35);turn(box(o,wood,0,.1,0,1.25,.07,.8),.95);for(const d of [-1,1])turn(box(o,pale,d*.6,.14,0,.05,.3,.8),.95);turn(box(o,dark,-1,.06,.05,.9,.06,.06),0,.1,.25);turn(cyl(o,dark,.2,.32,.42,.62,.08,.62),.95);turn(cyl(g,dark,.5,.03,-1.85,.62,.08,.62),.06);turn(cyl(g,pale,.5,.08,-1.85,.44,.03,.44),.06)
  },
  apples(g){
    cyl(g,0x6b4630,1.35,1,.9,.3,2.3,.3);for(const [x,y,z,s] of [[1.35,2.9,.9,2.1],[.65,2.4,.7,1.4],[2.1,2.5,1,1.4],[1.3,2.45,.2,1.3]])orb(g,s>2?0x6da13c:0x5a8f36,x,y,z,s,s*.8,s);for(const [x,y,z] of [[.6,2.15,.02],[1.5,2.3,-.5],[2.3,2.5,.35]])orb(g,0xe2483b,x,y,z,.22,.22,.22)
    for(const d of [-1,1])turn(box(g,pale,.42+d*.2,1.1,.42,.06,2.5,.06),.36);for(let i=0;i<7;i++)box(g,pale,.42,.15+i*.31,.04+i*.118,.42,.045,.05)
    crate(g,.1,0,-1.3,.15,1.25)
  },
  mushrooms(g){
    for(let i=0;i<8;i++)orb(g,i%2?0x8b9299:0x737a82,.45+Math.sin(i*.785)*.52,.06,-.5+Math.cos(i*.785)*.52,.28,.22,.26)
    for(let i=0;i<3;i++)turn(cyl(g,dark,.45,.12,-.5,.12,.8,.12),Math.PI/2,0,i*1.05);for(const [x,z,s,c] of [[0,0,.5,0xff8a2b],[.16,.1,.36,0xffc53d],[-.16,-.06,.34,0xffc53d]])spire(g,c,.45+x,.18+s/2,-.5+z,s*.55,s,s*.55)
    for(let i=0;i<3;i++){const a=i*2.094+.5;turn(cyl(g,dark,.45+Math.sin(a)*.42,.78,-.5+Math.cos(a)*.42,.05,1.75,.05),-.5*Math.cos(a),0,.5*Math.sin(a))}
    cyl(g,0x23272e,.45,.74,-.5,1,.12,1);cyl(g,0x3a414b,.45,.805,-.5,.88,.01,.88);turn(box(g,0x23272e,1.2,.76,-.5,.66,.05,.1),0,0,.06);for(const a of [.5,2.594,4.688])box(g,0x23272e,.45+Math.sin(a)*.3,1.1,-.5+Math.cos(a)*.3,.015,.7,.015)
    turn(cyl(g,wood,.3,.22,1,.42,2,.42),0,0,Math.PI/2);for(const x of [-.71,1.31])turn(cyl(g,0xffd79a,x,.22,1,.34,.012,.34),0,0,Math.PI/2)
  },
  backpack(g){
    for(const z of [.05,.27,.49])box(g,pale,.15,.45,z,2,.06,.18);for(const y of [.72,.94])turn(box(g,pale,.15,y,.62,2,.17,.05),.14);for(const x of [-.7,1]){box(g,0x3a3f4b,x,.2,.3,.07,.56,.5);box(g,0x3a3f4b,x,.7,.64,.07,.6,.06)}
    // What was in the bag, on the bench and under it, and a clean spot where it was.
    for(const [x,y,z,a,c] of [[.38,.5,.25,.2,0xe5484d],[.4,.55,.25,-.2,0x3ddc97]]){box(at(g,x,y,z,a),c,0,0,0,.34,.05,.25);box(at(g,x,y,z,a),white,.01,0,.008,.33,.036,.25)}
    box(g,0xffd166,-.95,.05,-.5,.3,.1,.2);orb(g,0xe2483b,-.72,.07,-.66,.13,.13,.13);for(const [x,z,a] of [[.3,-.6,.3],[.85,-.45,-.5],[1.3,-.7,.9]])box(at(g,x,.02,z,a),white,0,0,0,.26,.012,.36)
  },
  goals(g){
    // His board of results: nothing on it yet. Cones, and a corner flag.
    turn(box(g,0x24513f,.95,1.1,.35,1.15,.85,.05),.12);for(const y of [.67,1.53])turn(box(g,pale,.95,y,.35+(y-1.1)*.12,1.25,.07,.07),.12);for(const d of [-1,1]){turn(box(g,pale,.95+d*.56,.75,.32,.07,1.75,.06),.12);turn(box(g,pale,.95+d*.56,.65,.7,.06,1.5,.05),-.28)}
    for(const [x,z] of [[-1.5,-1.2],[-1.9,-.3],[1.9,-1]]){spire(g,0xff7a1a,x,.24,z,.34,.52,.34);spire(g,white,x,.35,z,.2,.13,.2);box(g,0xff7a1a,x,.01,z,.4,.05,.4)}
    box(g,pale,-1.5,.72,.75,.05,1.5,.05);box(g,red,-1.72,1.3,.75,.42,.3,.03)
  },
  books(g){
    for(const x of [-.55,1.25])box(g,0x2f6f8f,x,.95,.45,.08,2,.5);box(g,0x24566f,.35,.95,.69,1.85,1.9,.04);for(const y of [.25,.85,1.43])box(g,0x2f6f8f,.35,y,.45,1.8,.06,.5)
    turn(box(g,red,.35,2.1,.27,2.15,.07,.62),.4);turn(box(g,red,.35,2.1,.75,2.15,.07,.5),-.4);for(const x of [-.55,1.25])box(g,0x2f6f8f,x,-.05,.45,.1,.3,.1)
    const c=[0xe5484d,0xffd166,0x3ddc97,0x4988ff,0xf0e6d2,0xff9a3c];let n=0
    for(const y of [.28,.88,1.46])for(let i=0;i<13;i++){const gap=y===.28?i>7&&i<12:y===.88?i>1&&i<6:i>6&&i<11;if(!gap){const h=.34+.05*(n%3);box(g,c[n%6],-.44+i*.131,y+h/2,.4,.1,h,.3)}n++}
  },
  exhibits(g){
    box(g,0xa8283a,.45,.015,.1,3.4,.05,1.5);for(const x of [-.55,.45,1.45])plinth(g,x,.2)
    for(const q of [[-1.3,-.85],[2.2,-.85],[-1.3,.85],[2.2,.85]])post(g,...q);rope(g,[-1.3,-.85],[-1.3,.85]);rope(g,[2.2,-.85],[2.2,.85]);rope(g,[.3,-.85],[2.2,-.85]);post(g,.3,-.85)
  },
  posters(g){
    for(const d of [-1,1])turn(box(g,pale,.85+d*.34,.85,.24,.06,1.9,.06),.12,0,-d*.06);turn(box(g,pale,.85,.75,.6,.05,1.6,.05),-.3);box(g,pale,.85,.6,.16,.95,.06,.14);const o=at(g,.85,1.27,.22);o.rotation.x=.12;poster(o,0,0,0)
    cyl(g,steel,-1.25,.2,-.25,.42,.44,.42);cyl(g,0xf4f0e0,-1.25,.425,-.25,.37,.01,.37)
    cyl(g,0xb98a4a,1.6,.24,-.45,.42,.5,.42);for(let i=0;i<4;i++){const x=1.6+Math.sin(i*1.6)*.1,z=-.45+Math.cos(i*1.6)*.1;turn(cyl(g,i%2?0xff5fa2:white,x,.62,z,.1,.95,.1),Math.cos(i*1.6)*.12,0,-Math.sin(i*1.6)*.12)}
  },
  delivery(g){
    box(g,tin,.55,.5,.25,2.1,.96,.85);box(g,0x6f7a86,.55,1,.25,2.25,.06,1);box(g,0xff9a3c,.55,.55,-.185,2.1,.3,.02);for(const x of [-.1,1.2])wheel(g,x,.2,-.22,.24,ink)
    for(const x of [-.5,1.6])for(const z of [-.2,.7])box(g,0x6f7a86,x,1.6,z,.05,1.3,.05);awning(g,2.3,.15,2.5,1.5,.18,0xff9a3c)
    cyl(g,0x3a414b,1.1,1.2,.3,.56,.36,.56);cyl(g,0xd0502e,1.1,1.385,.3,.48,.01,.48);for(const [x,y,s] of [[1.05,1.62,.18],[1.17,1.84,.24],[1.06,2.05,.16]])orb(g,0xf4f6f8,x,y,.3,s,s,s)
    draw2(at(g,.15,1.03,.15,.1),lunch);draw2(at(g,-.9,0,.55,.4),g=>{box(g,white,0,.2,0,.4,.4,.4)})
  },
  suitcase(g){
    const o=at(g,-.35,0,.15,0,1.25);box(o,0x6b4a8a,0,.19,0,.9,.36,.44);for(const x of [-.28,.28])box(o,0x3f2b57,x,.19,0,.07,.37,.45);for(const [x,z,c] of [[-.05,-.225,0xffd34d],[.12,-.225,0xe5484d]])box(o,c,x,.22,z,.13,.11,.01)
    draw2(at(g,.55,0,-.35,-.3),caseOf);turn(box(g,ink,1.35,.35,.2,.05,.06,.05),0);draw2(at(g,1.2,0,.35,.3,.8),g=>{box(g,0xe2a23b,0,.24,0,.6,.44,.3);box(g,ink,0,.5,0,.2,.04,.04)})
    for(const [x,z] of [[-1.2,-.45]]){cyl(g,0xe7cf8f,x,.03,z,.44,.03,.44)}
  },
  canister(g){
    box(g,0xb9bec4,.6,.04,.3,1.5,.16,.9);box(g,red,.6,.95,.3,.72,1.7,.5);box(g,white,.6,1.35,.045,.56,.5,.02);cyl(g,ink,.6,1.35,.04,.34,.01,.34).rotation.x=Math.PI/2;cyl(g,white,.6,1.35,.033,.28,.01,.28).rotation.x=Math.PI/2;turn(box(g,red,.64,1.4,.02,.03,.16,.01),0,0,-.5)
    cyl(g,white,.6,2.08,.3,.5,.1,.5).rotation.x=Math.PI/2;box(g,0xffd34d,.6,1.83,.3,.8,.07,.56)
    box(g,ink,.97,1.2,.3,.06,.22,.1);for(let i=0;i<9;i++){const at=k=>[1+.3*Math.sin(k/9*Math.PI),1.25-k*.11],[x,y]=at(i),[u,v]=at(i+1);turn(box(g,ink,(x+u)/2,(y+v)/2,.28,.055,Math.hypot(u-x,v-y)+.03,.055),0,0,-Math.atan2(u-x,v-y)+Math.PI)}
    for(const [x,z,a] of [[-.15,-.75,.2],[1.5,-.5,-.4]])draw2(at(g,x,0,z,a),can)
  },
  parcel(g){
    // The post's yellow trolley, one wheel off and lying by.
    const o=at(g,.55,.1,.3,-.2);o.rotation.z=-.16;box(o,0xf5b820,0,.55,0,1.25,.6,.75);box(o,0xffcf3f,0,.88,0,1.32,.07,.82);box(o,0x1d4f9c,0,.58,-.38,.5,.26,.01);turn(box(o,white,-.1,.6,-.388,.28,.03,.01),0,0,-.5);turn(box(o,white,.1,.6,-.388,.28,.03,.01),0,0,.5)
    for(const d of [-1,1])turn(box(o,ink,-.82,.85,d*.3,.5,.05,.05),0,0,-.5);box(o,ink,-1.02,.97,0,.05,.05,.66);wheel(o,-.38,.2,-.4,.26,ink);wheel(o,-.38,.2,.4,.26,ink);wheel(o,.45,.28,.4,.26,ink)
    turn(cyl(g,ink,1.55,.05,-.75,.52,.09,.52),.05);turn(cyl(g,tin,1.55,.1,-.75,.34,.03,.34),.05)
    draw2(at(g,-.15,0,-.95,.25),parcel)
  },
  flowers(g){
    const o=at(g,.55,0,.2,.25);form(at(o,0,.35,0),green,[[0,.55,.8],[.35,.8,1.25]],-8);wheel(o,0,.26,-.85,.26,ink);for(const d of [-1,1]){turn(box(o,wood,d*.3,.48,.75,.06,.06,1.1),.14);box(o,wood,d*.3,.2,.45,.06,.5,.06);turn(box(o,wood,d*.14,.4,-.68,.05,.05,.5),.35,d*.35)}
    for(let i=0;i<15;i++)flower(o,Math.sin(i*2.4)*.095*Math.sqrt(i),.82+.06*(i%3),Math.cos(i*2.4)*.14*Math.sqrt(i),petals[i%5],.2)
    cyl(g,tin,-.2,.18,-.85,.34,.4,.34);draw2(at(g,-.2,.28,-.85),bouquet)
  },
  bell(g){
    for(const x of [-.75,1.15]){box(g,dark,x,1.55,.4,.18,3.3,.18);for(const d of [-1,1])turn(box(g,wood,x,.62,.4+d*.5,.12,1.45,.12),-d*.6)}
    box(g,dark,.2,3.1,.4,2.3,.2,.22);for(const d of [-1,1])turn(box(g,0x7d3a2c,.2,3.62,.4+d*.46,2.7,.08,1.2),d*.62);for(const d of [-1,1])turn(box(g,wood,.2+d*.62,2.8,.4,.1,.7,.1),0,0,d*.8)
    spire(g,0xd9a520,.2,4.2,.4,.08,.55,.08)
    // The end that came off: a frayed bit on the ground.
    for(let i=0;i<5;i++)turn(box(g,0xe8d3a0,-.15+i*.13,.03,-.5+.07*Math.sin(i*2),.16,.045,.045),0,.6*Math.cos(i*2))
  },
  timetable(g){
    for(const z of [.05,.27,.49])box(g,pale,.15,.45,z,2,.06,.18);for(const y of [.72,.94])turn(box(g,pale,.15,y,.62,2,.17,.05),.14);for(const x of [-.7,1]){box(g,0x3a3f4b,x,.2,.3,.07,.56,.5);box(g,0x3a3f4b,x,.7,.64,.07,.6,.06)}
    draw2(at(g,.95,0,-.35,-.25),g=>{box(g,0x7a4f30,0,.27,0,.7,.48,.26);for(const x of [-.2,.2])box(g,0x4a2f20,x,.27,0,.06,.49,.27);box(g,0x4a2f20,0,.56,0,.22,.05,.06)})
    box(g,0xf0ead8,.55,.49,.25,.3,.02,.22);orb(g,0xd08a3e,.55,.53,.25,.17,.09,.12)
  },
  crates(g){
    legs(g,wood,.2,.9,.1,2.5,.8);box(g,pale,.2,.92,.1,2.7,.08,1);box(g,green,.2,.66,-.39,2.7,.44,.03);for(let i=0;i<9;i++)box(g,i%2?white:green,-1+i*.3,.66,-.41,.3,.44,.02)
    for(const x of [-1.1,1.5])for(const z of [-.35,.55])box(g,wood,x,1.5,z,.07,1.3,.07);awning(g,2.25,.05,2.95,1.6,.2,green)
    box(g,steel,1.25,1.02,.15,.34,.14,.3);cyl(g,tin,1.25,1.15,.15,.4,.04,.4)
  },
}
// Baked drawings of this file inside another.
function draw2(g,fn){fn(g)}

const spread=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}
export const stocks={
  hay:(g,n)=>spread(n,i=>bale(g,[-.75,-.75,.3,.3,-.25][i],i<4?.8:1.36,[.38,1.02,.38,1.02,.7][i],i===4?-.1:0)),
  eggs:(g,n)=>spread(n,i=>orb(g,i%2?0xf6e7cf:white,-.2+[-.13,.13,0,-.1,.12][i],.74,-1.15+[-.1,-.08,.02,.13,.14][i],.19,.24,.19)),
  wood:(g,n)=>spread(n,i=>logs(g,-.36+(i%2)*.1,.33+i*.2,.85,i%2?10:11)),
  apples:(g,n)=>spread(n,i=>draw(at(g,.1+[-.27,.02,.28,-.14,.17][i],.13,-1.3+[-.13,-.16,-.1,.13,.15][i],i,.95),'apples')),
  mushrooms:(g,n)=>spread(n,i=>draw(at(g,.45+Math.sin(i*1.257)*.27,.8,-.5+Math.cos(i*1.257)*.27,i,.7),'mushrooms')),
  backpack:(g,n)=>n&&draw(at(g,.78,.48,.25,-.15,1),'backpack'),
  goals:(g,n)=>spread(n,i=>{turn(orb(g,white,.6+i*.35,1.1,.3,.25,.25,.06),.12);turn(orb(g,ink,.6+i*.35,1.1,.275,.09,.09,.03),.12)}),
  books:(g,n)=>spread(n,i=>{const [y,from]=[[.28,8],[.88,2],[1.46,7]][i];for(let k=0;k<4;k++)box(g,[0x7c4fd0,0x237178,0xc94438,0x7c4fd0][k],-.44+(from+k)*.131,y+.2,.4,.1,.4,.3)}),
  exhibits:(g,n)=>spread(n,i=>draw(at(g,[-.55,.45,1.45][i],.945,.2,0,1.15),'exhibits')),
  crates:(g,n)=>spread(n,i=>draw(at(g,-.72+i*.72,.96,.05,0,1.05),'crates')),
  bell:(g,n)=>{if(n)for(let i=0;i<5;i++)box(g,i%2?0xe8d3a0:0xd9bf85,.2,1.25+i*.28,.12,.06,.28,.06);if(n)orb(g,red,.2,1.06,.12,.13,.2,.13)},
}
export const bellAt=[.2,2.95,.4]
export const bellOf=g=>{form(g,0xd9a520,[[-.72,.86,.86],[-.64,.74,.74],[-.3,.52,.52],[-.1,.44,.44],[0,.2,.2]],12);orb(g,0x6b4a18,0,-.74,0,.16,.2,.16);for(let i=0;i<2;i++)box(g,0xe8d3a0,0,-.66-i*.1,-.28,.05,.24,.05)}

// ---- The other end: a door, and what waits before it.
export const ends={
  delivery(g){boot(at(g,0,0,1.1),.9,.5);legs(g,wood,0,.72,-.3,.8,.5,.06);box(g,white,0,.75,-.3,1,.05,.7);for(let i=0;i<5;i++)box(g,red,-.4+i*.2,.752,-.3,.09,.052,.702);cyl(g,white,-.0,.785,-.3,.4,.02,.4);cyl(g,0xe3ecf2,0,.797,-.3,.26,.01,.26);cyl(g,0xffd34d,.36,.87,-.18,.1,.2,.1)},
  suitcase(g){
    boot(at(g,-.5,0,.9),.9,.5);box(g,0xa8283a,.55,.2,0,1.05,.08,.6);for(const x of [.08,1.02])for(const z of [-.24,.24])cyl(g,ink,x,.08,z,.14,.08,.14).rotation.x=Math.PI/2
    for(const x of [.06,1.04])for(const z of [-.27,.27])cyl(g,0xd9a520,x,.95,z,.05,1.5,.05);for(const z of [-.27,.27])cyl(g,0xd9a520,.55,1.7,z,.05,1.03,.05).rotation.z=Math.PI/2;for(const x of [.06,1.04])cyl(g,0xd9a520,x,1.7,0,.05,.56,.05).rotation.x=Math.PI/2
    cyl(g,0xb5573a,-1.25,.16,.25,.42,.42,.42);for(let i=0;i<7;i++)orb(g,i%2?green:0x6da13c,-1.25+Math.sin(i*2.4)*.16,.55+.1*(i%3),.25+Math.cos(i*2.4)*.16,.34,.34,.34)
  },
  canister(g){
    // The mower stands where the petrol ran out: short grass behind it, long grass before it.
    box(g,0xe2622b,.35,.26,-.1,.6,.22,.75);box(g,ink,.35,.43,-.15,.34,.18,.36);cyl(g,tin,.35,.55,-.15,.2,.05,.2);for(const d of [-1,1]){for(const z of [-.38,.2])wheel(g,.35+d*.34,.14,z,.15,ink);turn(box(g,steel,.35+d*.24,.72,.52,.04,1.05,.04),.75)}box(g,ink,.35,1.08,.9,.54,.05,.05)
    for(let i=0;i<46;i++){const x=-.35+((i*37)%46)/46*1.5,z=-.62-((i*17)%23)/23*.85;turn(spire(g,i%3?0x6da13c:0x4f8a45,x,.18,z,.1,.42,.1),.12*Math.sin(i),0,.15*Math.cos(i*3))}
  },
  parcel(g){boot(at(g,-.4,0,.9),.9,.5);mailbox(at(g,.75,0,.35));for(const [x,c] of [[-1.2,red]]){cyl(g,0x3a3f4b,x,.35,.5,.05,.7,.05);box(g,c,x,.75,.5,.3,.3,.3)}},
  flowers(g){legs(g,pale,.35,.68,0,.56,.5,.06);box(g,white,.35,.71,0,.74,.05,.66);for(const d of [-1,1])box(g,0xf3dfe9,.35,.6,d*.335,.74,.2,.01);vase(at(g,.35,.735,0));cyl(g,0xe3ecf2,.6,.77,-.15,.13,.07,.13);boot(at(g,-.5,0,1),.9,.5)},
}
const vase=g=>form(g,0x4988ff,[[0,.17,.17],[.14,.25,.25],[.3,.13,.13],[.36,.19,.19]],10)
export const given={
  delivery:g=>draw2(at(g,0,.79,-.3),lunch),suitcase:g=>draw2(at(g,.55,.24,0),caseOf),canister:g=>draw2(at(g,.95,0,.2,.4),can),parcel:g=>draw2(at(g,.15,0,-.35,.15),parcel),flowers:g=>draw2(at(g,.35,.98,0),bouquet),
}
// What one carries there, in the hands.
export const carried={delivery:lunch,suitcase:caseOf,canister:can,parcel,flowers:bouquet}
// At the points of a round: a bare board and, done, the picture on it; the timetable with its clock.
export const spots={
  posters:g=>noticeBoard(g),
  timetable(g){for(const d of [-1,1])box(g,0x3a3f4b,d*.62,1.1,0,.09,2.6,.09);box(g,0x2f6fd0,0,1.55,0,1.3,1.5,.08);box(g,white,0,1.42,-.045,1.14,1.14,.01);for(let i=0;i<7;i++){box(g,ink,-.36,1.88-i*.15,-.052,.24,.05,.01);for(let k=0;k<3;k++)box(g,0x6b7686,0+k*.2,1.88-i*.15,-.052,.13,.05,.01)}
    box(g,0xffd34d,0,2.16,-.045,1.14,.2,.01);cyl(g,ink,0,2.68,0,.56,.12,.56).rotation.x=Math.PI/2;cyl(g,white,0,2.68,0,.48,.14,.48).rotation.x=Math.PI/2;turn(box(g,ink,.05,2.73,-.08,.03,.17,.01),0,0,-.6);turn(box(g,ink,.0,2.6,-.08,.03,.2,.01),0,0,.2)},
  goals(g){
    for(const s of [-1.6,1.6]){cyl(g,white,s,.75,0,.09,1.7,.09);turn(cyl(g,white,s,.75,.5,.05,1.85,.05),-.6)}box(g,white,0,1.6,0,3.3,.09,.09)
    for(let i=1;i<11;i++)turn(box(g,0xe6ecf2,-1.6+i*.29,.78,.5,.016,1.85,.016),-.6);for(let i=1;i<6;i++)box(g,0xe6ecf2,0,1.6-i*.28,i*.188,3.2,.016,.016)
  },
}
export const done={posters:g=>poster(g,0,1.4,-.055)}
export const ballOf=g=>{orb(g,white,0,0,0,.6,.6,.6);for(const [x,y,z] of [[0,0,.27],[0,0,-.27],[.27,0,0],[-.27,0,0],[0,.27,0],[0,-.27,0]])orb(g,0x152033,x,y,z,.17,.17,.17)}

export const solids={
  hay:[[.3,.7,3.4,1.7,1.4]],eggs:[[.95,.7,1.7,1.5,2.2],[-.2,-1.15,.6,.6,1]],wood:[[.8,.85,2.9,1,2],[-1.75,-.35,.6,.6,.9],[1.55,-1.2,1.2,.8,.8]],apples:[[1.35,.9,.5,.5,3],[.42,.3,.5,.7,1.5],[.1,-1.3,.9,.7,.5]],mushrooms:[[.45,-.5,1.1,1.1,1],[.3,1,2,.5,.5]],
  backpack:[[.15,.35,2,.7,1]],goals:[[.95,.4,1.3,.5,1.5]],books:[[.35,.47,1.9,.6,2]],exhibits:[-.55,.45,1.45].map(x=>[x,.2,.7,.7,1.3]),posters:[[.85,.35,1,.6,1.8],[1.6,-.45,.4,.4,1],[-1.25,-.25,.4,.4,.5]],delivery:[[.55,.25,2.3,1,1.5],[-.9,.55,.4,.4,.5]],
  suitcase:[[-.35,.15,1.1,.6,.5],[.55,-.35,.6,.3,.7],[1.2,.35,.5,.4,.5]],canister:[[.6,.3,1.2,.8,2]],parcel:[[.45,.3,1.7,.9,1.1],[-.15,-.95,.7,.5,.6]],flowers:[[.55,.2,1,1.6,1],[-.2,-.85,.4,.4,.8]],bell:[[-.75,.4,.3,1.3,3],[1.15,.4,.3,1.3,3]],
  timetable:[[.15,.35,2,.7,1],[.95,-.35,.7,.3,.6]],crates:[[.2,.1,2.7,1,1.2]],
}
export const endSolids={delivery:[[0,-.3,1,.7,.8]],suitcase:[[.55,0,1.1,.7,1.7],[-1.25,.25,.5,.5,.9]],canister:[[.35,.2,.7,1.4,1.1]],parcel:[[.75,.35,.5,.4,1.3]],flowers:[[.35,0,.75,.7,1.1]]}
export const spotSolids={posters:[[0,0,1.5,.2,2.2]],timetable:[[0,0,1.4,.2,2.4]],goals:[[-1.6,0,.15,.15,1.6],[1.6,0,.15,.15,1.6]]}
