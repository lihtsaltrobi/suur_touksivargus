// B1612: Tartu raudteejaam, the wooden station house of 1876 on Vaksali (tartu-jaam-rules.js): pale yellow board walls
// with white trim, the long one-storey wings under steep tin roofs, the two end pavilions and the two-storey middle with
// their gables to the square, carved brackets under the eaves, tall windows with white frames, chimneys, the TARTU
// name on both fronts and a canopy on posts along the platform. Through the doors on the square and on the platform
// one walks straight into the waiting room (tartu-jaam-hall.js): benches, the ticket window, the departures board and
// the café counter. Walls and roofs are a few sheets, the rest boxes batched with the tile.
import {T,group,box,cyl,orb,sign,lit} from './art.js'
import {paint,sheet} from './rita-art.js'
import {furnish} from './verges.js'
import {seat} from './bench-rules.js'
import {slab,post} from './props-rules.js'
import {solid} from './shapes.js'
import {ROOM,LAMP} from './lit-rules.js'
import {parts,partOf,hall,doors,canopy,posts,hallWalls,furniture,frame,world,owner,rings,thick} from './tartu-jaam-rules.js'

// The waiting room's floor level once its tile has built it, for the room's walk-in (tartu-jaam-hall.js).
export const built={y0:null}
const trim=0xf6f3ea,glass=0x2b3a46,tin=0x5f676c,plinth=0x8d8a84,brick=0x9a4a36,wood=0x7a5234
let mats
function looks(){
  return mats??={
    // Pale yellow clapboards, 16 cm a board with a shadow line, a white corner board at every metre's repeat edge
    // is left to the boxes: uv in metres over 2 x 2.
    boards:new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide,map:paint(128,128,(c,w,h)=>{
      c.fillStyle='#ecdfaa';c.fillRect(0,0,w,h)
      for(let i=0;i<12;i++){const y=i*h/12;c.fillStyle='rgba(120,96,40,.22)';c.fillRect(0,y,w,2);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(0,y+2,w,2)}
      c.fillStyle='rgba(120,96,40,.08)';for(let i=0;i<3;i++)c.fillRect(i*w/3+13,0,1,h)
    })}),
    tin:new T.MeshStandardMaterial({color:tin,roughness:.6,metalness:.25,side:T.DoubleSide}),
    canopy:new T.MeshStandardMaterial({color:0x6c6f6e,roughness:.7,metalness:.2,side:T.DoubleSide}),
    board:new T.MeshBasicMaterial({map:paint(512,256,(c,w,h)=>{
      c.fillStyle='#10161d';c.fillRect(0,0,w,h)
      c.fillStyle='#ffcf4a';c.font='700 30px Arial';c.fillText('VÄLJUMINE · DEPARTURES',18,38)
      const rows=[['07:12','Tallinn','1'],['08:05','Valga','2'],['09:40','Elva','1'],['11:18','Jõgeva','1'],['12:30','Koidula','2'],['14:02','Tallinn','1']]
      c.font='600 26px Arial'
      rows.forEach(([t,to,pl],i)=>{const y=78+i*29;c.fillStyle='#e9eef2';c.fillText(t,18,y);c.fillText(to,120,y);c.fillStyle='#8fd0ff';c.fillText('perroon '+pl,360,y)})
    },false)})
  }
}
// Two pitched slopes from the eaves y (overhang o) to the ridge, along u or v, and the gable triangles at its ends in
// the board walls (each end only where no taller part stands against it).
function roof(r,walls,p,y,o,ends){
  const {u0,u1,v0,v1,rise}=p,along=p.ridge==='u',half=(along?v1-v0:u1-u0)/2,drop=o*rise/half
  const [a0,a1]=along?[u0-ends[0],u1+ends[1]]:[v0-ends[0],v1+ends[1]],c=along?(v0+v1)/2:(u0+u1)/2
  const P=(a,b,h)=>along?[a,h,b]:[b,h,a],slope=Math.hypot(half+o,rise+drop)
  for(const d of [-1,1]){const e=c+d*(half+o);r.quad(P(a0,e,y-drop),P(a1,e,y-drop),P(a1,c,y+rise),P(a0,c,y+rise),[0,0],[a1-a0,0],[a1-a0,slope],[0,slope])}
  const gable=a=>walls.tri(P(a,c-half,y),P(a,c+half,y),P(a,c,y+rise),[0,y/2],[2*half/2,y/2],[half/2,(y+rise)/2])
  if(!ends.gables)return
  if(ends.gables[0])gable(along?u0:v0)
  if(ends.gables[1])gable(along?u1:v1)
}
// A tall window on a wall facing n along the axis ('u' walls face ±u): white frame, glass that glows after dark, a
// mullion and a transom, a little pediment over it.
function windowOn(g,axis,at,n,s,y,w=1.05,h=2.1){
  const P=(off,ww,hh,dd,c,yy=y)=>axis==='u'?box(g,c,at+n*off,yy,s,dd,hh,ww):box(g,c,s,yy,at+n*off,ww,hh,dd)
  P(.04,w+.24,h+.24,.08,trim)
  const q=axis==='u'?lit(g,glass,ROOM,at+n*.07,y,s,.04,h-.1,w-.1):lit(g,glass,ROOM,s,y,at+n*.07,w-.1,h-.1,.04)
  q.castShadow=false
  P(.1,.07,h-.1,.05,trim);P(.1,w-.1,.06,.05,trim,y+h*.22)
  P(.09,w+.5,.14,.2,trim,y+h/2+.22);P(.11,w+.2,.1,.24,trim,y-h/2-.08)
}
// Carved brackets under the eaves along a wall facing n: a little post and a sloping strut every 1.4 m.
function brackets(g,axis,at,n,s0,s1,y){
  for(let s=s0+.6;s<=s1-.5;s+=1.4){
    if(axis==='v'){
      box(g,trim,s,y-.35,at+n*.06,.1,.6,.12)
      const k=box(g,trim,s,y-.2,at+n*.28,.1,.08,.55);k.rotation.x=-n*.55
    }else{
      box(g,trim,at+n*.06,y-.35,s,.12,.6,.1)
      const k=box(g,trim,at+n*.28,y-.2,s,.55,.08,.1);k.rotation.z=n*.55
    }
  }
}
function house(t){
  const {x,z,a}=frame,corners=parts.flatMap(p=>[[p.u0,p.v0],[p.u1,p.v0],[p.u1,p.v1],[p.u0,p.v1],[(p.u0+p.u1)/2,(p.v0+p.v1)/2]])
  const grounds=corners.map(([u,v])=>t.height(...world(u,v))),yb=Math.min(...grounds)
  // The floor stands a little over the highest ground under the house: a plinth all round.
  const f=+(Math.max(...grounds)-yb+.15).toFixed(2),g=group(t.g,x,yb,z,a),m=looks()
  g.name='Tartu raudteejaam'
  built.y0=yb+f
  const walls=sheet(),tins=sheet()
  const wallsOf=p=>{
    const E=f+p.eaves,Q=(u0,v0,u1,v1)=>{const l=Math.hypot(u1-u0,v1-v0);walls.quad([u0,-.6,v0],[u1,-.6,v1],[u1,E,v1],[u0,E,v0],[0,-.3],[l/2,-.3],[l/2,E/2],[0,E/2])}
    Q(p.u0,p.v0,p.u1,p.v0);Q(p.u1,p.v0,p.u1,p.v1);Q(p.u1,p.v1,p.u0,p.v1);Q(p.u0,p.v1,p.u0,p.v0)
    box(g,plinth,(p.u0+p.u1)/2,(f-.6)/2+.1,(p.v0+p.v1)/2,p.u1-p.u0+.12,f+.6,p.v1-p.v0+.12)
    box(g,trim,(p.u0+p.u1)/2,f+.3,(p.v0+p.v1)/2,p.u1-p.u0+.08,.22,p.v1-p.v0+.08) // the skirting board
    box(g,trim,(p.u0+p.u1)/2,E-.12,(p.v0+p.v1)/2,p.u1-p.u0+.1,.24,p.v1-p.v0+.1) // the frieze under the eaves
    for(const [u,v] of [[p.u0,p.v0],[p.u1,p.v0],[p.u0,p.v1],[p.u1,p.v1]])box(g,trim,u,f+p.eaves/2,v,.22,p.eaves,.22)
  }
  for(const p of parts)wallsOf(p)
  // Roofs: the wings run into the pavilions' slopes (as far as their ridge meets them) and stop at the middle's wall.
  const W=partOf('west'),E=partOf('east'),Cn=partOf('centre'),into=p=>(f+partOf('wingW').eaves+partOf('wingW').rise-(f+p.eaves))*((p.u1-p.u0)/2)/p.rise
  roof(tins,walls,W,f+W.eaves,.45,Object.assign([.45,.45],{gables:[1,1]}))
  roof(tins,walls,E,f+E.eaves,.45,Object.assign([.45,.45],{gables:[1,1]}))
  roof(tins,walls,Cn,f+Cn.eaves,.5,Object.assign([.5,.5],{gables:[1,1]}))
  roof(tins,walls,partOf('wingW'),f+partOf('wingW').eaves,.45,[into(W),0])
  roof(tins,walls,partOf('wingE'),f+partOf('wingE').eaves,.45,[0,into(E)])
  g.add(walls.mesh(m.boards),tins.mesh(m.tin))
  for(const p of [W,E,Cn])box(g,0x4d5458,(p.u0+p.u1)/2,f+p.eaves+p.rise+.05,(p.v0+p.v1)/2,.28,.12,p.v1-p.v0+1)
  for(const p of [partOf('wingW'),partOf('wingE')])box(g,0x4d5458,(p.u0+p.u1)/2,f+p.eaves+p.rise+.05,(p.v0+p.v1)/2,p.u1-p.u0,.12,.28)
  // White bargeboards along the gables' rakes, a finial at the top.
  for(const p of [W,E,Cn]){
    const half=(p.u1-p.u0)/2,mid=(p.u0+p.u1)/2,len=Math.hypot(half+.4,p.rise+.4*p.rise/half),tilt=Math.atan2(p.rise,half)
    for(const v of [p.v0-.42,p.v1+.42])for(const d of [-1,1]){
      const k=box(g,trim,mid+d*half/2,f+p.eaves+p.rise/2-.12,v,len,.28,.08);k.rotation.z=-d*tilt
    }
    for(const v of [p.v0-.45,p.v1+.45]){cyl(g,trim,mid,f+p.eaves+p.rise+.35,v,.12,.8,.12);orb(g,trim,mid,f+p.eaves+p.rise+.8,v,.2,.2,.2)}
  }
  // Carved brackets under the eaves of the wings, both sides, and of the pavilions' outer ends.
  for(const p of [partOf('wingW'),partOf('wingE')])for(const [v,n] of [[p.v0,-1],[p.v1,1]])brackets(g,'v',v,n,p.u0,p.u1,f+p.eaves)
  brackets(g,'u',W.u0,-1,W.v0,W.v1,f+W.eaves);brackets(g,'u',E.u1,1,E.v0,E.v1,f+E.eaves)
  // Chimneys of red brick on the wings' ridges and the pavilions.
  for(const [u,p] of [[-13,'wingW'],[-7.5,'wingW'],[9,'wingE'],[15,'wingE'],[-23.2,'west'],[24.75,'east']]){
    const q=partOf(p),top=f+q.eaves+q.rise+1.1,v=q.ridge==='u'?(q.v0+q.v1)/2:(q.v0+q.v1)/2+2.2
    box(g,brick,u,top-1.2,v,.7,2.4,.9);box(g,0x6f3628,u,top+.05,v,.85,.12,1.05)
  }
  // Windows: tall ones along the wings and pavilions, two storeys in the middle, none where a door is.
  const ground=f+1.65
  for(const p of [partOf('wingW'),partOf('wingE')])for(let u=p.u0+1.6;u<p.u1-1;u+=2.7)for(const [v,n] of [[p.v0,-1],[p.v1,1]])windowOn(g,'v',v,n,u,ground)
  for(const p of [W,E]){
    for(const [v,n] of [[p.v0,-1],[p.v1,1]])for(const k of [-1,0,1])windowOn(g,'v',v,n,(p.u0+p.u1)/2+k*2.9,ground)
    for(const [v,n] of [[p.v0,-1],[p.v1,1]])windowOn(g,'v',v,n,(p.u0+p.u1)/2,f+p.eaves+1.5,.8,1.3) // the attic window in the gable
    const [end,n]=p===W?[p.u0,-1]:[p.u1,1]
    for(let v=p.v0+2.2;v<p.v1-1.5;v+=3)windowOn(g,'u',end,n,v,ground)
  }
  for(const [v,n] of [[Cn.v0,-1],[Cn.v1,1]]){
    for(const u of [-2.65,3.55])windowOn(g,'v',v,n,u,ground)
    for(const u of [-2.65,3.55])windowOn(g,'v',v,n,u,f+6.2,1,1.8)
    windowOn(g,'v',v,n,.45,f+Cn.eaves+1.4,.9,1.1) // the gable's window
  }
  for(const [u,n] of [[Cn.u0,-1],[Cn.u1,1]])windowOn(g,'u',u,n,-9.1,ground)
  // The doors: open double doorways with dark frames, a little roof over the square's on carved brackets, a step.
  for(const d of doors){
    const o=d.v+d.n*.08
    for(const s of [-1,1])box(g,0x4a3222,d.u+s*(d.w/2+.08),f+d.h/2,o,.16,d.h,.2)
    box(g,0x4a3222,d.u,f+d.h+.08,o,d.w+.32,.16,.2)
    box(g,trim,d.u,f+d.h+.55,d.v+d.n*.1,d.w+.6,.6,.08) // the fanlight's frame over the door
    lit(g,glass,ROOM,d.u,f+d.h+.55,d.v+d.n*.13,d.w+.3,.42,.03)
    if(f>.08)box(g,plinth,d.u,f/2-.05,d.v+d.n*.4,d.w+.8,f+.1,.8)
    if(d.n<0){
      const k=box(g,tin,d.u,f+d.h+1,d.v-.75,d.w+1.6,.08,1.7);k.rotation.x=-.28
      for(const s of [-1,1]){const b=box(g,trim,d.u+s*(d.w/2+.5),f+d.h+.6,d.v-.45,.1,.08,.95);b.rotation.x=.6}
    }
  }
  // The name on both fronts of the middle, between its storeys.
  for(const [v,n] of [[Cn.v0,-1],[Cn.v1,1]]){
    const s=sign(g,'TARTU',.45,f+4.75,v+n*.14,3.8,.85,'#f6f3ea','#1f3550');s.rotation.y=n<0?Math.PI:0
    box(g,0x1f3550,.45,f+4.75,v+n*.1,4,1,.06)
  }
  // The canopy along the platform: tin sloping off the walls, a white fascia, posts with carved knee braces.
  const C=canopy,cs=sheet(),y0=f+C.y,y1=f+C.y-C.fall
  // In three pieces, so that none of it shows inside the waiting room behind the middle's wall.
  for(const [u0,u1,v0] of [[C.u0,Cn.u0,C.v0],[Cn.u0,Cn.u1,Cn.v1],[Cn.u1,C.u1,C.v0]]){
    const ya=y0-C.fall*(v0-C.v0)/(C.v1-C.v0)
    cs.quad([u0,ya,v0],[u1,ya,v0],[u1,y1,C.v1],[u0,y1,C.v1],[0,0],[u1-u0,0],[u1-u0,C.v1-v0],[0,C.v1-v0])
  }
  g.add(cs.mesh(m.canopy))
  box(g,trim,(C.u0+C.u1)/2,y1-.12,C.v1,C.u1-C.u0,.32,.08)
  for(const [u,v] of posts){
    const top=f+C.y-C.fall*(v-C.v0)/(C.v1-C.v0)
    box(g,trim,u,top/2,v,.2,top,.2)
    for(const d of [-1,1]){const k=box(g,trim,u+d*.45,top-.45,v,.9,.08,.1);k.rotation.z=d*.7}
    const k=box(g,trim,u,top-.45,v-.45,.1,.08,.9);k.rotation.x=.7
  }
  // The solids: the wings and pavilions whole, the middle part as its walls with the doors open, the canopy's posts.
  for(const r of rings){const p=partOf(r.id),xs=r.line.map(q=>q[0]),zs=r.line.map(q=>q[1])
    t.solids.push({line:r.line,h:yb+f+p.eaves+p.rise,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})}
  for(const w of hallWalls()){const [wx,wz]=world(w.u,w.v);t.solids.push(solid(wx,wz,w.w,w.d,yb+f+Cn.eaves,a))}
  for(const [u,v] of posts){const [px,pz]=world(u,v);t.props.push(post(px,pz,.12,yb+f+C.y))}
  // Under the canopy and the room's ceiling no snow or rain falls (B1465).
  const cover=(u0,u1,v0,v1,h)=>{const [cx,cz]=world((u0+u1)/2,(v0+v1)/2);(t.covers??=[]).push(solid(cx,cz,u1-u0,v1-v0,h,a))}
  cover(C.u0,C.u1,C.v0,C.v1,yb+f+C.y-C.fall)
  cover(Cn.u0,Cn.u1,Cn.v0,Cn.v1,yb+f+hall.h)
  room(t,g,f,yb)
}
// The waiting room: a wooden floor, plaster walls over a panelled dado, a ceiling with lamps; the furniture of the rules.
function room(t,g,f,yb){
  const H=hall,a=frame.a,m=looks(),plaster=0xf1ead8,dado=0x8a6440,cu=(H.u0+H.u1)/2,cv=(H.v0+H.v1)/2
  box(g,0xb68a5a,cu,f-.06,cv,H.u1-H.u0,.12,H.v1-H.v0)
  box(g,plaster,cu,f+H.h+.05,cv,H.u1-H.u0,.1,H.v1-H.v0)
  // The inner faces: the long side walls whole, the end walls in two pieces beside the door and one over it.
  for(const [u,s] of [[H.u0,1],[H.u1,-1]]){box(g,plaster,u+s*.03,f+H.h/2,cv,.05,H.h,H.v1-H.v0);box(g,dado,u+s*.05,f+.55,cv,.04,1.1,H.v1-H.v0)}
  for(const d of doors){
    const v=d.n<0?H.v0+.03:H.v1-.03,l=d.u-d.w/2-H.u0,r=H.u1-d.u-d.w/2
    box(g,plaster,H.u0+l/2,f+H.h/2,v,l,H.h,.05);box(g,plaster,H.u1-r/2,f+H.h/2,v,r,H.h,.05)
    box(g,plaster,d.u,f+(d.h+H.h)/2,v,d.w,H.h-d.h,.05)
    box(g,dado,H.u0+l/2,f+.55,v-d.n*.02,l,1.1,.04);box(g,dado,H.u1-r/2,f+.55,v-d.n*.02,r,1.1,.04)
    // The windows beside the door as seen from inside.
    for(const u of [-2.65,3.55])lit(g,0x9fb7c4,ROOM,u,f+1.65,v-d.n*.03,.95,2,.03)
    // A doormat.
    box(g,0x3c3b38,d.u,f+.01,v-d.n*.9,d.w,.02,1.2)
  }
  for(const u of [H.u0,H.u1])lit(g,0x9fb7c4,ROOM,u+(u<0?.04:-.04),f+1.65,-9.1,.03,2,.95)
  // Lamps hanging from the ceiling along the way through.
  for(const v of [-8,-3,2,6]){cyl(g,0x2b2b2b,.45,f+H.h-.35,v,.03,.7,.03);lit(g,0xfff1c8,LAMP,.45,f+H.h-.75,v,.45,.22,.45)}
  // A clock over the platform door.
  cyl(g,0xf8f6ef,.45,f+3.55,H.v1-.08,.7,.06,.7).rotation.x=Math.PI/2
  box(g,0x1a1a1a,.45,f+3.65,H.v1-.12,.04,.25,.02);box(g,0x1a1a1a,.53,f+3.55,H.v1-.12,.2,.035,.02)
  for(const q of furniture){
    if(q.kind==='bench'){
      const r=a+(q.face>0?Math.PI:0),[x,z]=world(q.u,q.v),y=yb+f
      furnish(group(g,q.u,f,q.v,q.face>0?Math.PI:0),1)
      t.props.push(slab(x,z,.62,1.9,y+.9,r))
      ;(t.benches??=[]).push(seat(x,z,r,0,0,y+.555,1.82,Math.PI/2))
      continue
    }
    const u=(q.u0+q.u1)/2,v=(q.v0+q.v1)/2,du=q.u1-q.u0,dv=q.v1-q.v0
    if(q.kind==='ticket'){
      // The ticket window: a wooden counter, glass over it to the board with PILETID.
      box(g,wood,u,f+q.top/2,v,du,q.top,dv);box(g,0x5b3b25,u+.05,f+q.top+.03,v,du+.1,.06,dv+.1)
      box(g,0xcfe3ec,u,f+q.top+.6,v,.04,1.1,dv-.2);box(g,wood,u,f+q.top+1.35,v,du,.4,dv)
      sign(g,'PILETID',q.u1+.02,f+q.top+1.35,v,2.2,.36,'#1f3550','#ffffff').rotation.y=Math.PI/2
    }else if(q.kind==='board'){
      box(g,0x222a30,u,f+(q.y0+q.top)/2,v,du,q.top-q.y0+.12,dv+.12)
      const s=new T.Mesh(new T.PlaneGeometry(dv,q.top-q.y0),m.board);s.userData.tileGeometry=true
      s.position.set(q.u0-.01,f+(q.y0+q.top)/2,v);s.rotation.y=-Math.PI/2;g.add(s)
    }else if(q.kind==='cafe'){
      // The café: its counter, a coffee machine and cakes under glass on it, a shelf and the KOHVIK sign behind.
      box(g,0x6e4a2e,u,f+q.top/2,v,du,q.top,dv);box(g,0xe8e2d4,u,f+q.top+.03,v,du+.08,.06,dv+.08)
      box(g,0x3a3d40,u+.1,f+q.top+.25,v+1.3,.45,.45,.5);box(g,0xcfe3ec,u,f+q.top+.18,v-.8,.45,.3,1.2)
      for(const k of [0,1,2])orb(g,[0xf0c8a0,0x7b4a2a,0xf2e6c8][k],u,f+q.top+.12,v-1.2+k*.4,.22,.14,.22)
      box(g,wood,H.u1-.12,f+2.2,v,.2,.06,dv-.4)
      sign(g,'KOHVIK',H.u1-.04,f+3.1,v,2.4,.5,'#5b2b1a','#ffe6ab').rotation.y=-Math.PI/2
    }else if(q.kind==='table'){
      cyl(g,0x2b2b2b,u,f+q.top/2,v,.08,q.top,.08);cyl(g,0xe8e2d4,u,f+q.top,v,du,.05,dv)
    }
    if(!q.high){const [x,z]=world(u,v);t.solids.push(solid(x,z,du,dv,yb+f+q.top,a))}
  }
}
// Built by the tile holding its middle.
export function tartuJaam(t){
  if(t.x!==owner[0]||t.z!==owner[1])return
  house(t)
}
