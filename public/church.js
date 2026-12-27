// B1456: a church from its landmarks.json plan (landmark-rules.js): limestone walls with two tiers of round-arched
// windows, a nave and a transept under steep dark gabled roofs, a half-round apse, and two front towers with
// belfry openings and pointed spires. Walls, gables, roofs and trim are one sheet each.
import {T,group,box} from './art.js'
import {paint,sheet} from './rita-art.js'
import {churchAt,churchPlan} from './landmark-rules.js'

const px=32,mats=new Map()
const once=(key,make)=>mats.get(key)||mats.set(key,make()).get(key)
const courses=(x,w,h,c)=>{
  x.fillStyle=c;x.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=px*.4){x.fillStyle='rgba(120,110,90,.22)';x.fillRect(0,y,w,1);for(let u=(y/(px*.4)%2)*px*.5;u<w;u+=px)x.fillRect(u,y,1,px*.4)}
}
// B1607: or pointed (gothic): two arcs meeting over the middle.
const arch=(x,cx,top,r,bottom,pointed=false)=>{
  x.beginPath();x.moveTo(cx-r,bottom)
  if(pointed){const k=top+r*1.6;x.lineTo(cx-r,k);x.quadraticCurveTo(cx-r,k-r*1.1,cx,top);x.quadraticCurveTo(cx+r,k-r*1.1,cx+r,k)}
  else{x.lineTo(cx-r,top+r);x.arc(cx,top+r,r,Math.PI,0)}
  x.lineTo(cx+r,bottom);x.fill()
}
// One bay 4.5 m wide and 8 m tall: a round-arched window from 1.6 m to 7 m in a deeper frame.
// B1607: gothic, pointed windows; open, a ruin's empty window holes (cut out of the wall, seen through).
const bays=(c,gothic=false,open=false)=>once('bay'+c+gothic+open,()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,alphaTest:open?.5:0,map:paint(4.5*px,8*px,(x,w,h)=>{
  courses(x,w,h,c)
  x.fillStyle=gothic?'rgba(120,70,55,.9)':'rgba(150,138,112,.9)';arch(x,w/2,h-7.3*px,.95*px,h-1.4*px,gothic)
  if(open){x.globalCompositeOperation='destination-out';x.fillStyle='#000';arch(x,w/2,h-7*px,.7*px,h-1.6*px,gothic);x.globalCompositeOperation='source-over';return}
  x.fillStyle='#2b3542';arch(x,w/2,h-7*px,.7*px,h-1.6*px,gothic)
  x.fillStyle='rgba(140,150,160,.8)';for(let y=h-6.2*px;y<h-1.6*px;y+=px*.6)x.fillRect(w/2-.7*px,y,1.4*px,1);x.fillRect(w/2-1,h-6.4*px,2,4.8*px)
  x.fillStyle='rgba(210,200,178,1)';x.fillRect(w/2-1.1*px,h-1.6*px,2.2*px,.18*px)
})}))
const stone=c=>once('stone'+c,()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,map:paint(4*px,4*px,(x,w,h)=>courses(x,w,h,c))}))
// Belfry: paired arched openings under the tower's cornice, one 3.75 m bay stretched over the stage.
const belfry=(c,gothic=false)=>once('belfry'+c+gothic,()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,map:paint(3.75*px,6*px,(x,w,h)=>{
  courses(x,w,h,c)
  x.fillStyle='rgba(150,138,112,.9)';arch(x,w/2,1*px,1.2*px,4.4*px,gothic)
  x.fillStyle='#1d2127';for(const o of [-.55,.55])arch(x,w/2+o*px,1.4*px,.42*px,4.2*px,gothic)
})}))
const flat=c=>once('flat'+c,()=>new T.MeshStandardMaterial({color:c,roughness:.75,side:T.DoubleSide}))

export function* church(t,e){ // B1982: in steps
  const c=e.church,plan=churchPlan(c),[mx,mz]=e.middle,yb=Math.min(...e.outline.map(([x,z])=>t.height(x,z)))
  const g=group(t.g,mx,yb,mz),walls=sheet(),plain=sheet(),bell=sheet(),roofs=sheet(),open=sheet()
  g.name=e.name
  const P=(u,v,y)=>{const [x,z]=churchAt(c,u,v);return [x-mx,y,z-mz]}
  // A wall from (u0,v0) to (u1,v1), its texture fitted to whole bays.
  const wall=(s,[u0,v0],[u1,v1],y0,y1,bay,tall,from=0)=>{
    const len=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(len/bay)),[a,b]=[(y0-from)/tall,(y1-from)/tall]
    s.quad(P(u0,v0,y0),P(u1,v1,y0),P(u1,v1,y1),P(u0,v0,y1),[0,a],[n,a],[n,b],[0,b])
  }
  const ring=(s,pts,y0,y1,bay,tall,from)=>pts.forEach((p,i)=>i&&wall(s,pts[i-1],p,y0,y1,bay,tall,from))
  // A box of walls under a gabled roof: the ridge runs along u when along is true; gable ends in plain stone.
  function hall(u0,u1,v0,v1,eaves,ridge,along){
    ring(walls,[[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]],-.8,eaves,4.5,8)
    const [a0,a1,b0,b1]=along?[u0,u1,v0,v1]:[v0,v1,u0,u1],m=(b0+b1)/2,o=.5
    const Q=(a,b,y)=>along?P(a,b,y):P(b,a,y)
    roofs.quad(Q(a0-o,b0-o,eaves-.3),Q(a1+o,b0-o,eaves-.3),Q(a1+o,m,ridge),Q(a0-o,m,ridge),[0,0],[1,0],[1,1],[0,1])
    roofs.quad(Q(a0-o,b1+o,eaves-.3),Q(a1+o,b1+o,eaves-.3),Q(a1+o,m,ridge),Q(a0-o,m,ridge),[0,0],[1,0],[1,1],[0,1])
    for(const a of [a0,a1])plain.tri(Q(a,b0,eaves),Q(a,b1,eaves),Q(a,m,ridge),[b0/4,eaves/4],[b1/4,eaves/4],[m/4,ridge/4])
  }
  const W=c.width,{length:L,eaves:E,ridge:R}=c
  // B1607: a ruin's nave stands roofless up to c.ruin, its windows open holes; the rest (the choir) keeps its roof.
  if(c.ruin){
    ring(open,[[c.ruin,0],[0,0],[0,W],[c.ruin,W]],-.8,E,4.5,8)
    hall(c.ruin,L,0,W,E,R,true)
  }else hall(0,L,0,W,E,R,true)
  if(c.transept){const [u0,u1,v0,v1]=c.transept;hall(u0,u1,v0,v1,E,R,false)}
  yield
  // The apse: a half ring of walls behind the nave with a roof falling from its gable.
  if(c.apse){
    const r=W/2-2.5,n=6,ae=E*.75,pts=[...Array(n+1)].map((_,k)=>{const a=-Math.PI/2+Math.PI*k/n;return [L+Math.cos(a)*c.apse,W/2+Math.sin(a)*r]})
    ring(walls,pts,-.8,ae,4.5,8)
    pts.forEach((p,i)=>i&&roofs.tri(P(...pts[i-1],ae),P(...p,ae),P(L,W/2,ae+(R-E)*.8),[0,0],[1,0],[.5,1]))
    plain.quad(P(L,W/2-r,0),P(L,W/2+r,0),P(L,W/2+r,ae),P(L,W/2-r,ae),[0,0],[1,0],[1,1],[0,1])
  }
  // The towers: shafts with windows, a belfry stage, a cornice and a four-sided spire with a gilt ball and cross.
  const [side,shaft,tip]=c.towers
  // B1548: or one tower in the middle of the front, out of it by the porch (church-plan.js).
  plan.towers.forEach(({u,v},k)=>{
    // A hand's breadth proud of the nave's walls, so the faces do not fight; the belfry starts where a tier of windows ends.
    const d=.25,pts=[[u-d,v-d],[u+side+d,v-d],[u+side+d,v+side+d],[u-d,v+side+d],[u-d,v-d]],bellow=8*Math.floor((shaft-5)/8)
    ring(walls,pts,-.8,bellow,side/2,8)
    ring(bell,pts,bellow,shaft,side/2,shaft-bellow,bellow)
    const o=.6,out=[[u-o,v-o],[u+side+o,v-o],[u+side+o,v+side+o],[u-o,v+side+o],[u-o,v-o]],mu=u+side/2,mv=v+side/2
    ring(plain,out,shaft-.1,shaft+.7,4,4)
    roofs.quad(...out.slice(0,4).map(p=>P(...p,shaft+.7)),[0,0],[1,0],[1,1],[0,1])
    t.solids.push(solidOf(plan.towers[k].line,yb+shaft))
    // B1607: a tower cut off flat (a ruin) has a low parapet round its top instead of a spire.
    if(!c.spire){ring(plain,out,shaft+.7,shaft+1.6,4,4);return}
    out.forEach((p,i)=>i&&roofs.tri(P(...out[i-1],shaft+.7),P(...p,shaft+.7),P(mu,mv,tip),[0,0],[1,0],[.5,1]))
    const [x,,z]=P(mu,mv,0),a=Math.atan2(c.axis[0],c.axis[1])
    box(g,0xc9a23c,x,tip+.35,z,.6,.6,.6)
    box(g,0xc9a23c,x,tip+1.6,z,.14,2.2,.14).rotation.y=a
    box(g,0xc9a23c,x,tip+2,z,1.1,.14,.14).rotation.y=a
  })
  yield
  // The west door between the towers (or in the one tower's front), under an arch, and a round window above it.
  const f=c.single?-c.porch-.25:0,door=P(f-.12,W/2,0),turn=Math.atan2(c.axis[0],c.axis[1])
  box(g,0xb3a78d,door[0],2.9,door[2],3.6,5.8,.3).rotation.y=turn
  box(g,0x3c2a1f,...P(f-.3,W/2,2.5),2.6,5,.12).rotation.y=turn
  const rose=new T.Mesh(new T.CircleGeometry(c.single?Math.min(2.4,side/2-1):2.4,20),flat('#2b3542'));rose.position.set(...P(f-.05,W/2,c.single?Math.max(8.6,Math.min(E-2.6,shaft-12)):E-2.6));rose.rotation.y=turn+Math.PI;g.add(rose)
  t.solids.push(solidOf(e.outline,yb+E))
  yield;g.add(walls.mesh(bays(e.wall,c.gothic)))
  yield;g.add(plain.mesh(stone(e.wall)))
  yield;g.add(bell.mesh(belfry(e.wall,c.gothic)))
  yield;g.add(roofs.mesh(flat(e.roofColour)))
  if(c.ruin)g.add(open.mesh(bays(e.wall,c.gothic,true)))
}
const solidOf=(line,h)=>({line,h,minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
