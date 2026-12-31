// B2108: how the yard of a player's waste firm looks: a gravel lot behind a fence, a shed, three bays with what the firm has sorted out
// and what it has bought. The bins and the lorries are Kolm Kotti's shapes in the firm's own colour (waste-art.js, waste-livery.js). Boxes
// in plain colours, baked: the yard is one draw, its heaps another. In the yard's own metres u is to the right and v towards the street.
import {box,cyl,orb,lit,group,batch,bake,sign,vehicle} from './art.js'
import {LAMP} from './lit-rules.js'
import {paving,fence,works} from './waste-art.js'
import {paintOf} from './waste-livery.js'
import {slab} from './props-rules.js'
import {inYard,yard} from './waste-firm-places.js'

const dark=0x2b3038,steel=0x8e979f,signal=0xffa21f,black=0x17191d,wood=0x9a6f45,concrete=0x9b988f,PI=Math.PI
export const shed={u:-7,v:-13,w:11,d:4.6,h:3.4},door={u:-3.1,v:-9.2},board={u:9.4,v:14.6},loft={u:8,v:-13.4,w:12.4,d:4.6}
export const skips={u:13,v:[-3.4,4.4]},poles=[[-14.3,-3.6],[14.3,9]]
export const fascia={x:shed.u,y:2.86,z:shed.v+shed.d/2+.08,w:8.6,h:.9}
const walls=[[-15,-16.6,15,-16.6],[-15,-16.6,-15,16.6],[15,-16.6,15,16.6],[-15,16.6,-7,16.6],[7,16.6,15,16.6]],heapAt=i=>4+i*4
const paper=[0xb78d5c,0xc49a69,0xa67c4c],scrap=[0x8d99a6,0x6f7a85,0xa65f3a,0x5c6f63]
// kit: what the firm has bought; levels: how full each of the three bays is, 0..4; y(u,v): how much higher the ground is there than in the middle.
export function lot(parent,kit,y){
  const o=group(parent),m=group(o),{u,v,w,d,h}=shed,front=v+d/2,has=k=>kit.includes(k)
  paving(m,-15,15,-16.6,16.6,y,0x77736a);for(const q of walls)fence(m,y,...q)
  for(const e of [-7,7]){const g=y(e,16.6);box(m,0x3a434c,e,g+1.25,16.6,.32,2.5,.32);box(m,signal,e,g+2.55,16.6,.36,.12,.36)}
  // Tarmac where the lorries turn and stand, their places in white, wheel marks, oil and a gutter with a grate.
  const up=k=>(u,v)=>y(u,v)+k;paving(m,-11.6,2.8,-4.4,16.4,up(.03),0x5a5b5c);paving(m,-12.6,-1.5,-10.6,-4.4,up(.03),0x66655f)
  for(let i=0;i<4;i++)paving(m,-11.36+i*4.6,-11.24+i*4.6,-4,6.2,up(.05),0xe9e6da);paving(m,-11.36,2.56,-4.12,-4,up(.05),0xe9e6da)
  for(const [u,v,w,d] of [[-9.4,-1.2,1.1,.7],[-8.6,-.7,.5,.5],[-3.9,.4,.9,1.2],[.6,-1.9,.8,.6],[-5.4,11.2,1.5,.8]])paving(m,u-w/2,u+w/2,v-d/2,v+d/2,up(.056),0x3f4042)
  for(const u of [-2.6,-1.1,1,2.4])paving(m,u,u+.34,6.6,16.4,up(.05),0x4c4d4f)
  paving(m,-6.6,6.6,15.2,15.5,up(.056),0x33373b);for(let i=0;i<12;i++)box(m,0x8e979f,-6+i*1.08,y(-6+i*1.08,15.35)+.05,15.35,.07,.03,.3)
  // Two open roll-off containers, one with rubble, one with branches, and new bins waiting for customers.
  for(const [v,c,l] of [[-3.4,0x2f6d8f,0],[4.4,0xb5532f,1]]){const g=group(m,skips.u,y(skips.u,v),v)
    box(g,dark,0,.2,0,2,.2,5.8);box(g,c,0,.42,0,2.3,.14,6);for(const e of [-1,1]){box(g,c,e*1.14,1.05,0,.1,1.3,6);box(g,c,0,1.05,e*2.96,2.3,1.3,.1);box(g,0xffffff,e*1.14,1.74,0,.16,.1,6.1);for(let i=0;i<5;i++)box(g,c,e*1.23,1.02,-2.4+i*1.2,.1,1.24,.14)}
    for(let i=0;i<26;i++){const a=((i*37)%19)/19*1.7-.85,b=((i*53)%29)/29*5-2.5,h=1.25+.35*Math.cos(b*.6)*(1-Math.abs(a)*.5);if(l){const q=cyl(g,i%3?0x6d4f31:0x55793a,a,h,b,.1,1.5,.1);q.rotation.set(1.3+(i%5)*.12,i*1.9,0);if(i%2)orb(g,i%4?0x5f8a3e:0x78a24a,a*.8,h+.12,b,.7,.4,.7)}else{const q=box(g,[0xa7a197,0x8f8a80,0xb0603f,0xc4bba9][i%4],a,h-.05,b,.75,.45,.6);q.rotation.set(i,i*1.3,i*.7)}}}
  for(let i=0;i<7;i++){const v=5+i*.86,g=group(m,-14.1,y(-14.1,v),v);box(g,i%3===2?0x2f6db3:0x3b7f4a,0,.62,0,.72,.92,.58);box(g,i%3===2?0x28598f:0x2f6a3c,.02,1.12,0,.82,.09,.66);box(g,black,-.3,.13,0,.18,.26,.5)}
  // Light over the yard on two poles, a hose on the shed's wall, cones by the gate.
  for(const [u,v] of poles){const g=group(m,u,y(u,v),v);cyl(g,steel,0,3.6,0,.16,7.2,.16);box(g,concrete,0,.2,0,.6,.4,.6);for(const e of [-.4,.4]){box(g,dark,e,7.2,.1,.6,.34,.26);box(g,0xfff3c9,e,7.18,.24,.5,.24,.02)}}
  for(const [u,v] of [[-6.2,14.6],[6.2,14.6]]){const h=y(u,v);box(m,black,u,h+.03,v,.42,.05,.42);cyl(m,0xf06a24,u,h+.3,v,.24,.5,.24);cyl(m,0xffffff,u,h+.34,v,.23,.12,.23)}
  // The shed: tin walls, a wide door for a lorry's nose, a small one, a window.
  const s=group(m,u,y(u,v),v),f=d/2
  box(s,0x74867f,0,h/2-.1,0,w,h+.2,d);box(s,0x39424a,0,h+.1,0,w+.6,.2,d+.8);for(let i=0;i<11;i++)box(s,0x687a73,-w/2+.5+i,h/2,f+.015,.05,h,.03)
  box(s,0x27303a,-2.6,1.15,f+.03,4.2,2.3,.05);for(let i=0;i<5;i++)box(s,0x3c4853,-2.6,.3+i*.44,f+.07,4.1,.04,.03)
  box(s,0x8a4b2d,3.9,1.02,f+.03,.95,2.04,.05);box(s,0xc9d0d6,4.22,1.02,f+.07,.05,.16,.05);box(s,0xffe2a3,1.7,1.5,f+.03,1.5,.8,.04);for(const e of [.95,1.7,2.45])box(s,0xf0eadb,e,1.5,f+.06,.05,.84,.03);box(s,0xf0eadb,1.7,1.07,f+.08,1.66,.06,.14)
  // Three bays of concrete blocks.
  for(let r=0;r<2;r++){for(let i=0;i<4;i++)for(let k=0;k<3;k++)box(m,(i+k+r)&1?concrete:0xa8a59b,2+i*4,y(2+i*4,-13)+.4+r*.78,-14.7+k*1.5,.5,.76,1.46);for(let i=0;i<8;i++)box(m,(i+r)&1?concrete:0xa8a59b,2.75+i*1.5,y(8,-15.5)+.4+r*.78,-15.7,1.46,.76,.5)}
  // Always there: tyres, a table with two buckets for chairs, a pole with a lamp, a stack of lids.
  for(let i=0;i<4;i++)cyl(m,black,-13.4,y(-13.4,-8)+.14+i*.27,-8,.95,.25,.95);cyl(m,black,-12.5,y(-12.5,-7.1)+.14,-7.1,.95,.25,.95)
  {const g=group(m,.2,y(.2,-10.2),-10.2);box(g,wood,0,.74,0,1.3,.06,.75);for(const a of [-.55,.55])box(g,0x59626a,a,.37,0,.06,.74,.6);for(const a of [-1,1])cyl(g,0x3f6b8c,a,.22,.1,.36,.44,.36);cyl(g,0xf4f1e8,.2,.82,.05,.09,.1,.09);box(g,0xe9dcb4,-.2,.78,-.05,.3,.02,.21)}
  cyl(m,0x59626a,-14.2,y(-14.2,2)+2.6,2,.12,5.2,.12);box(m,0xdfe5ea,-13.9,y(-14.2,2)+5.2,2,.8,.12,.5)
  if(has('tookoda')){const g=group(m,-12.2,y(-12.2,-2.6),-2.6);for(const a of [-1.55,1.55]){box(g,0xd9a21b,a,1.5,0,.24,3,.34);box(g,0xd9a21b,a*.7,.3,0,.9,.12,.16)}box(g,0xd9a21b,0,3,0,3.3,.2,.3);box(g,0xb0342c,-2.3,.55,-1.4,.6,1.1,1);for(let i=0;i<4;i++)box(g,0xd8dde1,-1.99,.3+i*.22,-1.4,.02,.03,.8);box(g,dark,-2.3,1.2,-1.4,.4,.16,.3)}
  if(has('press')){const g=group(m,.4,y(.4,-14.4),-14.4);box(g,0x2f7a55,0,1,0,1.3,2,1.3);box(g,dark,0,.85,.66,.9,1.1,.04);box(g,signal,0,2.1,0,1.36,.16,1.36);cyl(g,steel,0,2.6,0,.24,.9,.24);box(g,paper[0],0,.3,.8,.86,.5,.36)}
  if(has('katus')){const {u,v,w,d}=loft,g=group(m,u,y(u,v),v);for(const a of [-1,1])for(const b of [-1,1])box(g,0x59626a,a*(w/2-.1),1.75,b*(d/2),.16,3.5,.16);const r=box(g,0xa8452f,0,3.62,.1,w+.8,.12,d+1.2);r.rotation.x=.09;for(let i=0;i<9;i++){const q=box(g,0x8f3826,-w/2+i*1.55,3.7,.1,.08,.06,d+1.2);q.rotation.x=.09}}
  if(has('corner')){const g=group(m,u+4.4,y(u+4.4,v),v);cyl(g,0x39424a,0,h+.9,-.6,.26,1.8,.26);cyl(g,0x20262b,0,h+1.85,-.6,.4,.1,.4);const b=group(m,u+6.6,y(u+6.6,front+.6),front+.5);box(b,wood,0,.45,0,1.5,.07,.42);for(const a of [-.6,.6])box(b,0x59626a,a,.22,0,.07,.44,.36);cyl(b,0xc9462f,.4,.6,0,.2,.2,.2);cyl(b,0x2b3038,.55,.63,0,.05,.05,.14)}
  // The board by the gate where whoever looks for a driver is found.
  {const g=group(m,board.u,y(board.u,board.v),board.v);for(const a of [-.8,.8])box(g,0x59626a,a,.95,0,.09,1.9,.09);box(g,wood,0,1.45,0,1.9,1.05,.07);for(const [a,b,c] of [[-.5,1.45,0xf4f1e8],[.05,1.38,0xf6e27a],[.55,1.52,0xf4f1e8]])for(const e of [-1,1])box(g,c,a,b-.08,e*.045,.4,.54,.01)}
  bake(m,'waste-firm-yard-'+[...kit].sort().join('-'))
  for(const e of [-1,1]){const q=sign(o,'Ring sõbrale',board.u,y(board.u,board.v)+1.86,board.v+e*.05,1.8,.26,'#2f5d86','#ffffff');q.rotation.y=e>0?0:Math.PI}
  return o
}
// What lies in the three bays: bales, scrap, crates of bottles.
export function heaps(parent,levels,y){
  const o=group(parent),[a,b,c]=levels;let n
  n=a*4;for(let i=0;i<n;i++){const r=Math.floor(i/6),k=i%6,g=group(o,heapAt(0)-1.15+(k%3)*1.15,y(4,-13)+.42+r*.8,-14.6+(k>2?1.15:0));box(g,paper[i%3],0,0,0,1.06,.76,1);for(const e of [-.3,.3])box(g,0x3f6b8c,e,0,0,.04,.78,1.02)}
  n=b*7;for(let i=0;i<n;i++){const r=Math.sqrt(i/28)*1.45,t=i*2.4,h=.17+(n-i)*.028*n/28,g=group(o,heapAt(1)+Math.cos(t)*r,y(8,-13)+h,-13.9+Math.sin(t)*r*.8,t);g.rotation.z=.3*Math.sin(i*3);[()=>box(g,scrap[i%4],0,0,0,.9,.32,.5),()=>{cyl(g,scrap[i%4],0,0,0,.46,.7,.46).rotation.z=1.4},()=>{box(g,scrap[i%4],0,.1,0,1.3,.07,.08);box(g,scrap[(i+1)%4],.2,0,.2,.08,.07,1)},()=>orb(g,scrap[i%4],0,0,0,.7,.34,.6)][i%4]()}
  n=c*5;for(let i=0;i<n;i++){const r=Math.floor(i/8),k=i%8,g=group(o,heapAt(2)-1.2+(k%4)*.78,y(12,-13)+.2+r*.42,-14.6+(k>3?.72:0));box(g,[0xc0392b,0x2f6db3,0xd9a21b][(i*7+r)%3],0,0,0,.72,.38,.62);for(let e=0;e<6;e++)cyl(g,e%2?0x3f8a55:0x8a5a2b,-.22+(e%3)*.22,.24,-.14+(e>2?.28:0),.09,.2,.09)}
  if(n||a||b)bake(o,'waste-firm-heaps-'+levels.join(''));return o
}
// A lorry of the firm that nobody of the players drives: {g, set} as works() gives it.
export function lorry(parent,b){const g=group(parent),car=vehicle(g,'BinLorry',paintOf(b)),w=works(g,b);w.set(0,0,0);return {g,car,set:w.set}}
// ---- B2111: what the end of the story left in the yard (b.lopp): a bin in bronze by the gate, a crown made of a barrel on the shed's roof with a
// lamp in it, or a spade against the shed's wall. The first also stands there in the last mission (mission-clean-art.js).
export function bronze(g){
  const b=0x9c6b30,d=0x7a5226;box(g,0x8a867c,0,.16,0,1.7,.32,1.7);box(g,0xa7a297,0,.46,0,1.4,.36,1.4)
  box(g,b,0,1.26,0,.76,1,.68);box(g,0xb17f3e,0,1.8,0,.86,.09,.78);box(g,d,0,1.88,.3,.6,.08,.1);for(const x of [-.32,.32])cyl(g,d,x,.74,.28,.22,.1,.22).rotation.z=PI/2
  for(let i=0;i<6;i++){const a=-1+i*.4;orb(g,0xc4924a,Math.sin(a)*.24,1.28+Math.cos(a)*.17,-.345,.09,.14,.02)}orb(g,0xc4924a,0,1.2,-.35,.14,.14,.02);box(g,0xc9a85a,0,.46,-.705,.7,.16,.02)
}
export function crown(g,s=1){
  const gold=0xe0b03a;cyl(g,gold,0,.12*s,0,.9*s,.22*s,.9*s);for(let i=0;i<7;i++){const a=i*PI*2/7,o=box(g,gold,Math.sin(a)*.4*s,.38*s,Math.cos(a)*.4*s,.2*s,.36*s,.05*s);o.rotation.y=a;orb(g,i%2?0xc0392b:0x2f6db3,Math.sin(a)*.41*s,.6*s,Math.cos(a)*.41*s,.11*s,.11*s,.11*s)}
}
export const endAt={aukodanik:{u:-10.4,v:12.4},kuningas:{u:-4.4,v:-12.2,lamp:5},labidas:{u:-6.9,v:-10.3}}
export function endSign(parent,lopp,y){
  const q=endAt[lopp];if(!q)return null
  const o=group(parent,q.u,y(q.u,q.v),q.v),m=group(o)
  if(lopp==='aukodanik'){bronze(m);m.rotation.y=Math.PI}
  else if(lopp==='kuningas'){const g=group(m,0,shed.h+.2,0);cyl(g,dark,0,.06,0,2.4,.12,2.4);crown(g,3.2)
    const f=group(o,0,shed.h+.2,0);for(const [x,h,w,a] of [[0,1.5,.5,.4],[.3,1.1,.4,1],[-.3,1.15,.36,.1]])lit(f,0xffc14d,LAMP,x,h/2+.1,x/2,w,h,w).rotation.y=a;for(let i=0;i<7;i++){const t=i*PI*2/7;lit(f,i%2?0xe8604c:0x6fb0ff,LAMP,Math.sin(t)*1.33,1.94,Math.cos(t)*1.33,.2,.2,.2).rotation.set(.8,t,0)}batch(f)}
  else{const g=group(m);g.rotation.x=-.2;cyl(g,wood,0,.85,0,.06,1.3,.06);box(g,wood,0,1.52,0,.3,.06,.06);box(g,0x7d868d,0,.2,0,.28,.4,.04);const c=group(m,.9,0,.1);cyl(c,0x3f6b8c,0,.22,0,.36,.44,.36);box(c,0xf4f1e8,0,.46,0,.26,.03,.2);orb(c,0xc98a45,0,.52,0,.18,.09,.12)}
  bake(m,'waste-firm-end-'+lopp);return o
}
export const endSolids=(lopp,y)=>lopp==='aukodanik'?[(q=>slab(q.x,q.z,1.7,1.7,y(q.x,q.z)+2.2,yard.a))(inYard(endAt.aukodanik.u,endAt.aukodanik.v))]:[]
export const lotSolids=(kit,y)=>{
  const at=(u,v,w,d,h)=>{const q=inYard(u,v);return slab(q.x,q.z,w,d,y(q.x,q.z)+h,yard.a)},has=k=>kit.includes(k)
  return [...walls.map(([a,b,c,d])=>at((a+c)/2,(b+d)/2,Math.max(.12,Math.abs(c-a)),Math.max(.12,Math.abs(d-b)),1.9)),at(shed.u,shed.v,shed.w,shed.d,shed.h),...[2,6,10,14].map(u=>at(u,-13.2,.5,4.5,1.6)),at(8,-15.7,12.4,.5,1.6),...[-7,7].map(u=>at(u,16.6,.32,.32,2.6)),
    at(-13.4,-8,.95,.95,1.1),at(-12.5,-7.1,.95,.95,.28),at(.2,-10.2,1.3,.75,.8),at(-14.2,2,.14,.14,5),at(board.u,board.v,1.9,.12,2),...skips.v.map(v=>at(skips.u,v,2.4,6.1,1.75)),at(-14.1,7.6,.85,6.1,1.15),...poles.map(([u,v])=>at(u,v,.6,.6,3)),
    ...has('tookoda')?[at(-13.75,-2.6,.26,.36,3),at(-10.65,-2.6,.26,.36,3),at(-14.5,-4,.6,1,1.2)]:[],...has('press')?[at(.4,-14.4,1.3,1.3,2.1)]:[],...has('katus')?[-1,1].flatMap(a=>[-1,1].map(b=>at(loft.u+a*(loft.w/2-.1),loft.v+b*loft.d/2,.18,.18,3.5))):[],...has('corner')?[at(shed.u+6.6,shed.v+shed.d/2+.5,1.5,.42,.5)]:[]]
}
export const heapSolids=(levels,y)=>levels.flatMap((n,i)=>{if(!n)return [];const q=inYard(heapAt(i),-13.9);return [slab(q.x,q.z,3.4,2.6,y(q.x,q.z)+.3+n*.35,yard.a)]})
