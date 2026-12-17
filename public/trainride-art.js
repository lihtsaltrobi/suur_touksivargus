// B1438: the Vikerrong trains (a made-up operator) as transit vehicles for buses.js, and the inside of one car,
// built only for the car the rider is in. Outside: the Balti jaam shapes from trains-art.js. Inside, after the
// Elron Škoda and FLIRT units: 2+2 seats facing in bays with window tables, an aisle, vestibules with wide sliding
// doors, luggage racks, poles, light strips, screens with the next stop, a WC and a bike and wheelchair corner.
import {T,box,cyl,group,batch,sign} from './art.js'
import {coach} from './trains-art.js'
import {paint} from './weld.js'
import {trainSets,car,flip,floor as F,ceil,half} from './trainride-rules.js'

const glow=new T.MeshBasicMaterial({color:0xffd996}),white=new T.MeshBasicMaterial({color:0xfff6dc}),red=new T.MeshBasicMaterial({color:0xe8202a})
const lamp=new T.MeshBasicMaterial({color:0xfffbf0}),ceilingPaint=new T.MeshBasicMaterial({color:0xcfd0cc,side:T.DoubleSide}),dark=new T.MeshBasicMaterial({color:0x14181d}),plane=new T.PlaneGeometry()
const cloth=0x2b4763,accent=0xf07c1e,wall=0xe7e5df,trim=0x9aa3ab,pole=0xf2b705,floorTone=0x4b5058
// The cars outside: one per section, turned so the cab of the first looks ahead (-z) and of the last back.
function outside(mode){
  const set=trainSets[mode]
  return function build(root,ref,to,i){
    const g=group(root),cab=i===0||i===set.n-1,{skin,lit,lamps}=coach(set.look,set.L,cab),body=group(g)
    body.rotation.y=flip(set,i)<0?Math.PI/2:-Math.PI/2
    const add=(geo,m)=>{const q=new T.Mesh(geo,m);q.userData.tileGeometry=false;body.add(q);return q}
    const s=add(skin,paint);s.castShadow=s.receiveShadow=true
    const panes=add(lit,glow);panes.visible=false
    if(lamps)add(lamps,i===0?white:red)
    // Open doorways, shown on the platform side while the train stands at a station.
    const open={}
    for(const side of [-1,1]){
      open[side]=group(g);open[side].visible=false
      for(const z of car(set,i).doors){const m=new T.Mesh(plane,dark);m.position.set(side*1.43,1.75,z);m.rotation.y=side*Math.PI/2;m.scale.set(1.45,2.2,1);open[side].add(m)}
    }
    if(i===0)sign(g,ref+'  '+to,0,3.25,-set.L/2+.4,1.6,.26,'#101418','#ffb21e',true)
    g.userData.train={skin:s,panes,open}
    return g
  }
}
export const trainKinds={}
// lit: whether the windows glow (trainride.js sets it from the daylight).
export const lights={on:false}
for(const mode of [16,32]){
  const set=trainSets[mode]
  trainKinds[mode]={name:'Vikerrong',title:'train',length:set.L,sections:set.n,side:0,floor:F,tag:1.9,rail:true,build:outside(mode),
    update(v){
      const at=v.wait>0?v.next-1:-1,side=at>=0?v.r.sides?.[at]??1:0
      for(const part of v.parts){const t=part.userData.train;if(!t)continue;t.panes.visible=lights.on;for(const s of [-1,1])t.open[s].visible=s===side}
    }}
}
// The screen texture every car shows: line, next stop and when.
export function screen(){
  const c=document.createElement('canvas');c.width=512;c.height=128
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map})
  let last=''
  return {material,map,draw(top,main,right){
    const key=top+main+right
    if(key===last)return
    last=key
    const x=c.getContext('2d')
    x.fillStyle='#0b0f14';x.fillRect(0,0,512,128)
    x.fillStyle='#f07c1e';x.fillRect(0,0,512,30)
    x.fillStyle='#0b0f14';x.font='700 21px DM, Arial';x.textBaseline='middle';x.fillText(top,12,16,488)
    x.fillStyle='#ffd24a';x.font='800 46px DM, Arial';x.fillText(main,12,78,370)
    x.fillStyle='#9fe3ff';x.font='700 30px DM, Arial';x.textAlign='right';x.fillText(right,500,80,130);x.textAlign='left'
    map.needsUpdate=true
  }}
}
// The inside of car i of a train of this mode, in the section's own frame, and its door leaves to slide.
// display: a screen() whose material the hanging screens share.
export function inside(mode,i,display){
  const set=trainSets[mode],c=car(set,i),L=set.L,g=new T.Group(),moving=new T.Group(),leaves=[]
  g.name='train-inside'
  const top=ceil,wx=half+.05
  // Floor, ceiling and its light strips.
  box(g,floorTone,0,F-.03,0,half*2+.1,.06,L-.3)
  box(g,0x5d636c,0,F+.001,0,.7,.004,L-.6)
  // The ceiling lit evenly, as the strips light it.
  const roof=new T.Mesh(plane,ceilingPaint);roof.rotation.x=Math.PI/2;roof.position.set(0,top,0);roof.scale.set(half*2+.1,L-.3,1);moving.add(roof)
  for(const x of [-.62,.62]){const m=new T.Mesh(plane,lamp);m.rotation.x=Math.PI/2;m.position.set(x,top-.005,0);m.scale.set(.16,L-1.2,1);moving.add(m)}
  // Walls: below the windows, above them, pillars between the panes, and open door gaps.
  const doorGap=d=>c.doors.some(z=>Math.abs(z-d)<.8)
  const runs=[];let from=-L/2+.15
  for(const z of c.doors){runs.push([from,z-.75]);from=z+.75}
  runs.push([from,L/2-.15])
  for(const d of [-1,1]){
    const x=d*wx
    for(const [u,v] of runs)if(v>u){
      box(g,wall,x,(F+1.55)/2,(u+v)/2,.08,1.55-F,v-u)
      box(g,trim,x-d*.05,1.56,(u+v)/2,.06,.04,v-u)
    }
    box(g,wall,x,(2.62+top)/2,0,.08,top-2.62,L-.3)
    // A pillar between the bays, so each pair of facing seats has its own window.
    const posts=new Set(c.seats.filter(q=>q.side===d&&q.window).map(q=>Math.round((q.z-q.face*.32)*100)/100))
    for(const z of posts)if(!doorGap(z))box(g,0x3b4148,x,2.09,z,.1,1.06,.16)
    // Luggage racks over the seats, with their front rail.
    for(const [u,v] of c.racks)if(v-u>.6){
      box(g,0xa9b4bd,d*(half-.22),2.66,(u+v)/2,.42,.025,v-u)
      cyl(g,0x8c959e,d*(half-.43),2.68,(u+v)/2,.04,v-u,.04).rotation.x=Math.PI/2
    }
  }
  // Vestibules: yellow sill, poles either side of the doors, both door leaves (they slide), steps.
  for(const z of c.doors){
    box(g,0xffc72b,0,F+.002,z,half*2,.006,.08)
    for(const d of [-1,1]){
      box(g,0xffc72b,d*(half-.06),F+.003,z,.12,.006,1.5)
      for(const s of [-1,1])cyl(g,pole,d*(half-.28),(F+top)/2,z+s*.92,.045,top-F,.045)
      for(const s of [-1,1]){
        const leaf=new T.Group();leaf.position.set(d*(wx-.01),0,z+s*.37);moving.add(leaf)
        box(leaf,0xc4c9cd,0,(F+2.62)/2,0,.05,2.62-F,.72)
        box(leaf,0x3d5566,0,1.95,-s*.04,.06,1.1,.4)
        box(leaf,0x2a2e35,0,F+.9,-s*.34,.07,1.2,.04)
        leaves.push({leaf,z,s,d})
      }
      // The open-door button by each door.
      box(g,0x2f9e4c,d*(wx-.06),1.55,z+.95,.03,.12,.12)
    }
    // A pole in the middle of the vestibule.
    cyl(g,pole,0,(F+top)/2,z,.045,top-F,.045)
  }
  // Seats: cushion, back with an orange headrest cover, a pedestal; tables at the window between facing seats.
  const w=(half-.32)/2
  for(const s of c.seats){
    box(g,cloth,s.x,F+.44,s.z,w-.04,.13,.46)
    box(g,cloth,s.x,F+.86,s.z-s.face*.25,w-.04,.74,.1)
    box(g,accent,s.x,F+1.17,s.z-s.face*.27,w-.1,.16,.11)
    box(g,0x2d3137,s.x,F+.2,s.z,.08,.38,.3)
    if(!s.window)box(g,0x6b7179,s.x-s.side*(w/2-.04),F+.62,s.z,.05,.06,.36)
    if(s.window&&s.face<0){
      const back=c.seats.find(q=>q.window&&q.side===s.side&&q.face>0&&q.z<s.z&&s.z-q.z<2)
      if(back)box(g,0x8a8f96,s.side*(half-.18),F+.74,(s.z+back.z)/2,.34,.03,.5)
    }
    // A grab handle on the aisle corner of every seat back.
    if(!s.window)box(g,0xb9c0c7,s.x-s.side*(w/2-.06),F+1.28,s.z-s.face*.25,.05,.05,.12)
  }
  // The WC: a rounded room with a sliding door and its sign.
  if(c.wc){
    const {x,z,hx,hz}=c.wc
    box(g,0xdfe3e6,x,(F+top)/2,z,hx*2,top-F,hz*2)
    box(g,0x9aa6b0,x+hx+.01,(F+2.2)/2,z,.03,2.2-F,.9)
    box(g,0x2f9e4c,x+hx+.02,2.3,z+.52,.03,.06,.06)
    sign(g,'WC',x+hx+.025,2.45,z,.36,.22,'#1d3047','#ffffff').rotation.y=Math.PI/2
  }
  // The bike and wheelchair corner: tip-up seats along the wall, bike hooks and a floor sign.
  if(c.bikes){
    const {z0,z1}=c.bikes
    for(const d of [-1,1])for(let z=z0+.5;z<z1-.3;z+=.8){
      box(g,cloth,d*(half-.08),F+.85,z,.06,.42,.42)
      box(g,0x2d3137,d*(half-.12),F+.6,z,.08,.06,.38)
    }
    for(let z=z0+.6;z<z1-.4;z+=1.1)box(g,0x6b7179,half-.3,2.2,z,.4,.05,.05)
    sign(g,'RATAS  ·  RATASTOOL',half-.02,1.85,(z0+z1)/2,1.4,.22,'#1d3047','#ffffff').rotation.y=-Math.PI/2
    sign(g,'RATAS  ·  RATASTOOL',-half+.02,1.85,(z0+z1)/2,1.4,.22,'#1d3047','#ffffff').rotation.y=Math.PI/2
  }
  // The ends: a cab wall with its door, or the gangway to the next car with the operator's name over it.
  for(const e of [-1,1]){
    const cab=e<0?i===0:i===set.n-1,z=e<0?(cab?c.front-.12:-L/2+.12):(cab?c.back+.12:L/2-.12)
    if(cab){box(g,0x3b4148,0,(F+top)/2,z,half*2,top-F,.06);box(g,0x5d646c,0,(F+2.3)/2,z-e*.04,.8,2.3-F,.03)}
    else for(const d of [-1,1])box(g,wall,d*(half+.5)/2,(F+top)/2,z,half-.5,top-F,.08)
    if(!cab)box(g,wall,0,(2.4+top)/2,z,1.1,top-2.4,.08)
    const label=sign(g,'VIKERRONG',0,2.68,z-e*.05,.9,.16,'#f07c1e','#ffffff');if(e>0)label.rotation.y=Math.PI
  }
  batch(g)
  // Screens over each vestibule, both ways; they share the display.
  for(const z of c.doors)for(const s of [-1,1]){
    const m=new T.Mesh(plane,display.material);m.scale.set(.92,.23,1);m.position.set(0,top-.24,z+s*1.0);m.rotation.y=s>0?0:Math.PI;moving.add(m)
    box(moving,0x1c2026,0,top-.24,z+s*1.0-s*.02,.98,.28,.03)
  }
  g.add(moving)
  g.userData.leaves=leaves
  return g
}
// Door leaves at open (0 shut, 1 open) on side (+1 right); the far side stays shut.
export function slide(g,open,side){
  for(const {leaf,z,s,d} of g.userData.leaves)leaf.position.z=z+s*(.37+(d===side?open*.72:0))
}
