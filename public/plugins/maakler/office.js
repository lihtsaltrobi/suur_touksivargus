// B2064: Maakler Mõnus: a stone front two storeys high on the corner house of Kaarli puiestee and Roosikrantsi, and the hall
// behind it. Local +z of the front points to the street; the hall has its street door in the middle of the +z wall and one
// looks to -z when walking in. Everything is boxes and posts that art.js batch() gathers, and pieces of the furniture
// collection; the lamps are one mesh and the panes another.
import {T,box,box as plain,cyl,orb,spire,lit,group,sign,batch,ink} from '../../art.js'
import {flag} from '../../cloth-flags.js' // B2386
import {place,glossy} from '../../furniture-model.js'
import {counter} from '../../furniture-set.js'
import {way} from '../../room-door.js'
import {ROOM,LAMP,SIGN} from '../../lit-rules.js'
import {frame} from '../../venues.js'
import {hall,seats} from './office-rules.js'

const R=Math.PI/2
const green=0x1d5f44,moss=0x2f9e6e,stone=0xe6dcc6,pale=0xf2ead8,bronze=0x8a6a3c,gold=0xd9b56a,granite=0x4a4744,wood=0x8a5a36
// The house's flag: moss with a light band.
const ours={key:'maakler',paint(x,w,h){x.fillStyle='#2f9e6e';x.fillRect(0,0,w,h);x.fillStyle='#f2efe8';x.fillRect(0,h*.41,w,h*.18)}}
const GREEN='#1d5f44',GOLD='#f3d48a',PAPER='#fbf7ec'

// A home on a card: a small relief of the kind of house it is under a sky, with its name and price. s: 1 is 1.6 × 1.3 m; glow: a lit
// screen in the window after dark.
export function card(g,l,x,y,z,s=1,a=0,glow=false){
  const box=glow?(g,k,...at)=>lit(g,k,SIGN,...at):plain
  const o=group(g,x,y,z,a),block=l.cls!=='luksus'&&(l.cls==='keskmine'||l.floors>2);o.scale.set(s,s,1)
  plain(o,bronze,0,0,0,1.7,1.4,.05);box(o,0xfbf7ec,0,0,.02,1.6,1.3,.04)
  box(o,l.cls==='luksus'?0x9fd0e8:l.cls==='keskmine'?0xb9d8e4:0xc9ccc4,0,.17,.035,1.5,.86,.03);box(o,0x7c9e58,0,-.2,.05,1.5,.14,.03)
  if(l.cls==='luksus'){
    box(o,0xf4efe2,-.12,.02,.07,.86,.34,.04);box(o,0xf4efe2,.12,.3,.07,.6,.24,.04);box(o,0x4a4f55,-.12,.2,.08,.94,.04,.06);box(o,0x4a4f55,.12,.43,.08,.68,.04,.06)
    for(const u of [-.4,-.16,.08])box(o,0x4f8fae,u,.03,.1,.18,.22,.02);for(const u of [-.02,.24])box(o,0xffd59a,u,.3,.1,.18,.14,.02)
    box(o,0x5fb3cf,.5,-.14,.09,.36,.06,.04)
  }else if(block){
    box(o,l.cls==='peldik'?0xb3aa98:0xd8d3c8,0,.16,.07,.92,.64,.04)
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(o,(i*3+j*5)%4?0x5f8ba3:0xffd59a,-.33+i*.22,-.02+j*.19,.1,.13,.11,.02)
    for(let j=0;j<3;j++)box(o,0xdca684,-.33,-.1+j*.19,.11,.17,.05,.03)
  }else{
    const h=group(o,-.05,0,.07);h.rotation.z=.05
    const k=box(h,0x7a4a3a,0,.19,-.02,.46,.46,.04);k.rotation.z=Math.PI/4;box(h,0x9a7a56,0,.02,.01,.56,.34,.04)
    box(h,0x3a2a20,-.12,-.03,.03,.13,.24,.02);box(h,0x5f7f8a,.13,.05,.03,.14,.13,.02);box(h,0x8a5a3c,.13,.05,.04,.18,.02,.02)
  }
  for(const u of [-.62,.63]){box(o,0x6a4a2c,u,-.06,.08,.04,.2,.03);orb(o,0x5d8c3c,u,.14,.08,.26,.36,.06)}
  sign(o,l.title,0,-.38,.06,1.5,.18,PAPER,GREEN);sign(o,l.city+' · '+l.m2+' m² · €'+l.price,0,-.55,.06,1.5,.14,PAPER,'#4a4744')
  return o
}
// The house in the firm's sign.
function emblem(g,x,y,z,s,c=gold){
  const o=group(g,x,y,z);o.scale.set(s,s,1)
  const r=box(o,c,0,.2,0,.62,.62,.06);r.rotation.z=Math.PI/4
  box(o,c,0,-.12,.005,.72,.56,.07);box(o,green,0,-.2,.04,.2,.4,.03);for(const u of [-.22,.22])box(o,green,u,-.02,.04,.14,.16,.03)
}
function column(g,x,z,h,r,c=stone){
  box(g,c,x,.14,z,r*2.7,.28,r*2.7);cyl(g,c,x,.36,z,r*2.4,.16,r*2.4)
  cyl(g,c,x,h/2+.1,z,r*2,h-.7,r*2);cyl(g,c,x,h-.36,z,r*2.3,.14,r*2.3);box(g,c,x,h-.15,z,r*2.8,.3,r*2.8)
}

// ---- The street side. t: the tile; at: {x,z,a} the spot before the door, 1.1 m off the wall (rules.js agency).
export function* front(t,at,solid,cards){
  const y=t.height(at.x,at.z),g=group(t.g,at.x,y,at.z,at.a),wall=-1.1
  g.name='Maakler Mõnus'
  const cos=Math.cos(at.a),sin=Math.sin(at.a),block=(u,v,w,d,h)=>t.solids.push(solid(at.x+u*cos+v*sin,at.z-u*sin+v*cos,w,d,y+h,at.a))
  // Dark rooms behind the panes, over the house's own windows; then the stone round them.
  box(g,0x2a2f2c,0,3.2,wall+.1,13.6,8,.1)
  for(const d of [-1,1]){box(g,0x3f4038,d*4.1,2.65,wall+.27,4.1,4.1,.04);box(g,0x9fc4c9,d*4.1,.75,wall+.2,4.1,.3,.04)}
  box(g,granite,-4.35,-.35,wall+.42,5.3,1.7,.74);box(g,granite,4.35,-.35,wall+.42,5.3,1.7,.74)
  for(const u of [-6.6,-1.8,1.8,6.6]){box(g,stone,u,2.75,wall+.4,.8,4.5,.7);box(g,pale,u,4.82,wall+.45,.96,.3,.86)}
  yield
  // Window bars of bronze and the cards of homes behind them, each under a lamp of its own.
  for(const d of [-1,1]){
    for(const u of [2.2,4.2,6.18])box(g,bronze,d*u,2.65,wall+.44,.09,4.1,.1)
    for(const v of [.66,4.62])box(g,bronze,d*4.2,v,wall+.44,4.1,.1,.12)
  }
  for(const [i,l] of cards.slice(0,8).entries()){
    yield
    const u=(i%4<2?-1:1)*(i%2?5.19:3.2),v=i<4?3.55:1.7
    card(g,l,u,v,wall+.36,1.06,0,true);lit(g,0xffe2ae,LAMP,u,v+.85,wall+.42,1.1,.05,.1)
  }
  // The door: two leaves of glass and bronze under a canopy, between two pairs of columns.
  box(g,bronze,0,2.3,wall+.24,2.8,4.6,.12);lit(g,0x6f8f8c,ROOM,0,3.85,wall+.32,2.4,1.2,.04)
  for(const d of [-1,1]){
    lit(g,0x7fa6a6,ROOM,d*.61,1.65,wall+.32,1.08,2.75,.04)
    box(g,bronze,d*.61,.25,wall+.34,1.16,.42,.06);box(g,bronze,d*1.17,1.65,wall+.34,.08,3.1,.07);box(g,bronze,d*.05,1.65,wall+.34,.08,3.1,.07)
    box(g,gold,d*.17,1.35,wall+.42,.05,.8,.06)
  }
  box(g,bronze,0,3.18,wall+.35,2.5,.12,.08)
  yield
  box(g,green,0,3.3,wall+1.35,3.3,.16,1.9);box(g,gold,0,3.3,wall+2.32,3.36,.2,.05);lit(g,0xffe2ae,LAMP,0,3.2,wall+1.35,2.2,.05,.5)
  for(const u of [-6.6,-1.95,1.95,6.6]){
    column(g,u,wall+1.05,4.95,.33);block(u,wall+1.05,.9,.9,4.9)
  }
  for(const d of [-1,1]){lit(g,0xffd59a,LAMP,d*1.95,2.5,wall+1.5,.2,.5,.2);box(g,bronze,d*1.95,2.8,wall+1.46,.28,.08,.3)}
  yield
  // Over the columns the beam with the name, a cornice, an upper band with banners and the gable.
  box(g,stone,0,5.35,wall+.75,14.4,.75,1.45);box(g,green,0,5.35,wall+1.5,9.4,.62,.06)
  sign(g,'MAAKLER MÕNUS',0,5.35,wall+1.55,8.6,.58,GREEN,GOLD)
  for(const d of [-1,1])emblem(g,d*5.7,5.32,wall+1.5,.55)
  box(g,pale,0,5.82,wall+.85,14.9,.22,1.75);for(let u=-7;u<=7;u+=.5)box(g,pale,u,5.66,wall+1.52,.2,.12,.16)
  box(g,stone,0,6.55,wall+.35,13.9,1.3,.6);box(g,pale,0,7.25,wall+.4,14.3,.16,.85)
  for(const d of [-1,1]){sign(g,d<0?'KODUD ÜLE EESTI':'MÜÜK · OST · VÕTMED',d*4.6,6.55,wall+.67,3.7,.42,'#e6dcc6',GREEN)}
  // The gable: courses of stone, each a little shorter.
  for(let i=0;i<7;i++)box(g,i%2?stone:pale,0,7.42+i*.19,wall+.35,6.4*(1-i/7.4),.2,.62-i*.02)
  emblem(g,0,7.75,wall+.72,.95)
  yield
  // Two flags on slanted poles, and boxed trees by the door.
  for(const d of [-1,1]){
    const f=group(g,d*2.9,6.3,wall+.7);f.rotation.x=.9
    cyl(f,bronze,0,.9,0,.06,1.9,.06);orb(f,gold,0,1.9,0,.14,.14,.14);flag({on:t.g,from:f,at:[0,1.8,0],size:[1.25,.9],mast:.03,look:ours,high:7})
    const u=d*3.1;box(g,granite,u,.32,wall+1.5,.7,.64,.7);box(g,bronze,u,.62,wall+1.5,.76,.06,.76);for(let i=0;i<5;i++)orb(g,i%2?0x5d9c46:0x4f8a3c,u+(i%2?.17:-.17)*(i<4),.74+.1*(i===4)+.03*i,wall+1.5+(i<2?-.16:.16)*(i<4),.36,.44+.05*i,.36);block(u,wall+1.5,.7,.7,.9)
  }
  box(g,granite,0,.02,wall+1.2,3,.1,2.1);box(g,green,0,.08,wall+1.35,1.7,.02,1.5)
  yield;batch(g)
  t.keep.push([at.x,at.z,5]);for(const u of [-5,5])t.keep.push([at.x+u*cos,at.z-u*sin,3.5])
}

// ---- The hall. Its size, seats and the desk are in office-rules.js.
const {X,Z,H}=hall
// Lamps as one mesh of plain bright boxes: [colour, x, y, z, w, h, d, turn].
function lamps(g,list){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),list.length),q=new T.Matrix4(),s=new T.Matrix4(),c=new T.Color()
  list.forEach(([k,x,y,z,w,h,d,a=0],i)=>{m.setMatrixAt(i,q.makeRotationY(a).setPosition(x,y,z).multiply(s.makeScale(w,h,d)));m.setColorAt(i,c.setHex(k))})
  m.userData.own=true;m.name='Lambid';g.add(m)
}
// The panes, one see-through mesh.
function panes(g,list){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xcfe8ea,transparent:true,opacity:.16,depthWrite:false,fog:false}),list.length),q=new T.Matrix4()
  list.forEach(([x,y,z,w,h,d],i)=>m.setMatrixAt(i,q.makeScale(w,h,d).setPosition(x,y,z)))
  m.userData.own=true;m.name='Klaas';g.add(m)
}
// What one sees through the windows: the boulevard with its limes, the church and the towers of the old town.
function view(root){
  const g=group(root);let n=7
  const r=()=>(n=n*16807%2147483647)/2147483647
  box(g,0x7c9e58,0,-.7,0,150,.4,150);box(g,0xaaa59b,0,-.48,13,150,.1,6);box(g,0x4d4c4a,0,-.48,20,150,.12,8);box(g,0xaaa59b,-22,-.48,0,3,.1,150)
  for(let i=0;i<34;i++){
    const west=i<16,x=west?-17-r()*26:-36+(i-16)*4.3,z=west?-26+r()*38:27+(i%2)*6,h=3.2+r()*1.8
    cyl(g,0x6a5a42,x,h*.3-.5,z,.32,h*.7,.32);orb(g,i%3?0x5d8c3c:0x7fae4c,x,h*.85,z,h*.85,h*.95,h*.85)
  }
  // Kaarli church: a pale body under a dark roof and its two towers.
  const k=group(g,-52,0,-7,.5);box(k,0xd9d0bb,0,5,0,11,11,20);const roof=box(k,0x4a4f55,0,10.5,0,8.2,8.2,20.4);roof.rotation.z=Math.PI/4;roof.scale.set(7.9,7.9,20.4)
  for(const d of [-1,1]){box(k,0xe4dcc8,5,9,d*5.4,4.4,19,4.4);spire(k,0x4a4f55,5,21.5,d*5.4,5,6.4,5);for(const v of [6,11,15])box(k,0x3a4046,7.24,v,d*5.4,.1,2.2,1.1)}
  for(let i=0;i<9;i++){const z=-44+i*6.5;box(g,[0xefe6d2,0xe8d0a2,0xdca684,0xb8c6ad][i%4],-66,4,z,8,9+i%3*2,6);box(g,0xb8523a,-66,9+i%3,z,8.4,1.2,6.3)}
  for(const [z,h] of [[-36,24],[-25,30],[16,26]]){cyl(g,0xc9b89b,-74,h/2,z,5,h,5);spire(g,0xb8523a,-74,h+3.4,z,6.2,7,6.2)}
  // Across the boulevard.
  for(let i=0;i<8;i++){const x=-42+i*12;box(g,[0xe8d0a2,0xadc2cf,0xefe6d2][i%3],x,7,52,11,15+i%3*3,9);for(let j=0;j<4;j++)for(let u=0;u<4;u++)box(g,0x5f7f93,x-3.8+u*2.5,2.5+j*3,47.45,1.2,1.7,.1)}
  batch(g)
}
// The town in the middle of the hall: Tallinn as a broker sees it.
function model(w,g){
  const {x,z,r}=hall.model,o=group(g,x,0,z);let n=11
  const rnd=()=>(n=n*16807%2147483647)/2147483647
  cyl(o,0x5a3420,0,.36,0,r*1.5,.72,r*1.5);cyl(o,wood,0,.74,0,r*2.06,.14,r*2.06);cyl(o,gold,0,.8,0,r*2.02,.04,r*2.02);cyl(o,0x7c9e58,0,.82,0,r*1.94,.06,r*1.94)
  const top=.85,put=(c,u,v,a,h,b,t=0)=>{const q=box(o,c,u,top+h/2,v,a,h,b);q.rotation.y=t;return q}
  // The bay with a ferry, the streets out of the centre, the wall and the red roofs of the old town.
  for(let i=0;i<9;i++){const v=-r*.93+i*.13,half=Math.sqrt(Math.max(0,r*r*.92-v*v));box(o,0x3f8fb0,0,top+.005,v,half*2,.03,.135)}
  put(0xfffaf0,-.8,-1.5,.5,.09,.13,.3);put(0xc9382f,-.8,-1.5,.36,.14,.09,.3)
  for(let i=0;i<5;i++){const a=.35+i*.62,q=put(0xece7da,Math.cos(a)*1.05,Math.sin(a)*1.05,1.7,.012,.07,-a);q.castShadow=false}
  for(let i=0;i<64;i++){
    const a=rnd()*Math.PI*2,d=.62+rnd()*(r-.85),u=Math.cos(a)*d,v=Math.sin(a)*d
    if(v<-.75||Math.abs(u)<.45&&v>1.4)continue
    if(i%4===3){cyl(o,0x6a4a2c,u,top+.03,v,.02,.06,.02);orb(o,0x5d8c3c,u,top+.11,v,.13,.15,.13);continue}
    const h=.08+rnd()*(i%9?.2:.55),t=Math.round(rnd()*4)*.4
    put([0xefe6d2,0xd8d3c8,0xe8d0a2,0xadc2cf,0xdca684][i%5],u,v,.13+rnd()*.1,h,.13+rnd()*.08,t)
  }
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2,u=Math.cos(a)*.36,v=Math.sin(a)*.32;put(0xefe6d2,u,v,.14,.13,.12,a);const q=put(0xb8523a,u,v,.1,.1,.125,a);q.position.y=top+.14;q.rotation.x=0}
  for(const [u,v,h] of [[0,0,.55],[.18,-.2,.42],[-.2,.12,.38]]){put(0xc9b89b,u,v,.09,h,.09);spire(o,0x4a4f55,u,top+h+.11,v,.13,.24,.13)}
  // The television tower and, under a golden pin, the home of the week.
  cyl(o,0xd8d3c8,1.45,top+.45,-.55,.07,.9,.07);cyl(o,0xd8d3c8,1.45,top+.74,-.55,.24,.1,.24);cyl(o,0xc9382f,1.45,top+1.05,-.55,.02,.36,.02)
  put(moss,-1.2,.75,.24,.22,.2,.3);cyl(o,gold,-1.2,top+.5,.75,.025,.55,.025);orb(o,gold,-1.2,top+.85,.75,.2,.24,.2)
  for(let i=0;i<12;i++){const a=(i+.5)/12*Math.PI*2;if(i%3!==1)continue;sign(o,['VANALINN','KADRIORG','KALAMAJA','NÕMME'][i/3|0],Math.cos(a)*(r+.035),.74,Math.sin(a)*(r+.035),.62,.1,GREEN,GOLD).rotation.y=R-a}
  w.wall(x,z,r*2,r*1.1,1,null);w.wall(x,z,r*1.1,r*2,1,null);w.wall(x,z,r*1.62,r*1.62,1,null)
}
function shell(w,g){
  const wall=0xf7ecd0,flat=(c,x,y,z,a,h,b)=>box(g,c,x,y,z,a,h,b)
  glossy(flat(0xe3d8c2,0,-.1,0,X*2+.4,.2,Z*2+.4),'tile')
  for(let x=-X+1;x<X;x+=2)flat(0xcbbd9f,x,.001,0,.03,.004,Z*2);for(let z=-Z+1;z<Z;z+=2)flat(0xcbbd9f,0,.001,z,X*2,.004,.03)
  for(const d of [-1,1]){glossy(flat(green,0,.003,d*(Z-.7),X*2-1,.006,.22),'tile');glossy(flat(green,d*(X-.7),.003,0,.22,.006,Z*2-1.2),'tile')}
  const {x:mx,z:mz,r}=hall.model;cyl(g,green,mx,.004,mz,r*2+1.7,.006,r*2+1.7);cyl(g,0xe3d8c2,mx,.006,mz,r*2+1.3,.006,r*2+1.3)
  // Solid walls; the street side and the west side are cut for the windows.
  w.wall(0,-Z-.15,X*2+.6,.3,H,wall);w.wall(X+.15,0,.3,Z*2,H,wall)
  w.wall(0,Z+.15,X*2+.6,.3,H,null);w.wall(-X-.15,0,.3,Z*2,H,null)
  const glass=[],{from,to,sill,top}=hall.street,[w0,w1]=hall.west,door=hall.door
  for(const d of [-1,1]){
    const part=(a,b,y0,y1)=>flat(wall,d*(a+b)/2,(y0+y1)/2,Z+.15,b-a,y1-y0,.3)
    part(door.half,from,0,H);part(to,X+.3,0,H);part(from,to,0,sill);part(from,to,top,H)
    glass.push([d*(from+to)/2,(sill+top)/2,Z+.12,to-from,top-sill,.02]);flat(0xe6dcc6,d*(from+to)/2,sill+.03,Z-.05,to-from+.2,.08,.36)
    for(let i=0;i<4;i++)flat(bronze,d*(from+(to-from)*i/3),(sill+top)/2,Z+.12,.09,top-sill,.12);flat(bronze,d*(from+to)/2,3.4,Z+.12,to-from,.08,.12)
    for(const u of [from-.32,to+.32]){flat(green,d*u,(top+.5)/2,Z-.12,.55,top+.45,.14);for(const k of [-.14,.1])flat(0x17503a,d*u+k,(top+.5)/2,Z-.2,.06,top+.45,.05)}
    flat(bronze,d*(from+to)/2,top+.42,Z-.2,to-from+1.6,.06,.06)
  }
  flat(wall,0,(door.top+H)/2,Z+.15,door.half*2,H-door.top,.3)
  for(const [a,b] of [[-Z,w0],[w1,Z]])flat(wall,-X-.15,H/2,(a+b)/2,.3,H,b-a)
  flat(wall,-X-.15,sill/2,(w0+w1)/2,.3,sill,w1-w0);flat(wall,-X-.15,(top+H)/2,(w0+w1)/2,.3,H-top,w1-w0);glass.push([-X-.12,(sill+top)/2,(w0+w1)/2,.02,top-sill,w1-w0])
  for(let i=0;i<5;i++)flat(bronze,-X-.12,(sill+top)/2,w0+(w1-w0)*i/4,.12,top-sill,.09);flat(bronze,-X-.12,3.4,(w0+w1)/2,.12,.08,w1-w0);flat(0xe6dcc6,-X+.05,sill+.03,(w0+w1)/2,.36,.08,w1-w0+.2)
  for(const z of [w0-.32,w1+.32]){flat(green,-X+.12,(top+.5)/2,z,.14,top+.45,.55);for(const k of [-.14,.1])flat(0x17503a,-X+.2,(top+.5)/2,z+k,.05,top+.45,.06)}
  // The street door: two leaves of glass in bronze.
  for(const d of [-1,1]){
    flat(bronze,d*(door.half-.06),door.top/2,Z+.1,.14,door.top,.36);flat(bronze,d*.62,.22,Z+.1,1.1,.44,.07);flat(bronze,d*.05,1.5,Z+.1,.08,2.9,.08);flat(bronze,d*1.14,1.5,Z+.1,.08,2.9,.08)
    flat(gold,d*.18,1.25,Z-.02,.05,.75,.06)
  }
  flat(bronze,0,door.top-.05,Z+.1,door.half*2,.14,.36);flat(bronze,0,2.95,Z+.1,2.4,.1,.1);glass.push([0,1.7,Z+.1,2.3,2.6,.02],[0,3.3,Z+.1,2.4,.6,.02])
  sign(g,'TÄNAVALE',0,door.top+.32,Z-.02,2.2,.36,GREEN,GOLD).rotation.y=Math.PI
  way(w,0,Z,Math.PI,{half:1.15,draw:false})
  // Wood to shoulder height and pilasters on the plain walls, a cornice with a hidden line of light, a coffered ceiling.
  const lamp=[],warm=0xffe6b8
  flat(wood,X-.03,1.3,(-Z+hall.meet.front)/2+3.4,.08,2.6,Z+hall.meet.front+6.6)
  for(let z=hall.meet.front+.6;z<Z;z+=1.5)flat(0x744628,X-.09,1.3,z,.05,2.6,.07);flat(gold,X-.09,2.63,2.6,.08,.07,12.6)
  for(const d of [-1,1]){flat(0xe6dcc6,0,H-.5,d*(Z-.16),X*2,.22,.36);flat(0xe6dcc6,d*(X-.16),H-.5,0,.36,.22,Z*2);lamp.push([warm,0,H-.36,d*(Z-.16),X*2-.8,.05,.16],[warm,d*(X-.16),H-.36,0,.16,.05,Z*2-.8])}
  flat(0xfff6e0,0,H+.1,0,X*2+.6,.2,Z*2+.6)
  for(let x=-X+2.75;x<X;x+=5.5)flat(0xe6dcc6,x,H-.12,0,.36,.26,Z*2);for(let z=-6;z<=6;z+=4)flat(0xe6dcc6,0,H-.12,z,X*2,.26,.36)
  for(let x=-8.25;x<=8.3;x+=5.5)for(let z=-8;z<=8;z+=4)if(Math.abs(x)>1||Math.abs(z)>3)lamp.push([warm,x*.99,H-.02,z,.9,.05,.5])
  for(const [x,z] of hall.columns){column(g,x,z,H-.25,.34,0xefe6d2);w.wall(x,z,.8,.8,H,null)}
  // The chandelier: two rings of light over the town.
  for(const [q,h,n] of [[2.1,4.5,28],[1.25,4.05,18]]){
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,u=mx+Math.cos(a)*q,v=mz+Math.sin(a)*q;lamp.push([warm,u,h,v,.05,.09,q*6.3/n,-a]);box(g,bronze,u+Math.cos(a)*.05,h+.03,v+Math.sin(a)*.05,.05,.2,q*6.4/n).rotation.y=-a}
    for(let i=0;i<4;i++){const a=i*R+.4;box(g,bronze,mx+Math.cos(a)*q,(h+H)/2,mz+Math.sin(a)*q,.025,H-h,.025)}
  }
  return {glass,lamp}
}
export function build(w,cards){
  // The room lamps of the homes (near-light.js) light it: their frame runs from 7.7 m before its middle back.
  w.lid={y:H-.25,back:-Z} // under the beams
  w.shell={f:frame(0,Z-7.3,0),place:{kind:'kodu'},h:H+.2,size:{half:X+.4,back:7.3-Z*2-.4}}
  view(w.root)
  const g=group(w.root),{glass,lamp}=shell(w,g)
  model(w,g)
  // From the door to the town a runner.
  place(g,'rug',{x:0,z:5.9,a:R,scale:[2.6,1.2,1.35],colours:{edge:gold,field:green,inner:0x17503a,fringe:gold}})
  // The back wall: the firm's name in gold over the framed homes, each with its lamp.
  const back=-Z+.02
  box(g,green,0,H/2,back,10.1,H,.06);for(const u of [-5.05,5.05])box(g,gold,u,H/2,back+.04,.06,H,.05)
  sign(g,'MAAKLER MÕNUS',0,4.9,back+.07,7.4,.8,'#00000000',GOLD,false,{own:true});sign(g,'Iga võti sobib kellelegi',0,4.36,back+.07,4,.26,'#00000000','#f2ead8',false,{own:true})
  cards.slice(0,10).forEach((l,i)=>{
    const u=-3.9+(i%5)*1.95,v=i<5?3.32:1.72
    card(g,l,u,v,back+.09,1);box(g,bronze,u,v+.76,back+.2,.8,.05,.3);lamp.push([0xffe6b8,u,v+.73,back+.26,.7,.03,.12])
  })
  box(g,0x5a3420,0,.35,back+.35,9.4,.7,.6);box(g,0xf2ead8,0,.72,back+.35,9.6,.05,.68);w.wall(0,-Z+.35,9.6,.7,.8,null)
  for(const u of [-4.68,4.68])place(g,'potted',{x:u,y:.745,z:back+.36,scale:1.2,colours:{pot:gold}})
  for(const [u,c] of [[-2.1,0x2f6f8c],[-.1,0xb23a34],[2,0x2f7a62]])place(g,'pile',{x:u,y:.745,z:back+.38,a:u,colours:{paper:c}})
  // The broker's place by the great window.
  const {desk:d,agent,chairs,lounge,meeting}=seats
  box(g,0x6d4329,d.x-.35,.02,d.z,5.9,.03,5.1);place(g,'rug',{x:d.x+.5,y:.03,z:d.z,a:R,scale:[2,1,2.2],colours:{edge:gold,field:0xf2ead8,inner:green,fringe:gold}})
  w.wall(d.x,d.z,1.1,3,.74,null);place(g,'officedesk',{x:d.x,z:d.z,a:R,scale:[1,.91,1.08],colours:{top:0x5a3420,panel:green,body:0x744628,door:wood}})
  place(g,'laptop',{x:d.x-.12,y:.78,z:d.z-.55,a:-R});place(g,'mug',{x:d.x-.2,y:.78,z:d.z+.5});place(g,'pile',{x:d.x+.1,y:.78,z:d.z+1.05,a:.3})
  sign(g,'MÕNUS',d.x+.46,.93,d.z,.7,.16,'#d9b56a','#2a2420').rotation.y=R;box(g,0x2a2420,d.x+.42,.88,d.z,.05,.26,.74)
  place(g,'officechair',{x:agent.x,z:agent.z,a:agent.a+Math.PI,scale:1.05,colours:{seat:0x2a2420}})
  for(const s of chairs)place(g,'chair',{x:s.x,z:s.z,a:s.a+Math.PI,scale:[1.12,1,1.12],colours:{wood:0x5a3420,seat:moss,rail:0x5a3420}})
  place(g,'shelf',{x:-X+1.5,z:-Z+.35,scale:[1.5,1.35,1],colours:{wood:0x5a3420,back:0x744628}});w.wall(-X+1.5,-Z+.35,1.5,.6,2.4,null)
  place(g,'shelf',{x:-X+3.1,z:-Z+.35,scale:[1.5,1.35,1],colours:{wood:0x5a3420,back:0x744628}});w.wall(-X+3.1,-Z+.35,1.5,.6,2.4,null)
  // The plain walls: wood to the hip, and the dearest homes in large frames over the lounge.
  for(const [a,b] of [[hall.west[1]+.7,Z]]){box(g,wood,-X+.03,.5,(a+b)/2,.06,1,b-a);box(g,gold,-X+.05,1.02,(a+b)/2,.08,.05,b-a);for(let z=a+.6;z<b;z+=1.2)box(g,0x744628,-X+.08,.5,z,.04,1,.06)}
  cards.filter(l=>l.cls==='luksus').slice(0,3).forEach((l,i)=>{const z=.9+i*2.9;card(g,l,-X+.05,2.75,z,1.5,R);box(g,bronze,-X+.17,3.92,z,.3,.05,1.2);lamp.push([0xffe6b8,-X+.22,3.89,z,.12,.03,1])})
  place(g,'lamp',{x:-X+.6,z:-1.9,scale:1.15,colours:{shade:0xf6dfa4,metal:gold}})
  // The lounge under the street window.
  const {x:lx,z:lz}=hall.lounge
  place(g,'rug',{x:lx,z:lz,scale:[2.1,1,2.6],colours:{edge:green,field:0xf2ead8,inner:moss,fringe:0xe6dcc6}})
  for(const s of [-1,1]){place(g,'sofa',{x:lx,z:lz+s*1.75,a:s>0?Math.PI:0,scale:[1.25,1,1.05],colours:{frame:0x17503a,seam:0x144632,soft:moss,pillow:gold,leg:0x2a2420}});w.wall(lx,lz+s*1.8,2.4,.95,.6,null)}
  place(g,'armchair',{x:lx-2.35,z:lz,a:R,scale:1.05,colours:{frame:0xb98457,seam:0xa06f45,soft:0xd9a874}});w.wall(lx-2.35,lz,.95,.95,.6,null)
  place(g,'glass',{x:lx,z:lz,scale:[1.15,1,1.5]});w.wall(lx,lz,1.6,.65,.4,null);place(g,'lamp',{x:lx-2.4,z:lz+1.75,scale:1.1,colours:{metal:gold}})
  for(const [x,z,s] of [[X-.8,Z-.9,1.35],[-X+.8,Z-.9,1.35],[-2.3,Z-.8,1.25],[2.3,Z-.8,1.25],[-X+.8,.5,1.2],[5,-3,1.1]]){place(g,'bigplant',{x,z,a:x+z,scale:s,colours:{pot:0xf2ead8}});w.wall(x,z,.6,.6,.7,null)}
  // The reception, looking to the runner.
  const q=hall.desk
  counter(g,q.x,q.z,4,.9,1.1,{a:-R,body:0x744628,top:0xf2ead8,trim:gold,n:4});w.wall(q.x,q.z,.9,4,1.1,null)
  sign(g,'VASTUVÕTT',q.x-.49,.62,q.z,1.7,.3,GREEN,GOLD).rotation.y=-R
  place(g,'monitor',{x:q.x+.12,y:1.09,z:q.z-1.5,a:R+.35,scale:.8});place(g,'potted',{x:q.x,y:1.09,z:q.z+1.6,scale:1.15,colours:{pot:gold}});place(g,'pile',{x:q.x-.1,y:1.09,z:q.z+.8,a:.4})
  // Coffee on the wood wall.
  counter(g,X-.45,-1.2,3,.7,1.05,{a:-R,body:0x744628,top:0xf2ead8,trim:gold});w.wall(X-.45,-1.2,.8,3,1.05,null)
  place(g,'coffee',{x:X-.42,y:1.05,z:-2,a:-R,colours:{trim:green}});for(let i=0;i<4;i++)place(g,'mug',{x:X-.6+(i%2)*.18,y:1.05,z:-1.35+i*.14,colours:{mug:i%2?moss:0xf4efe2}});place(g,'bread',{x:X-.45,y:1.05,z:-.4,a:R})
  // The glass room: a long table, a plan on the wall.
  const {side,front:mf,gap}=hall.meet,mid=(side+X)/2,h=3.1
  const pane=(a,b)=>{glass.push([(a+b)/2,h/2,mf,b-a,h,.04]);w.wall((a+b)/2,mf,b-a,.12,h,null);for(const u of [a,b])box(g,bronze,u,h/2,mf,.08,h,.1)}
  pane(side,gap[0]);pane(gap[1],X);box(g,bronze,mid,h,mf,X-side,.12,.12);box(g,bronze,side,h,(mf-Z)/2,.12,.12,Z+mf)
  glass.push([side,h/2,(mf-Z)/2,.04,h,Z+mf]);w.wall(side,(mf-Z)/2,.12,Z+mf,h,null);for(const z of [mf,mf-1.8,mf-3.6])box(g,bronze,side,h/2,z,.1,h,.08)
  sign(g,'LEPINGUD',gap[0]-.95,2.2,mf+.05,1.3,.24,GREEN,GOLD)
  const {x:tx,z:tz}=hall.meet.table
  place(g,'rug',{x:tx,z:tz,scale:[2,1,2.3],colours:{edge:0x2f6f8c,field:0xe6dcc6,inner:0x2f6f8c}});place(g,'dining',{x:tx,z:tz,scale:[1.15,1,1.15],colours:{top:0x5a3420,wood:0x3a2418}});w.wall(tx,tz,2.8,1.1,.76,null)
  for(const s of meeting)place(g,'chair',{x:s.x,z:s.z,a:s.a+Math.PI,scale:[1.12,1,1.12],colours:{wood:0x3a2418,seat:0xd9a874,rail:0x3a2418}})
  place(g,'laptop',{x:tx-.7,y:.76,z:tz-.15,a:0});place(g,'pile',{x:tx+.4,y:.76,z:tz});place(g,'mug',{x:tx+.9,y:.76,z:tz+.2})
  place(g,'wallscreen',{x:X-.04,y:1.9,z:tz,a:-R,scale:[2,2,1]});for(const u of [-.8,.8])place(g,'pendant',{x:tx+u,y:H-1.26-.6,z:tz,scale:[1,1.45,1],colours:{shade:green,dark:bronze}})
  batch(g);lamps(w.root,lamp);panes(w.root,glass)
}
