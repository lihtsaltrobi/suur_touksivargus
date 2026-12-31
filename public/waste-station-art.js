// B2323: how a waste station looks (waste-station-rules.js says where what stands): the fenced yard with its gate, the attendant's hut and
// the weighbridge, an open container for each big kind with what lies in it, the electronics' shed, the locker for dangerous things, the
// tyre cage, the glass bells; a neighbour's trailer; a pile left in the woods; and each thing one can carry. A yard is one baked mesh and
// its boards.
import {T,box,cyl,orb,form,group,piece,sign,bake,joinSigns} from './art.js'
import {paving,fence,hut} from './waste-art.js'
import {plan,kinds,at,gateWide,skipWide,stations} from './waste-station-rules.js'
import {slab,toWorld} from './props-rules.js'

const steel=0x59626a,dark=0x20242a,black=0x17191d,signal=0xffa21f,num=c=>parseInt(c.slice(1),16)
const wall=1.45
// What lies in each open container: a few shapes in the kind's own colours.
const load={
  papp:[[0xc19a63,0xb0864f,0xd6b98a,0xe4e0d6],box],plast:[[0xe8e6dc,0xf0c83a,0x5a9fd6,0xd9534a],orb],metall:[[0x8b949c,0x6f7981,0xa35f3c,0x4d555c],box],
  puit:[[0xa9793f,0x8a5a2c,0xc4995c,0x6f4a28],box],ehitus:[[0xb9b4a8,0xa8482f,0xd8d3c6,0x8d887c],box],suur:[[0xd9d2c4,0x6b4a37,0x4d5b8a,0x8a3b3b],box]
}
function skip(o,q,k,y,n){
  const g=group(o,q.u,y(q.u,q.v),q.v),c=num(kinds[k].bg),w=q.w,l=q.d,rib=0x000000+((c>>1)&0x7f7f7f)
  box(g,dark,0,.2,0,w-.2,.14,l-.1);for(const d of [-1,1]){box(g,c,d*(w/2-.04),.27+wall/2,0,.08,wall,l);box(g,steel,d*(w/2-.02),.27+wall,0,.12,.09,l)}
  for(const e of [-1,1]){box(g,c,0,.27+wall/2,e*(l/2-.04),w,wall,.08);box(g,steel,0,.27+wall,e*(l/2-.02),w,.09,.12)}
  for(const d of [-1,1])for(let i=0;i<6;i++)box(g,rib,d*(w/2+.03),.27+wall/2,-l/2+.35+i*(l-.7)/5,.08,wall,.09)
  for(const e of [-1,1])for(const d of [-1,1])cyl(g,black,d*(w/2-.25),.14,e*(l/2-.5),.26,.2,.26).rotation.z=Math.PI/2
  // How full it is differs from yard to yard.
  const [colours,shape]=load[k],full=.55+.4*((n*7+w*3)%5)/5;box(g,0x3a3631,0,.3+wall*full*.45,0,w-.2,wall*full*.9,l-.2)
  for(let i=0;i<16;i++){const a=i*2.399+n,r=Math.sqrt((i+.5)/16),x=Math.sin(a)*r*(w/2-.5),z=Math.cos(a)*r*(l/2-.6),h=.3+wall*full*.95+(1-r)*.45,m=shape(g,colours[(i+n)%4],x,h,z,.45+i%3*.28,.16+i%4*.12,.5+i%5*.2);m.rotation.set((i%3-1)*.3,i*1.3,(i%4-1.5)*.18)}
  for(const d of [-1,1])cyl(g,steel,d*(w/2-.12),1.5,-l/2-.22,.07,3,.07)
}
// The way from the gate to the street, over the ground as it is.
const local=(s,x,z)=>{const dx=x-s.x,dz=z-s.z,c=Math.cos(s.a),n=Math.sin(s.a);return [dx*c-dz*n,dx*n+dz*c]}
function drive(o,s,v0,y){
  if(!s.drive)return
  const [u1,v1]=local(s,...s.drive),l=Math.hypot(u1,v1-v0);if(l<2.6||v1<v0-1)return // a street behind the gate has no drive through the yard
  const n=Math.max(2,Math.ceil(l/1.5)),px=(v1-v0)/l,pv=-u1/l,at=[],ix=[]
  for(let i=0;i<=n;i++)for(const d of [-1,0,1]){const f=i/n,w=2.7+(i<2?.4:0),u=u1*f+px*d*w,v=v0+(v1-v0)*f+pv*d*w;at.push(u,y(u,v)+.045,v)}
  for(let i=0;i<n;i++)for(const j of [0,1]){const a=i*3+j,b=a+3;ix.push(a,a+1,b,a+1,b+1,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){g.setIndex(ix.map((_,i)=>ix[i-i%3+[0,2,1][i%3]]));g.computeVertexNormals()}
  piece(o,g,0x74736d)
}
// Painted on the ground: the way round, a bay before each open container; in the large yards also blocks for branches and leaves.
function marks(o,P,y){
  const line=(u,v,w,d,a=0)=>{const b=box(o,0xe9e6da,u,y(u,v)+.062,v,w,.012,d);b.rotation.y=a}
  for(const [k,q] of Object.entries(P.spots))if(kinds[k].big)for(const d of [-1,1])line(q.u+d*(q.w/2+.3),q.v+q.d/2+1.6,.1,2.6)
  const v0=P.scale.v-P.scale.d/2-1.6;for(const [u,v,a] of [[0,v0,0],[-P.w*.2,v0-.6,1.57],[P.w*.2,v0-.6,-1.57]]){line(u,v,.16,1.5,a);for(const d of [-1,1]){const e=toWorld(u,v,a,d*.24,-.55);line(e.x,e.z,.14,.8,a+d*.75)}}
  if(P.size==='S')return
  const g=group(o,-P.w/2+3.4,y(-P.w/2+3.4,P.d/2-6.6),P.d/2-6.6);for(let r=0;r<2;r++)for(let i=0;i<3;i++){box(g,i+r&1?0xa8a59b:0x9b988f,-1.9,.4+r*.78,-1.5+i*1.5,.7,.76,1.46);if(i<2)for(const e of [-1,1])box(g,i+r&1?0xa8a59b:0x9b988f,-.8+i*1.5,.4+r*.78,e*2.6,1.46,.76,.7)}
  for(let i=0;i<14;i++){const a=i*2.4,r=Math.sqrt(i/14)*1.5;const b=(i%3?orb:box)(g,[0x5f7a35,0x7d6a3a,0x8a5a2c,0x4d6b2f][i%4],Math.sin(a)*r-.2,.35+(1.5-r)*.5,Math.cos(a)*r,i%3?1.1:.1,i%3?.7:.1,i%3?1:1.9);b.rotation.set(.2,a,.15)}
}
export function stationModel(parent,s,y=()=>0){
  const o=group(parent),m=group(o),P=plan(s.size),W=P.w/2,D=P.d/2,n=stations.indexOf(s)+1
  paving(m,-W,W,-D,D,y,0x74736d);paving(m,-gateWide/2,gateWide/2,D,D+2.4,y,0x74736d);drive(m,s,D+1.2,y);marks(m,P,y)
  for(const q of P.fences)fence(m,y,...q)
  // The gate stands open against the fence; a red and white bar is up beside the hut.
  for(const d of [-1,1]){const h=y(d*gateWide/2,D);box(m,signal,d*gateWide/2,h+1.15,D,.22,2.3,.22);const g=group(m,d*(gateWide/2+1.6),h,D-.35);for(const e of [.2,1.1,1.95])box(g,steel,0,e,0,3,.06,.05);for(let i=0;i<9;i++)box(g,0x8e979f,-1.44+i*.36,1.08,0,.03,1.78,.03)}
  const b=P.booth,by=y(b.u,b.v),post=group(m,gateWide/2-.15,y(gateWide/2,b.v),b.v-.2);box(post,0xd6332c,0,.55,0,.26,1.1,.3);for(let i=0;i<6;i++)box(post,i%2?0xf2f0ea:0xd6332c,0,1.1+i*.62,0,.09,.62,.07).rotation.z=0
  const h=group(m,0,by,0);hut(h,b.u,b.v,b.w,b.d,0xdfe3e0)
  // The weighbridge in the way in, its number on a post.
  const c=P.scale,g=group(m,c.u,y(c.u,c.v),c.v);box(g,0x565d64,0,.03,0,c.w,.1,c.d);for(let i=0;i<5;i++)box(g,0x474d54,0,.086,-c.d/2+.7+i*(c.d-1.4)/4,c.w-.2,.012,.09);for(const d of [-1,1])box(g,signal,d*(c.w/2+.07),.1,0,.11,.14,c.d)
  let i=0;for(const [k,q] of Object.entries(P.spots))if(kinds[k].big)skip(m,q,k,y,n+i++)
  // Electronics under a roof, open in front.
  {const q=P.spots.elekter,g=group(m,q.u,y(q.u,q.v),q.v);box(g,0x8f979d,0,.08,0,q.w,.16,q.d);box(g,0xc9ced1,0,1.3,-q.d/2+.05,q.w,2.5,.1);for(const d of [-1,1])box(g,0xc9ced1,d*(q.w/2-.05),1.3,0,.1,2.5,q.d);const r=box(g,0x4a5058,0,2.68,.1,q.w+.4,.14,q.d+.6);r.rotation.x=.05
    for(let i=0;i<9;i++){const u=-q.w/2+.55+i%5*.92,v=-q.d/2+.6+Math.floor(i/5)*.8;if(i%3===0){box(g,0x3b3f45,u,.55,v,.62,.55,.5);box(g,0x7f8f96,u,.57,v+.26,.48,.4,.02)}else if(i%3===1)box(g,0xeeeeea,u,.75,v,.6,1.18,.6);else{box(g,0xd8d5cc,u,.36,v,.55,.3,.45);box(g,dark,u,.53,v,.4,.04,.3)}}}
  {const q=P.spots.ohtlik,g=group(m,q.u,y(q.u,q.v),q.v,q.a);box(g,0xc22f2f,0,1.15,0,q.w,2.1,q.d);box(g,0x8d2020,0,2.26,0,q.w+.14,.12,q.d+.14);for(const d of [-1,1]){box(g,0xa92828,d*q.w/4,1.12,q.d/2+.02,q.w/2-.1,1.9,.04);box(g,0xf2c21a,d*q.w/4,1.45,q.d/2+.045,.42,.42,.02).rotation.z=Math.PI/4;box(g,0xd6dade,d*.12,1.1,q.d/2+.07,.05,.34,.05)}
    box(g,signal,0,.09,q.d/2+.45,q.w,.1,.7);for(let i=0;i<4;i++)cyl(g,[0x2f5d86,0xdfe5ea,0xa8482f,0x3d4a3f][i],-1.1+i*.62,.34,q.d/2+.42,.36,.42,.36)}
  {const q=P.spots.rehv,g=group(m,q.u,y(q.u,q.v),q.v,q.a);for(const d of [-1,1])for(const e of [-1,1])box(g,steel,d*q.w/2,.8,e*q.d/2,.07,1.6,.07);for(const h of [.25,.85,1.55]){box(g,steel,0,h,-q.d/2,q.w,.04,.04);for(const d of [-1,1])box(g,steel,d*q.w/2,h,0,.04,.04,q.d)}
    for(let i=0;i<13;i++){const u=-q.w/2+.5+i%3*.88,v=-q.d/2+.55+Math.floor(i/3)%2*.95,h=.14+Math.floor(i/6)*.26;cyl(g,black,u,h,v,.78,.24,.78).rotation.y=i;cyl(g,0x3a3f45,u,h+.005,v,.42,.245,.42)}}
  {const q=P.spots.klaas,g=group(m,q.u,y(q.u,q.v),q.v,q.a);[0x2f7a4b,0xe9ece8,0x7a4b22].forEach((c,i)=>{const b=group(g,-1.4+i*1.4,0,0);cyl(b,c,0,.62,0,1.16,1.2,1.16);orb(b,c,0,1.22,0,1.16,.72,1.16);cyl(b,dark,0,1.22,.5,.34,.16,.34).rotation.x=1.2;box(b,steel,0,1.62,0,.1,.18,.3)})}
  bake(m,'station-'+s.id)
  // The boards: over each open container, on the walls of the rest; the name at the gate.
  const t=group(o)
  for(const [k,q] of Object.entries(P.spots)){
    const K=kinds[k],h=y(q.u,q.v),fg=K.fg||'#ffffff'
    if(K.big)sign(t,K.name,q.u,h+2.72,q.v-q.d/2-.16,Math.min(3,q.w+.45),.56,K.bg,fg)
    else if(k==='elekter')sign(t,K.name,q.u,h+2.36,q.v+q.d/2+.2,2.8,.5,K.bg,fg)
    else{const g=group(t,q.u,h,q.v,q.a),z=k==='ohtlik'?q.d/2+.06:-q.d/2-.05;sign(g,K.name,0,k==='ohtlik'?2.02:k==='rehv'?1.95:2.05,z,k==='ohtlik'?2.5:2.2,.44,K.bg,fg)}
  }
  sign(t,'Jäätmejaam · '+s.name,b.u,by+3.2,b.v+b.d/2+.32,4.4,.62,'#2f5d86','#ffffff')
  {const e=sign(t,'Jäätmejaam · '+s.name,-gateWide/2-2.6,y(-gateWide/2-2.6,D)+1.6,D+.12,4.2,.7,'#2f5d86','#ffffff');e.renderOrder=0}
  joinSigns(t);return o
}
const lift=(s,u,v,w,d,h,a,y,extra)=>{const p=at(s,u,v,a);return slab(p.x,p.z,w,d,y(p.x,p.z)+h,p.a)}
// What one walks into there: y(x,z) the ground.
export function stationSolids(s,y){
  const P=plan(s.size),out=P.fences.map(([a,b,c,d])=>lift(s,(a+c)/2,(b+d)/2,Math.max(.12,Math.abs(c-a)),Math.max(.12,Math.abs(d-b)),1.9,0,y))
  for(const [k,q] of Object.entries(P.spots)){
    if(k==='elekter'){out.push(lift(s,q.u,q.v-q.d/2+.5,q.w,1,2.5,0,y));for(const d of [-1,1])out.push(lift(s,q.u+d*(q.w/2-.05),q.v,.12,q.d,2.5,0,y))}
    else if(k==='klaas')for(const i of [-1,0,1])out.push(lift(s,q.u,q.v+i*1.4,1.05,1.05,1.6,0,y))
    else out.push(lift(s,q.u,q.v,q.w+.1,q.d,k==='ohtlik'?2.3:k==='rehv'?1.6:.27+wall+.1,q.a,y))
  }
  if(P.size!=='S')out.push(lift(s,-P.w/2+3.2,P.d/2-6.6,4.4,5.9,1.6,0,y))
  const b=P.booth;out.push(lift(s,b.u,b.v,b.w,b.d,2.8,0,y));for(const d of [-1,1])out.push(lift(s,d*gateWide/2,P.d/2,.24,.24,2.3,0,y),lift(s,d*(gateWide/2+1.6),P.d/2-.35,3,.08,2,0,y))
  return out
}
// ---- A neighbour's trailer: its floor is at .55, the things stand in two rows.
export const bed=i=>[(i%4-1.5)*.62,.6,(Math.floor(i/4)-.5)*.7]
export function trailer(parent,x,h,z,a){
  const g=group(parent,x,h,z,a),m=group(g);box(m,0x7c868e,0,.5,0,2.7,.08,1.6);for(const d of [-1,1]){box(m,0x99a2a9,0,.72,d*.8,2.7,.36,.05);box(m,0x99a2a9,d*1.35,.72,0,.05,.36,1.6);cyl(m,black,-.1,.3,d*.95,.58,.18,.58).rotation.x=Math.PI/2;cyl(m,0xc4c9cd,-.1,.3,d*.96,.32,.19,.32).rotation.x=Math.PI/2;box(m,dark,-.1,.62,d*.95,.8,.05,.24);box(m,0xc22f2f,-1.38,.55,d*.6,.03,.1,.22)}
  box(m,steel,1.95,.44,0,1.2,.08,.1);cyl(m,steel,2.3,.22,0,.07,.44,.07);orb(m,dark,2.55,.46,0,.14,.12,.14);bake(m,'station-trailer');return g
}
// Bags round the things of a pile in the woods.
export function bags(parent,n){
  const g=group(parent),c=[0x23262b,0x2f3a45,0x3a3f36];for(let i=0;i<5;i++){const a=i*1.26+n,r=1.5+i%2*.35;orb(g,c[i%3],Math.sin(a)*r,.2,Math.cos(a)*r,.62,.46,.55);orb(g,c[i%3],Math.sin(a)*r,.42,Math.cos(a)*r,.26,.2,.24)}bake(g,'station-bags'+n%3);return g
}
// ---- The things themselves, each standing on its origin, small enough for two hands.
const draw={
  kast(g){box(g,0xc19a63,0,.2,0,.62,.4,.44);box(g,0xb0864f,.05,.5,0,.46,.2,.36);box(g,0xe4d3b0,0,.405,0,.08,.012,.44)},
  lehed(g){for(let i=0;i<5;i++)box(g,i%2?0xdedbd0:0xefece2,(i%3-1)*.015,.04+i*.07,0,.36,.066,.5).rotation.y=(i%3-1)*.05;box(g,0x8a5a2c,0,.2,0,.375,.37,.02)},
  kanister(g){box(g,0x5a9fd6,0,.24,0,.3,.46,.22);cyl(g,0xd9534a,.09,.5,0,.08,.06,.08);box(g,0x4a8cc0,-.05,.51,0,.14,.05,.05)},
  kelk(g){const b=box(g,0xd9332c,0,.14,0,.42,.07,.95);b.rotation.x=.08;for(const d of [-1,1])box(g,0xb0241f,d*.2,.2,.02,.03,.1,.9);box(g,dark,0,.16,-.3,.2,.08,.03)},
  purgid(g){box(g,0x8a5a2c,0,.09,0,.5,.18,.36);for(let i=0;i<6;i++){cyl(g,[0xb8d8d0,0xa83248,0xd7a23a][i%3],-.16+i%3*.16,.23,i<3?-.08:.08,.12,.2,.12);cyl(g,0xd8dbd6,-.16+i%3*.16,.34,i<3?-.08:.08,.125,.03,.125)}},
  pudel(g){orb(g,0xe4e1d6,0,.17,0,.42,.34,.36);for(let i=0;i<4;i++){const b=cyl(g,i%2?0x2f7a4b:0x7a4b22,-.1+i*.07,.38,i%2*.08-.04,.07,.24,.07);b.rotation.z=(i-1.5)*.2}},
  radiaator(g){for(let i=0;i<6;i++){box(g,0xe6e2d6,-.32+i*.128,.33,0,.1,.56,.16);orb(g,0xe6e2d6,-.32+i*.128,.6,0,.1,.08,.16)}for(const d of [-1,1])box(g,0xd2cdbf,d*.32,.04,0,.06,.08,.18)},
  raam(g){const r=(x,y,z,l,a)=>{box(g,0x2f8fb0,x,y,z,.045,l,.045).rotation.z=a};r(-.08,.42,0,.62,.45);r(.16,.42,0,.62,-.6);r(.06,.68,0,.62,1.5);r(-.3,.22,0,.42,1.45);r(-.32,.44,0,.52,-.72);cyl(g,0x8e979f,0,.17,0,.13,.05,.13).rotation.x=Math.PI/2},
  pott(g){cyl(g,0x3a3f45,0,.12,0,.36,.24,.36);cyl(g,black,0,.235,0,.32,.02,.32);cyl(g,0xa8482f,.1,.33,.04,.26,.16,.26);box(g,black,-.26,.18,0,.18,.03,.05)},
  tool(g){box(g,0xa9793f,0,.44,0,.4,.05,.4);for(const [u,v] of [[-.17,-.17],[.17,-.17],[-.17,.17]])box(g,0x8a5a2c,u,.21,v,.045,.42,.045);for(const d of [-1,1])box(g,0x8a5a2c,d*.17,.68,-.18,.04,.46,.04);for(const h of [.66,.84])box(g,0xa9793f,0,h,-.18,.38,.08,.03)},
  lauad(g){for(let i=0;i<4;i++)box(g,[0xa9793f,0x8f8878,0xc4995c,0x7d6a4c][i],(i%2-.5)*.17,.03+Math.floor(i/2)*.05,(i%3-1)*.04,.15,.045,1.15).rotation.y=(i-1.5)*.06},
  wc(g){cyl(g,0xf4f3ee,0,.14,.04,.24,.28,.3);orb(g,0xf4f3ee,0,.33,.08,.38,.22,.5);cyl(g,0xcfd6d8,0,.425,.1,.26,.02,.34);box(g,0xf4f3ee,0,.52,-.2,.4,.4,.18);box(g,0xe6e4dc,0,.735,-.2,.43,.04,.2)},
  kivid(g){cyl(g,0x2b3038,0,.16,0,.36,.32,.36);box(g,0xa8482f,-.05,.36,.03,.24,.1,.12).rotation.y=.4;box(g,0xd8d3c6,.08,.38,-.05,.2,.08,.16).rotation.z=.4;box(g,0xb0533a,.02,.44,.02,.22,.09,.11).rotation.y=-.6},
  teler(g){box(g,0x3b3f45,0,.25,0,.62,.48,.32);box(g,0x3b3f45,0,.25,.22,.42,.34,.16);box(g,0x7f8f96,-.05,.27,-.165,.42,.36,.02);for(let i=0;i<3;i++)cyl(g,0xc9ced1,.24,.38-i*.1,-.17,.04,.03,.04).rotation.x=Math.PI/2},
  roster(g){form(g,0xc9d0d6,[[0,.3,.18],[.17,.3,.18],[.21,.26,.14]],-8);for(const d of [-1,1])box(g,dark,0,.212,d*.035,.2,.01,.025);box(g,dark,.165,.13,0,.03,.03,.06)},
  printer(g){box(g,0xd8d5cc,0,.14,0,.46,.24,.36);box(g,0x4a5058,0,.265,-.02,.4,.02,.26);box(g,0xffffff,0,.31,.12,.22,.12,.01).rotation.x=-.4;box(g,0x4a5058,0,.07,-.2,.3,.03,.1)},
  aku(g){box(g,dark,0,.11,0,.34,.2,.2);box(g,0x3a3f45,0,.225,0,.35,.03,.21);cyl(g,0xd6332c,-.11,.26,.05,.04,.05,.04);cyl(g,0x3d6fb0,.11,.26,.05,.04,.05,.04);box(g,0xf2c21a,0,.12,-.102,.2,.1,.005)},
  varv(g){cyl(g,0xc9d0d6,0,.13,0,.24,.26,.24);cyl(g,0x3f8f6a,0,.265,0,.22,.02,.22);box(g,0x3f8f6a,.09,.17,-.09,.07,.17,.05);box(g,0xf2f0ea,0,.13,-.118,.14,.14,.01)},
  oli(g){box(g,0x2b3038,0,.17,0,.26,.32,.16);cyl(g,0xffa21f,.07,.35,0,.06,.05,.06);box(g,0xffa21f,0,.17,-.082,.16,.14,.005)},
  rehv(g){const t=group(g,0,.31,0);t.rotation.x=Math.PI/2;cyl(t,black,0,0,0,.62,.2,.62);cyl(t,0x3a3f45,0,0,0,.36,.205,.36);cyl(t,0x6f7981,0,0,0,.12,.21,.12)},
  madrats(g){box(g,0xe6dfcf,0,.4,0,.8,.78,.17);for(let i=0;i<4;i++)box(g,0xb9c4d0,-.3+i*.2,.4,0,.05,.785,.175);box(g,0xa58a5a,.18,.3,-.088,.24,.2,.004)},
  vaip(g){const t=group(g,0,.16,0);t.rotation.z=Math.PI/2;cyl(t,0x8a3b3b,0,0,0,.32,1.15,.32);cyl(t,0xd9c79a,0,0,0,.24,1.16,.24);cyl(t,0x5d2a2a,0,0,0,.12,1.17,.12);for(const d of [-1,1])cyl(t,0xe4d3b0,0,d*.36,0,.33,.03,.33)}
}
export function thing(parent,id,x=0,y=0,z=0,a=0){const g=group(parent,x,y,z,a);draw[id](g);bake(g,'sort-'+id);return g}
export const drawable=Object.keys(draw)
