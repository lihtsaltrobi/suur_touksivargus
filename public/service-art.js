import {group,box,orb,sign,ink,white} from './art.js'
import {toWorld} from './props-rules.js'
import {services,armory,hospital,shelters} from './service-places.js'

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
}
