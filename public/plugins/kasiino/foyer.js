// B2084: the casino's foyer: the wheel of fortune in the middle, the cloakroom on the left, the cashier on the right, sofas, the way to the hall.
// A generator, a few milliseconds a step, as hall.js.
import {rgb,mix} from './mold.js'
import {at} from './sheet.js'
import * as F from './pieces.js'
import {P,brass,walnut,moss,warm,stone,board,leaf,acorn,panel,sconce,tiles,plate,shutDoors} from './tamm.js'
import {backWall,sideWall} from './hall.js'
import {L,sofas} from './plan.js'
import {late} from '../../build-steps.js'

const R=Math.PI/2,TAU=Math.PI*2,{put}=F,Q=L.foyer,{X,z0,z1,H}=Q
export const air={sky:rgb(0xffe2b8,.66),side:rgb(0xffdcb0,.6),floor:rgb(0xf0b078,.5)}
export const lamps=[...[[0,18],[0,24.6]].map(([x,z])=>({p:[x,4,z],c:warm,k:7,r:1.2,far:11})),...[-1,1].flatMap(s=>[{p:[s*7,3,17.2],c:warm,k:2.4,r:.8,far:6},{p:[s*7,3,26],c:warm,k:2.4,r:.8,far:6},{p:[s*9.6,2.6,Q.desk.z],c:warm,k:3,r:.8,far:6}]),{p:[0,3.4,23.6],c:0xffe6b8,k:3,r:.8,far:6}]
export function* foyer(k){
  const {m,s,g}=k,W=1.5
  // ---- The floor: marble slabs round a star, a dark green band; walls of walnut with green silk over them.
  tiles(k,'marble',-X,z0,X,z1,0,1.6);tiles(k,'slate',-X,z0-.32,X,z0,.0,1.6);yield
  {const [a,b,c,d]=at('medal'),u=(a+c)/2,v=(b+d)/2,r=(c-a)/2*.972,q=(d-b)/2*.972;k.p.fan([0,.012,Q.wheel.z],Array.from({length:40},(_,i)=>{const t=i/40*TAU;return [Math.sin(t)*3.1,.012,Q.wheel.z+Math.cos(t)*3.1]}),0xffffff,{t:p=>[u+p[0]/3.1*r,v-(p[2]-Q.wheel.z)/3.1*q]})}
  for(const e of [-1,1]){m.box(0x12402f,e*(X-.25),.004,(z0+z1)/2,.5,.012,z1-z0,{skip:'bfklr'});s.box(brass,e*(X-.52),.004,(z0+z1)/2,.04,.016,z1-z0,{skip:'bfk',step:3})}
  m.box(0x5a1420,0,.006,26,2.6,.014,2.5,{skip:'b'})
  const door=Q.door;backWall(m,z0,-X,X,0,H,walnut,[0,L.door.half,L.door.top]);backWall(m,z1,-X,X,0,H,walnut,[0,door.half,door.top],-1);yield
  for(const e of [-1,1]){sideWall(m,e*X,e,z0,z1,H,[[Q.desk.z,Q.desk.half,1.02,2.7]],walnut);m.quad(...(e<0?[[-X+.02,3.5,z1],[-X+.02,3.5,z0],[-X+.02,H,z0],[-X+.02,H,z1]]:[[X-.02,3.5,z0],[X-.02,3.5,z1],[X-.02,H,z1],[X-.02,H,z0]]),moss)
    m.quad([-X,3.5,z0+.02],[X,3.5,z0+.02],[X,H,z0+.02],[-X,H,z0+.02],moss);if(e<0)m.quad([X,3.5,z1-.02],[-X,3.5,z1-.02],[-X,H,z1-.02],[X,H,z1-.02],moss)
    s.box(brass,e*(X-.05),3.5,(z0+z1)/2,.09,.1,z1-z0,{step:3});s.box(brass,0,3.5,e<0?z0+.05:z1-.05,2*X,.1,.09,{step:3})
    // Boards between the openings.
    const a=-e*R;for(const [z,w] of [[16.4,1.9],[22.2,1.5],[26.4,1.5]])panel(k,e*X,1.75,z,a,w,3.2);for(const u of [3.5,5.9])panel(k,e*(u+.1),1.75,z0,0,2.3,3.2);for(const u of [2.9,5.4])panel(k,e*u,1.75,z1,Math.PI,2.3,3.2)
    for(const u of [2.5,7.1])sconce(k,e*u,2.5,z0+.1,0,.9);sconce(k,e*2,2.4,z1-.1,Math.PI,.9);if(late())yield
  }
  s.box(brass,0,L.door.top+.08,z0+.1,L.door.half*2+.5,.16,.2);for(const e of [-1,1]){s.box(brass,e*(L.door.half+.1),L.door.top/2,z0+.1,.2,L.door.top,.2);leaf(m,e*(L.door.half+.1),L.door.top-.5,z0+.25,.6,0,0,0,brass,false)}
  plate(k,'plate',0,4.35,z0+.08,0,4.6,1.15);k.flare(0xffa850,0,4.35,z0+.1,2.6,0,.18,.5)
  // The reveal of the way to the hall.
  for(const e of [-1,1])m.quad(...(e<0?[[-L.door.half,0,z0],[-L.door.half,0,L.Z],[-L.door.half,L.door.top,L.Z],[-L.door.half,L.door.top,z0]]:[[L.door.half,0,L.Z],[L.door.half,0,z0],[L.door.half,L.door.top,z0],[L.door.half,L.door.top,L.Z]]),board);m.quad([-L.door.half,L.door.top,L.Z],[L.door.half,L.door.top,L.Z],[L.door.half,L.door.top,z0],[-L.door.half,L.door.top,z0],board)
  yield
  // ---- The street door: two leaves of glass and brass with the evening outside.
  put(k,0,0,z1,Math.PI,()=>{for(const u of [-1,1]){const w=door.half;g.quad([u<0?-w+.1:.06,.35,-.02],[u<0?-.06:w-.1,.35,-.02],[u<0?-.06:w-.1,door.top-.12,-.02],[u<0?-w+.1:.06,door.top-.12,-.02],0,{ks:[rgb(0x35506a,.5),rgb(0x35506a,.5),rgb(0x8fb4cc,.55),rgb(0x8fb4cc,.55)]})
      s.box(0x6a3819,u*w/2,.18,.02,w-.06,.34,.08);for(const x of [.05,w-.05])s.box(brass,u*x,door.top/2,.02,.1,door.top,.09,{step:3});s.box(brass,u*w/2,door.top-.06,.02,w,.12,.09);s.cyl(brass,u*.2,1.15,.12,.022,.9,6);leaf(m,u*w/2,1.75,.02,1,0,0,0,brass,false);s.box(brass,u*(w+.09),door.top/2+.05,.08,.18,door.top+.1,.2,{step:3})}
    s.box(brass,0,door.top+.1,.08,door.half*2+.36,.2,.2);plate(k,'rules',0,3.95,.06,0,2.4,.56)})
  if(late())yield
  // ---- Ceiling: coffers, a brass sun of acorns over the star and one by the hall.
  m.quad([-X,H,z0],[X,H,z0],[X,H,z1],[-X,H,z1],0x5c3018);for(let x=-X+2;x<X;x+=2)m.box(board,x,H-.1,(z0+z1)/2,.2,.2,z1-z0,{skip:'tfk',step:2});for(let z=z0+2;z<z1;z+=2)m.box(board,0,H-.1,z,2*X,.2,.2,{skip:'tlr',step:2})
  for(let x=-X+1;x<X;x+=2)for(let z=z0+1;z<z1;z+=2){leaf(m,x,H-.05,z,.9,0,R,x*3+z,brass,false);if(late())yield}
  s.box(brass,0,H-.12,z0+.12,2*X,.22,.2,{step:3});s.box(brass,0,H-.12,z1-.12,2*X,.22,.2,{step:3});for(const e of [-1,1])s.box(brass,e*(X-.1),H-.12,(z0+z1)/2,.2,.22,z1-z0,{step:3})
  for(const [cz,big] of [[18,.8],[24.7,1]]){s.cyl(brass,0,H-.5,cz,.03,1,5,{top:false});s.ring(brass,0,H-1.1,cz,.95*big,.035,28,4);s.ring(brass,0,H-.95,cz,.5*big,.03,20,4);for(const [n,r,y] of [[12,.95,-1.1],[7,.5,-.95]])for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.sin(a)*r*big,z=cz+Math.cos(a)*r*big;acorn(k,x,H+y-.18,z,1.9,1);leaf(m,x*1.04,H+y+.05,cz+(z-cz)*1.04,.4,a,.3,0,brass,false)}
    for(let i=0;i<4;i++){const a=i*R;s.tube(brass,[[0,H-.7,cz],[Math.sin(a)*.95*big,H-1.1,cz+Math.cos(a)*.95*big]],.02,4)}k.flare(0xffa850,0,H-1.2,cz,1.8*big,0,.4)}
  yield
  // ---- Columns of green marble.
  for(const [x,z] of Q.columns){m.box(stone,x,.16,z,.9,.32,.9,{skip:'b'});s.lathe(brass,x,.32,z,[[.42,0],[.44,.05],[.37,.13]],16);s.lathe(0x2f7d5c,x,.4,z,[[.33,0],[.31,1.6],[.28,H-1.15]],20,{ks:(i,t)=>mix(0x2f7d5c,0x7fc09a,.5+.5*Math.sin(t*17+i*2.1))});s.lathe(brass,x,H-.8,z,[[.3,0],[.36,.05],[.33,.1],[.36,.3],[.56,.56]],16);for(let i=0;i<6;i++){const t=i/6*TAU;leaf(m,x+Math.sin(t)*.42,H-.5,z+Math.cos(t)*.42,.46,t,.42,0,brass,false)}m.box(stone,x,H-.12,z,1.15,.24,1.15,{skip:'t'});k.dark(x,z,.85,.6)}
  k.big();yield
  // ---- The rooms behind the two counters.
  for(const e of [-1,1]){const x=e*(X+Q.desk.deep),za=Q.desk.z-Q.desk.half-.3,zb=Q.desk.z+Q.desk.half+.3,c=e<0?0x5a3822:0x123f2d,a=-e*R
    m.quad(...(e<0?[[x,0,zb],[x,0,za],[x,2.9,za],[x,2.9,zb]]:[[x,0,za],[x,0,zb],[x,2.9,zb],[x,2.9,za]]),c);const A=Math.min(e*X,x),B=Math.max(e*X,x);m.quad([A,0,za],[B,0,za],[B,2.9,za],[A,2.9,za],c);m.quad([B,0,zb],[A,0,zb],[A,2.9,zb],[B,2.9,zb],c);m.quad([A,0,zb],[B,0,zb],[B,0,za],[A,0,za],0x4a2413);m.quad([A,2.9,za],[B,2.9,za],[B,2.9,zb],[A,2.9,zb],0x6d3a1e)
    g.box(rgb(warm,1),e*(X+1.3),2.87,Q.desk.z,.35,.04,1.8,{skip:'t'})
    put(k,e*(X-.02),0,Q.desk.z,a,()=>{F.counter(k,P,Q.desk.half*2,{grille:e>0,h:1.05,d:.55});s.box(brass,0,2.76,.05,Q.desk.half*2+.3,.12,.16);for(const u of [-1,1])s.box(brass,u*(Q.desk.half+.07),1.9,.05,.14,1.72,.16)})
    plate(k,e<0?'GARDEROOB':'plate2',e*(X-.02),3.16,Q.desk.z,a,e<0?2.9:2.5,e<0?.54:.62)
    if(e<0){for(const [dx,w] of [[1.7,3.4],[2.55,3.4]])put(k,-X-dx,0,Q.desk.z,R,()=>F.coats(k,P,w));for(let i=0;i<5;i++)s.lathe([0x2b2f36,0x6a2430,0x3d3a36][i%3],-X-.35,1.08,Q.desk.z-1.4+i*.3,[[.13,0],[.13,.012],[.075,.02],[.07,.12],[0,.13]],9)}
    else{ // the vault's round door and drawers
      put(k,X+Q.desk.deep-.03,1.45,Q.desk.z-.75,-R,()=>{s.at(0,0,.02,0,()=>{s.lathe(0xb9c0c4,0,0,0,[[1.02,0],[1.02,.08],[.95,.12],[.9,.12],[.88,.2],[0,.22]],28);s.ring(brass,0,.13,0,.98,.03,28,4)},1,R);s.at(0,0,.3,0,()=>s.ring(brass,0,0,0,.3,.028,18,5),1,R);for(let i=0;i<3;i++)s.box(brass,0,0,.3,.58,.035,.035,{a:0});for(let i=0;i<5;i++){const t=i/5*TAU;s.tube(brass,[[0,0,.3],[Math.sin(t)*.3,Math.cos(t)*.3,.3]],.017,4)}for(let i=0;i<12;i++){const t=i/12*TAU;s.ball(0xd8dde0,Math.sin(t)*.93,Math.cos(t)*.93,.14,.04,5)}})
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){const z=Q.desk.z+.7+j*.55,y=.45+i*.55;s.box(0x9a7a3a,X+Q.desk.deep-.04,y,z,.06,.48,.5,{skip:'r'});s.ball(brass,X+Q.desk.deep-.09,y,z,.035,5)}}
    if(late())yield}
  // ---- Toilets: two shut doors.
  for(const z of Q.wc)put(k,-X,0,z,R,()=>{m.box(0x1c5a40,0,1.15,.05,1,2.3,.06,{skip:'kb'});for(const u of [-1,1])s.box(brass,u*.56,1.18,.06,.1,2.36,.12,{skip:'k'});s.box(brass,0,2.38,.06,1.22,.1,.12);s.ball(brass,.38,1.05,.12,.045,6);leaf(m,0,1.6,.09,.6,0,0,0,brass,false)});plate(k,'TUALETID',-X+.02,2.85,(Q.wc[0]+Q.wc[1])/2,R,1.9,.36)
  // ---- The programme of the stage, the sign of the grown-ups, sofas, plants, ropes that lead to the hall.
  put(k,2.35,0,24.4,-.35,()=>{s.lathe(brass,0,0,0,[[.24,0],[.24,.02],[.04,.05],[.022,.1],[.022,1.3]],10);k.p.card(0xffffff,0,1.62,.02,.62,.62,at('age'));s.box(brass,0,1.62,-.005,.68,.68,.03)})
  for(const [x,z,a] of sofas)put(k,x,0,z,a,()=>sofa(k)),k.dark(x,z,1.3,.55,{sx:.7})
  for(const [x,z] of [[-7.35,27.3-.75],[7.35,24.3],[-3.2,15.9],[3.2,15.9]]){put(k,x,0,z,x,()=>F.plant(k,P,1.8));k.dark(x,z,.6,.55);if(late())yield}
  F.put(k,Q.wheel.x,0,Q.wheel.z,0,()=>F.fortuneStand(k,P,Q.wheel.y,Q.wheel.r));k.dark(Q.wheel.x,Q.wheel.z,1.5,.6,{sx:1.2});k.pool(0xffc070,0,.02,Q.wheel.z+1.2,2.2,.1)
}
function sofa(k){
  const {m,s}=k;m.box(P.sofa,0,.28,.02,2,.24,.75,{skip:'b'});for(const u of [-.5,.5])m.box(0x246a4e,u,.45,.04,.94,.13,.68,{skip:'b'})
  m.box(P.sofa,0,.62,-.36,2,.55,.2,{skip:'b'});for(const u of [-1,1]){m.box(P.sofa,u*.98,.42,.02,.2,.5,.8,{skip:'b'});s.cyl(brass,u*.85,.08,.3,.03,.16,5,{top:false});s.cyl(brass,u*.85,.08,-.3,.03,.16,5,{top:false})}s.tube(brass,[[-1,.91,-.36],[1,.91,-.36]],.03,5)
}
