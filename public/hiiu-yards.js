// B2378: the wool mill of Vaemla and the farm museum of Soera, each in its own frame as in hiiu-houses.js. The mill after photographs from the air; the farm after what the
// register and the map have of its houses, in the way of a Hiiumaa farm of its time. env: {base, snow, g(u,v), lamp}. Pure geometry: no three.js.
import * as F from './old-farm-kit.js'
import {SNOW,ring,flat,plate,pane,roof,gable,door,chimney,stop} from './town-kit.js'
import {washed} from './hiiu-houses.js'

const LIME=0xe9e5da,ETERNIT=0x6f7275
// ---- The old manor barn that is the mill: one long low white house under a dark roof, an arm behind each end, two brown double doors to the road.
export const wool=[[-17.85,17.85,-4.6,4.6],[-17.85,-11.85,-18.75,-4.6],[6.6,14.2,-12.7,-4.6]]
export function vaemla(s,{base,snow,lamp}){
  const top=3.5,[M,A,B]=wool,W=ring(...M)
  for(const k of 'senw')washed(s,W[k],0,W[k].l,-base,top,LIME,0,.02)
  const o={trim:0xf2efe6,cols:2,rows:2,sill:true};for(const u of [-15.4,-12.6,-9.2,-4.2,-1.4,1.4,7.6,10.4,13.2,15.9])pane(s,W.s,W.s.at(u),1.05,1.05,1.35,o)
  for(const u of [-6.8,4.4])door(s,W.s,W.s.at(u),.05,1.9,2.4,{trim:0xf2efe6,tone:0x7a4632,leaves:2})
  for(const k of ['e','w'])pane(s,W[k],W[k].l/2,1.1,.95,1.25,o);for(const u of [-8,-4,0,3])pane(s,W.n,W.n.at(u),1.1,1,1.3,o)
  const r=roof(s,{l:35.7,d:9.2,y:top,rise:3.7,ends:[[2.2,.45],[2.2,.45]],kind:'sheet',tone:ETERNIT,edge:0xdcd8cc,snow});for(const [i,k] of ['w','e'].entries())gable(s,W[k],top,3.7,{top:r.cap(i),c:LIME,lay:'up'})
  for(const [q,wide] of [[A,6],[B,7.6]]){
    const V=ring(...q),l=q[3]-q[2],cu=(q[0]+q[1])/2,cv=(q[2]+q[3])/2;for(const k of 'enw')washed(s,V[k],0,V[k].l,-base,3.2,LIME,0,.02)
    for(let v=q[2]+2;v<q[3]-1;v+=3.4)for(const k of ['e','w'])pane(s,V[k],V[k].at(v),1.05,.95,1.2,o)
    roof(s,{cu,cv:cv+1.6,turn:1,l:l+3.2,d:wide,y:3.2,rise:2.9,ends:[[0,0],[0,0]],kind:'sheet',tone:ETERNIT,edge:0xdcd8cc,snow});gable(s,V.n,3.2,2.9,{c:LIME,lay:'up'})
  }
  for(const u of [-3.4,10.6])chimney(s,u,0,top+2.9,top+4.7)
  // The three rows of panels on the front of the roof.
  const slope=Math.atan2(3.7,4.6),c=Math.cos(slope),n=Math.sin(slope),on=(u,d,o)=>[u,top+3.7-d*n+o*c,d*c+o*n];if(!snow)for(const u0 of [-9.5,-1,6.2])for(let i=0;i<4;i++){const a=u0+i*1.05,b=a+1;s.quad(on(a,2.9,.14),on(b,2.9,.14),on(b,1.1,.14),on(a,1.1,.14),0x1f2c46,1);s.quad(on(a,2.94,.1),on(b,2.94,.1),on(b,2.9,.15),on(a,2.9,.15),0xaeb4ba,1)}
  lamp(-6.8,2.85,4.8,.18,.2,.14);lamp(4.4,2.85,4.8,.18,.2,.14)
  // A bale of wool and a spinning wheel by the door.
  s.box(0xe6e1d2,2.5,.42,5.35,1.2,.85,.7,.1,0,1,.12);stop(s,2.5,5.35,1.2,.7,.85,0)
}
// ---- Soera: the long dwelling with its threshing room under reed, the cowshed, the storehouse, the sauna and the cellar.
const farm=(l,d,h,rise,o)=>(s,{base,snow})=>{F.house(s,{l,d,h,rise,walls:{all:'log'},hip:d*.4,...o},base,snow);o.more?.(s,snow)}
export const rehi=farm(25.5,8.6,2.3,4.3,{walls:{s:[[.42,'log'],[.58,'log']],n:'log',e:'field',w:'log'},open:[['s',3.2,'window'],['s',5.6,'door'],['s',8.2,'window'],['s',11,'window'],['s',16.6,'gate'],['s',22.4,'hatch'],['n',5,'window'],['n',9,'window'],['n',16.6,'gate'],['w',4.3,'window']],
  more:(s,snow)=>{s.box(0xbdb4a2,-6.2,6.3,0,.8,1.3,.8);if(snow)s.box(SNOW,-6.2,6.98,0,.84,.08,.84);F.bench(shift(s,-2.6,5.05))}})
export const laut=farm(23.2,5.3,2.1,2.5,{walls:{all:'field'},hip:0,open:[['s',4,'door'],['s',8,'hatch'],['s',11.6,'gate'],['s',16,'hatch'],['s',19.5,'door']]})
export const ait=farm(9.2,5.4,2.5,2.4,{hip:0,porch:true,open:[['s',2.3,'door'],['s',6.9,'door']]})
export const saun=farm(5.8,6.8,2,2.6,{open:[['s',1.6,'door'],['s',4,'window']],more:s=>s.box(0xa79d8b,1.2,4.7,-.6,.6,.8,.6)})
export const suvekook=farm(12.9,6.9,2.2,3.2,{open:[['s',3,'door'],['s',6,'window'],['s',9.6,'door'],['n',5,'window']],more:s=>s.box(0xa79d8b,0,5.7,0,.7,.9,.7)})
// The same sheet with its middle moved to u,v of the frame.
function shift(s,u,v){s.frame(s.x+u*s.c+v*s.s,s.y,s.z-u*s.s+v*s.c,Math.atan2(s.s,s.c));return s}
