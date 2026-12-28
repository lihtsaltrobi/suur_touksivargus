import {way} from '../../room-door.js'
import {box,cyl,orb,spire,form,group,sign,batch,white,ink} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
// B924: Prangli maja, the weekly prize of the phone's Peastarvutus contest. A red fisherman's
// cottage in Lääneotsa by the island's museum. The week's winner holds it through the next
// week; the server lets only the holder into the room. math.js adds manifest.lock, so the door
// tells others who owns it; this file stays free of browser-only imports for the tests.
import {house} from '../../math-rules.js'
export {house}
export const manifest={name:'Prangli maja',at:along(house.x,house.z),icon:'⌂',color:0xc8402e,peaceful:true,city:'Prangli',island:true}
let w,who
const wood=0xa3362a,trim=0xf2ede2,roof=0x3b4048,pine=0xb88752

// Outside: the cottage beside the marker, with a tin roof and white trim.
export function scenery(t){
  const g=aside(t,spot(manifest.at),4.5)
  box(g,0x7c7f84,0,.15,0,5.4,.3,4.4)
  box(g,wood,0,1.288,0,5,1.98,4)
  for(const s of [-1,1]){const r=box(g,roof,s*1.35,3.15,0,2.95,.12,4.4);r.rotation.z=-s*.62}
  // Match the ridge with a tapered gable inside the white fascia.
  form(g,wood,[[2.268,4.987,3.994],[4.041,.016,3.994]],-4)
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)box(g,0x852d22,0,.424+i*.25,s*2.004,4.96,.028,.019)
    box(g,trim,s*2.426,1.338,2.031,.126,2.11,.087)
    box(g,trim,s*1.35,3.15,2.208,2.96,.147,.072).rotation.z=-s*.62
    box(g,trim,s*1.7,1.6,2.084,.053,.73,.027)
    box(g,trim,s*1.7,1.6,2.084,.73,.053,.027)
    box(g,trim,s*1.7,1.134,2.093,1.067,.084,.205)
    for(let j=0;j<7;j++)box(g,0x505664,s*1.35,3.216,j*.622-1.866,2.942,.054,.041).rotation.z=-s*.62
  }
  box(g,roof,0,4.015,0,.143,.097,4.49)
  box(g,trim,0,.202,2.202,1.35,.153,.423)
  box(g,0x8d5734,0,.086,2.441,1.61,.172,.303)
  for(let j=-2;j<=2;j++)box(g,0x774632,j*.148,1.13,2.087,.131,1.752,.024)
  box(g,0xeabd5a,.268,1.11,2.12,.154,.047,.065)
  cyl(g,0x343b43,1.4,4.213,-.6,.47,.093,.47)
  box(g,trim,0,1.15,2.03,1,2,.06);box(g,0x5b3a28,0,1.1,2.06,.82,1.84,.04)
  for(const x of [-1.7,1.7]){box(g,trim,x,1.6,2.03,.9,.9,.05);box(g,0x9fd0e0,x,1.6,2.06,.72,.72,.02)}
  cyl(g,0x5a5f68,1.4,3.7,-.6,.36,1,.36)
  batch(g)
  sign(g,'PRANGLI MAJA',0,2.422,2.1,2.2,.42,'#7a1f17','#ffffff')
  const {x,z}=g.position;t.keep.push([x,z,4])
}

// Inside: one warm room with a bed, a table set for coffee, a stove and a view of the sea.
function room(){
  const g=group(w.root),wall=0xe8dcc4
  box(g,pine,0,-.1,0,10,.2,8)
  for(let x=-4.75;x<5;x+=.5)box(g,0x9c7046,x,.002,0,.02,.004,8)
  w.wall(0,-4.1,10.4,.2,3,wall);w.wall(0,4.1,10.4,.2,3,wall);w.wall(-5.1,0,.2,8,3,wall);w.wall(5.1,0,.2,8,3,wall)
  box(g,0xd7c8ab,0,3.05,0,10.4,.1,8.4)
  for(const x of [-3,0,3])box(g,0x7a5232,x,2.9,0,.2,.2,8)
  // The sea in the north window, birch logs by the stove.
  box(g,trim,-1,1.7,-3.98,2.4,1.4,.04);box(g,0x6fb2d6,-1,1.55,-3.96,2.2,.9,.02);box(g,0xbfe2f5,-1,2.15,-3.96,2.2,.35,.02)
  box(g,0x2f74c0,-1,1.55,-3.95,.04,1.2,.02)
  // Bed with a quilt in the north-east corner.
  box(g,0x8a5a3c,3.8,.25,-2.8,1.6,.5,2.2);box(g,white,3.8,.55,-2.8,1.5,.12,2.1);box(g,0xc8402e,3.8,.63,-2.5,1.55,.06,1.5);box(g,white,3.8,.68,-3.55,1.1,.14,.4)
  // Table, four chairs, a coffee pot and cups.
  box(g,0xa8754a,-1,.75,.6,1.8,.06,1.1);for(const i of [-1,1])for(const j of [-1,1])box(g,0x8a5a3c,-1+i*.8,.37,.6+j*.45,.07,.74,.07)
  for(const [x,z,a] of [[-2.2,.6,1],[.2,.6,-1],[-1,1.5,0],[-1,-.3,2]]){
    const c=group(g,x,0,z,a*Math.PI/2);box(c,0x7d5236,0,.45,0,.42,.05,.42);box(c,0x7d5236,0,.7,-.19,.42,.45,.05)
    for(const i of [-1,1])for(const j of [-1,1])box(c,0x6a432b,i*.18,.22,j*.18,.04,.45,.04)
  }
  cyl(g,0xdfe3e8,-1.1,.88,.6,.18,.22,.18);for(const [x,z] of [[-1.6,.4],[-.5,.8]])cyl(g,white,x,.81,z,.1,.08,.1)
  // A white tiled stove with its chimney and the woodpile.
  box(g,0xf1efe9,-4.3,1.1,-3.2,1.1,2.2,1.1);box(g,ink,-4.3,.5,-2.64,.4,.35,.02);box(g,0xf1efe9,-4.3,2.6,-3.2,.5,.9,.5)
  for(let i=0;i<6;i++)cyl(g,0xe9e2d4,-4.5+(i%3)*.22,.12+Math.floor(i/3)*.2,-1.8,.18,.6,.18).rotation.x=Math.PI/2
  // Rug, shelf of books, a plant, a lamp and a net on the wall.
  box(g,0x2f74c0,.6,.008,-1.2,3,.016,2);box(g,0xf2ede2,.6,.012,-1.2,2.6,.016,1.6);box(g,0x2f74c0,.6,.016,-1.2,2,.016,1)
  for(let i=0;i<4;i++){box(g,0x874732,4.75,.3+i*.5,1.8,.4,.04,1.6);if(i)for(let j=0;j<6;j++)box(g,[0xf7ba39,0x16877a,0xcd5851][(i+j)%3],4.75,.45+i*.5,1.2+j*.22,.3,.26,.14)}
  cyl(g,0xcd6a46,3.2,.2,3.4,.4,.4,.4);orb(g,0x339758,3.2,.75,3.4,.6,.8,.6)
  cyl(g,ink,2.2,.02,-1,.3,.04,.3);cyl(g,0x8d949b,2.2,.75,-1,.04,1.5,.04);spire(g,0xffe7a8,2.2,1.6,-1,.5,.35,.5)
  for(let i=0;i<5;i++){box(g,0x3b4048,-4.98,1.2+i*.25,1.8,.02,.02,2);box(g,0x3b4048,-4.98,1.7,.9+i*.45,.02,1.1,.02)}
  orb(g,0xff993a,-4.95,1.5,1.6,.2,.2,.2)
  box(g,0x5b3a28,0,1.1,3.98,1,2.2,.04)
  batch(g)
  sign(w.root,'PRANGLI MAJA · '+who,0,2.5,3.9,3.4,.5,'#7a1f17','#ffffff').rotation.y=Math.PI
}
export function enter(world){
  w=world;who=w.net.math?.holder?.name||''
  room();way(w,0,4,Math.PI,{label:'ÕUE'});w.warp(0,2.8,0)
}
export const tick=()=>'Prangli maja'+(w.net.math?.holder?' · omanik kuni '+w.net.math.holder.until:'')+' · uks viib välja · X lahku'
export function exit(){w=null}
