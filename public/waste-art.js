// B2107: how the bin lorry's crew's things look: the lift, the press and the lamps that move on the lorry (its body: trucks-art.js), a bin, a bag of rubbish, the yard of Kolm Kotti and the tip. The game's own shapes, baked: a bin is two
// meshes, the works of a lorry three. All names are made up.
import {T,box,cyl,orb,form,group,piece,sign,bake} from './art.js'
import {own,most} from './waste-bin-rules.js'
import {yard,tip,weigh,pit,firm} from './waste-rules.js'
import {slab,toWorld} from './props-rules.js'
import {letters,stickers} from './waste-livery.js'

const dark=0x2b3038,steel=0x8e979f,signal=0xffa21f,black=0x17191d
export const stripe=0xe8842a
// What moves on it: {g, set(lift 0..1, press 0..1, flash 0..1)}. The comb takes the bin up, the plate presses, the lamps turn.
// own: the player's firm whose lorry it is (B2108), else it is Kolm Kotti's.
const glow=new T.MeshBasicMaterial({color:0xffa92b}),lampGeo=new T.CylinderGeometry(.1,.12,.17,10)
export function works(parent,own=null){
  const g=group(parent),comb=group(g,0,.5,4.42),plate=group(g,0,2.95,3.05)
  box(comb,0x5c646c,0,.36,0,.86,.1,.07);for(let i=0;i<5;i++)box(comb,0x5c646c,-.34+i*.17,.46,.05,.06,.14,.06);for(const d of [-1,1]){box(comb,dark,d*.36,.12,-.05,.08,.52,.08);box(comb,signal,d*.46,.36,0,.05,.12,.09)}
  bake(comb,'waste-comb')
  box(plate,steel,0,-.42,0,1.98,.86,.09);for(let i=0;i<4;i++)box(plate,0x747d86,-.75+i*.5,-.42,.06,.08,.8,.05);box(plate,signal,0,-.83,.03,1.98,.07,.12)
  bake(plate,'waste-plate')
  const lamps=new T.Group();for(const [x,y,z] of [[0,2.97,-3.1],[-.95,3.5,3.1],[.95,3.5,3.1]]){const m=new T.Mesh(lampGeo,glow);m.position.set(x,y,z);lamps.add(m)}
  g.add(lamps);if(own)letters(g,own);else for(const d of [-1,1]){const s=sign(g,firm,d*1.285,2.28,.3,2.5,.52,'#eceae2','#c4581a');s.rotation.y=d*Math.PI/2}
  return {g,lamps,set(lift,press,flash){
    const k=Math.min(1,Math.max(0,(lift-.45)/.55)),e=k*k*(3-2*k)
    comb.position.set(0,.5+1.24*Math.min(1,lift/.62),4.42-.2*e);comb.rotation.x=-1.2*e
    plate.position.set(0,2.95-.72*Math.sin(Math.PI*Math.min(1,press*.5)),3.05+.55*press);plate.rotation.x=-.75*press
    lamps.visible=flash>.5
  }}
}
// A bin: its axle at the origin, the handle towards -z. {g, set({tilt, roll, lid})}; the wheels stay where they are. own: the firm whose it is.
function shell(body,color){
  form(body,color,[[.08,.44,.5,.24],[.5,.5,.58,.25],[.93,.57,.68,.26]],-8);box(body,color,0,.94,.27,.62,.05,.74);for(const d of [-1,1])box(body,0x1c2023,d*.12,.5,.02,.03,.8,.03)
  for(const d of [-1,1]){cyl(body,black,d*.27,.12,0,.24,.07,.24).rotation.z=1.57;cyl(body,0x767d84,d*.31,.12,0,.1,.03,.1).rotation.z=1.57;box(body,color,d*.22,.98,-.12,.04,.05,.16)}
  cyl(body,color,0,.985,-.19,.045,.5,.045).rotation.z=1.57
}
const cover=(lid,color)=>{form(lid,color,[[0,.6,.74,.33],[.06,.58,.72,.33],[.1,.42,.5,.34]],-8);box(lid,color,0,.03,.71,.4,.05,.05)}
const heap=load=>{orb(load,0x23262b,-.08,.02,0,.42,.3,.44);orb(load,0x31363c,.12,.05,.08,.32,.28,.34);orb(load,0xe9e6da,.04,.1,-.12,.22,.18,.22)}
export function bin(parent,color,own=null){
  const g=group(parent),lean=group(g,0,.12,0),body=group(lean,0,-.12,0),lid=group(lean,0,.92,-.05),load=group(lean,0,.82,.24)
  shell(body,color);bake(body,'waste-bin'+color);cover(lid,color);bake(lid,'waste-lid'+color);heap(load);bake(load,'waste-load');if(own)stickers(body,own,[[0,0,0]])
  return {g,lid,load,set(tilt=0,roll=0,open=0){lean.rotation.set(-tilt,0,roll);lid.rotation.x=-open}}
}
// B2108: the bins of a player's firm beside a customer's wall, all of them in two draws. spots: [[x, y, z]] in the parent's frame; full: heaped, the lids up.
export function row(parent,own,color,spots,full,key){
  const g=group(parent),all=group(g);stickers(g,own,spots)
  spots.forEach(([x,y,z],i)=>{
    const o=group(all,x,y,z);shell(group(o),color);const lid=group(o,0,1.04,-.05);cover(lid,color);if(!full)return
    lid.rotation.x=-.42-.12*(i%2);heap(group(o,0,.96,.2));if(!i){orb(o,0x2f3a45,-.62,.2,.1,.5,.44,.46);orb(o,0x2f3a45,-.56,.36,.12,.26,.2,.24)}
  })
  bake(all,'waste-row'+key+color+(full?'t':''));return g
}
export const lidOf=kg=>kg>most*.86?.32:kg>most*.72?.16:0
export const showsLoad=kg=>kg>own+(most-own)*.6
export function bag(parent,n=0){
  const g=group(parent),c=[0x23262b,0x2f3a45,0xe4e1d6][n%3];orb(g,c,0,.2,0,.5,.44,.46);orb(g,c,.06,.36,.02,.26,.2,.24);cyl(g,c,.06,.48,.02,.05,.12,.05);bake(g,'waste-bag'+n%3);return g
}
// ---- The two places. Each is one baked mesh and its signs, stood on the ground it is on; solids: what one walks into there.
// y(u,v): how much higher the ground is there than under the place's middle.
export const paving=(o,u0,u1,v0,v1,y,c)=>{
  const n=Math.max(1,Math.round((u1-u0)/1.2)),m=Math.max(1,Math.round((v1-v0)/1.2)),geo=new T.PlaneGeometry(u1-u0,v1-v0,n,m);geo.rotateX(-Math.PI/2);geo.translate((u0+u1)/2,0,(v0+v1)/2)
  const q=geo.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,y(q.getX(i),q.getZ(i))+.05);geo.computeVertexNormals();piece(o,geo,c)
}
export const fence=(o,y,u0,v0,u1,v1)=>{
  const d=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(d/2.6)),a=Math.atan2(u1-u0,v1-v0)
  for(let i=0;i<n;i++){
    const f=(i+.5)/n,u=u0+(u1-u0)*f,v=v0+(v1-v0)*f,l=d/n,g=group(o,u,y(u,v),v,a)
    for(const e of i?[1]:[-1,1])box(g,0x59626a,0,.9,e*l/2,.07,2,.07)
    for(const h of [.18,1.86])box(g,0x7c868e,0,h,0,.045,.045,l+.04);for(const e of [-1,1]){const b=box(g,0x99a2a9,0,1.02,0,.018,.018,Math.hypot(l,1.6));b.rotation.x=e*Math.atan2(1.6,l)}
    for(let k=1;k<6;k++)box(g,0x99a2a9,0,.18+k*.28,0,.012,.012,l)
  }
}
export const yardFence=[[-17,-11,17,-11],[-17,-11,-17,7],[-17,7,16,7],[17,-11,17,-3.2]]
const skip=(o,u,v,a,c)=>{const g=group(o,u,0,v,a);form(g,c,[[.12,1.6,2.6],[1.35,1.9,3.7]],-8);box(g,0x20242a,0,1.32,0,1.66,.08,3.3);for(const d of [-1,1])for(const z of [-1,0,1])box(g,c,d*.93,.78,z,.07,1.1,.09);orb(g,0x3b4249,.2,1.4,.5,1.2,.6,1.3);orb(g,0x6a5a44,-.3,1.38,-.7,.9,.5,1.1)}
export const hut=(o,u,v,w,d,c)=>{
  const g=group(o,u,0,v);box(g,c,0,1.4,0,w,2.6,d);box(g,0x4a5058,0,2.78,0,w+.4,.16,d+.5);box(g,0x30363d,0,.08,0,w+.1,.16,d+.1)
  box(g,0x4a3a2c,w*.3,1.12,d/2+.02,.9,2,.06);box(g,0xc9d0d6,w*.3+.32,1.1,d/2+.06,.05,.16,.05);box(g,0xf2efe6,-w*.18,1.6,d/2+.02,1.5,1,.05);box(g,0x24384a,-w*.18,1.6,d/2+.04,1.36,.86,.04);for(let i=0;i<Math.floor(w/.5);i++)box(g,0x000000+((c>>1)&0x7f7f7f),-w/2+.25+i*.5,1.4,-d/2-.01,.03,2.5,.02);return g
}
export function yardModel(parent,y=()=>0){
  const o=group(parent),m=group(o)
  paving(m,-17,17,-11,7,y,0x7b7a74)
  for(const q of yardFence)fence(m,y,...q)
  for(const v of [-3.2,6.4])box(m,stripe,17,1.3,v,.3,2.6,.3)
  hut(m,-11,-7.2,6,3.4,0xd8cfb8)
  skip(m,-1.5,-8.6,Math.PI/2,0x3f6b4c);skip(m,3.6,-8.7,Math.PI/2,0x2f5d86);skip(m,8.8,-8.6,Math.PI/2,0xa8482f)
  // Bins in two rows against the fence, a table with two chairs and a coffee machine by the door, tyres.
  for(let i=0;i<7;i++){const g=group(m,-15.8,.02,-3.6+i*.86,Math.PI/2),c=[0x3d4a3f,0x2f3b46,0x5a5f63][i%3];form(g,c,[[.06,.46,.5],[.93,.58,.7],[1.04,.54,.66]],-8)}
  box(m,0x9a6f45,-7.4,.76,-3.9,1.3,.06,.8);for(const [a,b] of [[-.55,-.3],[.55,-.3],[-.55,.3],[.55,.3]])box(m,0x59626a,-7.4+a,.38,-3.9+b,.05,.74,.05)
  for(const u of [-8.5,-6.3]){box(m,0xf2f0ea,u,.46,-3.9,.46,.05,.46);box(m,0xf2f0ea,u+(u<-7?-.21:.21),.74,-3.9,.05,.52,.46);for(const d of [-1,1])box(m,0xd8d5cc,u+d*.2,.22,-3.9,.04,.44,.4)}
  cyl(m,0xf4f1e8,-7.1,.84,-3.8,.09,.1,.09);box(m,0x2b3038,-7.6,.94,-4,.24,.3,.22);box(m,0xe9dcb4,-7.3,.8,-4.05,.3,.02,.2)
  for(let i=0;i<4;i++)cyl(m,black,13.6,.14+i*.27,-9.2,.95,.25,.95)
  cyl(m,0x59626a,-7.2,2.6,-9.6,.12,5.2,.12);box(m,0xdfe5ea,-7.2,5.2,-9.3,.5,.12,.8)
  bake(m,'waste-yard')
  sign(o,firm+' · prügivedu',-11,3.25,-5.45,4.6,.6,'#e8842a','#ffffff');for(const d of [-1,1]){const s=sign(o,firm,17+d*.2,2.95,1.6,5.2,.62,'#e8842a','#ffffff');s.rotation.y=d*Math.PI/2}
  box(o,0x59626a,17,2.95,1.6,.06,.66,9.5)
  return o
}
export function tipModel(parent,y=()=>0){
  const o=group(parent),m=group(o)
  paving(m,-19,17.5,-6,9.4,y,0x6f6e69)
  // The weighbridge: a steel deck between two kerbs, a ramp at each end, the house of who reads it and its board.
  const w=group(m,weigh.u,y(weigh.u,weigh.v),weigh.v);box(w,0x565d64,0,.02,0,weigh.w,.12,weigh.d);for(let i=0;i<7;i++)box(w,0x474d54,0,.085,-weigh.d/2+.9+i*1.55,weigh.w-.2,.012,.1);for(const d of [-1,1])box(w,signal,d*(weigh.w/2+.1),.12,0,.16,.2,weigh.d)
  hut(m,weigh.u+5.4,weigh.v,2.8,2.6,0xcfd4d6)
  box(m,0x59626a,weigh.u+2.9,1.6,weigh.v-3.4,.12,3.2,.12)
  // The bay: three walls of concrete blocks, the back one low enough to look over from behind the lorry, and what has been tipped into it.
  const b=group(m,pit.u,y(pit.u,pit.v),pit.v);box(b,0x6d6b64,0,.02,0,pit.w,.1,pit.d)
  for(let r=0;r<4;r++){if(r<2)for(let i=0;i<6;i++)box(b,i+r&1?0xa8a59b:0x9b988f,-pit.w/2+.75+i*1.5,.45+r*.8,pit.d/2+.35,1.46,.78,.7);for(const d of [-1,1])for(let i=0;i<4;i++)box(b,i+r&1?0xa8a59b:0x9b988f,d*(pit.w/2+.35),.45+r*.8,-pit.d/2+1.6+i*1.5,.7,.78,1.46)}
  const paints=[0x23262b,0x3b4249,0xe4e1d6,0x6a5a44,0x2f5d86,0x7d4a3a,0x4d5b44]
  for(let i=0;i<46;i++){const x=Math.sin(i*2.4)*3.7,z=1.1+Math.cos(i*1.7)*1.9,y=.25+Math.max(0,z-.2)*.42*(1-Math.abs(x)/6);(i%4===3?box:orb)(b,paints[i%7],x,y,z,.6+i%3*.22,.42+i%2*.2,.6+i%4*.16).rotation.y=i}
  bake(m,'waste-tip')
  const s=sign(o,'Prügiautod',weigh.u+5.4,3.2,weigh.v+1.62,2.7,.5,'#2f5d86','#ffffff');s.renderOrder=0
  return o
}
const at=(q,u,v,w,d,h,a,y)=>{const p=toWorld(q.x,q.z,q.a,u,v);return slab(p.x,p.z,w,d,y(p.x,p.z)+h,q.a+a)}
export const yardSolids=y=>{const q=(...o)=>at(yard,...o,y);return [...yardFence.map(([a,b,c,d])=>q((a+c)/2,(b+d)/2,Math.max(.12,Math.abs(c-a)),Math.max(.12,Math.abs(d-b)),1.9,0)),
  q(-11,-7.2,6,3.4,2.8,0),q(-1.5,-8.6,3.7,1.9,1.4,0),q(3.6,-8.7,3.7,1.9,1.4,0),q(8.8,-8.6,3.7,1.9,1.4,0),q(-15.8,-1,.75,6.2,1.05,0),q(-7.4,-3.9,1.3,.8,.8,0),q(13.6,-9.2,.95,.95,1.1,0),q(17,-3.2,.3,.3,2.6,0),q(17,6.4,.3,.3,2.6,0)]}
export const tipSolids=y=>{const q=(...o)=>at(tip,...o,y);return [q(weigh.u+5.4,weigh.v,2.8,2.6,2.8,0),q(weigh.u+2.9,weigh.v-3.4,.12,.12,3.2,0),q(pit.u,pit.v+pit.d/2+.35,pit.w+1.4,.7,1.65,0),q(pit.u-pit.w/2-.35,pit.v+.4,.7,6.2,3.3,0),q(pit.u+pit.w/2+.35,pit.v+.4,.7,6.2,3.3,0)]}
