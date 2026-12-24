// B1613: Eesti Rahva Muuseum on its OSM outline (erm-rules.js): a long low wedge whose flat roof rises from the old
// runway at the east end to the tall glass end in the west, and runs on over the entrance square as a canopy. The
// long walls are glass printed with a pale pattern, the end and the courtyards clear glass in tall panes. Inside, one
// walks in through the doors (erm-hall.js): the foyer with the ticket desk, the café and benches, the way between the
// two courtyards, and four exhibition halls of Estonian history with text panels, glass cases and models. East of
// Ermi street the runway runs on as concrete. Walls, roof, floor and texts are a few sheets, the rest boxes the tile
// batches.
import {T,group,box,cyl,orb,spire,sign,lit} from './art.js'
import {paint,sheet} from './rita-art.js'
import {furnish} from './verges.js'
import {seat} from './bench-rules.js'
import {slab} from './props-rules.js'
import {solid} from './shapes.js'
import {grounds} from './clearings.js'
import {LAMP,ROOM} from './lit-rules.js'
import {frame,world,local,ring,open,stores,yards,canopy,roofAt,ceilingAt,doors,walls,isFront,halls,partitionWalls,partitions,aisle,
  panels,pieces,owner,clears,runway,threshold,east,zone,ground,thick} from './erm-rules.js'

// The museum's floor level once its tile has built it, for the walk-in (erm-hall.js).
export const built={y0:null}
grounds.push(ground)
const COLS=4,ROWS=5
let mats
function looks(){
  return mats??={
    // The long walls: glass printed with a pale pattern of small crosses and diamonds on a 4 m repeat.
    frit:new T.MeshStandardMaterial({roughness:.22,metalness:.05,side:T.DoubleSide,map:paint(256,256,(c,w,h)=>{
      c.fillStyle='#d3dadb';c.fillRect(0,0,w,h)
      for(let j=0;j<16;j++)for(let i=0;i<16;i++){
        const x=i*16+(j%2)*8,y=j*16
        c.fillStyle=(i+j)%3?'rgba(246,248,246,.9)':'rgba(255,255,252,1)'
        c.beginPath();c.moveTo(x+8,y+2);c.lineTo(x+14,y+8);c.lineTo(x+8,y+14);c.lineTo(x+2,y+8);c.closePath();c.fill()
        c.fillStyle='rgba(150,164,170,.7)';c.fillRect(x+7,y+6,2,4);c.fillRect(x+6,y+7,4,2)
      }
      c.fillStyle='rgba(110,122,128,.45)';for(let i=0;i<4;i++){c.fillRect(i*64,0,2,h);c.fillRect(0,i*64,w,2)}
    })}),
    // The glass end and the courtyards: clear tall panes, 1.5 m by 3 m, slim frames.
    glass:new T.MeshStandardMaterial({roughness:.12,metalness:.3,side:T.DoubleSide,map:paint(64,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#9cc0d2');g.addColorStop(1,'#557d92')
      c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#2a3034';c.fillRect(0,0,3,h);c.fillRect(0,0,w,3)
    })}),
    roof:new T.MeshStandardMaterial({color:0x5a5f62,roughness:.8,side:T.DoubleSide}),
    ceiling:new T.MeshStandardMaterial({color:0xdcd6cb,roughness:.9,side:T.DoubleSide}),
    fascia:new T.MeshStandardMaterial({color:0x3b4145,roughness:.6,metalness:.3,side:T.DoubleSide}),
    floor:new T.MeshStandardMaterial({color:0xb7b3aa,roughness:.32,side:T.DoubleSide}),
    gravel:new T.MeshStandardMaterial({color:0xa49d8f,roughness:1,side:T.DoubleSide}),
    inner:new T.MeshStandardMaterial({color:0xeeeae2,roughness:.9,side:T.DoubleSide}),
    vitrine:new T.MeshStandardMaterial({color:0xe2f2fa,roughness:.05,metalness:.1,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}),
    texts:new T.MeshBasicMaterial({map:atlas()}),
    // The runway: worn concrete in 7.5 m slabs with dark joints, laid over the ground.
    concrete:new T.MeshStandardMaterial({roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:paint(128,128,(c,w,h)=>{
      c.fillStyle='#a8a69f';c.fillRect(0,0,w,h)
      for(let i=0;i<220;i++){c.fillStyle=i%2?'rgba(90,88,80,.12)':'rgba(240,238,230,.12)';c.fillRect((i*37)%w,(i*61)%h,3+i%5,2+i%3)}
      c.fillStyle='rgba(50,48,44,.6)';c.fillRect(0,0,w,2);c.fillRect(0,0,2,h)
    })}),
    paint:new T.MeshStandardMaterial({color:0xe4e2d8,roughness:.9,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})
  }
}
// All the exhibition's texts on one canvas, a 512 x 256 cell each.
function atlas(){
  return paint(512*COLS,256*ROWS,(c)=>{
    const accent=['#7a5a2e','#a03c2a','#2f5d8a','#5b5f63','#1f6f5c']
    panels.forEach((p,i)=>{
      const x=(i%COLS)*512,y=Math.floor(i/COLS)*256
      c.fillStyle='#f3f0e8';c.fillRect(x,y,512,256)
      c.fillStyle=accent[i?1+Math.floor((i-1)/4)%4:4];c.fillRect(x,y,14,256)
      c.fillStyle='#1d1d1b'
      let size=36
      const width=t=>c.measureText(t)?.width??0
      do{c.font='700 '+size+'px DM, Arial';size-=2}while(width(p.title)>460&&size>22)
      c.fillText(p.title,x+34,y+58)
      c.font='400 25px DM, Arial';c.fillStyle='#2b2b29'
      let line='',ly=y+104
      for(const word of p.body.split(' ')){
        const next=line?line+' '+word:word
        if(width(next)>456&&line){c.fillText(line,x+34,ly);ly+=33;line=word}else line=next
      }
      if(line)c.fillText(line,x+34,ly)
    })
  },false)
}
// A box turned by th in the museum's frame (th the direction along u,v of its width).
const boxAt=(g,c,u,y,v,w,h,d,th=0)=>{const o=box(g,c,u,y,v,w,h,d);o.rotation.y=-th;return o}
// A flat polygon (closed rings in u,v, holes cut out) at the height yOf(u), uv in metres over `per`.
function fill(s,outer,holes,yOf,per=4){
  const V2=r=>r.slice(0,-1).map(([u,v])=>new T.Vector2(u,v)),c=V2(outer),h=holes.map(V2),all=[...c,...h.flat()]
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(c,h)){
    const P=q=>[q.x,yOf(q.x),q.y],Q=q=>[q.x/per,q.y/per]
    s.tri(P(all[i]),P(all[j]),P(all[k]),Q(all[i]),Q(all[j]),Q(all[k]))
  }
}
// A wall from a to b in u,v from y0 up to the roof's height over F, uv in metres over `per` from s0 along it.
function wallQuad(s,a,b,y0,top,s0,per){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ta=top(a[0]),tb=top(b[0])
  s.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],tb,b[1]],[a[0],ta,a[1]],[s0/per,y0/per],[(s0+l)/per,y0/per],[(s0+l)/per,tb/per],[s0/per,ta/per])
}
function house(t){
  const {x,z,a}=frame,m=looks()
  // The ground: the floor stands a little over the highest ground under the part one walks in.
  const inside=[],all=[]
  for(let u=-110;u<=246;u+=6)for(let v=0;v<=74;v+=6){
    const h=t.height(...world(u,v))
    all.push(h)
    if(zone(u,v)==='room')inside.push(h)
  }
  const yb=Math.min(...all),F=+(Math.max(...inside)-yb+.15).toFixed(2),g=group(t.g,x,yb,z,a)
  g.name='Eesti Rahva Muuseum'
  built.y0=yb+F
  const top=u=>F+roofAt(u),under=u=>F+ceilingAt(u)
  const frit=sheet(),clear=sheet(),roofs=sheet(),ceil=sheet(),floor=sheet(),fas=sheet(),gr=sheet(),inner=sheet()
  // The outer walls: the part one walks in with the doors open (a lintel over each), the stores whole.
  let s=0
  for(const w of walls()){
    const l=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])
    if(w.front){wallQuad(fas,w.a,w.b,-2,()=>F,0,4);panes(g,w.a,w.b,F,top)}
    else wallQuad(frit,w.a,w.b,-2,top,s,4)
    s+=l
  }
  for(const d of doors){
    const a0=[d.u-d.t[0]*d.w/2,d.v-d.t[1]*d.w/2],a1=[d.u+d.t[0]*d.w/2,d.v+d.t[1]*d.w/2],front=d.id.startsWith('front')
    if(front)panes(g,a0,a1,F+d.h,top,false)
    else wallQuad(frit,a0,a1,F+d.h,top,0,4)
    const th=Math.atan2(d.t[1],d.t[0])
    for(const k of [-1,1])boxAt(g,0x2a3034,d.u+d.t[0]*k*(d.w/2+.06),F+d.h/2,d.v+d.t[1]*k*(d.w/2+.06),.14,d.h,.34,th)
    boxAt(g,0x2a3034,d.u,F+d.h+.07,d.v,d.w+.26,.14,.34,th)
    // A step of concrete before the door, down to the ground.
    if(F>.1)boxAt(g,0x9c9a94,d.u+d.n[0]*.6,F/2-.06,d.v+d.n[1]*.6,d.w+.8,F+.1,1.2,th)
  }
  for(let i=1;i<stores.length;i++){
    const p=stores[i-1],q=stores[i]
    if(Math.abs(p[0]-east)<1e-6&&Math.abs(q[0]-east)<1e-6){wallQuad(inner,p,q,F,u=>under(u),0,4);continue}
    wallQuad(frit,p,q,-2,top,0,4)
  }
  // The courtyards: clear glass all round, gravel and a birch in each.
  for(const y of yards){
    for(let i=1;i<y.length;i++)wallQuad(clear,y[i-1],y[i],F,top,0,1.5)
    fill(gr,y,[],()=>F-.04)
    const cu=y.slice(0,-1).reduce((p,q)=>p+q[0],0)/(y.length-1),cv=y.slice(0,-1).reduce((p,q)=>p+q[1],0)/(y.length-1)
    cyl(g,0xe8e4da,cu,F+2.5,cv,.25,5,.25);orb(g,0x6f8f3e,cu,F+5.6,cv,3.6,3.2,3.6)
  }
  // The roof, its underside inside and under the canopy, the floor, the canopy's edge.
  fill(roofs,ring,yards,top);fill(roofs,canopy,[],top)
  fill(ceil,open,yards,under);fill(ceil,canopy,[],under)
  fill(floor,open,yards,()=>F)
  for(let i=1;i<canopy.length;i++){
    const p=canopy[i-1],q=canopy[i]
    if(!isFront(p,q)&&Math.hypot(q[0]-p[0],q[1]-p[1])>.05)fascia(fas,p,q,top,under)
  }
  g.add(frit.mesh(m.frit),clear.mesh(m.glass),roofs.mesh(m.roof),ceil.mesh(m.ceiling),floor.mesh(m.floor),fas.mesh(m.fascia),gr.mesh(m.gravel))
  // The name over the doors of the glass end, on both faces.
  const fn=doors[0],mid=(doors[0].v+doors[1].v)/2
  // Outside facing west (-u), inside facing the foyer (+u).
  for(const k of [1,-1]){const o=sign(g,'EESTI RAHVA MUUSEUM',fn.u-k*.12,F+6.4,mid,16,1.8,'#1f2326','#f4f1ea');o.rotation.y=-k*Math.PI/2}
  // The solids: the walls in pieces with the doors open, the stores' block, the courtyards.
  const W=(u,v)=>world(u,v)
  for(const w of walls()){
    const l=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),th=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])
    const [wx,wz]=W((w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2)
    t.solids.push(solid(wx,wz,l,thick,yb+top(Math.min(w.a[0],w.b[0])),a-th))
  }
  const ringSolid=(r,h)=>{const line=r.map(([u,v])=>W(u,v)),xs=line.map(q=>q[0]),zs=line.map(q=>q[1])
    t.solids.push({line,h,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})}
  ringSolid(stores,yb+top(east))
  for(const y of yards)ringSolid(y,yb+top(-31))
  // No snow or rain under the roof and the canopy.
  t.covers??=[]
  for(let u=-110;u<east;u+=20){const [cx,cz]=W(u+10,37);t.covers.push(solid(cx,cz,20,74,yb+under(u+20),a))}
  room(t,g,F,yb)
  g.add(inner.mesh(m.inner))
}
// The glass end in tall panes 3 m wide that glow with the lit foyer after dark, slim dark mullions between them.
function panes(g,a,b,y0,top,mullions=true){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/3)),th=Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let k=0;k<n;k++){
    const at=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],[u0]=at(k/n),[u1]=at((k+1)/n),[mu,mv]=at((k+.5)/n),y1=top(Math.min(u0,u1))
    lit(g,0x7fa8bf,ROOM,mu,(y0+y1)/2,mv,l/n-.02,y1-y0,.08).rotation.y=-th
    if(mullions&&k){const [pu,pv]=at(k/n);boxAt(g,0x2a3034,pu,(y0+y1)/2,pv,.14,y1-y0,.22,th)}
  }
}
// The canopy's edge: a dark band from a little under its underside up to the roof's top.
function fascia(s,p,q,top,under){
  s.quad([p[0],under(p[0])-.25,p[1]],[q[0],under(q[0])-.25,q[1]],[q[0],top(q[0]),q[1]],[p[0],top(p[0]),p[1]],[0,0],[1,0],[1,1],[0,1])
}
// The inside: partitions, lamps, the hall names, and every piece of the exhibition.
function room(t,g,F,yb){
  const a=frame.a,m=looks(),texts=sheet(),vit=sheet(),W=(u,v)=>world(u,v),under=u=>F+ceilingAt(u)
  for(const p of partitionWalls()){
    const h=ceilingAt(p.u)
    box(g,0xeeeae2,p.u,F+h/2,p.v,p.w,h,p.d)
    const [px,pz]=W(p.u,p.v);t.solids.push(solid(px,pz,p.w,p.d,yb+F+h,a))
  }
  // Over each opening, the name of the hall behind it, towards the way in.
  halls.forEach((h,k)=>{
    const u=partitions[k],top=Math.min(4.6,ceilingAt(u)-.8)
    box(g,0xeeeae2,u,F+(top+.5+ceilingAt(u))/2,(aisle.v0+aisle.v1)/2,thick,ceilingAt(u)-top-.5,aisle.v1-aisle.v0)
    sign(g,h.name,u-thick/2-.02,F+top+1,(aisle.v0+aisle.v1)/2,7,.9,'#1f2326','#f4f1ea').rotation.y=-Math.PI/2
  })
  sign(g,'PÜSINÄITUS',partitions[0]-thick/2-.02,F+Math.min(4.6,ceilingAt(partitions[0])-.8)+2.1,(aisle.v0+aisle.v1)/2,5,.7,'#a03c2a','#ffffff').rotation.y=-Math.PI/2
  // Lamps in rows under the ceiling.
  for(let u=-64;u<east-2;u+=8){
    if(u>-34&&u<partitions[0])continue
    for(const v of [10,24,48,62])lit(g,0xfff3d6,LAMP,u,under(u)-.12,v,3,.1,.35)
  }
  for(const q of pieces)piece(t,g,q,F,yb,texts,vit)
  g.add(texts.mesh(m.texts),vit.mesh(m.vitrine))
}
// One text panel's face: the cell of panels[i] on a quad of w x h, its middle at (u, y, v), facing face.
function text(s,i,u,y,v,face,w,h){
  const r=[face[1],-face[0]],c0=(i%COLS)/COLS,c1=(i%COLS+1)/COLS,r1=1-Math.floor(i/COLS)/ROWS,r0=1-(Math.floor(i/COLS)+1)/ROWS
  const P=(k,l)=>[u+r[0]*k*w/2,y+l*h/2,v+r[1]*k*w/2]
  s.quad(P(-1,-1),P(1,-1),P(1,1),P(-1,1),[c0,r0],[c1,r0],[c1,r1],[c0,r1])
}
// A glass hood: the four sides and the top of a box.
function hood(s,u,y0,v,w,h,d){
  const A=[u-w/2,v-d/2],B=[u+w/2,v-d/2],C=[u+w/2,v+d/2],D=[u-w/2,v+d/2],y1=y0+h
  for(const [p,q] of [[A,B],[B,C],[C,D],[D,A]])s.quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],[0,0],[1,0],[1,1],[0,1])
  s.quad([A[0],y1,A[1]],[B[0],y1,B[1]],[C[0],y1,C[1]],[D[0],y1,D[1]],[0,0],[1,0],[1,1],[0,1])
}
// The things in the cases, small and plain.
const things={
  vikat:(g,u,y,v)=>{box(g,0x7a5634,u,y+.04,v,1,.05,.05);box(g,0x9aa0a4,u+.45,y+.04,v+.12,.06,.03,.3)},
  reha:(g,u,y,v)=>{box(g,0x8a6a40,u,y+.04,v,1,.05,.05);box(g,0x8a6a40,u-.45,y+.04,v,.06,.05,.45)},
  kirves:(g,u,y,v)=>{box(g,0x7a5634,u,y+.04,v,.6,.05,.06);box(g,0x777d82,u+.28,y+.06,v,.12,.1,.2)},
  vokk:(g,u,y,v)=>{cyl(g,0x8a5a30,u,y+.3,v,.5,.04,.5).rotation.x=Math.PI/2;box(g,0x7a5634,u,y+.1,v,.5,.08,.2)},
  kapp:(g,u,y,v)=>{box(g,0x9c4a2a,u,y+.18,v,.4,.36,.28);box(g,0xd9b45e,u,y+.2,v+.15,.3,.04,.01)},
  vöö:(g,u,y,v)=>{box(g,0xb3262e,u,y+.02,v,.9,.02,.08);box(g,0x2a5a3a,u,y+.03,v,.9,.01,.03)},
  kannel:(g,u,y,v)=>{box(g,0xa8743c,u,y+.05,v,.7,.08,.24);for(let k=0;k<5;k++)box(g,0xe0d8c0,u,y+.1,v-.08+k*.04,.6,.005,.005)},
  kirst:(g,u,y,v)=>{box(g,0x6b3f22,u,y+.18,v,.6,.32,.36);box(g,0xd2a24c,u,y+.36,v,.62,.04,.38)},
  noodid:(g,u,y,v)=>{box(g,0xf3efe2,u,y+.01,v,.3,.01,.42);box(g,0x2a2a2a,u,y+.02,v,.22,.004,.02)},
  lipp:(g,u,y,v)=>{for(const [k,c] of [[0,0x0072ce],[1,0x111111],[2,0xffffff]])box(g,c,u,y+.02+k*.01,v-.12+k*.12,.6,.01,.12)},
  pärg:(g,u,y,v)=>{cyl(g,0x4f7a32,u,y+.04,v,.4,.06,.4);for(const k of [-1,1])orb(g,0xd8c34a,u+k*.12,y+.08,v,.07,.07,.07)},
  märk:(g,u,y,v)=>{cyl(g,0xc9a24a,u,y+.01,v,.12,.02,.12)},
  raadio:(g,u,y,v)=>{box(g,0x5a3e2a,u,y+.15,v,.5,.3,.22);box(g,0xc8b48a,u-.08,y+.15,v+.115,.26,.18,.01)},
  kirjutusmasin:(g,u,y,v)=>{box(g,0x2f3a34,u,y+.08,v,.45,.16,.36);cyl(g,0x1c1c1c,u,y+.2,v-.12,.05,.4,.05).rotation.z=Math.PI/2},
  telefon:(g,u,y,v)=>{box(g,0x1b1b1b,u,y+.06,v,.22,.12,.2);box(g,0x1b1b1b,u,y+.15,v,.26,.05,.06)},
  pass:(g,u,y,v)=>{box(g,0x7a1f1f,u,y+.01,v,.14,.02,.2)},
  kroon:(g,u,y,v)=>{for(let k=0;k<3;k++)box(g,[0x8ab0c8,0xc8a46a,0x9a7aa8][k],u-.2+k*.2,y+.01+k*.004,v,.16,.004,.08)},
  mikrofon:(g,u,y,v)=>{cyl(g,0x2a2a2a,u,y+.12,v,.03,.24,.03);orb(g,0x3a3a3a,u,y+.27,v,.08,.1,.08);cyl(g,0x2a2a2a,u,y+.01,v,.14,.02,.14)},
  paberirull:(g,u,y,v)=>{cyl(g,0xf6f6f2,u,y+.06,v,.12,.12,.12).rotation.x=Math.PI/2}
}
function piece(t,g,q,F,yb,texts,vit){
  const a=frame.a,[x,z]=world(q.u,q.v),y=F
  const solidHere=h=>t.solids.push(solid(x,z,q.w,q.d,yb+F+h,a))
  if(q.kind==='panel'){
    // A free-standing board on two feet, its text towards the visitor.
    const long=q.w>q.d?q.w:q.d
    box(g,0x30343a,q.u,y+1.5,q.v,q.w,1.8,q.d)
    for(const k of [-1,1]){const du=q.w>q.d?k*(long/2-.3):0,dv=q.w>q.d?0:k*(long/2-.3);box(g,0x30343a,q.u+du,y+.3,q.v+dv,.12,.6,.12)}
    const off=(q.w>q.d?q.d:q.w)/2+.012
    text(texts,q.text,q.u+q.face[0]*off,y+1.5,q.v+q.face[1]*off,q.face,long-.2,(long-.2)/2)
    solidHere(q.h)
  }else if(q.kind==='case'){
    box(g,0x3a3d40,q.u,y+.45,q.v,q.w,.9,q.d)
    box(g,0xefece4,q.u,y+.905,q.v,q.w-.06,.01,q.d-.06)
    const n=q.items.length
    q.items.forEach((k,i)=>things[k]?.(g,q.u-q.w/2+q.w*(i+.5)/n,y+.91,q.v))
    hood(vit,q.u,y+.91,q.v,q.w-.04,q.h-.91,q.d-.04)
    solidHere(q.h)
  }else if(q.kind==='forms'){
    // A dress form with a folk costume: no head, no face.
    const skirt=[0xb3262e,0x2f5d8a,0x8a3a5a,0x3a6a3a,0xc06a2a][(Math.round(q.u)%5+5)%5]
    cyl(g,0x3a3d40,q.u,y+.04,q.v,.5,.08,.5);cyl(g,0x3a3d40,q.u,y+.5,q.v,.04,.9,.04)
    spire(g,skirt,q.u,y+.75,q.v,.62,.9,.62);cyl(g,0xf4f1e8,q.u,y+1.38,q.v,.36,.42,.3)
    box(g,0xd2a24c,q.u,y+1.18,q.v,.4,.06,.34);cyl(g,0x8a8478,q.u,y+1.63,q.v,.1,.1,.1)
    solidHere(q.h)
  }else if(q.kind==='model')model(t,g,q,F,yb,solidHere)
  else if(q.kind==='desk'){
    box(g,0xc9c3b6,q.u,y+q.h/2,q.v,q.w,q.h,q.d);box(g,0x3a3d40,q.u,y+q.h+.03,q.v,q.w+.1,.06,q.d+.1)
    for(const k of [-2,0,2])box(g,0x1e2226,q.u+k,y+q.h+.25,q.v-.1,.4,.3,.05)
    box(g,0x3a3d40,q.u,y+3.3,q.v,q.w,.06,.06)
    sign(g,'PILETID · KASSA',q.u,y+2.9,q.v+.05,4,.6,'#1f2326','#f4f1ea')
    solidHere(q.h)
  }else if(q.kind==='cafe'){
    box(g,0x6e4a2e,q.u,y+q.h/2,q.v,q.w,q.h,q.d);box(g,0xe8e2d4,q.u,y+q.h+.03,q.v,q.w+.08,.06,q.d+.08)
    box(g,0x3a3d40,q.u+2.5,y+q.h+.25,q.v,.5,.45,.45);box(g,0xcfe3ec,q.u-1.5,y+q.h+.18,q.v,1.4,.3,.5)
    for(let k=0;k<3;k++)orb(g,[0xf0c8a0,0x7b4a2a,0xf2e6c8][k],q.u-2+k*.5,y+q.h+.12,q.v,.22,.14,.22)
    box(g,0x5b3b25,q.u,y+2.1,q.v+.8,q.w,.06,.3)
    sign(g,'KOHVIK',q.u,y+2.9,q.v+.95,3,.6,'#5b2b1a','#ffe6ab').rotation.y=Math.PI
    solidHere(q.h)
  }else if(q.kind==='table'){
    cyl(g,0x2b2b2b,q.u,y+q.h/2,q.v,.08,q.h,.08);cyl(g,0xe8e2d4,q.u,y+q.h,q.v,q.w,.05,q.d)
    solidHere(q.h)
  }else if(q.kind==='bench'){
    const r=a+(q.face>0?Math.PI:0)
    furnish(group(g,q.u,y,q.v,q.face>0?Math.PI:0),1)
    t.props.push(slab(x,z,.62,1.9,yb+y+.9,r))
    ;(t.benches??=[]).push(seat(x,z,r,0,0,yb+y+.555,1.82,Math.PI/2))
  }
}
// The big pieces: a farmhouse model, the song festival stage, a room of a Soviet-era flat, flags of the restored
// state, a jet of the old airfield, the choir's steps and the barricades of August 1991.
function model(t,g,q,F,yb,solidHere){
  const {u,v,w,d}=q,y=F
  if(q.model==='rehi'){
    box(g,0x6d6a63,u,y+.3,v,w,.6,d)
    box(g,0x7a5a3a,u,y+1.25,v,w-3,1.3,d-2.4)
    for(const k of [-1,1]){const r=box(g,0x9b8a5a,u,y+2.35,v+k*(d-2.4)/4,w-2.4,.18,(d-2.4)/2+.7);r.rotation.x=k*.72}
    box(g,0x3a2a1a,u-1,y+1.1,v+(d-2.4)/2+.01,.5,.9,.04)
    box(g,0x5c4a3a,u+2,y+1.3,v+(d-2.4)/2+.01,.4,.3,.04)
  }else if(q.model==='lava'){
    box(g,0x6d6a63,u,y+.25,v,w,.5,d)
    // The arched shell over the stage in slats, the choir's steps under it.
    for(let k=0;k<=8;k++){const th=Math.PI*k/8,o=box(g,0xf2f1ea,u+Math.cos(th)*4,y+.5+Math.sin(th)*2.6,v-1.6,.9,.12,2.6);o.rotation.z=th-Math.PI/2;o.rotation.x=-.25}
    for(let k=0;k<3;k++)box(g,0xd8d4c8,u,y+.6+k*.2,v-1+k*.5,7-k,.2,.5)
  }else if(q.model==='tuba'){
    box(g,0x8a3a2a,u,y+.01,v,w-2,.02,d-1.4)
    box(g,0xd8cfa8,u,y+1.3,v-d/2+.1,w,2.6,.1)
    box(g,0xa23a32,u,y+1.5,v-d/2+.17,3,1.6,.04)
    box(g,0x5a4632,u-1.6,y+.4,v-d/2+.8,2.2,.8,.9)
    box(g,0x3a2e24,u+2.4,y+.45,v-d/2+.6,1.2,.9,.6);box(g,0x22262a,u+2.4,y+1.05,v-d/2+.6,.8,.6,.5)
    box(g,0x7d8a90,u+2.4,y+1.05,v-d/2+.86,.6,.42,.02)
  }else if(q.model==='lipud'){
    for(const k of [-2,0,2]){
      cyl(g,0xd8d8d0,u+k,y+2.2,v,.06,4.4,.06)
      for(const [i,c] of [[0,0x0072ce],[1,0x111111],[2,0xffffff]])box(g,c,u+k+.85,y+3.9-i*.36,v,1.6,.36,.02)
    }
  }else if(q.model==='kooripink'){
    for(let k=0;k<3;k++)box(g,0xcfc8b8,u,y+.25+k*.4,v-1+k*1,w-k,.5+k*.4,.9)
    box(g,0x5b3b25,u,y+.2,v-d/2-.2,1.2,.4,.8)
  }else if(q.model==='lennuk'){
    box(g,0x6d6a63,u,y+.1,v,w,.2,d)
    const c=0x7d8577,o=cyl(g,c,u,y+1.6,v,.9,9,.9);o.rotation.z=Math.PI/2
    spire(g,c,u-5.1,y+1.6,v,.9,1.4,.9).rotation.z=Math.PI/2
    box(g,c,u+.5,y+1.4,v,2.4,.14,6.8);box(g,c,u+4,y+1.7,v,1.2,.1,2.8);box(g,c,u+4.1,y+2.5,v,1.3,1.6,.12)
    box(g,0x22313a,u-3.4,y+2.1,v,1.4,.4,.6)
    for(const k of [-1,1])cyl(g,0x3a3d40,u+.6,y+.7,v+k*1.4,.08,1.1,.08)
    cyl(g,0x3a3d40,u-3.8,y+.7,v,.08,1.1,.08)
  }else if(q.model==='barrikaad'){
    for(let k=0;k<5;k++)box(g,0x9a978f,u-3.2+k*1.6,y+.5,v+(k%2)*.4-.2,1.4,1,1)
    for(const k of [-1,1])cyl(g,0x1c1c1c,u+k*1.2,y+1.15,v,.8,.3,.8)
  }
  solidHere(q.h)
}
// The runway past Ermi street, laid over the ground in 12 m cells by whichever tile holds each cell, with the
// threshold's stripes at its west end.
function runwayOn(t){
  // Most tiles are nowhere near it.
  const [cu,cv]=local(t.x,t.z)
  if(cu<runway[0].u0-260||cu>runway.at(-1).u1+260||cv<-260||cv>330)return
  const c=counted(),p=counted(),mine=(u,v)=>{const [x,z]=world(u,v);return Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z}
  const P=(u,v,lift)=>{const [x,z]=world(u,v);return [x-t.x,t.height(x,z)+lift,z-t.z]}
  for(const r of runway){
    const nu=Math.ceil((r.u1-r.u0)/12),nv=Math.ceil((r.v1-r.v0)/8)
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const u0=r.u0+(r.u1-r.u0)*i/nu,u1=r.u0+(r.u1-r.u0)*(i+1)/nu,v0=r.v0+(r.v1-r.v0)*j/nv,v1=r.v0+(r.v1-r.v0)*(j+1)/nv
      if(!mine((u0+u1)/2,(v0+v1)/2))continue
      c.quad(P(u0,v0,.1),P(u0,v1,.1),P(u1,v1,.1),P(u1,v0,.1),[u0/7.5,v0/7.5],[u0/7.5,v1/7.5],[u1/7.5,v1/7.5],[u1/7.5,v0/7.5])
    }
  }
  for(const [u0,u1,v] of threshold)for(let k=0;k<3;k++){
    const a=u0+(u1-u0)*k/3,b=u0+(u1-u0)*(k+1)/3
    if(!mine((a+b)/2,v))continue
    p.quad(P(a,v-.9,.13),P(a,v+.9,.13),P(b,v+.9,.13),P(b,v-.9,.13),[0,0],[0,1],[1,1],[1,0])
  }
  if(!c.count())return
  const g=group(t.g,t.x,0,t.z),m=looks()
  for(const [s,mat] of [[c,m.concrete],[p,m.paint]])if(s.count()){const o=s.mesh(mat);o.castShadow=false;g.add(o)}
}
// A sheet that knows how many quads it holds.
function counted(){const s=sheet();let n=0;const quad=s.quad;return Object.assign(s,{quad(...a){n++;quad(...a)},count:()=>n})}
// Built by the tile holding the middle of the part one walks in; the runway by the tiles it lies on.
export function erm(t){
  // B1612's way: the tiles' trees, bushes, benches, lamps and bins keep off the museum, its canopy and the runway.
  for(const c of clears)if(Math.abs(t.x-c[0])<155+c[2]&&Math.abs(t.z-c[1])<155+c[2])t.keep?.push(c)
  if(t.x===owner[0]&&t.z===owner[1])house(t)
  runwayOn(t)
}
