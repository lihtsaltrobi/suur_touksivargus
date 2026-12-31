// B2343: the hall of the car salon one walks about in: hall.js, and what stands in it. What goes on there is life.js.
import {box,cyl,orb,group,sign,batch,vehicle} from '../../art.js'
import {place,glossy} from '../../furniture-model.js'
import {way} from '../../room-door.js'
import {frame} from '../../venues.js'
import {colors,byType} from '../../autod-rules.js'
import {order,about} from '../../tyre-rules.js'
import {shell,lamps,panes,title,dark,frameColour,R} from './hall.js'
import {X,Z,H,table,pot,tyreStands,desk,sofa,stages,DECK} from './room-rules.js'

export const euro=n=>'€'+Math.round(n).toLocaleString('et-EE')
// The road before the glass: a lawn, the pavement, the road and a row of houses far off.
function street(root){
  const g=group(root)
  box(g,0x8d8f8a,0,-.3,Z+7,130,.3,13);box(g,0x4d4c4a,0,-.32,Z+20,130,.3,10);box(g,0x7f9a58,0,-.3,Z+32,130,.3,14)
  for(let x=-60;x<60;x+=6)box(g,0xf2efe8,x,-.16,Z+20,2.6,.02,.16)
  for(let i=0;i<11;i++){
    const x=-60+i*12,h=6+i*7%5*1.3;box(g,[0xe8d0a2,0xadc2cf,0xefe6d2,0xdca684,0xb8c6ad][i%5],x,h/2,Z+42,9.4,h,8);box(g,[0xb8523a,0x4a4f55][i%2],x,h+.4,Z+42,10,.8,8.6)
    for(let v=2.2;v<h-1.4;v+=3)for(let u=0;u<3;u++)box(g,0x5f7f93,x-3+u*3,v,Z+37.95,1.2,1.7,.12)
    cyl(g,0x6a5a42,x+6,1.4,Z+30,.3,3,.3);orb(g,0x5d8c3c,x+6,4.2,Z+30,3.6,3.8,3.6)
  }
  batch(g)
}
function tyre(g,x,y,z,kind){
  const t=group(g,x,y,z);cyl(t,0x15171b,0,0,0,1.02,.27,1.02).rotation.z=R;cyl(t,0xc3c9cf,0,0,0,.66,.29,.66).rotation.z=R
  for(let s=0;s<5;s++)for(const d of [-1,1])box(t,0x3a3f47,d*.15,0,0,.02,.6,.07).rotation.x=s*Math.PI/5
  const ring={summer:0xf2c230,winter:0xf4f7fa}[kind];if(ring)cyl(t,ring,0,0,0,.8,.275,.8).rotation.z=R
  if(kind==='winter'||kind==='gravel')for(let i=0;i<(kind==='winter'?22:12);i++)for(const d of [-1,1]){const b=group(t);b.rotation.x=(i+(d>0?.5:0))/(kind==='winter'?11:6)*Math.PI;box(b,0x2b2f38,d*.07,.52,0,.11,.05,kind==='winter'?.05:.1)}
}
// Returns {cars: the ones on the stages}.
export function build(w){
  const g=group(w.root);street(w.root);w.lid={y:H-.25,back:-Z};w.shell={f:frame(0,Z-7.3,0),place:{kind:'kodu'},h:H,size:{half:X+.4,back:7.3-Z*2-.4}}
  const {lamp,glass}=shell(g);title(g)
  w.wall(0,-Z-.15,X*2+.6,.3,H,null);for(const d of [-1,1]){w.wall(d*(X+.15),0,.3,Z*2,H,null);box(g,0x3a3f47,d*(X-.02),.09,0,.05,.18,Z*2)}
  w.wall(0,Z+.15,X*2+.6,.3,H,null);box(g,0x3a3f47,0,.09,-Z+.02,X*2,.18,.05)
  w.wall(table.x,table.z,table.r*1.5,table.r*1.5,1.4,null)
  // The paint pots on a bow of a shelf, each with its lid on the front.
  colors.forEach((c,i)=>{
    const {x,z,a}=pot(i),o=group(g,x,0,z,a);o.scale.set(.8,.86,.8)
    box(o,frameColour,0,.42,0,.9,.84,.42);box(o,0xf4efe2,0,.87,0,1.02,.06,.54);cyl(o,0xc3c9cf,0,1.05,0,.34,.3,.34);cyl(o,c,0,1.205,0,.3,.02,.3);box(o,c,0,.5,.22,.6,.4,.02);w.wall(x,z,.7,.45,.9,null)
  })
  const cars=stages.map(({type,color,x,z,a})=>{
    const v=vehicle(w.root,type,color),k=byType[type];v.position.set(x,DECK,z);v.rotation.y=a;w.wall(x,z,3,3.9,1.4,null)
    const s=group(g,x*.79,0,z+2.9,x<0?.7:-.7);cyl(s,frameColour,0,.6,0,.06,1.2,.06);sign(s,k.name,0,1.42,.02,1.7,.3,'#22262e','#ffffff');sign(s,euro(k.price),0,1.14,.02,1.1,.26,'#22262e','#f2c94c');return v
  })
  // The clerk's desk, and the tyres by the wall.
  place(g,'officedesk',{x:desk.x,z:desk.z,a:0});place(g,'monitor',{x:desk.x-.7,y:.86,z:desk.z,a:Math.PI});place(g,'pile',{x:desk.x+.8,y:.86,z:desk.z});w.wall(desk.x,desk.z,3,1,.9,null)
  place(g,'officechair',{x:desk.x,z:desk.z-1.05,a:0});place(g,'chair',{x:desk.x-.6,z:desk.z+1.15,a:Math.PI});place(g,'chair',{x:desk.x+.6,z:desk.z+1.15,a:Math.PI})
  box(g,dark,X-.06,2.5,2.3,.1,4.2,8.4);sign(g,'REHVID',X-.13,4.2,2.3,3,.5,'#22262e','#f2a900').rotation.y=-R
  order.forEach((k,i)=>{
    const {x,z}=tyreStands[i];box(g,0x3a3f47,x+.3,.2,z,1,.4,1.3);tyre(g,x+.3,.92,z,k);w.wall(x+.3,z,1.1,1.4,1.4,null)
    sign(g,about(k).name,X-.13,2.5,z,1.8,.34,'#22262e','#ffffff').rotation.y=-R;sign(g,k?euro(about(k).price):'auto hinnas',X-.13,2.14,z,1.5,.28,'#22262e','#f2c94c').rotation.y=-R
  })
  // The waiting corner.
  place(g,'rug',{x:-9.6,z:7.6,scale:[2.1,1,1.6],colours:{edge:dark,field:0xf2a900,inner:dark,fringe:0xf4efe2}});place(g,'sofa',{x:sofa.x,z:sofa.z,a:Math.PI});place(g,'table',{x:-9.6,z:7.4,scale:[.8,.6,.8]});w.wall(sofa.x,sofa.z+.2,2.4,1.1,.9,null);w.wall(-9.6,7.4,1.1,.8,.5,null)
  place(g,'coffee',{x:-13.6,y:1,z:8,a:R});box(g,frameColour,-13.9,.5,8,.7,1,1.6);w.wall(-13.9,8,.8,1.7,1.4,null);for(const [x,z] of [[-14,10],[14,10],[5.9,-10]])place(g,'bigplant',{x,z})
  box(g,dark,-X+.06,3.2,-1,.1,3.2,8);sign(g,'PROOVISÕIT TASUTA',-X+.13,4.1,-1,6.4,.6,'#22262e','#ffffff').rotation.y=R;sign(g,'kui auto tuleb tervelt tagasi',-X+.13,3.4,-1,5.2,.36,'#22262e','#f2c94c').rotation.y=R
  batch(g);lamps(w.root,lamp);panes(w.root,glass)
  way(w,0,Z,Math.PI,{half:1.1,label:'TÄNAVALE',frame:frameColour,leaf:0x4a5060,high:2.7,bg:'#22262e',fg:'#f2a900'})
  const holder=group(w.root,table.x,0,table.z),disc=group(holder)
  glossy(cyl(disc,0x8f959c,0,.3,0,table.r*2,.12,table.r*2),'tile');for(let i=0;i<8;i++)box(disc,0x6f757c,Math.sin(i*Math.PI/4)*3.2,.365,Math.cos(i*Math.PI/4)*3.2,.1,.01,.4).rotation.y=i*Math.PI/4
  batch(disc);return {cars,holder}
}
