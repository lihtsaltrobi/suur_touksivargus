// B1609: Lapitalu's farmyard (farm-yard-rules.js): the old cowshed north of the plots drawn as a low farm building
// (its block gets the farmbuilding type before the tile draws its houses), and in the yard a wooden dwelling house
// with a veranda, an ait and a fence round it all. Built with the tile that holds the farm, from the shared box
// shapes, so the tile's batch (prims-art.js) draws all of it as a few instanced meshes.
import {box,group} from './art.js'
import {floors} from './clearings.js'
import {terrain} from './streets.js'
import {railing} from './props-rules.js'
import {middle,restyled,dwelling,ait,runs,posts,fence,solids,clear} from './farm-yard-rules.js'

const near=(t,r)=>Math.abs(t.x-middle.x)<150+r&&Math.abs(t.z-middle.z)<150+r
const owns=t=>Math.round(middle.x/300)*300===t.x&&Math.round(middle.z/300)*300===t.z
const white=0xf3efe4,glassTone=0x34465a,stone=0x8d8a83,wood=0x8b6a43
const R=Math.SQRT1_2

// A window in a wall whose outside faces +x/-x (side 'x') or +z/-z ('z'): a white frame and the dark glass.
function pane(g,x,y,z,w,h,side,out){
  const [fw,fd]=side==='x'?[.08,w+.16]:[w+.16,.08],[gw,gd]=side==='x'?[.1,w]:[w,.1]
  box(g,white,x,y,z,fw,h+.16,fd)
  const o=side==='x'?[out*.03,0]:[0,out*.03]
  box(g,glassTone,x+o[0],y,z+o[1],gw,h,gd)
  // the cross bar
  box(g,white,x+o[0]*1.5,y,z+o[1]*1.5,side==='x'?.11:w,.05,side==='x'?w:.11)
}
// Upright battens over a board wall from y0 to y1, every .8 m along x (side 'z') or z (side 'x').
function battens(g,color,side,at,from,to,y0,y1){
  for(let s=from+.4;s<to-.2;s+=.8){
    if(side==='z')box(g,color,s,(y0+y1)/2,at,.07,y1-y0,.05)
    else box(g,color,at,(y0+y1)/2,s,.05,y1-y0,.07)
  }
}
// A 45° gable roof over a box plan, its ridge along z (ridge 'z') or x: the attic as a square bar turned 45° whose
// lower half stays inside the walls, two slabs with an overhang over it.
function roof45(g,{x0,x1,z0,z1},eaves,ridge,wallColor,roofColor,over=.4){
  const xc=(x0+x1)/2,zc=(z0+z1)/2,along=ridge==='z',span=along?x1-x0:z1-z0,len=along?z1-z0:x1-x0,hw=span/2,s=span*R
  const attic=box(g,wallColor,xc,eaves,zc,along?s:len,along?s:s,along?len:s)
  if(along)attic.rotation.z=Math.PI/4;else attic.rotation.x=Math.PI/4
  const L=(hw+over)/R,y=eaves+hw-(hw+over)/2+.08
  for(const k of [-1,1]){
    const off=k*(hw+over)/2
    const slab=box(g,roofColor,along?xc+off:xc,y,along?zc:zc+off,along?L:len+2*over,.12,along?len+2*over:L)
    if(along)slab.rotation.z=-k*Math.PI/4;else slab.rotation.x=k*Math.PI/4
  }
  box(g,roofColor,xc,eaves+hw+.06,zc,along?.2:len+2*over,.12,along?len+2*over:.2) // the ridge cap
  return eaves+hw
}
function house(t,root){
  const d=dwelling,{x0,x1,z0,z1,plinth,wall}=d,v=d.veranda
  const y=terrain(t,middle.x+(x0+x1)/2,middle.z+(z0+z1)/2)
  const g=group(root,middle.x,y,middle.z);g.name='Elumaja'
  const xc=(x0+x1)/2,zc=(z0+z1)/2,W=x1-x0,D=z1-z0,eaves=plinth+wall,batten=0xc29d45
  box(g,stone,xc,plinth/2-.2,zc,W+.15,plinth+.4,D+.15)
  box(g,d.color,xc,plinth+wall/2,zc,W,wall,D)
  battens(g,batten,'x',x0-.03,z0,z1,plinth,eaves);battens(g,batten,'x',x1+.03,z0,v.z0,plinth,eaves);battens(g,batten,'x',x1+.03,v.z1,z1,plinth,eaves)
  battens(g,batten,'z',z0-.03,x0,x1,plinth,eaves);battens(g,batten,'z',z1+.03,x0,x1,plinth,eaves)
  for(const x of [x0,x1])for(const z of [z0,z1])box(g,white,x,plinth+wall/2,z,.18,wall,.18) // white corner boards
  const top=roof45(g,d,eaves,'z',d.color,d.roof)
  // Windows: three on the back (west), two on the front either side of the veranda, one in each end and gable.
  for(const z of [z0+2,zc,z1-2])pane(g,x0-.04,plinth+1.5,z,.9,1.2,'x',-1)
  for(const z of [z0+1.6,z1-1.6])pane(g,x1+.04,plinth+1.5,z,.9,1.2,'x',1)
  for(const [z,o] of [[z0-.04,-1],[z1+.04,1]]){pane(g,xc,plinth+1.5,z,.9,1.2,'z',o);pane(g,xc,eaves+1.2,z,.6,.8,'z',o)}
  box(g,0x9b4a36,xc,top+.2,zc+2,.6,1.4,.6) // the chimney
  // The veranda: a white board base, small panes above it, a lean-to roof, steps up to its door.
  const vx=(v.x0+v.x1)/2,vz=(v.z0+v.z1)/2,VW=v.x1-v.x0,VD=v.z1-v.z0
  box(g,stone,vx,plinth/2-.2,vz,VW,plinth+.4,VD)
  box(g,white,vx,plinth+.45,vz,VW,.9,VD)
  box(g,0xbcd6e0,vx,plinth+1.55,vz,VW-.1,1.3,VD-.1)
  const vTop=plinth+v.wall,hi=eaves-.45
  box(g,white,vx,vTop,vz,VW,.2,VD)
  for(let z=v.z0;z<=v.z1+.01;z+=VD/4)box(g,white,v.x1,plinth+1.55,z,.1,1.3,.1)
  for(const z of [v.z0,v.z1])for(let x=v.x0+VW/2;x<=v.x1+.01;x+=VW/2)box(g,white,x,plinth+1.55,z,.1,1.3,.1)
  box(g,0x7c5a3a,v.x1+.03,plinth+1,d.steps.z,.06,1.9,.9) // the door
  const lean=Math.atan2(hi-vTop,VW+.3),run=Math.hypot(VW+.3,hi-vTop)
  const r=box(g,d.roof,vx+.15,(hi+vTop)/2+.12,vz,run,.1,VD+.5);r.rotation.z=-lean
  const s=d.steps;box(g,stone,s.x,.12,s.z,s.w,.24,s.d);box(g,stone,s.x-.2,.3,s.z,s.w-.4,.2,s.d)
}
function granary(t,root){
  const a=ait,{x0,x1,z0,z1,plinth,wall}=a
  const y=terrain(t,middle.x+(x0+x1)/2,middle.z+(z0+z1)/2)
  const g=group(root,middle.x,y,middle.z);g.name='Ait'
  const xc=(x0+x1)/2,zc=(z0+z1)/2,eaves=plinth+wall,batten=0x6f6558
  for(const x of [x0+.2,xc,x1-.2])for(const z of [z0+.2,z1-.2])box(g,stone,x,plinth/2-.1,z,.5,plinth+.2,.5) // corner stones
  box(g,a.color,xc,plinth+wall/2,zc,x1-x0,wall,z1-z0)
  battens(g,batten,'z',z0-.03,x0,x1,plinth,eaves);battens(g,batten,'z',z1+.03,x0,a.door.x-a.door.w/2,plinth,eaves)
  battens(g,batten,'z',z1+.03,a.door.x+a.door.w/2,x1,plinth,eaves)
  battens(g,batten,'x',x0-.03,z0,z1,plinth,eaves);battens(g,batten,'x',x1+.03,z0,z1,plinth,eaves)
  box(g,0x5d4b38,a.door.x,plinth+a.door.h/2,z1+.04,a.door.w,a.door.h,.08)
  box(g,0x2b2724,a.door.x+.4,plinth+a.door.h/2,z1+.1,.08,.3,.04) // the lock
  roof45(g,a,eaves,'x',a.color,a.roof,.6)
  box(g,stone,a.door.x,.1,z1+.45,a.door.w+.4,.2,.7) // the door stone
}
function fences(t,root){
  const g=group(root,0,0,0);g.name='Aed'
  const at=(u,v)=>terrain(t,middle.x+u,middle.z+v)
  for(const run of runs()){
    const [ax,az,bx,bz]=run,l=Math.hypot(bx-ax,bz-az),a=Math.atan2(bx-ax,bz-az),y=(at(ax,az)+at(bx,bz))/2
    for(const h of fence.rails)box(g,wood,middle.x+(ax+bx)/2,y+h,middle.z+(az+bz)/2,.06,.1,l).rotation.y=a
    // B2318: it stops a walker, from post to post as the ground goes.
    const ps=posts(run);ps.slice(1).forEach(([u,v],i)=>{const [p,q]=ps[i],low=Math.min(at(p,q),at(u,v));t.railings.push(railing(middle.x+p,middle.z+q,middle.x+u,middle.z+v,.14,low+fence.h,low-.3))})
    for(const [u,v] of ps)box(g,wood,middle.x+u,at(u,v)+fence.h/2-.1,middle.z+v,.12,fence.h+.2,.12)
  }
}
function draw(t){
  const root=group(t.g,0,0,0);root.name='Taluõu'
  house(t,root);granary(t,root);fences(t,root)
  // Collisions for the two houses, to their eaves.
  for(const line of solids()){
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),y=Math.min(...line.map(([x,z])=>terrain(t,x,z)))
    t.solids.push({line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),h:y+dwelling.plinth+dwelling.wall})
  }
}
floors.push(t=>{
  if(!near(t,200))return
  if(t.blocks?.length)t.blocks=restyled(t.blocks)
  const c=clear()
  if(near(t,c[2]+30))t.keep.push(c)
  if(owns(t))draw(t)
})
