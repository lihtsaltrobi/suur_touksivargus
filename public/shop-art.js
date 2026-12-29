// B909: the storefronts of the three made-up businesses (shop-rules.js), drawn by the
// tile that holds them, and their small rooms. Local +z of a front points to the street.
import {way} from './room-door.js'
import {group,box,orb,cyl,sign,ink,white,batch} from './art.js'
import {owns} from './venues.js'
import {frontageFor} from './places.js'
import {shops} from './shop-rules.js'
import {stands,marks,interiors} from './shop-looks.js'
import {seat} from './bench-rules.js'
import {place,glossy} from './furniture-model.js'
import {counter} from './furniture-set.js'
import {ritaHouse,ritaRoom} from './rita-art.js'
import {puhvetHouse,puhvetRoom} from './puhvet-art.js'
import {raeapteekFront,raeapteekRoom} from './raeapteek-art.js'
import {late} from './build-steps.js'

// B1473: Raeapteek has only its front on the old-town house and a room of its own.
const houses={rita:[ritaHouse,ritaRoom],puhvet:[puhvetHouse,puhvetRoom],raeapteek:[raeapteekFront,raeapteekRoom]}
// Where each front stands now ({x,y,z,a}), for the prompts in shops.js.
export const fronts={}
// Stripes tilted out from the wall over the door, in the shop's two colours.
function awning(g,s,wide,y){
  const a=group(g,0,y,-.55);a.rotation.x=.42
  const n=Math.round(wide/.45)
  for(let i=0;i<n;i++)box(a,s.stripes[i%2],-wide/2+(i+.5)*wide/n,0,0,wide/n,.06,1.3)
  for(let i=0;i<n;i++)orb(a,s.stripes[i%2],-wide/2+(i+.5)*wide/n,-.02,.66,wide/n*.98,.16,.12)
}
// A shopfront on a wall: coloured panel, two windows, the door, the name board and the awning.
function front(g,s){
  box(g,s.wall,0,1.7,-1.08,5.4,3.4,.12)
  box(g,s.trim,0,.15,-1,5.5,.3,.12)
  for(const x of [-1.65,1.65]){box(g,s.trim,x,1.45,-1.01,1.7,1.7,.06);box(g,0x9fd3e6,x,1.45,-.97,1.5,1.5,.04)}
  box(g,s.trim,0,1.15,-1.01,1.2,2.3,.06);box(g,0x3a2a20,0,1.12,-.97,1,2.16,.04);orb(g,0xffd57a,.34,1.1,-.93,.12,.12,.12)
  sign(g,s.name.toUpperCase(),0,3.05,-.95,4.9,.66,s.bg,s.fg)
  awning(g,s,5.2,2.45)
}
// Newer eateries have theirs in shop-looks.js. The burger on Purksikunn's roof, the duck on Pardiburger's, an apple crate by Kribu-Krabu's door.
function mark(g,s,top){
  if(marks[s.id])marks[s.id](g,s,top)
  else if(s.id==='purks'){
    const b=group(g,0,top+.2,-1.6)
    cyl(b,0xd99a3e,0,.15,0,1.5,.3,1.5);cyl(b,0x5a2e1a,0,.38,0,1.55,.2,1.55);cyl(b,0x6fbf3a,0,.5,0,1.62,.06,1.62)
    orb(b,0xe0a24a,0,.62,0,1.55,.7,1.55);for(let i=0;i<7;i++)orb(b,0xfff2cc,Math.cos(i)*.45,.92,Math.sin(i*2)*.4,.07,.04,.05)
  }else if(s.id==='part'){
    const d=group(g,0,top,-.2)
    orb(d,0xffd21f,0,.5,0,1.1,.8,1.4);orb(d,0xffd21f,0,1.05,.4,.66,.66,.66);orb(d,0xff8a1f,0,1,.8,.3,.12,.36)
    for(const x of [-.17,.17])orb(d,ink,x,1.15,.68,.1,.1,.06)
  }else if(s.id==='alma'){
    // A board on the pavement, a coil of rope and a crate of nails.
    const c=group(g,2.05,0,-.1)
    for(const d of [-1,1]){const b=box(c,0x7a5a3a,0,.55,d*.14,.8,1.1,.05);b.rotation.x=-d*.22}
    sign(c,'VESTID · RELVAD',0,.66,.2,.72,.24,s.bg,s.fg).rotation.x=-.22
    const r=group(g,-2,0,-.4);box(r,0x9a6a3c,0,.25,0,.8,.5,.6);for(let i=0;i<3;i++)cyl(r,0xd8b878,0,.55+i*.09,0,.5-i*.06,.08,.5-i*.06)
  }else{
    const c=group(g,1.95,0,-.35)
    box(c,0x9a6a3c,0,.35,0,.9,.5,.6);for(let i=0;i<6;i++)orb(c,i%2?0xc8312a:0x8cc63f,-.28+(i%3)*.28,.66,i<3?-.12:.12,.24,.24,.24)
    sign(c,'ÕUNAD €3',0,.36,.31,.86,.24,'#ffffff','#1f5a4e')
  }
}
// solid(x,z,w,d,h,a) and inside(b,x,z,r) from city.js; pushes into t.solids only for what the shop builds itself.
export function* storefronts(t,solid,inside){
  for(const s of shops){
    if(s.inside||!owns(t.x,t.z,s.x,s.z))continue
    yield
    // B1402, B1403: a shop in a house of its own, built whole (rita-art.js, puhvet-art.js).
    if(s.house){fronts[s.id]=houses[s.house][0](t,solid);continue}
    // A mapped building at the address gets the front on its nearest outer wall.
    const door=s.hung?{x:s.x,z:s.z,a:s.a}:s.stand?null:frontageFor(s,t.solids.filter(b=>b.line),inside)
    let {x,z,a}=door||{x:s.x,z:s.z,a:s.a}
    if(late())yield
    const y=t.height(x,z),g=group(t.g,x,y,z,a)
    g.name=s.name
    t.keep.push([x,z,4])
    let top=3.5
    if(s.stand){
      const {wide,deep,h,bench}=stands[s.stand](g,s),v=-1.1-deep/2
      if(bench)(t.benches??=[]).push(seat(x,z,a,bench[0],bench[1],y+bench[2],bench[3],Math.PI))
      t.solids.push(solid(x+v*Math.sin(a),z+v*Math.cos(a),wide,deep,y+h,a));top=h
    }else if(!door){
      const kiosk=s.id==='part',wide=kiosk?3.4:6,deep=kiosk?2.6:5,h=kiosk?2.8:3.6
      // A pavilion of its own behind the front, with a flat roof.
      box(g,s.wall,0,h/2,-1.1-deep/2,wide,h,deep);box(g,s.trim,0,h+.1,-1.1-deep/2,wide+.3,.2,deep+.3)
      const cos=Math.cos(a),sin=Math.sin(a),v=-1.1-deep/2
      t.solids.push(solid(x+v*sin,z+v*cos,wide,deep,y+h+.2,a))
      top=h+.2
    }
    if(late())yield
    if(s.id==='part'){
      // The kiosk serves through a hatch: counter, hatch window, menu board, no door.
      box(g,s.wall,0,1.4,-1.08,3.4,2.8,.12);box(g,0x9fd3e6,0,1.55,-1.02,2.2,.9,.04)
      box(g,s.trim,0,.98,-.85,3,.1,.5);sign(g,s.name.toUpperCase(),0,2.45,-.98,3.2,.52,s.bg,s.fg)
      sign(g,'BURGER €8 · FRIIKAD €3 · JÄÄTIS €2',0,.55,-1,2.9,.3,'#ffffff','#2b6fb3')
      awning(g,s,3.4,2.05)
      for(const x of [-2.4,2.4]){cyl(g,0x6b4a2c,x,.38,.3,.7,.04,.7);cyl(g,0x6b4a2c,x,.2,.3,.08,.38,.08);cyl(g,s.stripes[0],x,1.4,.3,.05,2,.05);orb(g,s.stripes[1],x,2.35,.3,1.4,.35,1.4)}
    }else if(!s.stand)front(g,s)
    if(late())yield
    mark(g,s,top)
    fronts[s.id]={x,y,z,a,building:!!door}
  }
}
// Use the original solid footprint but model the open space between shelves.
function shelf(w,solid,x,z,goods){
  const g=group(w.root,x,0,z),wood=0x8a6a48
  w.solids.push(solid(x,z,1.9,.8,1.8))
  for(const u of [-1,0,1])place(g,'upright',{x:u*.93,scale:[1,1.8,1.45],colours:{frame:wood}})
  for(const y of [.105,.669,1.232,1.797])for(const u of [-1,1])place(g,'board',{x:u*.465,y,scale:[.93,1,1.55],colours:{board:0xc9a678,rail:0xe9d3a8}})
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    const u=(i-2)*.342,y=.105+j*.564,h=.244+.052*((i+j)%3)
    for(const d of [-1,1])place(g,(i+j)%4===3?'can':'pack',{x:u*1.05,y:y-.002,z:d*.2,a:d>0?0:Math.PI,scale:(i+j)%4===3?[1.9,2,1.9]:[1.35,h/.26,1.9],colours:{paper:goods[(i+j)%goods.length],band:goods[(i+j+2)%goods.length]}})
  }
}
// The shop's own room: walls in its colours, the counter at -z, shelves or tables, and the menu board.
export function room(w,s,solid){
  way(w,0,5.1,Math.PI,{half:.75,draw:false}) // each of these rooms draws its own street door in the middle of this wall
  if(s.house)return houses[s.house][1](w,s,solid)
  const g=w.root,c=s.wall
  glossy(box(g,0xd9cbb3,0,-.12,0,11,.24,11),'tile')
  for(const d of [-1,1]){w.wall(5.3*d,0,.4,11,4,d<0?c:0xf4efe4);w.wall(0,5.3*d,11,.4,4,d<0?c:0xf4efe4)}
  box(g,c,0,4.05,0,11,.1,11)
  sign(g,s.name.toUpperCase(),0,3.3,-5.05,6,.8,s.bg,s.fg)
  sign(g,'TÄNAVALE',0,2.6,5.05,2.6,.46,'#12565a').rotation.y=Math.PI
  // B1386: the street door under the sign (walking into it leaves, shops.js). B1524: the clerk serving behind the
  // counter is staff.js's now (staff-rules.js clerkOf), so it can work and talk.
  box(g,0x3b2f2a,0,1.15,5.08,1.5,2.3,.06);box(g,0x9fd3e0,0,1.45,5.04,1.1,1.2,.02);box(g,0xd9b24a,.55,1.05,5.02,.06,.22,.05)
  // The counter with its till; buying is in front of it.
  w.wall(0,-3.6,4.4,1,1.05,null);counter(g,0,-3.6,4.45,1.06,1.136,{body:s.trim,top:0x8a6240,trim:c,till:1.4})
  for(const d of [-1,1]){
    place(g,'pendant',{x:d*1.551,y:3.15,z:-3.545,scale:[1.02,.87,1.02],colours:{shade:c}})
  }
  sign(g,'KASSA',0,.6,-3.077,1.3,.34,s.bg,s.fg)
  sign(g,s.menu.slice(0,4).map(i=>i.name+' €'+i.price).join(' · '),0,2.4,-5.05,8.6,.42,'#ffffff',s.bg)
  if(interiors[s.id])interiors[s.id](w,s)
  else if(s.id==='alma'){
    // Toy-like guns on the wall boards, vests on stands and shelves of household goods.
    for(const d of [-1,1]){
      box(g,0x8a6a48,d*5.02,1.9,-1,.06,1.7,4.6)
      for(let i=0;i<4;i++){
        const r=group(g,d*4.94,1.35+(i%2)*.75,-2.6+i*1.1);r.rotation.y=d*Math.PI/2
        box(r,0x2d3038,0,0,0,1,.1,.08);box(r,i%2?0x6b4a2e:0x23252b,-.42,-.08,0,.3,.22,.07);box(r,0x23252b,.02,-.13,0,.09,.2,.06)
      }
      shelf(w,solid,d*3.4,2.6,[0xc8312a,0xe9dcc0,0x3f5a3c,0xffcc2e])
    }
    for(const x of [-2.6,2.6]){cyl(g,0x6b4a2c,x,.6,-.6,.07,1.2,.07);cyl(g,0x6b4a2c,x,.03,-.6,.5,.06,.5);box(g,x<0?0x2d3a4f:0x1a1c22,x,1.3,-.6,.56,.6,.3);box(g,0xd9f24a,x,1.3,-.44,.4,.06,.02)}
  }else if(s.id==='kribu'||s.id==='kolde'){
    for(const x of [-3.6,3.6])for(const z of [-1,1.8]){
      shelf(w,solid,x,z,[0xc8312a,0xf3e6c4,0x2f7d6d,0xffcc2e])
    }
  }else{
    for(const x of [-3,3])for(const z of [0,2.6]){
      w.wall(x,z,1.4,1,.75,null);place(g,'cafetable',{x,z});for(const d of [-1,1]){w.wall(x+d*1.1,z,.45,.45,.45,null);place(g,'stool',{x:x+d*1.1,z,colours:{seat:s.trim}})}
      cyl(g,white,x,.78,z,.4,.03,.4)
      box(g,s.trim,x+.422,.878,z,.172,.239,.131)
      box(g,white,x+.422,1.01,z,.123,.062,.032)
    }
  }
  batch(g)
}
