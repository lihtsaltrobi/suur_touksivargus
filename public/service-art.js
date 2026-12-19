import {group,box,orb,cyl,lit,sign,ink,white} from './art.js'
import {toWorld} from './props-rules.js'
import {services,armory,hospital,shelters,healthPoint} from './service-places.js'
import {layout} from './health-point-rules.js'
import {seat} from './bench-rules.js'
import {ROOM,LAMP} from './lit-rules.js'

// The hospital canopy and entrance come from hospitals.js like all the others.
export function serviceBuildings(t,solid){
  for(const site of services){
    const {cx,cz,w,d,h,angle}=site
    if(Math.round(cx/300)*300!==t.x||Math.round(cz/300)*300!==t.z)continue
    const y=t.height(site.door.x,site.door.z),g=group(t.g,cx,y,cz,angle)
    g.name=site.name
    t.keep.push([cx,cz,10],[site.x,site.z,3])
    t.solids.push(solid(cx,cz,w,d,y+h,angle))
    const shop=site===armory,pets=shelters.includes(site),clinic=site===hospital
    const trim=shop?0x933727:pets?0x24604a:0x367594,front=d/2
    box(g,pets?0xf0cd91:shop?0x574841:0xeee9df,0,h/2-.65,0,w,h+1.3,d)
    box(g,trim,0,h-.23,0,w+.39,.46,d+.39)
    box(g,0x444955,0,.2,0,w+.05,.4,d+.05)
    for(const side of [-1,1]){
      for(const row of clinic?[1.65,5.55]:[1.65]){
        const x=side*w*.322
        box(g,ink,x,row,front+.04,2.33,1.75,.11)
        for(const k of [-1,1])box(g,shop?0xffcc79:0x95c6d3,x+k*.534,row,front+.113,.992,1.53,.052)
        box(g,trim,x,row-.9,front+.122,2.52,.144,.29)
        for(let i=-1;i<=1;i++){
          const pane=group(g,side*(w/2+.061),row,i*d*.3,side*Math.PI/2)
          box(pane,ink,0,0,0,1.57,1.74,.116)
          box(pane,0x96bac3,0,0,.07,1.34,1.53,.045)
          box(pane,trim,0,0,.116,.067,1.59,.05)
        }
      }
      if(shop)for(let k=-2;k<=2;k++)box(g,ink,side*w*.322+k*.414,1.65,front+.18,.056,1.726,.064)
    }
    if(clinic){
      box(g,trim,0,4.08,0,w+.1,.226,d+.1)
      sign(g,'KALAMAJA',0,5.54,front+.09,4.06,.86,'#255879')
      continue
    }
    box(g,trim,0,1.173,front+.07,1.65,2.346,.15)
    box(g,0xbbe1ef,0,1.5,front+.158,1.25,1.25,.04)
    box(g,white,.565,.895,front+.22,.079,.335,.072)
    box(g,trim,0,2.67,front+.71,4.38,.21,1.68)
    sign(g,pets?'VARJUPAIK':site.name.toUpperCase(),0,3.396,front+.096,4.4,.829,pets?'#26583b':'#9e3025')
    if(pets){
      const kennel=group(g,-3.53,0,front+.95)
      box(kennel,0xb5642f,0,.475,0,1.27,.95,1.21)
      box(kennel,0x2a1a10,0,.34,.62,.53,.694,.033)
      for(const s of [-1,1])box(kennel,trim,s*.386,1.076,0,.882,.12,1.52).rotation.z=-s*.39
      const paw=group(g,3.536,3.304,front+.072)
      orb(paw,trim,0,0,0,.67,.514,.139)
      for(let i=0;i<4;i++)orb(paw,trim,(i-1.5)*.242,.496-(i-1.5)**2*.069,0,.205,.28,.14)
      const pos=toWorld(cx,cz,angle,kennel.position.x,kennel.position.z)
      t.solids.push(solid(pos.x,pos.z,1.27,1.21,y+1.24,angle))
    }
  }
  healthPointArt(t,solid)
}

// B1070: Tervisepunkt Kajakas (health-point-rules.js), a white container with a teal band on concrete blocks: the
// door with a lamp and an awning, a lit window, the sign on the roof edge, a yellow sharps box on a post at one end
// and a bench at the other. Only boxes and cylinders, which the tile batches, and the one sign.
const teal=0x1f8a80,shell=0xe6ebe8,steel=0x8b9497
function healthPointArt(t,solid){
  const site=healthPoint,{cx,cz,angle}=site
  if(Math.round(cx/300)*300!==t.x||Math.round(cz/300)*300!==t.z)return
  const y=t.height(site.door.x,site.door.z),g=group(t.g,cx,y,cz,angle)
  g.name=site.name
  t.keep.push([cx,cz,7.5],[site.x,site.z,3])
  const {box:c,door,window:win,sharps,bench}=layout,W=c.w/2,D=c.d/2,top=c.lift+c.h,front=D
  t.solids.push(solid(cx,cz,c.w,c.d,y+top+.7,angle))
  // Blocks under the corners, a skirt down to the ground where it slopes, the body, the band and the roof.
  for(const u of [-W+.4,W-.4])for(const v of [-D+.3,D-.3])box(g,0x9d9a93,u,c.lift/2-.2,v,.5,c.lift+.4,.45)
  box(g,0x4a5054,0,c.lift-.08,0,c.w-.3,.16,c.d-.3)
  box(g,shell,0,c.lift+c.h/2,0,c.w,c.h,c.d)
  box(g,teal,0,c.lift+.24,0,c.w+.03,.42,c.d+.03)
  box(g,0xc9d0cd,0,top+.04,0,c.w+.08,.08,c.d+.08)
  // Ribs of the corrugated walls: all round the back and the ends, on the front between the openings.
  const rib=c.h-.6,mid=c.lift+.48+rib/2
  for(let u=-W+.2;u<W;u+=.36)box(g,shell,u,mid,-D-.03,.12,rib,.05)
  for(const s of [-1,1])for(let v=-D+.2;v<D;v+=.36)box(g,shell,s*(W+.03),mid,v,.05,rib,.12)
  const gaps=[[door.u,door.w/2+.12],[win.u,win.w/2+.12]]
  for(let u=-W+.2;u<W;u+=.36)if(!gaps.some(([m,r])=>Math.abs(u-m)<r))box(g,shell,u,mid,front+.03,.12,rib,.05)
  // The door: frame, leaf, handle, a step, an awning and a lamp over it.
  box(g,ink,door.u,c.lift+door.h/2,front+.04,door.w+.12,door.h+.08,.06)
  box(g,teal,door.u,c.lift+door.h/2,front+.07,door.w,door.h,.04)
  box(g,0xd8dde0,door.u+.32,c.lift+1.02,front+.12,.05,.05,.12)
  box(g,0xa29f98,door.u,c.lift/2,front+.35,door.w+.5,c.lift,.6)
  box(g,teal,door.u,c.lift+door.h+.3,front+.45,door.w+.9,.08,.9).rotation.x=.12
  lit(g,0xfff1c9,LAMP,door.u,c.lift+door.h+.14,front+.1,.26,.12,.12)
  // The window, lit from inside after dark, and a white plate with a teal cross beside it.
  box(g,ink,win.u,win.y,front+.03,win.w+.12,win.h+.12,.05)
  lit(g,0x9cc4cc,ROOM,win.u,win.y,front+.06,win.w,win.h,.04)
  box(g,ink,win.u,win.y,front+.09,.05,win.h,.03)
  box(g,white,2.3,1.6,front+.04,.62,.62,.04)
  box(g,teal,2.3,1.6,front+.07,.44,.13,.03)
  box(g,teal,2.3,1.6,front+.07,.13,.44,.03)
  // The sign on the roof edge.
  for(const s of [-1,1])box(g,steel,s*1.9,top+.2,front-.1,.06,.4,.06)
  box(g,teal,0,top+.55,front-.08,4.6,.62,.1)
  sign(g,site.name.toUpperCase(),0,top+.55,front-.02,4.4,.5,'#1f8a80','#ffffff')
  // The sharps box: a yellow steel box with a slot, on a post.
  cyl(g,steel,sharps.u,.5,sharps.v,.09,1,.09)
  box(g,0xf2c318,sharps.u,1.18,sharps.v,.5,.56,.34)
  box(g,0xc6372b,sharps.u,1.49,sharps.v,.52,.08,.36)
  box(g,ink,sharps.u,1.32,sharps.v+.172,.3,.05,.01)
  const post=toWorld(cx,cz,angle,sharps.u,sharps.v)
  t.solids.push(solid(post.x,post.z,.5,.34,y+1.55,angle))
  // The bench, facing the footpath, and a litter bin beside it.
  for(const s of [-1,1]){
    box(g,ink,bench.u+s*.6,bench.top/2,bench.v,.06,bench.top,.42)
    box(g,ink,bench.u+s*.6,.72,bench.v-.2,.06,.5,.05)
  }
  for(let i=0;i<3;i++)box(g,0x9a6b3f,bench.u,bench.top,bench.v-.14+i*.14,bench.w,.04,.11)
  for(let i=0;i<2;i++)box(g,0x9a6b3f,bench.u,.66+i*.16,bench.v-.21,bench.w,.1,.03)
  cyl(g,0x2f4f3a,bench.u+1.05,.4,bench.v+.25,.42,.8,.42)
  // A player sits on the right half: a visitor may sit on the left (health-point.js).
  ;(t.benches??=[]).push(seat(cx,cz,angle,bench.u+.35,bench.v,y+bench.top+.02,.8,Math.PI))
}
