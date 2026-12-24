import {T,box,cyl,orb,group,sign,batch,figure,dispose,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {sway} from '../../hinge.js'
import {wardrobe} from '../../crowd.js'
import {standIns} from '../../throng-art.js'
import {faceToward} from '../../facing.js'
import {glossy} from '../../furniture-model.js'
import {door,show,hall} from './rules.js'
import {guests} from './talk.js'
// B1928: the hall of Kalamaja rahvamaja: the door in the city, the room with its stage, the band, the host and the
// audience. The first row are whole people; the rest is drawn in at most five orders, one for each way to sit or stand.
export const stage={w:14,front:-9,back:-15.6,high:1},wide=9.2,far=13.4
export const mic={x:0,z:-9.9},book={x:-5.2,z:-6.4}
const sequins=360,wine=0x7a1624,gold=0xe2b04a,cream=0xe9dcc0,wood=0x9a6a3c

// The door on the end of the house, in a porch house of its own: the map's outline of the wall is 3 m nearer than the
// surveyed one that comes a moment later, and this meets both.  a flight of steps, two columns, a porch roof, posters and the lit sign.
export function porch(t){
  const y=t.height(door.world(0,2).x,door.world(0,2).z),root=group(t.g,door.x,y,door.z,door.a),still=group(root,0,0,.75),g=group(root,0,0,.75)
  box(still,0xd8c7a6,0,1.75,-2.1,7.6,3.5,4.2);box(still,0x7a5a45,0,3.56,-2.05,7.9,.14,4.4);box(still,0x8d8378,0,.2,-2.05,7.7,.4,4.24)
  box(still,0xcfc7b8,0,.06,1.1,5.6,.3,2.4);box(still,0xdad3c6,0,.24,.8,4.8,.16,1.7)
  for(const d of [-1,1]){
    cyl(still,0xefe8da,d*2,1.75,1.35,.42,2.9,.42);box(still,0xe2d9c6,d*2,.38,1.35,.6,.16,.6);box(still,0xe2d9c6,d*2,3.2,1.35,.6,.14,.6)
    box(still,0x4b1a22,d*.52,1.45,.12,1,2.3,.1);box(still,0xffe2a0,d*.52,1.75,.18,.62,1.1,.03);cyl(still,gold,d*.12,1.35,.22,.05,.5,.05)
    box(still,ink,d*3.05,1.6,.1,1.15,1.6,.08);box(still,0xfff1c9,d*3.05,1.6,.15,1,1.44,.03)
  }
  box(still,0xefe8da,0,3.42,.85,5.2,.3,2.1);box(still,gold,0,3.28,1.92,5.2,.06,.06);box(still,0x5a4634,0,1.5,.05,2.5,2.7,.06)
  batch(still)
  sign(g,hall.toUpperCase(),0,3.95,1.3,5,.55,'#5a1420','#ffe2a0')
  sign(g,'KÕIK KOOS',-3.05,1.95,.18,.9,.2,'#fff1c9','#7a1624');sign(g,'JA MÖÖDA',-3.05,1.7,.18,.9,.2,'#fff1c9','#7a1624');sign(g,'iga õhtu 17.00',-3.05,1.3,.18,.9,.15,'#fff1c9','#3a2a20')
  sign(g,'LAULA KAASA!',3.05,1.95,.18,.9,.17,'#fff1c9','#7a1624');sign(g,'häält pole vaja',3.05,1.65,.18,.9,.15,'#fff1c9','#3a2a20');sign(g,'tasuta',3.05,1.3,.18,.9,.2,'#7a1624','#ffe2a0')
  t.keep.push([door.world(0,2.5).x,door.world(0,2.5).z,3.6])
  const house=door.world(0,-1.35);t.solids.push(solid(house.x,house.z,7.6,4.2,y+3.5,door.a))
  for(const d of [-1,1]){const q=door.world(d*2,2.1);t.solids.push(solid(q.x,q.z,.5,.5,y+3.4,door.a))}
}

const rows=10,step=.24,first=-1.2,deep=1.06
const seat=(r,k,side)=>({x:side*(1.25+.64*k),y:r*step,z:first+r*deep})
const hairs=[0x2a1d16,0x3b2a1e,0x5a3c26,0x6d4a2c,0x1d1a1c,0x8a8580,0x4a2618],skins=[0xffc28d,0xf3b184,0xe7a273,0xc58254,0xffad73]
const tops=[0x3f6fa8,0xb8453f,0x4d8a5a,0xd9a43c,0x7a5a9a,0xe9e2d2,0x35506b,0xc96f8c,0x5a5f68,0x2f7f86,0xa65a34],lows=[0x2b2f3a,0x3b3d52,0x4a3d35,0x25303b,0x55524c]
// [part, x, y, z, width, height, depth, foot, top, out, ahead] as in throng-art.js; the face looks along -z.
const head=(y,mouth)=>[[1,0,y,-.035,.23,.3,.22,.66,1.08,0,0],[0,0,y+.115,.02,.31,.22,.3,.94,.66,0,.03],[0,-.055,y+.01,-.152,.035,.045,.02,1,1,0,0],[0,.055,y+.01,-.152,.035,.045,.02,1,1,0,0],[0,0,y-.085,-.142,.085,mouth,.02,1,1,0,0]]
const legs=[[3,-.1,.47,0,.19,.9,.22,.62,1,0,0],[3,.1,.47,0,.19,.9,.22,.62,1,0,0],[2,0,1.2,0,.42,.62,.27,.86,.8,0,0]]
const shapes={
  sit:[[3,-.1,.52,-.18,.18,.18,.5,1,1,0,0],[3,.1,.52,-.18,.18,.18,.5,1,1,0,0],[3,-.1,.24,-.4,.16,.5,.16,.8,1,0,0],[3,.1,.24,-.4,.16,.5,.16,.8,1,0,0],
    [2,0,.84,.02,.42,.6,.27,.9,.8,0,0],[2,-.23,.86,-.06,.13,.46,.16,.8,1,.02,-.16],[2,.23,.86,-.06,.13,.46,.16,.8,1,-.02,-.16],...head(1.28,.018)],
  ears:[[3,-.1,.52,-.18,.18,.18,.5,1,1,0,0],[3,.1,.52,-.18,.18,.18,.5,1,1,0,0],[3,-.1,.24,-.4,.16,.5,.16,.8,1,0,0],[3,.1,.24,-.4,.16,.5,.16,.8,1,0,0],
    [2,0,.84,.02,.42,.6,.27,.9,.8,0,0],[2,-.33,1.12,-.02,.13,.34,.14,1,1,-.09,0],[2,.33,1.12,-.02,.13,.34,.14,1,1,.09,0],[1,-.215,1.29,-.03,.1,.15,.15,1,1,0,0],[1,.215,1.29,-.03,.1,.15,.15,1,1,0,0],...head(1.28,.06)],
  link:[...legs,[2,-.36,1.4,.03,.36,.13,.15,1,1,0,0],[2,.36,1.4,.03,.36,.13,.15,1,1,0,0],...head(1.65,.075)],
  open:[...legs,[2,-.25,1.27,-.14,.12,.12,.42,1,1,0,0],[2,.25,1.27,-.14,.12,.12,.42,1,1,0,0],[1,-.23,1.32,-.38,.06,.17,.12,1,1,0,0],[1,.23,1.32,-.38,.06,.17,.12,1,1,0,0],...head(1.65,.06)],
  shut:[...legs,[2,-.17,1.27,-.14,.12,.12,.42,1,1,0,0],[2,.17,1.27,-.14,.12,.12,.42,1,1,0,0],[1,-.04,1.32,-.38,.06,.17,.12,1,1,0,0],[1,.04,1.32,-.38,.06,.17,.12,1,1,0,0],...head(1.65,.06)],
}
const dice=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)}

export function build(w){
  // The shell lets the light through and casts no shadow, or the hall would be a cellar.
  const g=group(w.root),shell=group(w.root),bulbs=[],b=(c,x,y,z,a,h,d)=>box(g,c,x,y,z,a,h,d),v=(c,x,y,z,a,h,d)=>box(shell,c,x,y,z,a,h,d),lit=(...q)=>bulbs.push(q),block=(x,z,a,d,h)=>w.solids.push(solid(x,z,a,d,h))
  glossy(b(wood,0,-.12,-1,2*wide+1,.24,2*far+4),'tile')
  for(let x=-wide+1;x<wide;x+=1.15)b(0x8a5d33,x,.003,-5,.03,.006,8)
  const long=2*far+3,mid=-1
  for(const s of [-1,1]){
    v(cream,s*(wide+.2),3.6,mid,.4,7.4,long);block(s*(wide+.2),mid,.4,long,7)
    b(0x6b4527,s*(wide-.03),.65,mid,.08,1.3,long)
    for(let z=-7;z<13;z+=4){v(0xf6ecd6,s*(wide-.08),3.9,z,.2,5,.55);v(gold,s*(wide-.12),6.3,z,.3,.2,.8);v(gold,s*(wide-.12),1.42,z,.3,.14,.8);lit(s*(wide-.3),3.6,z,.16,.42,.2);v(gold,s*(wide-.26),3.34,z,.24,.08,.3)}
  }
  v(cream,0,3.6,far+.4,2*wide+1,7.4,.4);block(0,far+.4,2*wide,.4,7);v(cream,0,3.6,-far-2.7,2*wide+1,7.4,.4)
  v(0xf4ead4,0,7.35,mid,2*wide+1,.2,long);for(let z=-6;z<13;z+=3.2)v(0xe2d3b2,0,7.18,z,2*wide,.16,.4)
  for(const d of [-1,1])b(0x4b1a22,d*.62,1.2,far+.16,1.2,2.4,.08)
  // The stage: the deck, its skirt, steps, the proscenium and the curtains drawn aside.
  b(0x6b4527,0,stage.high/2,(stage.front+stage.back)/2,stage.w,stage.high,stage.front-stage.back);block(0,(stage.front+stage.back)/2,stage.w,stage.front-stage.back,stage.high)
  b(0xb98550,0,stage.high+.01,(stage.front+stage.back)/2,stage.w-.1,.03,stage.front-stage.back);b(gold,0,stage.high-.08,stage.front+.02,stage.w,.1,.05)
  for(let i=0;i<14;i++)lit(-6.5+i,stage.high+.08,stage.front-.08,.2,.1,.12)
  for(const s of [-1,1]){
    v(cream,s*8.1,3.6,stage.front-.2,2.4,7.4,.5);block(s*8.1,stage.front-.2,2.4,.5,7);v(gold,s*6.86,3.4,stage.front+.08,.16,5,.12)
    for(let i=0;i<7;i++)cyl(g,i%2?wine:0x931d2e,s*(6.6-i*.27),3.6,stage.front-.65-(i%2)*.12,.36,5.2,.36)
    b(gold,s*5.8,2.2,stage.front-.45,1.9,.12,.12)
    // Loudspeakers either side of the first row.
    for(const y of [.55,1.65]){b(0x17171c,s*7.7,y,-1.7,1,1.05,.9);cyl(g,0x3a3a46,s*7.7,y,-2.16,.72,.04,.72).rotation.x=Math.PI/2;cyl(g,0x8a7a55,s*7.7,y,-2.19,.24,.04,.24).rotation.x=Math.PI/2}
    block(s*7.7,-1.7,1,.9,2.2)
  }
  v(wine,0,6.35,stage.front-.5,14,1.5,.3);for(let i=0;i<12;i++)orb(shell,gold,-6.3+i*1.145,5.6,stage.front-.36,.3,.3,.12)
  for(let i=0;i<24;i++)lit(-6.85+i*.596,7,stage.front+.24,.13,.13,.08)
  v(gold,0,7,stage.front+.1,14.4,.24,.2)
  v(0x3b1c3f,0,3.8,stage.back-.35,14,6.6,.2)
  // The rows, each a step higher; nobody walks between them.
  for(let r=0;r<rows;r++){
    const z=first+r*deep,y=r*step
    if(r)b(0x7d5733,0,y/2,z+.05,2*wide-.3,y,deep)
    for(const s of [-1,1]){
      const n=r?11:8,x=s*(1.25+.32*(n-1)),l=n*.64+.1
      b(wine,x,y+.42,z+.02,l,.1,.46);b(0x8c1c2c,x,y+.76,z+.27,l,.6,.09);b(0x4a2f1c,x,y+.2,z+.05,l-.4,.36,.08)
    }
  }
  block(0,first+(rows-1)*deep/2+.1,2*wide-.2,rows*deep+.3,2.4)
  // The song book on its stand, where one starts a song.
  cyl(g,ink,book.x,.55,book.z,.06,1.1,.06);cyl(g,ink,book.x,.03,book.z,.5,.05,.5);const top=box(g,0x6b4527,book.x,1.14,book.z,.62,.05,.46);top.rotation.x=.45
  const leaf=box(g,white,book.x,1.18,book.z+.01,.54,.03,.38);leaf.rotation.x=.45
  batch(g);batch(shell);shell.traverse(o=>{o.castShadow=false})
  const glow=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffe9ae}),bulbs.length),at=new T.Matrix4()
  bulbs.forEach(([x,y,z,a,h,d],i)=>glow.setMatrixAt(i,at.makeScale(a,h,d).setPosition(x,y,z)));glow.userData.own=true;w.root.add(glow)
  sign(w.root,'LAULIK',book.x,1.62,book.z,.9,.24,'#7a1624','#ffe2a0')
  sign(w.root,show.toUpperCase(),0,6.35,stage.front-.33,8.6,.8,'#7a1624','#ffe2a0')
  // The chandelier swings when the hall is out of tune.
  const lamp=group(w.root,0,7.1,-4.6),bits=group(lamp);cyl(bits,gold,0,-.5,0,.05,1,.05)
  for(const [r,y,n] of [[1.1,-1.1,14],[.7,-.95,9]]){cyl(bits,gold,0,y,0,2*r,.07,2*r);for(let i=0;i<n;i++){const a=i/n*6.283;orb(bits,0xfff6d8,Math.cos(a)*r,y+.14,Math.sin(a)*r,.12,.2,.12);orb(bits,0xcfe8f2,Math.cos(a)*r,y-.14,Math.sin(a)*r,.07,.16,.07)}}
  batch(bits);bits.traverse(o=>{o.castShadow=false})
  const out={g,lamp,screen:screen(w.root),band:band(w.root),host:host(w.root),guest:null,crowd:audience(w.root),paper:null}
  out.mic=group(w.root,mic.x,stage.high,mic.z);cyl(out.mic,ink,0,.75,0,.04,1.5,.04);cyl(out.mic,ink,0,.03,0,.4,.05,.4);orb(out.mic,0x9aa3ad,0,1.53,0,.11,.15,.11)
  return out
}
function screen(root){
  const c=document.createElement('canvas');c.width=1024;c.height=384
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(8.6,3.225),new T.MeshBasicMaterial({map,fog:false}))
  m.userData.own=true;m.position.set(0,4.35,stage.back-.22);root.add(m)
  return {c,map,key:''}
}
export function paint(s,o){
  const key=JSON.stringify(o);if(s.key===key)return
  s.key=key;const x=s.c.getContext('2d'),W=1024,H=384
  x.fillStyle='#1c1030';x.fillRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle'
  x.fillStyle='#ffd86b';x.font='800 40px DM, Arial';x.fillText(o.top,W/2,46,W-60)
  x.fillStyle='#ffffff';x.font='900 74px DM, Arial';x.fillText(o.line,W/2,158,W-50)
  x.fillStyle='#b9a8d8';x.font='600 42px DM, Arial';x.fillText(o.next||'',W/2,238,W-60)
  if(o.voices!=null){
    x.fillStyle='#372255';x.beginPath();x.roundRect(60,300,W-120,46,23);x.fill()
    x.fillStyle=['#ff6b5e','#ffb03a','#9be650','#5cf5ff'][o.mood];x.beginPath();x.roundRect(60,300,Math.max(46,(W-120)*o.voices/200),46,23);x.fill()
    x.fillStyle='#1c1030';x.font='900 32px DM, Arial';x.textAlign='left';x.fillText(o.voices+' häält',82,325)
  }
  s.map.needsUpdate=true
}
// Three who play: the accordion, the tuba and the drums. Nobody in particular.
function band(root){
  const one=(x,z,a,look)=>{const g=group(root,x,stage.high,z,a),o=figure(g,2,look);return {g,j:o.userData.joints}}
  const accordion=one(-3.6,-12.2,Math.PI-.35,{model:1,skin:0,hair:4,hairColor:3,gear:0,fit:[8,1,4,3,1,5],bag:3,jewel:2}),tuba=one(3.9,-12.4,Math.PI+.35,{model:0,skin:0,hair:0,hairColor:6,gear:0,fit:[10,3,1,2,1,2],bag:3,jewel:0,mass:10}),drums=one(0,-13.9,Math.PI,{model:0,skin:2,hair:2,hairColor:1,gear:0,fit:[1,4,1,2,0,2],bag:3,jewel:0})
  const bag=group(accordion.g,0,1.12,-.34),folds=box(bag,0x2a1a1e,0,0,0,.4,.42,.22);for(const d of [-1,1])box(bag,0xb1263f,d*.24,0,0,.14,.48,.28);box(bag,white,-.32,0,-.02,.05,.42,.18)
  const horn=group(tuba.g,.12,1.15,-.36);for(const [c,x,y,s] of [[gold,0,-.1,.5],[0xc9973a,0,-.1,.34]])cyl(horn,c,x,y,0,s,.24,s).rotation.x=Math.PI/2
  cyl(horn,gold,.2,.34,0,.12,.8,.12);const bell=new T.Mesh(new T.CylinderGeometry(.36,.07,.5,14),horn.children[0].material);bell.userData.tileGeometry=true;bell.position.set(.2,.86,0);bell.castShadow=true;horn.add(bell);cyl(horn,0x8a6420,.2,1.112,0,.62,.02,.62)
  const kit=group(root,0,stage.high,-13.1),d=cyl(kit,0xb1263f,0,.42,0,.8,.45,.8);d.rotation.x=Math.PI/2;cyl(kit,0xfff1c9,0,.42,.235,.7,.02,.7).rotation.x=Math.PI/2
  cyl(kit,0xefe8da,-.6,.78,-.1,.42,.18,.42);cyl(kit,0xefe8da,.62,.7,-.1,.5,.42,.5);cyl(kit,gold,-.95,1.2,0,.55,.02,.55);cyl(kit,gold,1,1.25,0,.6,.02,.6);cyl(kit,0x9aa3ad,-.95,.6,0,.035,1.2,.035);cyl(kit,0x9aa3ad,1,.62,0,.035,1.25,.035);batch(kit)
  return {accordion,tuba,drums,bag,folds,horn}
}
// Litri-Leopold: a jacket all of sequins, a white bow tie and gold lapels.
function host(root){
  const g=group(root,2,stage.high,-10.4,Math.PI),o=figure(g,1,{model:0,skin:0,hair:3,hairColor:5,gear:0,fit:[10,3,1,2,1,2],bag:3,jewel:0,tall:5}),j=o.userData.joints
  const n=sequins,spark=new T.InstancedMesh(new T.OctahedronGeometry(.027),new T.MeshBasicMaterial({fog:false}),n);spark.userData.own=true;spark.frustumCulled=false
  const m=new T.Matrix4();for(let i=0;i<n;i++){const a=i*2.39996,k=(i+.5)/n,y=.97+.47*k,r=k>.86?1-(k-.86)*2:1;m.makeTranslation(Math.cos(a)*(.215+.065*k)*r,y,Math.sin(a)*(.175+.02*k)*r);spark.setMatrixAt(i,m)}
  j.body.add(spark)
  for(const d of [-1,1]){box(j.body,gold,d*.09,1.3,-.225,.07,.34,.03).rotation.z=d*.3;box(j.body,0xfff1c9,d*.05,1.475,-.21,.09,.07,.04)}
  box(j.body,ink,0,1.475,-.225,.03,.04,.03)
  const hand=group(j.forearms[0],0,-.4,-.02);cyl(hand,ink,0,-.02,0,.04,.2,.04).rotation.x=Math.PI/2;orb(hand,gold,0,-.02,-.13,.09,.09,.1)
  return {g,j,o,spark}
}
export function guest(root,n){
  const g=group(root,mic.x,stage.high,mic.z-.55,Math.PI);return {g,n,j:figure(g,1,guests[n].look).userData.joints}
}
// ---- The audience. rank says who joins first as the hall fills.
function audience(root){
  const front=[],back=[];let i=0
  for(let r=0;r<rows;r++)for(const side of [-1,1])for(let k=0;k<(r?11:8);k++,i++){
    const q={...seat(r,k,side),rank:dice(i),phase:dice(i+500),row:r,k:side*k,a:0,up:0}
    if(!r){const g=group(root,q.x,q.y,q.z,0),o=figure(g,i%4,wardrobe(300+i*7));front.push({...q,g,j:o.userData.joints})}
    else back.push({...q,palette:[hairs[i*5%7],skins[i*3%5],tops[i*7%11],lows[i*3%5]]})
  }
  const mesh={};for(const k in shapes){mesh[k]=standIns(back.length,shapes[k]);mesh[k].mesh.castShadow=false;mesh[k].mesh.userData.own=true;mesh[k].mesh.name='hall '+k;root.add(mesh[k].mesh)}
  const matrix=new T.Matrix4(),pose=new T.Object3D(),actor={userData:{palette:null},matrix,updateMatrix(){}}
  return {front,back,mesh,pose,actor}
}
const ease=(v,to,f)=>v+(to-v)*f
// beat: the song's beat now, or null in silence; share: how many sing (0..1); mood 0-3; clap: a leader has the stage or the
// song is over and they applaud.
export function moveCrowd(c,{t,dt,beat,share,mood,clap,applause,humming}){
  const f=Math.min(1,dt*4),b=beat??t*1.6
  for(const k in c.mesh)c.mesh[k].clear()
  const bad=mood===0&&beat!=null,wave=bad?((beat/10)%1)*36-8:-99,fall=Math.floor((beat||0)/10)%3
  const about=(q,o)=>{
    q.up=ease(q.up,q.rank<share||applause&&q.rank<.8?1:0,f)
    // Together: one slow sway along the row. Apart: everybody has a beat of their own.
    const own=mood===0?q.phase*6.3:mood===1?q.phase*1.6:0,sway=beat!=null&&(q.up>.5||bad)?Math.sin(b*Math.PI/2+own+q.row*(mood>1?.12:.9)):0
    let roll=sway*(mood===3?.13:mood===2?.1:mood?.07:.15)
    // Out of tune a row tips over like dominoes and gets up again.
    q.tip=0;if(bad&&q.row%3===fall){const d=wave-(q.k+11);if(d>0&&d<11)q.tip=Math.sin(d/11*Math.PI)**.6;roll-=1.15*q.tip}
    o.x=q.x+sway*.05;o.y=q.y+(q.up>.5&&beat!=null&&mood>1?.035*Math.abs(Math.sin(b*Math.PI)):0);o.roll=roll
    o.ears=bad&&q.phase<.6
    o.clap=q.up>.5&&(applause||clap&&!humming)?(applause?Math.sin(t*(15+q.phase*7)+q.phase*9):Math.cos(b*Math.PI))>0?'shut':'open':null
  }
  const o={}
  for(const q of c.back){
    about(q,o);const p=c.pose;p.position.set(o.x,o.y,q.z);p.rotation.set(0,q.a,o.roll)
    if(q.up<=.5)p.position.y+=q.up*.3;else p.position.y-=(1-q.up)*.4
    p.updateMatrix();c.actor.matrix.copy(p.matrix);c.actor.userData.palette=q.palette
    c.mesh[q.up<=.5?o.ears?'ears':'sit':o.clap||'link'].add(c.actor)
  }
  for(const q of c.front){
    about(q,o);const {legs,shins,arms,forearms}=q.j,s=1-Math.max(0,Math.min(1,q.up*2-.6))
    q.g.position.set(o.x,q.y-.4*s,q.z);q.g.rotation.z=o.roll
    legs.forEach((l,i)=>{l.rotation.x=1.5*s;shins[i].rotation.x=-1.5*s})
    arms.forEach((a,i)=>{const d=i?1:-1
      if(s>.5&&o.ears){a.rotation.x=.9;a.rotation.z=d*.75;forearms[i].rotation.x=2.35}
      else if(s>.5){a.rotation.x=.55;a.rotation.z=0;forearms[i].rotation.x=.9}
      else if(o.clap){a.rotation.x=1;a.rotation.z=-d*(o.clap==='shut'?.34:-.05);forearms[i].rotation.x=.75}
      else if(beat==null){a.rotation.x=.05;a.rotation.z=d*.05;forearms[i].rotation.x=.2}
      else{a.rotation.x=0;a.rotation.z=d*1.35;forearms[i].rotation.x=.1}})
  }
}
export const drawn=c=>Object.values(c.mesh).filter(m=>m.mesh.visible).length
const tint=new T.Color()
export function moveStage(h,{t,dt,beat,mood,talking,leader,over,at}){
  const {host:q,band:a}=h,b=beat??0,on=beat!=null
  for(let i=0;i<sequins;i++)q.spark.setColorAt(i,tint.setHSL(i%5?.9+.03*Math.sin(i):.13,.85,.36+.5*Math.max(0,Math.sin(t*3+i*1.7))**8))
  q.spark.instanceColor.needsUpdate=true
  const {arms,forearms,legs,body}=q.j
  faceToward(q.g,at?at.x:0,at?at.z:4);q.g.position.y=stage.high+(on?.04*Math.abs(Math.sin(b*Math.PI)):0)
  arms[0].rotation.x=talking||on?1.15:.2;forearms[0].rotation.x=talking||on?1.35:.4;arms[0].rotation.z=.1
  // The free hand conducts, waves while he talks, and covers an ear when it all falls apart.
  arms[1].rotation.x=mood===0&&on?1.9:on?1.6+.5*Math.sin(b*Math.PI):talking?.7+.5*Math.sin(t*3.1):.1;arms[1].rotation.z=mood===0&&on?-.35:on?.35+.35*Math.cos(b*Math.PI):.3;forearms[1].rotation.x=mood===0&&on?2.2:.5
  sway(body,on?.05*Math.sin(b*Math.PI/2):0);legs.forEach((l,i)=>l.rotation.x=on?.12*Math.sin(b*Math.PI+i*Math.PI):0)
  // The band. Out of tune the tuba looks for the noise in his horn.
  const pull=on?.5+.5*Math.sin(b*Math.PI/2):.15;a.folds.scale.x=.4*(.7+pull*.8);a.bag.rotation.y=on?.14*Math.sin(b*Math.PI/2):0
  for(const [k,z] of [[a.accordion,.5],[a.tuba,.2]]){k.j.arms.forEach((m,i)=>{m.rotation.x=.75;m.rotation.z=(i?1:-1)*(.12+(k===a.accordion?.25*pull:0));k.j.forearms[i].rotation.x=1.25});sway(k.j.body,on?.05*Math.sin(b*Math.PI/2+z):0)}
  a.horn.rotation.z=on&&mood===0?.6*Math.sin(t*2.2):0;a.tuba.j.body.rotation.x=on&&mood===0?-.18:0
  a.drums.j.arms.forEach((m,i)=>{m.rotation.x=on?.8+.35*Math.max(0,Math.cos(b*Math.PI+i*Math.PI)):.6;a.drums.j.forearms[i].rotation.x=.8})
  if(h.guest){
    const j=h.guest.j,s=on&&leader;j.arms[0].rotation.x=1.35;j.forearms[0].rotation.x=1.5;j.arms[1].rotation.x=s?.9+.5*Math.sin(b*Math.PI/2):.1;j.arms[1].rotation.z=s?.5:.1
    sway(j.body,on?.07*Math.sin(b*Math.PI/2):0)
  }
  const swing=on&&mood===0?.22:on&&mood===3?.03:0;h.swing=ease(h.swing||0,swing,Math.min(1,dt));h.lamp.rotation.z=h.swing*Math.sin(t*2.1);h.lamp.rotation.x=h.swing*.6*Math.cos(t*1.7)
  if(h.paper){
    for(const p of h.paper.bits){p.position.y-=p.userData.v*dt;p.rotation.x+=dt*5;p.rotation.y+=dt*3}
    if(t>h.paper.until){dispose(h.paper.g);h.paper=null}
  }
}
export function confetti(h,root,t,colours=[gold,0xff4fa0,0x5cf5ff,0xb6ff4a]){
  if(h.paper)dispose(h.paper.g)
  const g=group(root),bits=[];for(let n=0;n<70;n++){const p=box(g,colours[n%colours.length],dice(n)*14-7,5+dice(n+90)*2.5,-8.5+dice(n+40)*7,.09,.01,.06);p.userData.v=.8+dice(n+7)*.8;bits.push(p)}
  h.paper={g,bits,until:t+7}
}
