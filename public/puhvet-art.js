// B1403: Puhvet 24h at Vaimõisa after Karl's photos: a low dark-brown log house under one hipped roof of red-brown
// hex shingles with a small gable dormer, brick chimney and a roof window, the long glazed veranda with dark lower
// panels along the road, the white PUHVET sign with its lit AVATUD box. The yard: a paver car park edged with
// boulders, the deck with planters, black chairs and dark sunshades, the shelter with its notice board and bar
// tables, log tables on the lawn behind a slanted pole fence, the blue P, green bins, spruces behind. On the E67:
// red-white bollards along the slip lane, a round sign at its entry and "E67" on the northbound lane. Inside: the
// long veranda on red-brown clinker, plank ceiling on dark log beams, light tables with benches and pot plants,
// hanging plants by the windows, orange brick pillars, the counter with a coffee machine and the clerk.
// Logs, shingles, pavers and planks are canvas textures; boxes are batched, so the whole lot is a few dozen draws.
import {T,group,box,cyl,orb,spire,sign,batch,figure} from './art.js'
import {grove} from './grove.js'
import {post} from './props-rules.js'
import {paint,sheet,wall} from './rita-art.js'
import {outline,frame,world,house,veranda,deck,shelter,fence,lawn,door,front,lot,edge,roadAt} from './puhvet-rules.js'

let cache=null
function looks(){
  if(cache)return cache
  const logs=paint(64,64,(c,w,h)=>{
    // Four 25 cm logs a metre, rounded by light on top and a dark seam under each.
    for(let i=0;i<4;i++){const y=i*h/4,g=c.createLinearGradient(0,y,0,y+h/4)
      g.addColorStop(0,'#6b4a33');g.addColorStop(.35,'#563a27');g.addColorStop(1,'#2e1f15');c.fillStyle=g;c.fillRect(0,y,w,h/4)
      c.fillStyle='#1d130d';c.fillRect(0,y+h/4-2,w,2)}
  })
  const shingles=paint(128,128,(c,w,h)=>{
    // Hexagonal tabs in rows of 25 cm, every other row offset, in a few red-browns.
    c.fillStyle='#4a2620';c.fillRect(0,0,w,h)
    const tones=['#7a3a2e','#83402f','#703428','#8a4634','#763a2c']
    for(let j=0;j<4;j++)for(let i=-1;i<5;i++){const x=i*32+(j%2)*16,y=j*32
      c.fillStyle=tones[(i*3+j*2+8)%5];c.beginPath();c.moveTo(x+2,y+2);c.lineTo(x+30,y+2);c.lineTo(x+30,y+22);c.lineTo(x+16,y+31);c.lineTo(x+2,y+22);c.fill()}
  })
  const pavers=paint(128,128,(c,w,h)=>{
    // 20 × 10 cm concrete pavers in running bond, pale grey with darker joints.
    c.fillStyle='#7d7c78';c.fillRect(0,0,w,h)
    for(let j=0;j<10;j++)for(let i=-1;i<6;i++){const x=i*25.6+(j%2)*12.8;c.fillStyle=['#a3a29c','#9a9993','#aaa9a3','#95948e'][(i+j*3+4)%4];c.fillRect(x+1,j*12.8+1,23.6,10.8)}
  })
  const deckBoards=paint(64,64,(c,w,h)=>{
    for(let i=0;i<7;i++){c.fillStyle=['#b4683a','#a95f34','#bb7040'][i%3];c.fillRect(0,i*h/7,w,h/7);c.fillStyle='#5a3018';c.fillRect(0,i*h/7,w,1)}
  })
  const clinker=paint(128,128,(c,w,h)=>{
    // Red-brown clinker pavers, the long ones crosswise in pairs as on the veranda floor.
    c.fillStyle='#4a2a22';c.fillRect(0,0,w,h)
    for(let j=0;j<8;j++)for(let i=0;i<4;i++){c.fillStyle=['#8a4436','#7c3b30','#93503f','#843f33'][(i+j)%4];
      j%2?c.fillRect(i*32+1,j*16+1,30,14):(c.fillRect(i*32+1,j*16+1,14,14),c.fillRect(i*32+17,j*16+1,14,14))}
  })
  const brick=paint(64,64,(c,w,h)=>{
    c.fillStyle='#c9b9a4';c.fillRect(0,0,w,h)
    for(let j=0;j<8;j++)for(let i=-1;i<3;i++){c.fillStyle=['#d0662f','#c55a28','#d87138'][(i+j+3)%3];c.fillRect(i*32+(j%2)*16+1,j*8+1,30,6)}
  })
  const ceiling=paint(64,64,(c,w,h)=>{
    for(let i=0;i<4;i++){c.fillStyle=['#5f4a38','#6b5440','#574232','#665040'][i];c.fillRect(0,i*h/4,w,h/4);c.fillStyle='#2e2219';c.fillRect(0,i*h/4,w,2)}
  })
  const mat=(map,o={})=>new T.MeshStandardMaterial({map,roughness:.9,side:T.DoubleSide,...o})
  const flat=o=>({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.FrontSide,...o})
  cache={logs:mat(logs),shingles:mat(shingles,{roughness:.8}),pavers:mat(pavers,flat()),deck:mat(deckBoards,{side:T.FrontSide}),
    clinker:mat(clinker,{side:T.FrontSide,roughness:.7}),brick:mat(brick),ceiling:mat(ceiling),
    glass:new T.MeshStandardMaterial({color:0x2e3c46,roughness:.12,metalness:.5,emissive:0x140e06,side:T.DoubleSide}),
    sign:new T.MeshBasicMaterial({map:puhvetSign()}),e67:new T.MeshStandardMaterial({map:e67(),transparent:true,depthWrite:false,...flat({side:T.DoubleSide})}),
    notes:new T.MeshStandardMaterial({map:notes(),roughness:.9}),round:new T.MeshStandardMaterial({map:roundSign(),roughness:.6})}
  return cache
}
// PUHVET in black on white, and beside it the box whose AVATUD is lit green (open round the clock) over a dark SULETUD.
function puhvetSign(){
  return paint(1024,256,(c,w,h)=>{
    c.fillStyle='#111';c.fillRect(0,0,w,h);c.fillStyle='#fafafa';c.fillRect(10,10,690,h-20)
    c.fillStyle='#111';c.font='900 180px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('PUHVET',355,h*.54,650)
    c.fillStyle='#0d3b22';c.fillRect(712,10,302,h/2-14);c.fillStyle='#1c0f10';c.fillRect(712,h/2+4,302,h/2-14)
    c.font='800 74px Arial';c.shadowColor='#5dff9a';c.shadowBlur=18;c.fillStyle='#8dffb6';c.fillText('AVATUD',863,h*.27,280)
    c.shadowBlur=0;c.fillStyle='#4a2226';c.fillText('SULETUD',863,h*.76,280)
  },false)
}
// "E67" as painted on the lane: tall letters, worn white, to be read from a car.
function e67(){
  return paint(256,640,(c,w,h)=>{
    c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(1,2.6);c.fillStyle='rgba(244,244,238,.96)'
    c.font='900 120px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('E67',0,0,w*.96);c.restore()
  },false)
}
// The shelter's notice board: posters and notes in many colours, none legible.
function notes(){
  return paint(256,128,(c,w,h)=>{
    c.fillStyle='#3a2a1e';c.fillRect(0,0,w,h)
    const cols=['#f4f1e8','#f6e04a','#7fb2e8','#f4f1e8','#e8f0f6','#f2a03a','#ffffff','#9fd68a']
    for(let i=0;i<16;i++){const x=8+(i*37)%232,y=6+((i*53)%88),ww=18+(i*7)%22,hh=22+(i*11)%20;c.fillStyle=cols[i%cols.length];c.fillRect(x,y,ww,hh)
      c.fillStyle='rgba(30,30,40,.5)';for(let k=4;k<hh-3;k+=5)c.fillRect(x+3,y+k,ww-6,1)}
  },false)
}
function roundSign(){
  return paint(128,128,(c,w,h)=>{c.fillStyle='#d9d9d4';c.fillRect(0,0,w,h);c.fillStyle='#c8202a';c.beginPath();c.arc(64,64,62,0,7);c.fill()
    c.fillStyle='#f7f7f4';c.beginPath();c.arc(64,64,48,0,7);c.fill()},false)
}
const H=house,V=veranda
// The hipped roof over house and veranda: eaves all round, the ridge along u, steeper hips at the ends.
const R={a0:V.u0-.5,a1:V.u1+.5,b0:V.v0-.5,b1:H.v1+.5,rise:3.1,inset:3.2}
const Rc=(R.b0+R.b1)/2,k=R.rise/(Rc-R.b0),kh=R.rise/R.inset
const roofAt=(u,v)=>Math.min(R.rise,(v-R.b0)*k,(R.b1-v)*k,(u-R.a0)*kh,(R.a1-u)*kh)
function hipRoof(s,E){
  const {a0,a1,b0,b1,rise,inset}=R,r0=a0+inset,r1=a1-inset,sl=Math.hypot(Rc-b0,rise),sh=Math.hypot(inset,rise),top=E+rise
  s.quad([a0,E,b0],[a1,E,b0],[r1,top,Rc],[r0,top,Rc],[0,0],[a1-a0,0],[r1-a0,sl],[r0-a0,sl])
  s.quad([a1,E,b1],[a0,E,b1],[r0,top,Rc],[r1,top,Rc],[0,0],[a1-a0,0],[a1-r0,sl],[a1-r1,sl])
  s.tri([a0,E,b1],[a0,E,b0],[r0,top,Rc],[0,0],[b1-b0,0],[Rc-b0,sh])
  s.tri([a1,E,b0],[a1,E,b1],[r1,top,Rc],[0,0],[b1-b0,0],[Rc-b0,sh])
}
// A wall whose top follows the roof above it, in strips of half a metre.
function wallUnder(s,[u0,v0],[u1,v1],y0,E,cap=Infinity){
  const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.ceil(l/.5))
  for(let i=0;i<n;i++){
    const p=i/n,q=(i+1)/n,ua=u0+(u1-u0)*p,va=v0+(v1-v0)*p,ub=u0+(u1-u0)*q,vb=v0+(v1-v0)*q
    const ya=Math.min(cap,E+roofAt(ua,va)-.05),yb=Math.min(cap,E+roofAt(ub,vb)-.05)
    s.quad([ua,y0,va],[ub,y0,vb],[ub,yb,vb],[ua,ya,va],[l*p,y0],[l*q,y0],[l*q,yb],[l*p,ya])
  }
}
// Flat ground cover that follows the terrain: a grid over u0…u1 and from(u)…to(u), cells of about 2 m.
function pave(s,ground,u0,u1,from,to,lift=.06){
  const nu=Math.max(1,Math.ceil((u1-u0)/2)),pts=[]
  for(let i=0;i<=nu;i++){const u=u0+(u1-u0)*i/nu,a=from(u),b=to(u),nv=Math.max(1,Math.ceil((b-a)/2)),row=[]
    for(let j=0;j<=nv;j++){const v=a+(b-a)*j/Math.max(1,nv);row.push([u,ground(u,v)+lift,v])}
    pts.push(row)}
  for(let i=0;i<nu;i++){const A=pts[i],B=pts[i+1],n=Math.min(A.length,B.length)-1
    for(let j=0;j<n;j++){const a=A[j],b=B[j],c=B[j+1],d=A[j+1]
      s.quad(a,d,c,b,[a[0],a[2]],[d[0],d[2]],[c[0],c[2]],[b[0],b[2]])}}
}
const merged=(g,s,m)=>{const mesh=s.mesh(m);g.add(mesh);return mesh}

// Built by the tile that holds the café's front. Returns the front for the door prompt (shops.js).
export function puhvetHouse(t,solid){
  const m=looks(),grounds=outline.map(([x,z])=>t.height(x,z)),yb=Math.min(...grounds),f=Math.max(...grounds)-yb+.15
  const g=group(t.g,frame.x,yb,frame.z,frame.a);g.name='Puhvet 24h'
  const ground=(u,v)=>{const p=world(u,v);return t.height(p.x,p.z)-yb}
  const E=f+2.45,logs=sheet(),roof=sheet()
  // Concrete footing under house and veranda, down into the ground.
  box(g,0x7a7670,(V.u0+V.u1)/2,(f-.5)/2,(V.v0+H.v1)/2,V.u1-V.u0+.06,f+.5,H.v1-V.v0+.06)
  // Log walls up under the roof: the house's back and ends, the road wall behind the veranda, the back wing.
  wallUnder(logs,[H.u0,H.v1],[H.u0,H.v0],f,E);wallUnder(logs,[H.u1,H.v0],[H.u1,H.v1],f,E)
  wallUnder(logs,[H.u1,H.v1],[H.u0,H.v1],f,E);wall(logs,[H.u0,H.v0],[H.u1,H.v0],f,E)
  const W={u0:.1,u1:4.98,v0:H.v1,v1:13.9,eaves:2.3,rise:1.5}
  wall(logs,[W.u0,W.v0],[W.u0,W.v1],f,f+W.eaves);wall(logs,[W.u1,W.v1],[W.u1,W.v0],f,f+W.eaves)
  wall(logs,[W.u0,W.v1],[W.u1,W.v1],f,f+W.eaves,W.rise)
  merged(g,logs,m.logs)
  // One roof of hex shingles; the wing's own gable roof runs into its back slope.
  hipRoof(roof,E)
  const Ew=f+W.eaves,wc=(W.u0+W.u1)/2,half=(W.u1-W.u0)/2+.35,wl=Math.hypot(half,W.rise+.35*W.rise/((W.u1-W.u0)/2))
  for(const d of [-1,1]){const e=wc+d*half,dr=.35*W.rise/((W.u1-W.u0)/2)
    roof.quad([e,Ew-dr,H.v1-1],[e,Ew-dr,W.v1+.4],[wc,Ew+W.rise,W.v1+.4],[wc,Ew+W.rise,H.v1-1],[0,0],[W.v1-H.v1+1.4,0],[W.v1-H.v1+1.4,wl],[0,wl])}
  // The small gable dormer on the south hip, its curtained window towards the deck.
  const Dv=Rc,Du=R.a0+1.6,Dy=E+roofAt(Du,Dv),Dw=1.3
  roof.quad([Du-.3,Dy+.75,Dv-Dw-.2],[Du+2.2,Dy+.75,Dv-Dw-.2],[Du+2.2,Dy+1.75,Dv],[Du-.3,Dy+1.75,Dv],[0,0],[2.5,0],[2.5,1.2],[0,1.2])
  roof.quad([Du-.3,Dy+.75,Dv+Dw+.2],[Du+2.2,Dy+.75,Dv+Dw+.2],[Du+2.2,Dy+1.75,Dv],[Du-.3,Dy+1.75,Dv],[0,0],[2.5,0],[2.5,1.2],[0,1.2])
  merged(g,roof,m.shingles)
  const gab=sheet();gab.quad([Du,Dy-.4,Dv+Dw],[Du,Dy-.4,Dv-Dw],[Du,Dy+.75,Dv-Dw],[Du,Dy+.75,Dv+Dw],[0,0],[2*Dw,0],[2*Dw,1.15],[0,1.15])
  gab.tri([Du,Dy+.75,Dv+Dw],[Du,Dy+.75,Dv-Dw],[Du,Dy+1.7,Dv],[0,0],[2*Dw,0],[Dw,.95]);merged(g,gab,m.logs)
  box(g,0x2a1d14,Du-.03,Dy+.6,Dv,.04,.9,1.6);box(g,0x8a2e22,Du-.05,Dy+.75,Dv-.45,.04,.7,.5);box(g,0x8a2e22,Du-.05,Dy+.75,Dv+.45,.04,.7,.5)
  box(g,0xe0e0dc,Du-.06,Dy+.62,Dv,.03,.06,1.7)
  // Brick chimney through the ridge, a black flue pipe beside it, the roof window on the road slope.
  const ch=new T.Mesh(new T.BoxGeometry(.6,1.6,.6),m.brick);ch.position.set(4.2,E+R.rise+.3,Rc+.6);g.add(ch);ch.userData.tileGeometry=true
  box(g,0x7a3a2a,4.2,E+R.rise+1.13,Rc+.6,.7,.06,.7);cyl(g,0x222222,5.2,E+R.rise+.2,Rc+.9,.14,1.2,.14)
  const th=Math.atan(k),rw=group(g,7.4,E+roofAt(7.4,-.3)+.06,-.3);rw.rotation.x=-th
  box(rw,0x3c3c3c,0,0,0,.8,.06,1.05);box(rw,0x9fb7c8,0,.035,0,.66,.02,.9)
  // The veranda: dark-brown lower panels, glass above in posts every 1.6 m, the door near the deck end.
  const glass=sheet(),y0=f,yp=f+.85,yt=E-.1,brown=0x3a2418,len=V.u1-V.u0
  box(g,brown,(V.u0+V.u1)/2,(y0+yp)/2,V.v0,len,yp-y0,.1);box(g,brown,(V.u0+V.u1)/2,yt+.1,V.v0,len+.1,.22,.14)
  for(const u of [V.u0,V.u1]){box(g,brown,u,(y0+yp)/2,V.v0/2,.1,yp-y0,-V.v0);box(g,brown,u,yt+.1,V.v0/2,.14,.22,-V.v0)
    glass.quad([u,yp,V.v0],[u,yp,0],[u,yt,0],[u,yt,V.v0],[0,0],[1,0],[1,1],[0,1])}
  glass.quad([V.u0,yp,V.v0],[V.u1,yp,V.v0],[V.u1,yt,V.v0],[V.u0,yt,V.v0],[0,0],[1,0],[1,1],[0,1])
  merged(g,glass,m.glass)
  for(let u=V.u0;u<=V.u1+.01;u+=len/8)box(g,brown,u,(y0+yt)/2,V.v0-.02,.1,yt-y0,.12)
  box(g,0x2a1a10,door.u,f+door.h/2,V.v0-.07,door.w,door.h,.06);box(g,0x34424a,door.u,f+1.3,V.v0-.1,door.w-.2,1.2,.02)
  box(g,0xb8b8b4,door.u+.36,f+1.02,V.v0-.12,.05,.2,.05)
  // Soffit over the veranda, so the space under the roof reads closed from outside.
  box(g,0x3a2a1e,(V.u0+V.u1)/2,E+.04,V.v0/2-.25,len+1,.06,-V.v0+.5)
  // The PUHVET sign up on the road slope over the veranda, its open/closed box beside it.
  const sg=new T.Mesh(new T.PlaneGeometry(3.6,.9),m.sign);sg.userData.tileGeometry=true
  sg.position.set(6.4,E+1.1,R.b0+.62/k);sg.rotation.y=Math.PI;g.add(sg)
  box(g,0x111111,6.4,E+1.1,sg.position.z+.06,3.66,.96,.08);for(const d of [-1.2,1.2])box(g,0x222222,6.4+d,E+.6,sg.position.z+.2,.06,.7,.06)
  // The deck: boards on joists, planter boxes with grasses, black chairs at two tables, the dark sunshades.
  const dk=sheet(),dh=ground((deck.u0+deck.u1)/2,(deck.v0+deck.v1)/2)+.22
  dk.quad([deck.u0,dh,deck.v0],[deck.u0,dh,deck.v1],[deck.u1,dh,deck.v1],[deck.u1,dh,deck.v0],[deck.v0,0],[deck.v1,0],[deck.v1,deck.u1-deck.u0],[deck.v0,deck.u1-deck.u0])
  merged(g,dk,m.deck);box(g,0x6a3a1e,(deck.u0+deck.u1)/2,dh-.2,(deck.v0+deck.v1)/2,deck.u1-deck.u0,.4,deck.v1-deck.v0)
  for(const [u,v] of [[deck.u0+.4,deck.v0+.5],[deck.u0+.4,2.4],[deck.u0+.4,deck.v1-.5],[-2.6,deck.v0+.4],[-1.1,deck.v1-.4]]){
    box(g,0xa8602e,u,dh+.25,v,.6,.5,.6);for(let i=0;i<5;i++)spire(g,i%2?0x6f9a3a:0x8fb24a,u-.15+(i%3)*.15,dh+.75,v-.12+(i>>1)*.12,.12,.6+.1*(i%2),.12)
  }
  const chair=(u,v,a)=>{const c=group(g,u,dh,v,a)
    box(c,0x1b1b1d,0,.45,0,.45,.04,.45);box(c,0x1b1b1d,0,.72,-.21,.45,.5,.03)
    for(const x of [-.2,.2])for(const z of [-.2,.2])box(c,0x1b1b1d,x,.22,z,.03,.45,.03)}
  for(const [u,v] of [[-3.6,1.6],[-3.4,4]]){
    box(g,0x1b1b1d,u,dh+.72,v,.9,.04,.9);box(g,0x1b1b1d,u,dh+.36,v,.06,.72,.06)
    for(let i=0;i<4;i++){const a=i*Math.PI/2;chair(u+Math.sin(a)*.75,v+Math.cos(a)*.75,a+Math.PI)}
  }
  const shade=(u,v,y,c,r=1.5)=>{cyl(g,0x2a2a2a,u,y+1.2,v,.05,2.4,.05);spire(g,c,u,y+2.55,v,2*r,.55,2*r);cyl(g,c,u,y+2.2,v,2*r,.16,2*r)}
  shade(-3.6,1.6,dh,0x2c2e33);shade(-3.4,4,dh,0x2c2e33)
  // The shelter on its own outline: posts, board walls to rail height on three sides, the notice board, bar tables.
  const S=shelter,sy=ground((S.u0+S.u1)/2,(S.v0+S.v1)/2),sh=2.3,dark=0x3a2518,sr=sheet()
  for(const u of [S.u0,S.u1])for(const v of [S.v0,S.v1])box(g,dark,u,sy+sh/2,v,.16,sh,.16)
  for(const [u,v,w,d] of [[S.u0,(S.v0+S.v1)/2,.06,S.v1-S.v0],[S.u1,(S.v0+S.v1)/2,.06,S.v1-S.v0],[(S.u0+S.u1)/2,S.v1,S.u1-S.u0,.06]])
    box(g,dark,u,sy+.55,v,w,1.1,d)
  box(g,dark,(S.u0+S.u1)/2,sy+1.1,S.v1-.04,S.u1-S.u0,.08,.2)
  const nb=new T.Mesh(new T.PlaneGeometry(S.u1-S.u0-.4,1),m.notes);nb.userData.tileGeometry=true;nb.position.set((S.u0+S.u1)/2,sy+1.75,S.v1-.05);nb.rotation.y=Math.PI;g.add(nb)
  box(g,dark,(S.u0+S.u1)/2,sy+1.75,S.v1+.01,S.u1-S.u0,1.1,.06)
  {const a0=S.u0-.45,a1=S.u1+.45,b0=S.v0-.45,b1=S.v1+.45,cu=(a0+a1)/2,cv=(b0+b1)/2,top=sy+sh+1.5,e=sy+sh-.1
    const sl=Math.hypot(1.5,(b1-b0)/2),w=a1-a0
    sr.quad([a0,e,b0],[a1,e,b0],[cu+.6,top,cv],[cu-.6,top,cv],[0,0],[w,0],[w/2+.6,sl],[w/2-.6,sl])
    sr.quad([a1,e,b1],[a0,e,b1],[cu-.6,top,cv],[cu+.6,top,cv],[0,0],[w,0],[w/2+.6,sl],[w/2-.6,sl])
    sr.tri([a0,e,b1],[a0,e,b0],[cu-.6,top,cv],[0,0],[b1-b0,0],[(b1-b0)/2,sl]);sr.tri([a1,e,b0],[a1,e,b1],[cu+.6,top,cv],[0,0],[b1-b0,0],[(b1-b0)/2,sl])}
  merged(g,sr,m.shingles)
  for(const [u,v] of [[S.u0+1.2,S.v0+1.6],[S.u1-1.2,S.v1-1.4]]){
    cyl(g,0xd8d4cc,u,sy+.55,v,.14,1.1,.14);cyl(g,0xc8502a,u,sy+.5,v,.15,.5,.15);cyl(g,0xf4f2ec,u,sy+1.12,v,.7,.04,.7);cyl(g,0xc8202a,u,sy+.04,v,.6,.08,.6)}
  orb(g,0xd8302a,(S.u0+S.u1)/2+.8,sy+1.4,S.v1-.25,.35,.25,.25);orb(g,0x4a8a3a,(S.u0+S.u1)/2+.8,sy+1.58,S.v1-.25,.4,.2,.3)
  // Dark plank fence from the shelter to the house wing, and the green bins at the veranda's end.
  box(g,0x2e1e14,(S.u1+W.u0)/2,sy+.9,(S.v0+S.v1)/2,W.u0-S.u1,1.8,.06)
  for(const [u,v] of [[-.9,-3.3],[-1.8,-3.3]]){const y=ground(u,v);box(g,0x1f5a32,u,y+.5,v,.66,1,.66);box(g,0x184a28,u,y+1.03,v,.72,.06,.74);box(g,0x2a2a2e,u,y+.75,v-.25,.7,.5,.3)}
  // The car park: pavers from the road's edge to the veranda, deck and fence; boulders along its middle.
  const pv=sheet()
  pave(pv,ground,lot.u0,deck.u0-2.5,edge,()=>fence.v-.2)
  pave(pv,ground,deck.u0-2.5,V.u0,edge,u=>u<deck.u0?S.v1:V.v0)
  pave(pv,ground,V.u0,V.u1,edge,()=>V.v0)
  pave(pv,ground,V.u1,lot.u1,edge,()=>H.v1)
  pave(pv,ground,deck.u1,V.u0,()=>deck.v1,()=>S.v0)
  merged(g,pv,m.pavers)
  for(let i=0;i<7;i++){const u=1+i*1.7,v=-8.6+(i%2)*.25,y=ground(u,v),s=.7+.2*((i*7)%3)
    orb(g,[0x6e6660,0x7c736a,0x5e5852][i%3],u,y+s*.28,v,s*1.3,s*.75,s*1.05)}
  for(let i=0;i<5;i++){const u=-28+i*4.5,v=edge(u)+1.2,y=ground(u,v);orb(g,0x6e6660,u,y+.25,v,1,.6,.8)}
  // Pole fence (roigasaed) between the car park and the lawn: stake pairs with slanted poles laid between them.
  for(let u=fence.u0;u<=fence.u1;u+=1.8){const y=ground(u,fence.v)
    for(const d of [-.09,.09]){const c=cyl(g,0x6b5a46,u,y+.7,fence.v+d,.06,1.6,.06);c.rotation.z=.04*Math.sin(u)}}
  for(let u=fence.u0+.3;u<fence.u1;u+=.32){const y=ground(u,fence.v),c=cyl(g,(u*7|0)%3?0x7a6a56:0x8b7a64,u,y+.55,fence.v,.06,1.9,.06);c.rotation.z=-.95}
  // The lawn: log tables with log benches on stumps, a pale sunshade over one.
  for(const [u,v] of [[-13,1.5],[-19.5,3],[-26,1.6],[-31,4.5]]){const y=ground(u,v)
    for(const du of [-.55,.55])cyl(g,0x6e5a44,u+du,y+.36,v,.32,.72,.32);box(g,0x7d6c58,u,y+.76,v,1.7,.1,.8)
    for(const dv of [-.75,.75]){for(const du of [-.6,.6])cyl(g,0x6e5a44,u+du,y+.2,v+dv,.26,.4,.26);box(g,0x7d6c58,u,y+.44,v+dv,1.6,.08,.32)}}
  shade(-19.5,3,ground(-19.5,3),0xd9e2c8,1.6)
  // The blue P at the deck's corner.
  {const u=-7.6,v=-3.9,y=ground(u,v);cyl(g,0x9aa0a4,u,y+1.2,v,.06,2.4,.06)
    sign(g,'P',u,y+2.25,v-.05,.6,.6,'#1f5fc0','#ffffff').rotation.y=Math.PI}
  // On the E67: bollards on the slip lane's edge, the round sign at its entry, "E67" on the northbound lane.
  for(let u=lot.u0+1;u<lot.u1-2;u+=3.2){const v=edge(u)-.2,y=ground(u,v)
    cyl(g,0xd8452a,u,y+.55,v,.11,1.1,.11);for(const h of [.72,.92])cyl(g,0xf4f4f0,u,y+h,v,.12,.08,.12)}
  {const u=lot.u0+2.5,v=edge(lot.u0+2.5)+.8,y=ground(u,v);cyl(g,0x9aa0a4,u,y+1.1,v,.07,2.2,.07)
    const rs=new T.Mesh(new T.CircleGeometry(.36,24),m.round);rs.userData.tileGeometry=true;rs.position.set(u-.05,y+2.1,v);rs.rotation.y=-Math.PI/2;g.add(rs)
    const back=cyl(g,0xe8e8e4,u,y+2.1,v,.74,.03,.74);back.rotation.z=Math.PI/2}
  {const u=lot.u0-14,v=roadAt(u)+1.75,y=ground(u,v)+.12
    const mk=new T.Mesh(new T.PlaneGeometry(1.7,4.2),m.e67);mk.userData.tileGeometry=true;mk.rotation.order='YXZ';mk.rotation.set(-Math.PI/2,-Math.PI/2,0)
    mk.position.set(u,y,v);mk.renderOrder=1;g.add(mk)}
  batch(g)
  // Tall spruces and a few pines and birches behind, clear of the house, the shelter and the lawn's tables.
  const trees=[[-20,14,'spruce',1.5],[-12,16,'spruce',1.7],[-4,18,'spruce',1.6],[4,20,'spruce',1.8],[12,15,'spruce',1.5],[20,9,'spruce',1.4],
    [-28,12,'spruce',1.3],[-34,9,'birch',1.2],[8,24,'broadleaf',1.4],[-8,25,'spruce',1.7],[16,22,'spruce',1.6],[-16,24,'broadleaf',1.5],
    [0,28,'spruce',1.8],[-24,20,'spruce',1.6],[20,-2,'birch',1.1],[-36,1,'broadleaf',1.2]]
    .map(([u,v,kind,size])=>{const q=world(u,v);return [q.x,q.z,kind,size]})
  grove(t.g,trees,(x,z)=>t.height(x,z),(x,z,top)=>t.props?.push(post(x,z,.35,top)))
  // Walls the player bumps into: house with veranda, the wing, the shelter's walls, deck edge free, bins, fence.
  const ring=(u0,v0,u1,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>{const q=world(u,v);return [q.x,q.z]})
  const lineSolid=(line,h)=>({line,h,minX:Math.min(...line.map(q=>q[0])),maxX:Math.max(...line.map(q=>q[0])),minZ:Math.min(...line.map(q=>q[1])),maxZ:Math.max(...line.map(q=>q[1]))})
  t.solids.push(lineSolid(ring(V.u0,V.v0,V.u1,H.v1),yb+E+R.rise),lineSolid(ring(W.u0,W.v0,W.u1,W.v1),yb+Ew+W.rise))
  const at=(u,v,w,d,h)=>{const q=world(u,v);t.solids.push(solid(q.x,q.z,w,d,yb+ground(u,v)+h,frame.a))}
  at(S.u0,(S.v0+S.v1)/2,.1,S.v1-S.v0,1.1);at(S.u1,(S.v0+S.v1)/2,.1,S.v1-S.v0,1.1);at((S.u0+S.u1)/2,S.v1,S.u1-S.u0,.1,2.3)
  at((fence.u0+fence.u1)/2,fence.v,fence.u1-fence.u0,.3,1.3);at(-1.35,-3.3,1.6,.7,1)
  return {x:front.x,y:t.height(front.x,front.z),z:front.z,a:front.a,building:true}
}

// The café's room: the long veranda along +z (the street door in its middle) with the window wall, the log wall
// with brick pillars behind it, and through its opening the counter at -z, as in the other shops (shops.js).
export function puhvetRoom(w,s,solid){
  const g=w.root,m=looks(),L=8,Z=1.6,logC=0x4a3222
  // Floors: clinker in the veranda, worn boards by the counter.
  const fl=new T.Mesh(new T.PlaneGeometry(2*L,5.3-Z+.4),m.clinker);fl.rotation.x=-Math.PI/2;fl.position.set(0,.005,(5.3+Z)/2)
  const fuv=fl.geometry.attributes.uv;for(let i=0;i<fuv.count;i++)fuv.setXY(i,fuv.getX(i)*2*L,fuv.getY(i)*(5.3-Z+.4));fl.userData.tileGeometry=true;fl.receiveShadow=true;g.add(fl)
  const fb=new T.Mesh(new T.PlaneGeometry(9,7),m.deck);fb.rotation.x=-Math.PI/2;fb.position.set(0,.004,-1.9)
  const buv=fb.geometry.attributes.uv;for(let i=0;i<buv.count;i++)buv.setXY(i,buv.getX(i)*9,buv.getY(i)*7);fb.userData.tileGeometry=true;fb.material=new T.MeshStandardMaterial({map:m.deck.map,color:0x9c8a70,roughness:.9});g.add(fb)
  box(g,0x3a2a20,0,-.12,0,2*L+1,.24,11)
  // Window wall on the road side: dark panel to the sill, glass with posts, the street door in the middle.
  w.wall(0,5.3,2*L,.3,.9,0x2a1a12);w.solids.push(solid(0,5.3,2*L,.3,3))
  box(g,0x8fa7b4,0,1.85,5.4,2*L,1.9,.04);box(g,0x2a1a12,0,2.85,5.3,2*L,.2,.3);box(g,0x3a2a1e,0,.92,5.1,2*L,.06,.36)
  for(let x=-L;x<=L;x+=1.6)if(Math.abs(x)>1)box(g,0x2a1a12,x,1.85,5.28,.12,1.9,.2)
  box(g,0x2a1a12,0,1.1,5.18,1.2,2.2,.08);box(g,0x8fa7b4,0,1.35,5.13,.9,1.3,.02)
  sign(g,'TEELE · X',0,2.55,5.1,1.8,.36,'#1f9a45').rotation.y=Math.PI
  // End walls of the veranda and the log wall towards the counter room, with orange brick pillars.
  for(const d of [-1,1])w.wall(d*(L+.15),(5.3+Z)/2,.3,5.3-Z+.3,3,logC)
  for(const [x0,x1] of [[-L,-2.7],[2.7,L]]){const cx=(x0+x1)/2,lw=x1-x0
    const lg=new T.Mesh(new T.BoxGeometry(lw,3,.4),m.logs);lg.position.set(cx,1.5,Z);g.add(lg);w.solids.push(solid(cx,Z,lw,.4,3))
    const uv=lg.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*lw,uv.getY(i)*3)}
  for(const x of [-2.7,2.7,-6.2,6.2]){const p=new T.Mesh(new T.BoxGeometry(.5,3,.5),m.brick);p.position.set(x,1.5,Z+.06);g.add(p)
    const uv=p.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.5,uv.getY(i)*3);w.solids.push(solid(x,Z,.5,.5,3))}
  box(g,0x2a1a12,0,2.85,Z,5.4,.3,.44)
  // The counter room behind: log walls, the counter with till and coffee machine, shelves of drinks, the clerk.
  // Warm board panelling round the counter, as on the wall by the coffee machine.
  for(const d of [-1,1])w.wall(d*4.6,-1.85,.3,7,3,0x9a6438);w.wall(0,-5.3,9.4,.3,3,0x8f5a32)
  w.wall(0,-3.6,4.6,.9,1.05,0x5a3a26);box(g,0xc89a5a,0,1.09,-3.6,4.8,.06,1)
  box(g,0x2a2d33,1.4,1.25,-3.7,.5,.2,.4);box(g,0x2a2d33,1.4,1.55,-3.85,.42,.34,.06);box(g,0x7fd8e8,1.4,1.55,-3.81,.36,.28,.01)
  box(g,0x1c1c1e,-1.2,1.42,-3.8,.5,.6,.45);box(g,0x9aa0a4,-1.2,1.5,-3.56,.3,.12,.06);cyl(g,0xf4f2ec,-1.2,1.17,-3.5,.1,.1,.1)
  for(let i=0;i<5;i++){box(g,[0xe8d6b0,0xc98a4a,0xf2c230,0xd8a060,0xb06a38][i],-.3+i*.22,1.17,-3.4,.18,.08,.14)}
  box(g,0xf4f2ec,.5,1.25,-3.4,.5,.22,.35);box(g,0xdfeaf2,.5,1.37,-3.4,.52,.02,.37)
  const clerk=figure(g,4,{model:1,hair:2,skin:2});clerk.position.set(-.2,0,-4.45);clerk.rotation.y=Math.PI
  for(const y of [1.3,1.8,2.3]){box(g,0x6a4a30,0,y,-5.05,4.4,.04,.36)
    for(let i=0;i<14;i++)cyl(g,[0xc8202a,0x3f9a4a,0x6a3a1a,0xf2c230,0x2f7fd6,0xe8e8e8][(i+y*10|0)%6],-2+i*.3,y+.14,-5,.08,.26,.08)}
  sign(g,s.name.toUpperCase()+' · AVATUD 24/7',0,2.75,-5.1,4.2,.45,'#fafafa','#111111')
  // The tall coffee machine by the log wall, blue panel and a screen, a drinks fridge beside it.
  box(g,0xeef0f2,-7.3,1,Z+.5,.7,2,.55);box(g,0x1f5fd6,-7.3,1.15,Z+.78,.6,.5,.02);box(g,0x2a2d33,-7.3,1.7,Z+.78,.45,.35,.02);box(g,0x9fd8f2,-7.3,1.7,Z+.79,.38,.28,.01)
  w.solids.push(solid(-7.3,Z+.5,.7,.55,2))
  box(g,0x2a2d33,-5,1,Z+.45,.8,2,.5);box(g,0xdfeaf2,-5,1,Z+.71,.66,1.8,.02);w.solids.push(solid(-5,Z+.45,.8,.5,2))
  for(let y=.4;y<1.8;y+=.35)for(let i=0;i<4;i++)cyl(g,[0xc8202a,0x3f9a4a,0xf2c230,0x2f7fd6][i],-5.24+i*.16,y+.12,Z+.76,.07,.24,.07)
  // Plank ceiling on dark log beams over the veranda, lamps on the log wall.
  const ce=new T.Mesh(new T.PlaneGeometry(2*L,11),m.ceiling);ce.rotation.x=Math.PI/2;ce.position.y=3
  const cuv=ce.geometry.attributes.uv;for(let i=0;i<cuv.count;i++)cuv.setXY(i,cuv.getX(i)*2*L,cuv.getY(i)*11);ce.userData.tileGeometry=true;g.add(ce)
  for(let x=-L+.6;x<L;x+=1.7)cyl(g,0x2e2018,x,2.85,(5.3+Z)/2,.22,5.3-Z,.22).rotation.x=Math.PI/2
  for(const x of [-4.5,4.5]){box(g,0x222222,x,2.2,Z+.25,.2,.32,.2);box(g,0xfff2c8,x,2.2,Z+.36,.14,.24,.02)}
  // Light wooden tables across the veranda with benches each side and a pot plant; none in front of the door.
  for(const x of [-6.9,-4.6,-2.3,2.3,4.6,6.9]){
    box(g,0xd9a55a,x,.76,4.05,.8,.06,2);for(const z of [3.3,4.8])box(g,0x3a3f48,x,.37,z,.1,.72,.1);box(g,0x3a3f48,x,.2,4.05,.1,.08,1.5)
    for(const d of [-.62,.62]){box(g,0xd9a55a,x+d,.46,4.05,.32,.05,1.9);for(const z of [3.3,4.8])box(g,0x3a3f48,x+d,.22,z,.08,.44,.08)}
    w.solids.push(solid(x,4.05,1.6,2,.8))
    box(g,0x3a3a3a,x,.8,4.2,.5,.01,.6);cyl(g,0xc8602a,x,.88,4.2,.16,.16,.16);orb(g,0x3f8a3a,x,1.04,4.2,.3,.24,.3)
  }
  // Plants hanging in the window bays.
  for(const x of [-7.7,-5.8,-3.4,3.4,5.8,7.7]){cyl(g,0xdddddd,x,2.62,4.9,.01,.7,.01);cyl(g,0x5a4a3a,x,2.24,4.9,.24,.16,.24)
    orb(g,0x3f7a34,x,2.1,4.9,.6,.45,.6);orb(g,0x4f8f3a,x+.1,1.85,4.95,.3,.4,.3)}
  batch(g)
}
