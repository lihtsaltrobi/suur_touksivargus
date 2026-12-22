// B1563: the tractor Vagur V-85 (a made-up make, parody-names.js), its trailer and cultivator, and a round hay bale.
// Low-poly. The tractor faces -z like every vehicle, y=0 is the ground; an implement's drawbar eye is at its origin and
// its body lies behind it (+z).
import {T,box,cyl,form,wheel,bodies,ink,bake,models} from './art.js'
import {tools,baleSize} from './farm-machines-rules.js'
import {blender,addParts} from './sport-model.js'

const glass=0x2a4a5e,steel=0x8e979f,dark=0x2b3038,rubber=0x1b1c1f,rim=0xe8c33a,white=0xf2f0e8
function tyre(o,x,y,z,r,wide,front,lugs){
  const hub=wheel(o,x,y,z,r,Math.PI/lugs,front)
  cyl(hub,rubber,0,0,0,r*2,wide,r*2).rotation.z=1.57
  cyl(hub,rim,0,0,0,r*1.15,wide+.02,r*1.15).rotation.z=1.57
  cyl(hub,dark,0,0,0,r*.35,wide+.06,r*.35).rotation.z=1.57
  // The tread lugs across the tyre.
  for(let i=0;i<lugs;i++){const a=i*Math.PI*2/lugs,b=box(hub,rubber,0,Math.cos(a)*(r-.01),Math.sin(a)*(r-.01),wide,.07,.12);b.rotation.x=a}
  return hub
}
// B1820: made in Blender (tools/blender/machines.py): the tractor, its two implements and one farm tyre, 1 m across. The
// hand-built ones stand in when the file cannot be had. wide: against the tyre's own width.
function farmWheel(o,x,y,z,size,wide,front){
  const hub=wheel(o,x,y,z,size/2,Math.PI/11,front)
  addParts(hub,blender.Machine,'wheel_');for(const m of hub.children){m.scale.set(size*wide,size,size);if(x<0)m.rotation.y=Math.PI}
}
bodies.Tractor=(o,color)=>{
  if(blender.Machine){
    addParts(o,blender.Machine,'',color)
    for(const d of [-1,1]){farmWheel(o,d*.83,.8,.95,1.6,1,false);farmWheel(o,d*.72,.46,-1.25,.92,1.186,true)}
    return
  }
  // Big rear wheels under the cab, small steered ones under the bonnet.
  for(const d of [-1,1]){tyre(o,d*.83,.8,.95,.8,.44,false,12);tyre(o,d*.72,.46,-1.25,.46,.3,true,8)}
  // The front axle beam, the frame and the bonnet over the engine with its grille.
  box(o,dark,0,.46,-1.25,1.2,.14,.16);box(o,dark,0,.62,-.4,.62,.3,2.7)
  form(o,color,[[.66,.8,1.9,-1.02],[1.3,.8,1.9,-1.02],[1.42,.66,1.84,-1.04]],-8)
  box(o,ink,0,1,-1.99,.72,.56,.04);for(let i=0;i<5;i++)box(o,steel,0,.8+i*.1,-2,.66,.025,.03)
  box(o,0xfff3c4,.3,1.18,-2.01,.14,.1,.03);box(o,0xfff3c4,-.3,1.18,-2.01,.14,.1,.03)
  box(o,white,0,1.44,-1.5,.5,.03,.5) // the make's badge on the bonnet
  cyl(o,steel,.32,1.95,-.6,.08,1.2,.08);cyl(o,dark,.32,2.58,-.6,.1,.1,.1) // the exhaust stack
  // Fenders over the rear wheels and the steps up to the cab.
  for(const d of [-1,1]){
    box(o,color,d*.83,1.66,.95,.5,.06,1.7);box(o,color,d*.83,1.5,.15,.5,.3,.06);box(o,color,d*.83,1.5,1.78,.5,.3,.06)
    box(o,dark,d*.62,.62,-.15,.25,.04,.3);box(o,dark,d*.62,.95,-.15,.25,.04,.3)
  }
  // The cab: a floor, four posts, glass all round and a white roof.
  box(o,dark,0,1.22,.9,1.4,.12,1.7)
  for(const x of [-.7,.7])for(const z of [.05,1.75])box(o,ink,x,1.97,z,.08,1.5,.08)
  for(const z of [.05,1.75])box(o,glass,0,1.97,z,1.36,1.4,.03)
  for(const x of [-.7,.7])box(o,glass,x,1.97,.9,.03,1.4,1.66)
  box(o,white,0,2.75,.9,1.6,.1,1.9);box(o,color,0,2.68,.9,1.5,.06,1.8)
  box(o,dark,0,1.5,.75,.5,.4,.5);cyl(o,ink,0,1.8,.35,.32,.05,.32).rotation.x=-1 // the seat and the wheel
  box(o,0xff9a1f,.5,2.84,1.3,.16,.08,.16) // the beacon
  // The rear: the three-point linkage, the drawbar and the tail lamps.
  for(const d of [-1,1]){box(o,steel,d*.32,.62,1.75,.08,.08,.5);box(o,0xd2262c,d*.72,1.5,1.82,.1,.1,.04)}
  box(o,steel,0,.5,1.85,.24,.08,.45);cyl(o,dark,0,.56,2.02,.08,.12,.08)
}

// ---- The implements, each a baked mesh in its own frame (the drawbar's eye at the origin).
const red=0xc8392f,blue=0x2f6db3,wood=0x9c7a4f,straw=0xd9be5c
function trailer(g){
  if(blender.Machine){addParts(g,blender.Machine,'haagis_',red);for(const d of [-1,1])farmWheel(g,d*.92,.42,3.6,.84,1.2);return g}
  const {from,to,wide,high,reach}=tools.Haagis,m=(from+to)/2,l=to-from
  box(g,dark,0,.55,(0+from)/2+.1,.12,.1,from+.2) // the drawbar
  for(const d of [-1,1])box(g,dark,d*.35,.55,from-.2,.06,.08,.9).rotation.y=d*.35
  box(g,dark,0,.75,m,wide-.4,.14,l-.2) // the chassis
  box(g,wood,0,.88,m,wide,.08,l)
  for(const d of [-1,1])box(g,red,d*(wide/2-.03),.88+(high-.88)/2,m,.06,high-.88,l)
  for(const z of [from,to])box(g,red,0,.88+(high-.88)/2,z,wide,high-.88,.06)
  for(const d of [-1,1]){tyre(g,d*(wide/2-.15),.42,reach,.42,.3,false,8);box(g,dark,d*(wide/2-.15),.86,reach,.36,.05,1)}
  box(g,0xd2262c,.8,.7,to+.03,.2,.1,.03);box(g,0xd2262c,-.8,.7,to+.03,.2,.1,.03)
  return g
}
function cultivator(g){
  if(blender.Machine)return addParts(g,blender.Machine,'kult_',blue)
  const {from,to,wide,reach}=tools.Kultivaator
  box(g,dark,0,.5,from/2+.05,.12,.1,from+.1)
  for(const d of [-1,1])box(g,blue,d*.45,.55,from+.2,.08,.08,.8).rotation.y=d*.6
  // Two beams across, the S-tines hanging from them in two staggered rows, two depth wheels and a crumbler roller.
  for(const z of [reach-.45,reach+.05])box(g,blue,0,.6,z,wide,.12,.12)
  box(g,blue,0,.6,(from+to)/2,.12,.12,to-from)
  for(let i=0;i<9;i++){
    const x=-wide/2+.2+i*(wide-.4)/8,z=i%2?reach+.05:reach-.45
    box(g,steel,x,.32,z,.05,.5,.05).rotation.x=-.4;box(g,dark,x,.07,z-.12,.08,.06,.14)
  }
  for(const d of [-1,1])tyre(g,d*(wide/2-.1),.28,from+.25,.28,.18,false,6)
  cyl(g,steel,0,.22,to-.15,.4,wide-.2,.4).rotation.z=1.57
  for(const d of [-1,1])box(g,blue,d*(wide/2-.15),.45,to-.35,.06,.36,.5).rotation.x=.5
  return g
}
// Built once, then the baked geometry is shared by every copy.
export function implement(parent,kind){
  const g=new T.Group(),key='farm-'+kind
  if(!models.has(key))(kind==='Haagis'?trailer:cultivator)(g)
  bake(g,key);parent.add(g);return g
}
// A round bale lying on its side along x, its middle at y=r.
export function bale(parent){
  const {r,l}=baleSize,g=new T.Group()
  if(!models.has('farm-bale')){
    cyl(g,straw,0,r,0,r*2,l,r*2).rotation.z=1.57
    for(const d of [-1,1])cyl(g,0xc4a64a,d*(l/2+.005),r,0,r*1.7,.02,r*1.7).rotation.z=1.57
    for(const x of [-.35,0,.35])cyl(g,0xe8e0c8,x,r,0,r*2+.02,.04,r*2+.02).rotation.z=1.57 // the net wrap
  }
  bake(g,'farm-bale');parent.add(g);return g
}
