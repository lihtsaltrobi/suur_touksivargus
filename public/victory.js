// B1004: the War of Independence Victory Column (Vabadussõja võidusammas) at the west end of Vabaduse
// väljak: 23.5 m of white glass panels with the Cross of Liberty on top. Place and height are from
// OpenStreetMap (59.43404 N, 24.74306 E); it faces the square with Harjumägi behind it. B1481: the shaft's middle and the
// base from the ALS point cloud (tools/pack-vabaduse.py): 1.1 m west of the OSM node, on a granite base 0.5 m over the
// terrace (21.3 m), 3 m in front of the wall that holds the upper terrace (24.2 m) with its parapet at 25.2 m.
import {T,group,box,sign} from './art.js'
import {owns} from './venues.js'

export const column={name:'Vabadussõja võidusammas',x:502,z:488,a:1.297,height:23.5}
// Metres above the terrace: two granite steps, the plinth, the shaft and the middle of the cross; the wall behind.
export const parts={step:.25,steps:[6,5.2],wall:{back:3.35,length:21.8,top:3.9},plinth:3.3,shaft:17.45,arm:3.05,centre:column.height-3.05}

function canvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
// Two by twelve glass panels a side, each a little different.
const panels=()=>canvas(128,768,x=>{
  for(let i=0;i<2;i++)for(let j=0;j<12;j++){
    x.fillStyle=['#f2f8fb','#e9f2f7','#f7fbfd','#edf5f4'][(i*5+j*3)%4];x.fillRect(i*64,j*64,64,64)
  }
  x.strokeStyle='#b3c6d2';x.lineWidth=3
  for(let i=0;i<=2;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,768);x.stroke()}
  for(let j=0;j<=12;j++){x.beginPath();x.moveTo(0,j*64);x.lineTo(128,j*64);x.stroke()}
})
// The round middle of the cross: a raised sword and the letter E.
const medal=()=>canvas(256,256,x=>{
  x.fillStyle='#8fa5b3';x.beginPath();x.arc(128,128,126,0,7);x.fill()
  x.fillStyle='#f5fafc';x.beginPath();x.arc(128,128,110,0,7);x.fill()
  x.fillStyle=x.strokeStyle='#6f8797'
  x.beginPath();x.moveTo(84,38);x.lineTo(95,58);x.lineTo(95,158);x.lineTo(73,158);x.lineTo(73,58);x.fill()
  x.fillRect(54,158,60,13);x.fillRect(77,171,14,34);x.beginPath();x.arc(84,210,10,0,7);x.fill()
  x.fillRect(132,72,20,112);for(const y of [72,118,164])x.fillRect(132,y,62,20)
})
const glass=map=>new T.MeshStandardMaterial({color:map?0xffffff:0xeff6fa,map,emissive:0xcfe2ee,emissiveIntensity:.22,flatShading:true})

// Drawn by the tile it stands in.
export function victory(t,solid){
  const {x,z,a}=column
  if(!owns(t.x,t.z,x,z))return
  t.keep.push([x,z,13])
  const y=t.height(x,z),g=group(t.g,x,y,z,a)
  const put=(geo,mat,px,py,pz)=>{const m=new T.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=m.receiveShadow=true;m.userData.own=true;g.add(m);return m}
  // Grey granite steps reach below the ground, because the terrace drops a little towards the front.
  parts.steps.forEach((w,i)=>{
    const top=parts.step*(i+1)
    box(g,[0x9a9c9f,0xa7a9ab,0xb3b5b6][i],0,top/2-.8,0,w,top+1.6,w);t.solids.push(solid(x,z,w,w,y+top,a))
  })
  const low=parts.step*parts.steps.length,mid=(parts.plinth+low)/2
  box(g,0x3b3e44,0,mid,0,3.5,parts.plinth-low,3.1);box(g,0x565a61,0,parts.plinth-.06,0,3.7,.12,3.3)
  t.solids.push(solid(x,z,3.5,3.1,y+column.height,a))
  sign(g,'EESTI VABADUSSÕDA',0,mid+.4,1.57,3.5,.62,'#00000000','#f4f7f9')
  sign(g,'1918–1920',0,mid-.42,1.57,2.6,.6,'#00000000','#f4f7f9')
  put(new T.BoxGeometry(2,parts.shaft-parts.plinth,1.3),glass(panels()),0,(parts.shaft+parts.plinth)/2,0)
  // The cross: four arms that widen towards their ends.
  const r=parts.arm,c=.82,e=1.32,s=new T.Shape([[-c,-c],[-e,-r],[e,-r],[c,-c],[r,-e],[r,e],[c,c],[e,r],[-e,r],[-c,c],[-r,e],[-r,-e]].map(q=>new T.Vector2(...q)))
  put(new T.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1}),glass(null),0,parts.centre,-.55)
  for(const side of [1,-1])put(new T.CircleGeometry(1.12,28),new T.MeshStandardMaterial({map:medal()}),0,parts.centre,side*.64).rotation.y=side<0?Math.PI:0
  // The granite wall that holds the foot of Harjumägi.
  const {back,length,top}=parts.wall
  box(g,0x8d8f93,0,(top-1.6)/2,-back,length,top+1.6,.7);box(g,0xb3b5b6,0,top+.05,-back,length+.3,.14,.95)
  t.solids.push(solid(x-Math.sin(a)*back,z-Math.cos(a)*back,length,.7,y+top+.1,a))
}
