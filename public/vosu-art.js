// B1595: the suvila of the band Pudelipost at Võsu (vosu-rules.js): red board walls with white corners under a grey
// gable roof, the studio seen through the big window to the yard (foam on the walls, a drum kit, keys, a mic stand, an
// amp, a desk with monitors, a guitar on its stand, a red REC lamp), the yard table with bottles of Laineviin and a
// crate of them, and the basket on its pole at the west end of the yard. Built by the tile that holds it, boxes
// batched; the band and the ball are in vosu.js.
import {T,group,box,cyl,orb,sign,batch} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {frame,world,owns,clear,house,window_ as win,door,studio,table,bottles,crate,pole,reachOut,rimHeight,band,vodka} from './vosu-rules.js'
import {clearGlass,ORDER} from './clear-glass.js' // B1245

const red=0x8e3428,trim=0xf1ede4,roofGrey=0x4a4f55,foam=0x2b2b31,foam2=0x34343b,wood=0x8a6440,floorWood=0x9a7650,
  chrome=0xc9cbcf,shell=0x8c1c2c,brass=0xc9a64a,black=0x18181b,pole_=0x2d3034,orange=0xd8551f,white=0xf2f2ee,crateBlue=0x2f6fae
const glow=c=>new T.MeshBasicMaterial({color:c})
const ball=new T.SphereGeometry(1,10,8)
// What vosu.js switches: the REC lamp lights while they record.
export const lamps={rec:null}
export let built=0 // how many times a tile built it (tests)

// A flat triangle (the gable ends), points in the group's frame.
function tri(g,color,a,b,c){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.9}));m.userData.own=true;m.castShadow=true;g.add(m);return m
}
function own(g,geo,mat,x,y,z,s){const m=new T.Mesh(geo,mat);m.userData.own=true;m.position.set(x,y,z);if(s)m.scale.setScalar(s);g.add(m);return m}

floors.push(t=>{
  if(!owns(t))return
  built++
  t.keep.push(clear)
  const base=t.height(frame.x,frame.z),g=group(t.g,frame.x,base,frame.z,frame.a)
  const y=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base}
  const put=(u,v,w,d,top,a=0)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,base+top,frame.a+a))}
  const {u0,u1,v0,v1,h,ridge,wall}=house,L=u1-u0,D=v1-v0,uc=(u0+u1)/2,vc=(v0+v1)/2
  const f=Math.max(y(u0,v0),y(u1,v0),y(u0,v1),y(u1,v1))+.3 // the floor, on a plinth over the highest corner
  // ---- The house: a plinth, the walls (the yard wall cut for the window and the door), white corners, the roof.
  box(g,0x6d6a64,uc,f-.5,vc,L+.1,1,D+.1)
  box(g,red,u0+wall/2,f+h/2,vc,wall,h,D);box(g,red,u1-wall/2,f+h/2,vc,wall,h,D);box(g,red,uc,f+h/2,v1-wall/2,L,h,wall)
  const front=(a,b,y0,y1)=>box(g,red,(a+b)/2,f+(y0+y1)/2,v0+wall/2,b-a,y1-y0,wall)
  front(u0,win.u0,0,h);front(win.u1,door.u0,0,h);front(door.u1,u1,0,h)
  front(win.u0,win.u1,0,win.y0);front(win.u0,win.u1,win.y1,h);front(door.u0,door.u1,door.h,h)
  for(const [a,b] of [[u0,v0],[u1,v0],[u0,v1],[u1,v1]])box(g,trim,a,f+h/2,b,.2,h+.02,.2)
  // The window frame and its cross bar, the door with its handle and a step.
  for(const yy of [win.y0,win.y1])box(g,trim,(win.u0+win.u1)/2,f+yy,v0-.02,win.u1-win.u0+.16,.08,.12)
  for(const uu of [win.u0,win.u1,(win.u0+win.u1)/2])box(g,trim,uu,f+(win.y0+win.y1)/2,v0-.02,.07,win.y1-win.y0,.1)
  box(g,0x2c4a6b,(door.u0+door.u1)/2,f+door.h/2,v0+.05,door.u1-door.u0,door.h,.06)
  box(g,chrome,door.u1-.15,f+1,v0-.02,.04,.04,.12)
  box(g,0x7a776f,(door.u0+door.u1)/2,f-.12,v0-.45,1.4,.24,.8)
  // The gable roof: two slabs from the ridge (along u) down over the eaves, the gable ends filled with red boards.
  {
    const half=D/2+.45,a=Math.atan2(ridge,D/2),run=half/Math.cos(a)
    for(const s of [-1,1]){
      const slab=box(g,roofGrey,uc,f+h+ridge-half*Math.tan(a)/2+.06,vc+s*half/2,L+.7,.1,run);slab.rotation.x=s*a
    }
    box(g,0x3a3e43,uc,f+h+ridge+.06,vc,L+.72,.1,.18)
    for(const uu of [u0,u1])tri(g,red,[uu,f+h,v0],[uu,f+h,v1],[uu,f+h+ridge,vc])
  }
  // ---- Inside: the floor and a rug, foam panels on the walls, the ceiling dark.
  box(g,floorWood,uc,f+.01,vc,L-2*wall,.02,D-2*wall)
  box(g,0x5b3a6e,10.6,f+.025,6.2,3.2,.01,2.4)
  box(g,0x1e1e22,uc,f+h-.02,vc,L-2*wall,.04,D-2*wall)
  for(let i=0;i<8;i++)for(let j=0;j<3;j++)box(g,(i+j)%2?foam:foam2,u0+.6+i*1.05,f+.6+j*.75,v1-wall-.03,.95,.65,.05)
  for(const uu of [u0+wall+.03,u1-wall-.03])for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(g,(i+j)%2?foam:foam2,uu,f+.6+j*.75,v0+.7+i*1.1,.05,.65,1)
  // The drum kit, the stool behind it.
  {
    const {u,v}=studio.drums
    const bass=cyl(g,shell,u,f+.3,v-.2,.56,.42,.56);bass.rotation.x=Math.PI/2
    box(g,white,u,f+.3,v-.42,.3,.12,.01)
    cyl(g,shell,u-.45,f+.62,v-.45,.36,.16,.36);cyl(g,chrome,u-.45,f+.3,v-.45,.03,.6,.03)
    for(const d of [-.18,.2])cyl(g,shell,u+d,f+.75,v-.25,.3,.22,.3)
    cyl(g,shell,u+.55,f+.45,v-.3,.42,.38,.42)
    cyl(g,chrome,u-.75,f+.5,v-.2,.03,1,.03);cyl(g,brass,u-.75,f+.98,v-.2,.38,.02,.38)
    cyl(g,chrome,u+.75,f+.6,v-.65,.03,1.2,.03);cyl(g,brass,u+.75,f+1.2,v-.65,.5,.02,.5)
    cyl(g,black,u,f+.25,v+.55,.36,.5,.36)
  }
  // The keys on their X stand, the mic stand, the amp, the guitar on its stand.
  {
    const {u,v}=studio.keys
    for(const s of [-1,1]){const x=box(g,black,u,f+.42,v,.04,.9,.04);x.rotation.z=s*.6}
    box(g,black,u,f+.84,v,1.2,.08,.34);box(g,white,u,f+.885,v+.06,1.1,.01,.14)
    const m=studio.mic
    cyl(g,black,m.u,f+.03,m.v,.4,.04,.4);cyl(g,chrome,m.u,f+.78,m.v,.03,1.5,.03);orb(g,0x2a2a2a,m.u,f+1.56,m.v+.04,.09,.12,.09)
    const a=studio.amp
    box(g,black,a.u,f+.32,a.v,.62,.64,.36);box(g,0x3a3a3e,a.u,f+.28,a.v-.185,.52,.44,.01);box(g,brass,a.u,f+.58,a.v-.185,.5,.05,.01)
    box(g,black,14.2,f+.3,4.2,.3,.6,.3)
    const body=orb(g,0xc06a22,14.2,f+.75,4.2,.38,.48,.12);body.rotation.y=.3
    box(g,0x3b2a1a,14.2,f+1.2,4.2,.06,.7,.04)
  }
  // The desk: two monitors, the mixer, a screen.
  {
    const {u,v}=studio.desk
    box(g,wood,u,f+.74,v,1.7,.05,.75)
    for(const du of [-.78,.78])for(const dv of [-.32,.32])box(g,black,u+du,f+.36,v+dv,.05,.72,.05)
    for(const du of [-.65,.65])box(g,black,u+du,f+.97,v+.15,.24,.38,.26)
    box(g,0x303036,u,f+.79,v-.1,.7,.05,.35)
    box(g,black,u,f+1.08,v+.25,.62,.4,.04)
  }
  // A poster of the band on the back wall.
  {const s=sign(g,band,11.2,f+2.25,v1-wall-.07,1.9,.42,'#1b2a44','#ffd36b');s.rotation.y=Math.PI}
  // ---- The yard table and benches, the bottles on it and the crate beside it.
  {
    const {u,v,w,d,h:th}=table,ty=y(u,v)
    box(g,wood,u,ty+th,v,w,.05,d)
    for(const s of [-1,1]){
      box(g,wood,u+s*(w/2-.15),ty+th/2,v,.06,th,d-.1)
      box(g,wood,u,ty+.44,v+s*(d/2+.35),w,.05,.3);for(const k of [-1,1])box(g,wood,u+k*(w/2-.15),ty+.22,v+s*(d/2+.35),.06,.44,.26)
    }
    for(const [du,dv,up] of bottles){
      if(up){
        cyl(g,0xdde9ee,u+du,ty+th+.135,v+dv,.075,.22,.075);cyl(g,0xdde9ee,u+du,ty+th+.29,v+dv,.026,.09,.026)
        cyl(g,0x2a5fa8,u+du,ty+th+.13,v+dv,.078,.08,.078);cyl(g,0xc8202a,u+du,ty+th+.34,v+dv,.03,.02,.03)
      }else{
        const b=cyl(g,0xdde9ee,u+du,ty+th+.065,v+dv,.075,.22,.075);b.rotation.set(Math.PI/2,0,.7)
      }
    }
    put(u,v,w,d,ty+th);for(const s of [-1,1])put(u,v+s*(d/2+.35),w,.3,ty+.46)
    const c=crate,cy=y(c.u,c.v)
    box(g,crateBlue,c.u,cy+.16,c.v,.46,.32,.32)
    for(let i=0;i<6;i++)cyl(g,0xdde9ee,c.u-.15+(i%3)*.15,cy+.38,c.v-.07+Math.floor(i/3)*.14,.06,.2,.06)
    const label=sign(g,vodka.toUpperCase(),c.u,cy+.17,c.v-.165,.42,.12,'#2a5fa8','#ffffff');label.rotation.y=Math.PI
    put(c.u,c.v,.5,.36,cy+.5)
  }
  // ---- The basket: a pole, an arm, the board facing east (+u) with its square, the orange rim and a short net.
  {
    const {u:pu,v:pv}=pole,yb=y(pu,pv),rimU=pu+reachOut,rimR=.23,arm=reachOut-rimR-.16
    cyl(g,pole_,pu,yb+1.7,pv,.12,3.4,.12)
    box(g,pole_,pu+arm/2,yb+3.3,pv,arm,.08,.08)
    const brace=box(g,pole_,pu+arm*.3,yb+2.95,pv,arm*.68,.06,.06);brace.rotation.z=.6
    const bu=rimU-(rimR+.16)
    box(g,white,bu,yb+rimHeight+.32,pv,.04,.9,1.2)
    box(g,orange,bu+.025,yb+rimHeight+.25,pv,.01,.04,.5);for(const d of [-1,1])box(g,orange,bu+.025,yb+rimHeight+.43,pv+d*.23,.01,.4,.04)
    box(g,orange,bu+.025,yb+rimHeight+.61,pv,.01,.04,.5)
    box(g,orange,bu+.08,yb+rimHeight,pv,.12,.03,.05)
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2
      box(g,orange,rimU+Math.cos(a)*rimR,yb+rimHeight,pv+Math.sin(a)*rimR,.03,.025,.13).rotation.y=-a
      const net=box(g,white,rimU+Math.cos(a)*rimR*.8,yb+rimHeight-.2,pv+Math.sin(a)*rimR*.8,.012,.4,.012);net.rotation.set(Math.sin(a)*.25,0,-Math.cos(a)*.25)
    }
    put(pu,pv,.3,.3,yb+3.4)
  }
  batch(g)
  // The glass, the lamps: their own materials, after the batch.
  const glass=own(g,new T.BoxGeometry(win.u1-win.u0,win.y1-win.y0,.02),clearGlass(),
    (win.u0+win.u1)/2,f+(win.y0+win.y1)/2,v0+.05)
  glass.renderOrder=ORDER;glass.userData.own=false;glass.userData.tileGeometry=true
  own(g,ball,glow(0xffd88a),11,f+h-.3,6.2,.09)
  own(g,ball,new T.MeshBasicMaterial({color:0xffc35a,transparent:true,opacity:.08,depthWrite:false}),11,f+h-.3,6.2,.9)
  own(g,new T.BoxGeometry(.5,.36,.02),glow(0x5fa8ff),studio.desk.u,f+1.08,studio.desk.v+.225)
  lamps.rec=own(g,new T.BoxGeometry(.34,.14,.03),glow(0xff2020),win.u0+.5,f+h-.35,v1-wall-.1)
  // Solid walls, so a car stops at them; the roof keeps the rain off.
  put(uc,vc,L,D,f+h+ridge)
  {const q=world(uc,vc);(t.covers??=[]).push(solid(q.x,q.z,L,D,base+f+h,frame.a))}
})
