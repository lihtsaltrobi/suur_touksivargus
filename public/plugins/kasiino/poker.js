// B2084: the casino's poker room behind the hall's left back door: three tables, a fire, books, low light. A generator, as hall.js.
import {rgb,mix} from './mold.js'
import * as F from './pieces.js'
import {P,brass,walnut,dark,warm,board,leaf,shade,panel,sconce,tiles,plate} from './tamm.js'
import {backWall,sideWall} from './hall.js'
import {L,pokerSeats} from './plan.js'
import {late} from '../../build-steps.js'

const R=Math.PI/2,{put}=F,Q=L.poker,{x0,x1,z0,z1,H}=Q,mx=(x0+x1)/2
export const air={sky:rgb(0xffd8a8,.5),side:rgb(0xffcf9a,.46),floor:rgb(0xe09a60,.42)}
export const lamps=[...Q.tables.map(([x,z])=>({p:[x,2.9,z],c:0xffdca0,k:4.2,r:.7,far:7})),...[-20,-7.5].flatMap(x=>[-24.6,-18,-11.4].map(z=>({p:[x,3,z],c:warm,k:2.6,r:.9,far:7}))),{p:[mx,1,z0+1.2],c:0xff8a3a,k:3,r:.6,far:6},{p:[-13.7,3.2,-11.6],c:warm,k:2,r:.9,far:6}]
export function* poker(k){
  const {m,s,g}=k,w=x1-x0
  tiles(k,'carpet',x0,z0,x1,z1,.001,2.1);yield
  backWall(m,z0,x0,x1,0,H,walnut);backWall(m,z1+.001,x0,x1,0,H,walnut,[Q.door.x,Q.door.half,Q.door.top],-1);sideWall(m,x0,-1,z0,z1,H,[],walnut);sideWall(m,x1,1,z0,z1,H,[],walnut)
  // The way through the wall.
  {const {x,half,top}=Q.door,a=z1,b=L.back;for(const e of [-1,1])m.quad(...(e<0?[[x-half,0,b],[x-half,0,a],[x-half,top,a],[x-half,top,b]]:[[x+half,0,a],[x+half,0,b],[x+half,top,b],[x+half,top,a]]),board);m.quad([x-half,top,a],[x+half,top,a],[x+half,top,b],[x-half,top,b],board);m.quad([x-half,.002,b],[x+half,.002,b],[x+half,.002,a],[x-half,.002,a],0x12402f);for(const u of [-1,1])s.box(brass,x+u*(half+.07),top/2,z1-.04,.14,top,.16);s.box(brass,x,top+.07,z1-.04,half*2+.28,.14,.16)}
  for(const e of [-1,1]){const x=e<0?x0:x1,a=-e*R;for(const z of [-23.7,-20.5,-17.3,-12.9]){if(z===-20.5)continue;panel(k,x,1.75,z,a,2.6,3.2)}for(const z of [-22.2,-18.8,-15.1])sconce(k,x-e*.1,2.5,z,a,.9)
    // Shelves of books and a sideboard with bottles.
    put(k,x,0,-20.5,a,()=>{m.box(dark,0,.5,.4,3.1,1,.6,{skip:'kb'});s.box(P.top,0,1.02,.4,3.2,.05,.68);m.box(0x24110a,0,2.3,.05,3.1,2.2,.06,{skip:'k'});for(let i=0;i<4;i++)s.box(P.wood,0,1.28+i*.6,.2,3.1,.05,.32,{skip:'k'});for(const u of [-1.55,0,1.55])s.box(P.wood,u,2.3,.2,.06,2.2,.32,{skip:'k'})
      const c=[0x6a2430,0x1f4a3a,0x2b3a55,0x8a6a3a,0x4a2a1c,0x9a8050];if(e<0)for(let i=0;i<3;i++)for(let j=0;j<34;j++){const h=.34+.12*((j*7+i*3)%5)/4;if((j+i*5)%17!==8)m.box(c[(j*5+i+(j>>2))%6],-1.46+j*.0885,1.31+i*.6+h/2,.22,.075,h,.2,{skip:'kb'})}
      else for(let i=0;i<3;i++)for(let j=0;j<11;j++)F.bottle(k,-1.35+j*.27,1.31+i*.6,.22,i*4+j);for(let i=0;i<4;i++)F.glass(k,-1.1+i*.7,1.05,.42,i)});if(late())yield}
  for(const x of [x0+2.2,x0+5,x1-5,x1-2.2])panel(k,x,1.75,z0,0,2.6,3.2);for(const x of [-19.4,-10.6,-7.4])panel(k,x,1.75,z1,Math.PI,2.6,3.2);sconce(k,-16.6,2.5,z1-.1,Math.PI,.9);sconce(k,-12.4,2.5,z1-.1,Math.PI,.9)
  // The fire and the picture of the oak over it.
  put(k,mx,0,z0+.02,0,()=>{F.fireplace(k,P);k.flare(0xff7a20,0,.5,.5,1.5,0,.4);m.box(0x123f2d,0,2.5,.06,2.2,1.6,.06,{skip:'k'});for(let i=0;i<9;i++){const a=(i-4)*.32,r=.55;leaf(m,Math.sin(a)*r,2.45+Math.cos(a)*r*.7,.12,.5,0,0,-a,brass,false)}s.tube(brass,[[0,1.85,.11],[.04,2.2,.12],[-.02,2.6,.12]],[.07,.05,.02],5);for(const u of [-1,1]){s.box(brass,u*1.12,2.5,.08,.06,1.66,.08,{skip:'k'});s.box(brass,0,2.5+u*.82,.08,2.3,.06,.08,{skip:'k'})}});yield
  m.quad([x0,H,z0],[x1,H,z0],[x1,H,z1],[x0,H,z1],0x4a2413);for(let x=x0+2.06;x<x1-.5;x+=2.06)m.box(board,x,H-.1,(z0+z1)/2,.22,.2,z1-z0,{skip:'tfk',step:2});for(let z=z0+2.5;z<z1-.5;z+=2.5)m.box(board,mx,H-.1,z,w,.2,.22,{skip:'tlr',step:2})
  for(const e of [-1,1]){s.box(brass,mx,H-.12,e<0?z0+.1:z1-.1,w,.2,.16,{step:3});s.box(brass,e<0?x0+.1:x1-.1,H-.12,(z0+z1)/2,.16,.2,z1-z0,{step:3})}if(late())yield
  for(const t of Q.tables){put(k,t[0],0,t[1],t[2],()=>F.pokerTable(k,P));k.dark(t[0],t[1],1.7,.75,{sx:1.5,a:t[2]});yield
    put(k,t[0],2.45,t[1],t[2],()=>{for(const u of [-.7,0,.7]){shade(k,u,0,0,.27,.24);s.cyl(brass,u,.35,0,.02,.24,4,{top:false})}s.box(brass,0,.48,0,1.7,.05,.05);for(const u of [-.75,.75])s.cyl(brass,u,1.05,0,.012,1.15,3,{top:false})});k.pool(0xffc070,t[0],.945,t[1],1.4,.12)
    for(const q of pokerSeats(t)){put(k,q.x,0,q.z,q.a+Math.PI,()=>F.stool(k,P,.74,.46));k.dark(q.x,q.z,.45,.5)}if(late())yield}
  for(const [x,z] of [[-21.3,-11.3],[-6.2,-11.3],[-21.3,-24.8],[-6.2,-24.8]]){put(k,x,0,z,x,()=>F.plant(k,P,1.8));k.dark(x,z,.6,.6)}
}
