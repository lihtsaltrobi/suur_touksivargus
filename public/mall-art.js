// B1409: draws a shopping centre of mall-rules.js, one floor at a time. A floor is its slab, ceiling and glass (a mesh each)
// with all its walls, frames, lamps and signs, and the goods of ten or so shop fronts at a time (a mesh of furniture-model.js
// each), so what is behind the camera is not drawn. The walls and the insides of the shops carry their own light in
// their colours, as in a lit hall without a sun. All materials are plain ones shared by every floor; no shader of its own.
import {T,group,box,cyl,spire,sign,batch} from './art.js'
import {paint} from './rita-art.js'
import {paint as tinted,place,glossy as polished} from './furniture-model.js'
import {counter,tone} from './furniture-set.js'
import {shopRoom} from './shop-room-art.js'
import {types,front} from './shop-room-rules.js'
import {half,high} from './mall-lift-rules.js'
import {callPlate} from './lift-art.js'
import {DEPTH,TALL,RAIL,yOf,along,rise,rails,open,directory} from './mall-rules.js'
import {clearGlass,ORDER} from './clear-glass.js' // B1245

const glowing=new T.MeshBasicMaterial({vertexColors:true}),steel=0x3a4046,brushed=0x8b949a,pale=0xeceae5
// B1248: the painted steel of frames, and bare brushed steel.
const bar=(g,...at)=>polished(box(g,steel,...at),'enamel'),metal=(g,...at)=>polished(box(g,brushed,...at),'steel')
const looks={}
// Large light tiles with a darker one here and there, 2.4 m to the repeat; polished stone, so the lamps and the shop
// fronts show in it softly (B1248, room-mirror.js).
const slab=()=>looks.slab??=new T.MeshStandardMaterial({roughness:.12,metalness:.12,map:paint(256,256,(c,w)=>{
  c.fillStyle='#c4beb4';c.fillRect(0,0,w,w)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.fillStyle=(i*3+j*5)%7===0?'#c9c0b2':(i+j)%2?'#ddd8cf':'#d5cfc5';c.fillRect(i*64+1,j*64+1,62,62)}
})})
// What the plain kinds of mall-rules.js look like: the wall inside, the trim, the goods' colours.
const more={
  kuld:{tone:[0x2a2430,0x4a3f46,0xb8913a],stock:[0xe9c65a,0xf4f1ea,0xb8c4cc]},optika:{tone:[0xf3f6f7,0xb9c4c9,0x1f6f8f],stock:[0x1c1f26,0x7a3f2a,0x2b74d8,0xc9a14a]},
  mängud:{tone:[0xfff3d0,0xe2b14a,0xd8432f],stock:[0xe23b3b,0x2b74d8,0xffd23f,0x2fae66,0xf08a24]},kohv:{tone:[0xf0e2cc,0x8a6040,0x5b3320],stock:[0xc98b45,0xe2b66f,0x8a4b25]},
  maius:{tone:[0xfdeaf1,0xe7b9cb,0xc2316b],stock:[0xe23b3b,0xffd23f,0x6fbf3a,0xf08a24,0xb04ac9]},juuksur:{tone:[0xeef0f0,0xb3b8ba,0x2b3136],stock:[0xffffff,0xd94f86,0x5fc9a8]},
  kingsepp:{tone:[0xf0e6d6,0xa8845c,0x7a2f22],stock:[0x2a1d14,0x8a5a3b,0xc9a14a]},kott:{tone:[0xf2ece4,0xb59b7a,0x4a3428],stock:[0x5b3320,0x8a2b1a,0x23395d,0xc9a14a]},
  eat:{tone:[0x3b3f3c,0x5a5148,0xd97a2b],stock:[0xc98b45,0xe2b66f,0x8a4b25]},
}
const look=kind=>more[kind]||types[kind]
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const dark=c=>((c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)<150

// Faces in colours of their own, turned to look along n.
function faces(){
  const pos=[],way=[],col=[],idx=[],c=new T.Color()
  return {
    quad(a,b,d,e,n,colour,colour2=colour){
      const i=pos.length/3,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
      const dot=(uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]
      pos.push(...a,...b,...d,...e);for(let k=0;k<4;k++){way.push(...n);c.setHex(k<2?colour:colour2);col.push(c.r,c.g,c.b)}
      idx.push(...dot>0?[i,i+1,i+2,i,i+2,i+3]:[i,i+2,i+1,i,i+3,i+2])
    },
    mesh(material,name){
      if(!idx.length)return null
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(way,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
      const m=new T.Mesh(g,material);m.userData.tileGeometry=true;m.name=name;return m
    }
  }
}
// Loose quads without colours (the glass).
function panes(){
  const pos=[],idx=[]
  return {
    quad(...p){const i=pos.length/3;for(const q of p)pos.push(...q);idx.push(i,i+1,i+2,i,i+2,i+3)},
    mesh(){if(!idx.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,clearGlass(true));m.userData.tileGeometry=true;m.renderOrder=ORDER;m.name='klaas';return m}
  }
}
const seq=text=>{let s=[...text].reduce((h,c)=>(h*31+c.charCodeAt(0))%2147483646,7)+1;return ()=>(s=s*16807%2147483647)/2147483647}

// What stands behind the glass of a shallow unit, modelled pieces in front and plain boxes on the shelves behind them (a
// floor holds some ninety shops): g its group (x along the front, -z into the shop), W the width that is
// free at the back, off the middle of it.
function goods(g,kind,W,off,wide,k,r){
  const pick=()=>k.stock[Math.floor(r()*k.stock.length)],trim=k.tone[2],half=wide/2-.5
  const row=(from,to,step,fn)=>{for(let u=from,i=0;u<=to;u+=step,i++)fn(u,i)}
  const shelf=(levels,fn)=>{ // boards along the back wall with things on them
    for(const y of levels){box(g,0xe9e4d8,off,y,-DEPTH+.24,W-.3,.04,.42);row(off-W/2+.35,off+W/2-.3,.36+r()*.12,u=>fn(u,y+.02,-DEPTH+.24))}
  }
  const table=(u,w=1.5)=>place(g,'showtable',{x:u,z:-1.15,scale:[w/1.64,1,.8],colours:{frame:trim,top:0xeae3d6,wood:tone(trim,1.3)}})
  if(kind==='riided'||kind==='sport'){
    row(-half+.6,half-.6,2.5,(u,i)=>{
      if(i%2===1&&kind==='riided'){table(u);for(const d of [-.4,.35])place(g,'folded',{x:u+d,y:.82,z:-1.05,scale:1.15,colours:{cloth:pick(),cloth2:pick()}});return}
      place(g,'rack',{x:u,z:-1.3,scale:[.9,1,1]});for(let d=-.6,q=0;d<=.62;d+=.15,q++)if(q===0)place(g,'garment',{x:u+d,y:1.7,z:-1.3,a:(r()-.5)*.2,scale:[1,.85+r()*.3,.9],colours:{cloth:pick(),trim:pick()}});else{const h=.75+r()*.35;box(g,pick(),u+d,1.62-h/2,-1.3,.07,h,.42).rotation.y=(r()-.5)*.2}
    })
    // Folded piles in a wall of pigeon holes: plain boxes.
    for(const y of [.5,1,1.5,2])row(off-W/2+.4,off+W/2-.3,.52,u=>box(g,pick(),u,y,-DEPTH+.2,.4,.22+r()*.14,.3))
    if(kind==='sport')row(-half+.3,half-.3,.6,u=>place(g,'shoes',{x:u,y:.02,z:-.45,a:.4,colours:{cloth:pick()}}))
  }else if(kind==='kingad'||kind==='kott'){
    shelf([.55,1.05,1.55,2.05],(u,y,z)=>kind==='kott'?box(g,pick(),u,y+.15,z,.24,.28,.16):(c=>{for(const d of [-.06,.06])box(g,c,u+d,y+.05,z,.09,.1,.26)})(pick()))
    row(-half+.7,half-.6,2.3,u=>{place(g,'step',{x:u,z:-1.1,scale:[.85,.8,.9],colours:{wood:tone(trim,1.35),frame:trim}});for(const d of [-.35,.35])kind==='kott'?box(g,pick(),u+d,.9,-1.2,.34,.3,.18):place(g,'shoes',{x:u+d,y:.76,z:-1.2,colours:{cloth:pick()}})})
  }else if(kind==='elektroonika'){
    row(off-W/2+.8,off+W/2-.6,1.3,u=>{place(g,'wallscreen',{x:u,y:1.85,z:-DEPTH+.12,colours:{screen:[0x2b74d8,0x3ddc97,0xe9452f,0xf2c230][Math.floor(r()*4)]}});box(g,pick(),u,.5,-DEPTH+.35,1,.9,.5)})
    row(-half+.8,half-.7,2.6,u=>{table(u);place(g,'laptop',{x:u-.4,y:.82,z:-1.1});place(g,'gadget',{x:u+.1,y:.82,z:-1.1,scale:1.4});place(g,'gadget',{x:u+.5,y:.82,z:-1.1,scale:1.4})})
  }else if(kind==='kuld'||kind==='optika'){
    row(-half+1.2,half-1,2.6,u=>{place(g,'vitrine',{x:u,z:-1.1,a:Math.PI/2,scale:[.75,1,.9],colours:{plinth:0x1d1a20,body:trim,panel:tone(trim,1.18)}});for(const d of [-.7,-.35,0,.35,.7])box(g,pick(),u+d,.83,-1.05,.1,.06,.1)})
    shelf([.9,1.3,1.7,2.1],(u,y,z)=>box(g,pick(),u,y+.06,z,kind==='optika'?.17:.12,.05+r()*.08,.1))
  }else if(kind==='raamat'){
    shelf([.4,.85,1.3,1.75,2.2],(u,y,z)=>place(g,'books',{x:u,y,z,scale:[1.3,1,1],colours:{paper:pick(),band:pick(),paper2:pick()}}))
    row(-half+.8,half-.7,2.2,u=>{table(u);for(const d of [-.45,0,.45])place(g,'pile',{x:u+d,y:.82,z:-1.1,a:r()-.5,colours:{paper:pick(),band:pick(),paper2:pick()}})})
  }else if(kind==='lilled'){
    row(-half+.3,half-.2,.5,u=>{for(const z of [-.7,-1.3])place(g,'bucket',{x:u,y:z<-1?.25:.02,z,a:r()*6,colours:{flower:pick(),flower2:pick()}})})
    shelf([.9,1.6],(u,y,z)=>r()<.6&&place(g,'potted',{x:u,y,z,a:r()*6,colours:{pot:pick()}}))
  }else if(kind==='juuksur'){
    row(-half+1,half-.8,2.4,u=>{place(g,'salonchair',{x:u,z:-1.6,a:Math.PI,colours:{}});place(g,'mirror',{x:u,z:-DEPTH+.12,scale:[.9,.95,1],colours:{frame:trim}})})
  }else if(kind==='sisustus'){
    row(-half+1.1,half-1,2.6,(u,i)=>{place(g,'armchair',{x:u,z:-1.4,colours:{}});place(g,'lamp',{x:u+1.15,z:-1.7})})
    shelf([1.2,1.75],(u,y,z)=>place(g,r()<.4?'potted':'folded',{x:u,y,z,colours:{}}))
  }else{
    // Small shops: shelves of bottles, tins and packets, a counter with a till before them.
    const bottles=kind==='alko'||kind==='ilu'||kind==='apteek'
    shelf([.5,.95,1.4,1.85,2.3],(u,y,z)=>bottles&&r()<.6?box(g,pick(),u,y+.14,z,.08,.28,.08):place(g,'pack',{x:u,y,z,scale:[.9+r()*.4,.7+r()*.5,1],colours:{paper:pick(),band:pick()}}))
    const w=Math.min(2.4,wide-2);if(w>1.1)counter(g,-half+w/2+.2,-1.3,w,.6,1,{body:trim,top:0xeae3d6,trim:tone(trim,1.5),till:.2})
    if(wide>4.6)box(g,trim,half-.7,.55,-1,.9,1.1,.6),row(half-1.05,half-.3,.2,u=>place(g,'pack',{x:u,y:1.1,z:-.95,colours:{paper:pick(),band:pick()}}))
  }
}
// One unit with its shell; s: the sheets of its stretch {tint, glow, glass}, at(x, y, z) from the unit's metres to the room's.
function unit(g,u,s,y,stock){
  const W=u.w,h=W/2,nx=u.nx,nz=u.nz,at=(x,v,z)=>[u.x+x*nz+z*nx,y+v,u.z-x*nx+z*nz],N=(x,v,z)=>[x*nz+z*nx,v,-x*nx+z*nz]
  const out=N(0,0,1),o=group(g,u.x,y,u.z,u.a),bright=.9+.1*Math.abs(nz)
  const lit=(c,k=1)=>tone(c,k*bright)
  const wall=(x0,x1,y0,y1,c,z=0)=>s.glow.quad(at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z),out,lit(c,.9),lit(c))
  const shine=(x0,x1,y0,y1,z,c,c2=c)=>s.glow.quad(at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z),out,c,c2)
  const pane=(x0,x1,y0,y1,z)=>s.glass.quad(at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z))
  if(u.kind==='wall'){wall(-h,h,0,TALL,pale);wall(-h,h,0,.14,0x8f8a80,.02);if(W>5)shine(-1.1,1.1,1,2.6,.03,0x9ec6d8,0xe9f3f4);return}
  if(u.kind==='wc'||u.kind==='park'||u.kind==='bus'){
    const [text,c]={wc:['WC · KÄIMLA',0x12565a],park:['PARKIMISMAJA',0x1f4f9c],bus:['BUSSITERMINAL',0x2f6f3a]}[u.kind]
    wall(-h,h,0,TALL,pale);wall(-h,h,0,.14,0x8f8a80,.02)
    for(const d of [-1,1]){box(o,0x9aa0a4,d*.62,1.1,.03,1.12,2.2,.06);bar(o,d*.18,1.05,.09,.05,.3,.05)}
    sign(o,text,0,2.75,.05,Math.min(W-.5,3.6),.5,hex(c),'#ffffff');return
  }
  if(u.kind==='glass'||u.kind==='door'){
    // Daylight behind tall panes; a door is a pair of glass leaves under its sign.
    shine(-h,h,.1,TALL-.5,-.25,0xcfe0e6,0x9fc4dc);wall(-h,h,TALL-.5,TALL,pale);wall(-h,h,0,.12,steel)
    const n=Math.max(1,Math.round(W/1.6));for(let i=0;i<=n;i++)bar(o,-h+W*i/n,(TALL-.5)/2,-.05,.09,TALL-.5,.12)
    bar(o,0,2.62,-.04,W,.1,.12);pane(-h,h,.12,TALL-.5,-.08)
    if(u.kind==='door'){for(const d of [-1,1]){box(o,0xd8dde0,d*.16,1.1,.06,.05,.5,.05);bar(o,d*.8,.1,.02,1.5,.16,.08)}
      sign(o,'VÄLJAPÄÄS · '+u.label.toUpperCase(),0,3.25,.06,Math.min(W-.4,5.4),.56,'#12565a','#ffffff')
      box(o,0x4a4c4e,0,.012,1.1,W-1,.02,1.8)}
    return
  }
  const k=look(u.shop||u.kind),[inside,floor,trim]=k.tone,r=seq(u.key+u.name)
  if(u.kind==='room'){
    // The front of a shop one walks into: its opening framed and lit, posters on both sides, the name over it.
    for(const d of [-1,1]){const a=d*.8,b=d*h;wall(Math.min(a,b),Math.max(a,b),0,TALL,trim);const m=(Math.abs(h)+.8)/2;if(h>2.4)shine(d*m-Math.min(1.6,h/2-.7),d*m+Math.min(1.6,h/2-.7),.7,2.5,.02,k.stock[d>0?0:1%k.stock.length],0xfff3dc)}
    wall(-.8,.8,2.5,TALL,trim)
    for(const d of [-1,1])box(o,0xf4f1ea,d*.88,1.27,.02,.16,2.54,.12);box(o,0xf4f1ea,0,2.58,.02,1.92,.14,.12)
    sign(o,u.name.toUpperCase(),0,3.55,.05,Math.min(W-.8,8.4),.95,hex(tone(trim,.55)),'#ffffff')
    if(h>3.4)for(const d of [-1,1])sign(o,d<0?'UUS HOOAEG':'KÕIK −20%',d*(h+.8)/2,1.6,.05,Math.min(3,h-1.6),.5,'#ffffff',hex(tone(trim,.7)))
    sign(o,'ASTU SISSE',0,2.82,.05,1.7,.26,'#ffd23f','#1d2a36');return
  }
  const f0=u.t0,f1=u.t1,back=W-f0-f1,off=(f0-f1)/2,D=DEPTH,roof=3.25,eat=u.kind==='eat'
  const bl=[-h+f0,-D],br=[h-f1,-D]
  if(back>.05){
    s.glow.quad(at(-h,.015,0),at(h,.015,0),at(br[0],.015,-D),at(bl[0],.015,-D),[0,1,0],lit(floor),lit(floor,.8))
    s.glow.quad(at(bl[0],0,-D),at(br[0],0,-D),at(br[0],roof,-D),at(bl[0],roof,-D),out,lit(inside,.78),lit(inside,.97))
    s.glow.quad(at(-h,roof,0),at(h,roof,0),at(br[0],roof,-D),at(bl[0],roof,-D),[0,-1,0],0xf2ede2,0xd6d0c4)
    for(const [x,b,d] of [[-h,bl,1],[h,br,-1]]){const e=Math.hypot(b[0]-x,D),n=N(d*D/e,0,d*(b[0]-x)/e);s.glow.quad(at(x,0,0),at(b[0],0,-D),at(b[0],roof,-D),at(x,roof,0),n,lit(inside,.72),lit(inside,.88))}
  }
  // The band over the front with the name, the plinth and the posts of the glass.
  wall(-h,h,roof-.25,TALL,eat?0x2b2f2d:tone(pale,.93));for(const d of [-1,1])bar(o,d*(h-.04),TALL/2,.02,.1,TALL,.1)
  const text=u.name.toUpperCase(),light=!dark(trim)
  sign(o,text,0,3.68,.05,Math.min(W-.4,.36*text.length+.5),.62,hex(trim),light?'#1d1a16':'#ffffff')
  const inner=group(stock,u.x,y,u.z,u.a)
  if(eat||u.kind==='kohv'){
    const w=W-1.3
    counter(inner,-.35,-.55,w,.7,1.08,{body:trim,top:0xeae3d6,trim:tone(trim,1.4),till:w/2-.5})
    if(!eat)place(inner,'coffee',{x:-w/2+.2,y:1.08,z:-.6});for(let u0=-w/2+(eat?.4:.95),i=0;u0<w/2-1.2;u0+=.8,i++){
      const c=k.stock[Math.floor(r()*3)]
      if(eat){box(inner,0xe9e4d8,u0,1.1,-.45,.6,.03,.34);for(const d of [-.15,.13])box(inner,c,u0+d,1.16,-.45,.2,.1,.22)}
      else if(i%2===0)place(inner,'bread',{x:u0,y:1.08,z:-.45,colours:{bun:c}})
    }
    for(const d of [-1,0,1])if(back>1.6+Math.abs(d)*1.5)shine(off+d*back*.3-back*.12,off+d*back*.3+back*.12,1.6,2.6,-D+.05,0x3a2a20,[0xe2b66f,0xf0c8a0,0xd97a2b][d+1])
    box(inner,0x8a8f92,off,.5,-D+.4,Math.max(.4,back-.6),1,.6);return
  }
  if(back>.9)goods(inner,u.kind,Math.max(.6,back-.2),off,W,k,r)
  const n=Math.max(2,Math.round(W/1.7)),i0=Math.floor(n/2),step=W/n
  for(let i=1;i<n;i++)bar(o,-h+i*step,1.5,0,.05,3,.07)
  box(o,trim,0,.09,.01,W,.18,.08);bar(o,0,2.98,.01,W,.07,.08);pane(-h,h,.18,2.95,0)
  // The door: two handles and an open sign.
  for(const d of [-1,1])box(o,0xd8dde0,-h+i0*step+d*.12,1.1,.06,.04,.42,.05)
}
// Seats, plants, tables and the boards with the floor's shops.
function thing(g,t,m,level,s){
  const o=group(g,t.x,yOf(m,level.n),t.z,t.a||0)
  if(t.t==='bench'){place(o,'bench',{scale:[t.w/1.22,1,1.05],colours:{seat:0x7a4a2b}})}
  else if(t.t==='plant'){cyl(o,0x4a4f52,0,.3,0,1.05,.6,1.05);place(o,'bigplant',{y:.42,scale:[1.9,1.25,1.9],colours:{}})}
  else if(t.t==='table'){place(o,'cafetable',{scale:[.75,1,.85],colours:{edge:0x8a6040,iron:steel}});for(const d of [-1,1])place(o,'shellchair',{x:d*.85,a:-d*Math.PI/2,colours:{seat:0xd97a2b,metal:steel}})}
  else if(t.t==='ship')ship(o,t,s,yOf(m,level.n))
  else if(t.t==='wheel')bigWheel(o)
  else if(t.t==='buoy'){
    // B2336: a navigation buoy from the fairway, red or green, on a grey stand.
    const c=t.red?0xc8322b:0x1f8a4c,top=t.red?2.72:2.62
    cyl(o,0x8f8a80,0,.06,0,1.1,.12,1.1);cyl(o,c,0,.5,0,.98,.76,.98);cyl(o,0xf4f1ea,0,.9,0,.9,.08,.9);cyl(o,c,0,1.55,0,.34,1.3,.34);cyl(o,0xf4f1ea,0,1.5,0,.37,.24,.37)
    for(const d of [-1,1]){box(o,c,d*.27,1.3,0,.05,.95,.05).rotation.z=d*.36;box(o,c,0,1.3,d*.27,.05,.95,.05).rotation.x=-d*.36}
    cyl(o,0x2a2f35,0,2.24,0,.3,.1,.3);cyl(o,0xffe9a8,0,2.38,0,.17,.2,.17);if(t.red)box(o,c,0,top,0,.34,.36,.34);else spire(o,c,0,top,0,.42,.44,.42)
  }
  else if(t.t==='board'){
    box(o,0x1d2a36,0,1.1,0,t.w,2.2,.16)
    const rows=directory(level,11)
    for(const d of [1,-1]){
      const f=group(o,0,0,0,d>0?0:Math.PI)
      sign(f,level.n+'. KORRUS',0,1.98,.09,1.1,.24,'#ffd23f','#1d2a36');sign(f,level.title,0,1.76,.09,1.16,.13,'#1d2a36','#ffffff')
      rows.forEach((n,i)=>sign(f,n,0,1.58-i*.125,.09,1.16,.108,i%2?'#1d2a36':'#26384a','#f4f1ea'))
      sign(f,'E · KÕIK KORRUSED',0,.17,.09,1,.11,'#1d2a36','#ffd23f')
    }
  }
}
// B2336: a model of T1's big wheel on a plinth, its rim across x: two hoops, spokes, a cabin at every joint and the legs.
function bigWheel(o){
  const N=14,R=1.2,y=2.35,white=0xf4f6f6,long=2*R*Math.sin(Math.PI/N)+.03
  box(o,0x3a4046,0,.05,0,1,.1,3.1);box(o,0xe4ddd0,0,.37,0,1.1,.54,3.2);box(o,0xff5a4d,0,.67,0,1.14,.06,3.24)
  for(const x of [-.14,.14]){
    for(let i=0;i<N;i++){const a=(i+.5)*2*Math.PI/N;box(o,white,x,y+Math.sin(a)*R*Math.cos(Math.PI/N),Math.cos(a)*R*Math.cos(Math.PI/N),.05,.05,long).rotation.x=Math.PI/2-a}
    for(let i=0;i<N/2;i++)box(o,brushed,x,y,0,.02,.02,2*R).rotation.x=i*2*Math.PI/N
    for(const d of [-1,1])box(o,white,x*2.1,(y+.7)/2,d*.36,.09,y-.66,.09).rotation.x=-d*.42
  }
  for(let i=0;i<N;i++){const a=i*2*Math.PI/N;box(o,[0xff5a4d,0xf4f6f6,0x2b74d8][i%3],0,y+Math.sin(a)*(R+.02)-.07,Math.cos(a)*(R+.02),.2,.17,.16)}
  cyl(o,brushed,0,y,0,.16,.74,.16).rotation.z=Math.PI/2
}
// B2336: a model of a ferry under glass on a plinth, its bow to -z: no line's colours, no name.
function ship(o,t,s,y){
  const {w,d,h}=t,deck=.95,white=0xf4f6f6,blue=0x1f5f86
  box(o,0x3a4046,0,.05,0,w-.1,.1,d-.1);box(o,0xe4ddd0,0,.47,0,w,.74,d);box(o,0x7a4a2b,0,.87,0,w+.06,.06,d+.06);box(o,0x2f7d9a,0,.915,0,w-.14,.03,d-.14)
  // The hull narrows to the bow in steps, its boot top red; decks with rows of windows, the bridge, two funnels, the boats.
  const long=d-.9;for(const [k,z,l] of [[1,.1,long*.72],[.82,-long*.31,.3],[.58,-long*.41,.24],[.3,-long*.48,.18]]){box(o,0xa8322b,0,deck+.03,z,.5*k,.06,l);box(o,blue,0,deck+.15,z,.54*k,.18,l);box(o,white,0,deck+.27,z,.56*k,.06,l)}
  for(let i=0;i<3;i++){const l=long*(.66-i*.07);box(o,white,0,deck+.36+i*.12,.14,.52-i*.03,.1,l);box(o,0x24343f,0,deck+.37+i*.12,.14,.53-i*.03,.035,l-.08)}
  box(o,white,0,deck+.7,-.5,.56,.1,.24);box(o,0x24343f,0,deck+.71,-.51,.57,.045,.235)
  for(const x of [-.12,.12]){box(o,blue,x,deck+.78,.62,.12,.26,.22);box(o,0x2a2f35,x,deck+.92,.62,.1,.03,.18)}
  for(const x of [-1,1])for(let i=0;i<4;i++)box(o,0xf08a24,x*.285,deck+.47,-.3+i*.34,.06,.06,.2)
  box(o,0xc9ced1,0,deck+.84,-.42,.02,.24,.02)
  const q=(x,v,z)=>[t.x+x*Math.cos(t.a||0)+z*Math.sin(t.a||0),y+v,t.z-x*Math.sin(t.a||0)+z*Math.cos(t.a||0)],a=w/2-.05,b=d/2-.05
  for(const [x0,z0,x1,z1] of [[-a,-b,a,-b],[a,-b,a,b],[a,b,-a,b],[-a,b,-a,-b]])s.glass.quad(q(x0,.9,z0),q(x1,.9,z1),q(x1,h,z1),q(x0,h,z0))
  s.glass.quad(q(-a,h,-b),q(a,h,-b),q(a,h,b),q(-a,h,b))
  for(const x of [-a,a])for(const z of [-b,b])bar(o,x,(h+.9)/2,z,.03,h-.9,.03)
}
// The fronts of a level in stretches: neighbours together, those by a void apart from the rest (they are seen from other floors).
export function stretches(m,level,most=9){
  const voids=m.levels.flatMap(l=>Math.abs(l.n-level.n)<2?l.voids||[]:[]),list=[]
  const far=u=>Math.min(1/0,...voids.map(v=>Math.hypot(Math.max(v[0]-u.x,0,u.x-v[2]),Math.max(v[1]-u.z,0,u.z-v[3]))))
  for(const u of level.units){
    const near=far(u)<13,last=list.at(-1)
    if(!last||last.near!==near||last.units.length>=most||Math.hypot(last.units[0].x-u.x,last.units[0].z-u.z)>34)list.push({near,units:[u]})
    else last.units.push(u)
  }
  return list
}
// Builds level into its own group of root, a stretch a step. Gives {n, g, base (slab, ceiling, glass, rails), parts [{g, near}]}.
export function* build(m,level,root){
  const g=group(root),y=yOf(m,level.n),base=group(g),out={n:level.n,g,base,parts:[],people:[]}
  g.name='korrus '+level.n
  const top=level===m.levels.at(-1),above=m.levels[m.levels.indexOf(level)+1]
  const V=r=>r.map(p=>new T.Vector2(p[0],p[1])),box4=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]],{lift}=m
  const well=[lift.x-lift.w/2,lift.z-lift.d/2,lift.x+lift.w/2,lift.z+lift.d/2]
  const sheet=(holes,h,up,material)=>{
    const o=V(level.ring),hs=holes.map(V),all=[...o,...hs.flat()],pos=[],uv=[],idx=[]
    for(const p of all){pos.push(p.x,h,p.y);uv.push(p.x/2.4,p.y/2.4)}
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(o,hs)){const s=(all[j].x-all[i].x)*(all[k].y-all[i].y)-(all[j].y-all[i].y)*(all[k].x-all[i].x);idx.push(...s>0===up?[i,k,j]:[i,j,k])}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(idx);q.computeVertexNormals()
    const mesh=new T.Mesh(q,material);mesh.userData.tileGeometry=true;mesh.receiveShadow=false;base.add(mesh);return mesh
  }
  const blocks=level.blocks||[],s={tint:faces(),glow:faces(),glass:panes()}
  sheet([...blocks,...(level.voids||[]).map(box4),...level===m.levels[0]?[]:[box4(well)]],y,true,slab()).name='põrand'
  // The ceiling: open where the next floor is; over the top floor's voids a lit skylight.
  const gone=above?above.voids||[]:[],ceil=faces()
  {
    const o=V(level.ring),hs=[...blocks,...gone.map(box4),...top?[]:[box4(well)]].map(V),all=[...o,...hs.flat()],h=y+TALL
    for(const f of T.ShapeUtils.triangulateShape(o,hs)){const [a,b,c]=f.map(i=>[all[i].x,h,all[i].y]);ceil.quad(a,b,c,c,[0,-1,0],0xf0eee9)}
  }
  base.add(ceil.mesh(glowDim(),'lagi'))
  const lamp=(x,z,w,d)=>s.glow.quad([x-w/2,y+TALL-.02,z-d/2],[x+w/2,y+TALL-.02,z-d/2],[x+w/2,y+TALL-.02,z+d/2],[x-w/2,y+TALL-.02,z+d/2],[0,-1,0],0xffffff)
  const over=(x,z,v)=>v.some(q=>x>q[0]-.9&&x<q[2]+.9&&z>q[1]-.9&&z<q[3]+.9)
  const [xa,xb]=span(level.ring,0),[za,zb]=span(level.ring,1)
  for(let x=Math.ceil((xa-2)/4)*4+2;x<xb;x+=4)for(let z=Math.ceil(za/4)*4;z<zb;z+=4)if(!over(x,z,gone)&&[[-1,0],[1,0],[0,-1],[0,1]].every(([a,b])=>open(level,x+a,z+b)||over(x+a,z+b,level.voids||[])))lamp(x,z,1.7,.32)
  if(level.sky)for(const v of level.voids)for(let x=v[0]+.9;x<v[2];x+=1.7)for(let z=v[1]+.9;z<v[3];z+=1.7)s.glow.quad([x-.75,y+TALL-.03,z-.75],[x+.75,y+TALL-.03,z-.75],[x+.75,y+TALL-.03,z+.75],[x-.75,y+TALL-.03,z+.75],[0,-1,0],0xcfe8f7)
  // The edges of the voids and their glass railings.
  for(const v of level.voids||[]){
    const [a,b,c,d]=v,lo=y-m.h+TALL
    for(const [p,q,n] of [[[a,b],[c,b],[0,0,1]],[[c,b],[c,d],[-1,0,0]],[[c,d],[a,d],[0,0,-1]],[[a,d],[a,b],[1,0,0]]])s.glow.quad([p[0],lo,p[1]],[q[0],lo,q[1]],[q[0],y,q[1]],[p[0],y,p[1]],n,0xe4e0d8)
    for(const [x0,z0,x1,z1] of rails(m,level,v)){
      s.glass.quad([x0,y+.08,z0],[x1,y+.08,z1],[x1,y+1.05,z1],[x0,y+1.05,z0])
      const l=Math.hypot(x1-x0,z1-z0),w=x1>x0?l:.07,e=x1>x0?.07:l
      metal(base,(x0+x1)/2,y+1.08,(z0+z1)/2,w,.06,e);bar(base,(x0+x1)/2,y+.05,(z0+z1)/2,w,.1,e)
    }
  }
  // The lift: a glass shaft with its frame, the floor's number over the door.
  {
    const [x0,z0,x1,z1]=well
    for(const [a,b,c,d] of [[x0,z0,x1,z0],[x0,z1,x1,z1],[x0,z0,x0,z1]])s.glass.quad([a,y,b],[c,y,d],[c,y+TALL,d],[a,y+TALL,b])
    for(const a of [x0,x1])for(const b of [z0,z1])bar(base,a,y+TALL/2,b,.12,TALL,.12)
    metal(base,x1,y+2.5,lift.z,.14,.5,lift.d)
    // B1969: panes beside the opening, its frame, the plate of the call button.
    for(const d of [-1,1]){
      s.glass.quad([x1,y,lift.z+d*half],[x1,y,lift.z+d*lift.d/2],[x1,y+high,lift.z+d*lift.d/2],[x1,y+high,lift.z+d*half])
      metal(base,x1,y+high/2,lift.z+d*(half+.03),.16,high,.06)
    }
    metal(base,x1-.06,y+.01,lift.z,.3,.02,2*half);callPlate(base,x1+.08,y+1.2,lift.z+.98)
    const t=sign(base,'LIFT · '+level.n,x1+.09,y+2.5,lift.z-.3,1.5,.36,'#12565a','#ffffff');t.rotation.y=Math.PI/2
  }
  for(const t of level.things||[])thing(base,t,m,level,s)
  for(const k of m.links)if(k.from===level.n)linkArt(base,k,m,s)
  // Which way the stairs go, hung before their feet, over the camera of whoever rides up.
  for(const k of m.links){
    const up=k.from===level.n&&k.way>=0,down=k.to===level.n&&k.way<=0
    if(!up&&!down)continue
    const {l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l,e=up?k.foot:k.top,d=up?1:-1
    sign(base,(up?'↑ ':'↓ ')+(up?k.to:k.from)+'. KORRUS',e[0]-dx*d*1.1,y+3.95,e[1]-dz*d*1.1,1.5,.34,'#1d2a36','#ffd23f').rotation.y=Math.atan2(-dx*d,-dz*d)
  }
  const list=[]
  for(const part of stretches(m,level)){
    const o=group(g);list.push({g:o,near:part.near,units:part.units})
    for(const u of part.units){if(u.kind==='door')u.label=m.doors.find(d=>d.id===u.id).label;unit(base,u,s,y,o)}
  }
  finish(base,s)
  yield out
  for(const part of list){
    finish(part.g)
    if(part.g.children.length){out.parts.push(part);yield out}else part.g.removeFromParent()
  }
  for(const u of level.rooms){
    const o=group(g,u.f.x,y,u.f.z,u.f.a)
    shopRoom({root:o,wall(x,z,w,d,h,c){if(c!==null)box(o,c,x,h/2,z,w,h,d)}},{id:seq(u.key+u.name)()*1e9|0,shop:u.shop,name:u.name},{open:true,h:TALL-.2,size:u.size})
    still(o);out.parts.push({g:o,near:false,room:u})
    yield out
  }
  return out
}
// The ceiling's own soft light: plain, so it does not go grey for want of light from below.
const glowDim=()=>looks.ceiling??=new T.MeshBasicMaterial({vertexColors:true,color:0xb9b6b0})
const span=(ring,k)=>[Math.min(...ring.map(q=>q[k])),Math.max(...ring.map(q=>q[k]))]
const still=g=>g.traverse(o=>{if(o.isMesh)o.castShadow=false;o.updateMatrix();o.matrixAutoUpdate=false})
function finish(g,s){
  batch(g)
  if(s)for(const mesh of [s.tint.mesh(tinted,'pinnad'),s.glow.mesh(glowing,'valgus'),s.glass.mesh()])if(mesh)g.add(mesh)
  // The groups the parts stood in are empty now.
  const all=[];g.traverse(o=>{if(o.isGroup&&o!==g&&!o.children.length)all.push(o)});for(const o of all)o.removeFromParent()
  still(g)
}
// A stair of steps, or the sides of an escalator: panels along the slope, glass above and the black handrail.
function linkArt(g,k,m,s){
  const y0=yOf(m,k.from),{l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l,a=Math.atan2(dx,dz)
  const P=(f,t,y)=>[k.foot[0]+dx*f*l-dz*t,y,k.foot[1]+dz*f*l+dx*t],cuts=[0,.054,.946,1],stairs=k.kind==='stairs'
  if(stairs){
    const n=28
    for(let i=0;i<n;i++){const f=(i+.5)/n,q=P(f,0,0);const h=y0+Math.round(rise(m,f)/m.h*n)/n*m.h;box(g,i%2?0xbab4a8:0xc6c0b4,q[0],h-.09,q[2],k.w,.2,l/n+.04).rotation.y=a}
  }
  for(let i=1;i<cuts.length;i++){
    const f=cuts[i-1],e=cuts[i],h0=y0+rise(m,f),h1=y0+rise(m,e)
    for(const d of [-1,1]){
      const t=d*(k.w/2+.05),o=d*(k.w/2+.14),out=[-dz*d,0,dx*d]
      s.glow.quad(P(f,o,h0-.58),P(e,o,h1-.58),P(e,o,h1+.12),P(f,o,h0+.12),out,stairs?0xd8d3c8:0xa9afb3)
      s.glow.quad(P(f,t-d*.02,h0-.1),P(e,t-d*.02,h1-.1),P(e,t-d*.02,h1+.12),P(f,t-d*.02,h0+.12),out.map(v=>-v),stairs?0xc8c2b6:0x8f969b)
      const slope=(o,q)=>{o.position.set(...q);o.rotation.set(-Math.atan2(h1-h0,(e-f)*l),a,0,'YXZ')},long=Math.hypot((e-f)*l,h1-h0)
      if(stairs)s.glow.quad(P(f,t-d*.02,h0+.12),P(e,t-d*.02,h1+.12),P(e,o,h1+.12),P(f,o,h0+.12),[0,1,0],0xc9ced1)
      else slope(polished(box(g,0xc9ced1,0,0,0,.11,.02,long+.01),'steel'),P((f+e)/2,(t-d*.02+o)/2,(h0+h1)/2+.11))
      s.glass.quad(P(f,t+d*.03,h0+.12),P(e,t+d*.03,h1+.12),P(e,t+d*.03,h1+.92),P(f,t+d*.03,h0+.92))
      slope(polished(box(g,0x1c1f22,0,0,0,.09,.07,long+.05),'plastic'),P((f+e)/2,t+d*.03,(h0+h1)/2+.95))
    }
    s.glow.quad(P(f,-k.w/2-.14,h0-.58),P(e,-k.w/2-.14,h1-.58),P(e,k.w/2+.14,h1-.58),P(f,k.w/2+.14,h0-.58),[0,-1,0],0xcfcac0)
  }
}
// The moving steps of all the escalators in one mesh; move(t) sets them by the shared clock, no new objects.
const TREAD=.42
export function escalators(m,root){
  const list=m.links.filter(k=>k.way).map(k=>{const {l}=along(k,...k.foot);return {k,l,dx:(k.top[0]-k.foot[0])/l,dz:(k.top[1]-k.foot[1])/l,y0:yOf(m,k.from),n:Math.ceil(l/TREAD)}})
  const count=list.reduce((s,q)=>s+q.n,0),mesh=new T.InstancedMesh(new T.BoxGeometry(1,.34,TREAD-.02),new T.MeshStandardMaterial({color:0xffffff,roughness:.7}),count),at=new T.Object3D(),c=new T.Color()
  mesh.userData.tileGeometry=mesh.userData.own=true;mesh.frustumCulled=false;mesh.name='eskalaatorid'
  let i=0
  for(const q of list)for(let j=0;j<q.n;j++,i++){at.rotation.y=Math.atan2(q.dx,q.dz);at.scale.set(q.k.w,1,1);at.updateMatrix();mesh.setMatrixAt(i,at.matrix);mesh.setColorAt(i,c.setHex(j%2?0x5d6469:0x757d82))}
  root.add(mesh)
  return {mesh,move(t,pace){
    const e=mesh.instanceMatrix.array;let i=0
    for(const q of list){
      const run=q.n*TREAD,phase=((t*pace*q.k.way)%run+run)%run
      for(let j=0;j<q.n;j++,i++){
        const d=(j*TREAD+phase)%run,f=Math.min(1,d/q.l),o=i*16+12
        e[o]=q.k.foot[0]+q.dx*f*q.l;e[o+2]=q.k.foot[1]+q.dz*f*q.l
        e[o+1]=q.y0+rise(m,f)-.17
      }
    }
    mesh.instanceMatrix.needsUpdate=true
  }}
}
// A street door of the centre: a glass pair in a frame out of the wall, a canopy and the name; its front to +z, 1.1 m out.
export function streetDoor(g,d,name){
  const o=group(g,d.x,d.y,d.z,d.a)
  box(o,0x2a2f35,0,1.62,-1.02,4.4,3.24,.24);for(const x of [-1,1]){box(o,0x8fb4c6,x*.98,1.42,-.89,1.8,2.7,.05);box(o,0xe3e7e9,x*.16,1.15,-.84,.05,.5,.05);box(o,0x2a2f35,x*.98,.12,-.86,1.8,.2,.05)}
  box(o,0x12565a,0,3.42,-.55,5,.18,1.3)
  // The name stands on the front edge, clear of the awnings of the shops on both sides.
  box(o,0x12565a,0,3.84,.04,4.4,.72,.08);sign(o,name.toUpperCase(),0,3.84,.09,4.2,.6,'#12565a','#ffffff')
}
