// B2078: draws the Victory Column's side of Vabaduse väljak (vabaduse-column-rules.js has the shapes and what of them is
// measured): the wide dark stair with its glass railings, the ditch under it, the limestone walls, the long concrete bench,
// the old stair up to Harjumägi with its lanterns and urns, the row of flags, the benches round the trees and the light
// masts (B2202: their rings of light are led-posts.js). Four meshes, made once with the tile in steps: the stone and steel, the limestone (a map of its own), the glass
// and the flags; nothing here runs in a frame, and the lamps are the city's own (t.lamps). The column is victory.js.
import {T,group,lit} from './art.js'
import {clearGlass} from './clear-glass.js'
import {flagMaterial} from './flags-art.js'
import {estonia} from './flags-rules.js'
import {terrain} from './streets.js'
import {seat} from './bench-rules.js'
import {late,finish} from './build-steps.js'
import {LAMP} from './lit-rules.js'
import {builder,courses,middle,bar,solidOf,speckle,stoneSteps,outsideSteps,holds} from './vabaduse-art.js'
import * as R from './vabaduse-rules.js'
import * as C from './vabaduse-column-rules.js'

const rgb=hex=>new T.Color(hex).toArray(),noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const dark=rgb(0x7d8084),shade=rgb(0x4c4e51),lip=rgb(0xb4b7ba),concrete=rgb(0xb4b1a6),cast=rgb(0xc9c3b1),seam=rgb(0x5a5955),steel=rgb(0xa9adb0),iron=rgb(0x4b4f53),silver=rgb(0xc3c8cc),bright=rgb(0xeef1f3),
  lime=rgb(0xf0ede6),cap=rgb(0xa5a59f),slate=rgb(0x7e8386),brown=rgb(0x7c655d),brownRise=rgb(0x67524b),brownLip=rgb(0xa8918a),flags=rgb(0x8b8a86),green=rgb(0x2f7d5b),greenDark=rgb(0x225c44),wood=rgb(0x8f6b45),white=[1,1,1]
let masonry=null
// Coursed limestone: 5 m of wall, courses of 14 to 24 cm.
export const limestone=()=>masonry||finish(limestoneSteps())
export function* limestoneSteps(){return masonry||(yield* stoneSteps(1024,masonwork,m=>masonry??=m))}
function* masonwork(g,rnd){
  g.fillStyle='#8d897f';g.fillRect(0,0,1024,1024)
  for(let y=0,n=0;y<1024;n++){
    if(late())yield
    let h=28+Math.floor(rnd()*22);if(1024-y-h<28)h=1024-y
    const from=-rnd()*90;for(let x=from;x<1024+from;){
      let w=60+rnd()*110;if(1024+from-x-w<50)w=1024+from-x
      const v=205+rnd()*46;g.fillStyle=`rgb(${v},${v-3-rnd()*5},${v-10-rnd()*12})`
      for(const o of [0,1024])g.fillRect(x+o+1.5,y+1.5,w-3,h-3)
      x+=w
    }
    y+=h
  }
  yield* speckle(g,rnd,1024,16000,.03)
}

const line=(a,b)=>s=>[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s]
// A flat-topped volume of stone: its sides from `low` and a coping over its edge.
export function volume(W,B,ring,low,top,coping=cap,over=.06,thick=.16,tint=lime){
  const m=middle(ring),wide=ring.map(p=>{const l=Math.hypot(p[0]-m[0],p[1]-m[1]);return [p[0]+(p[0]-m[0])/l*over*1.4,p[1]+(p[1]-m[1])/l*over*1.4]})
  ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],c=wide[i],d=wide[(i+1)%ring.length]
    W.upright(a,b,[low,low],[top-thick,top-thick],m,tint)
    B.upright(c,d,[top-thick,top-thick],[top,top],m,coping,.92)
    B.face([[a[0],top-thick,a[1]],[b[0],top-thick,b[1]],[d[0],top-thick,d[1]],[c[0],top-thick,c[1]]],[0,-1,0],coping,.6)
  })
  B.level(wide,top,coping)
}
export const band=(a,b,thick)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*thick/2,(b[0]-a[0])/l*thick/2];return [[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]]}

// ---- The wide stair ----
function* stair(B,L){
  const rise=C.RISE,W=C.WIDE
  for(let k=0;k<C.STEPS;k++){
    const u0=C.edgeAt(k),u1=C.edgeAt(k+1),h=C.TOP-rise*k,n=7
    for(let i=0;i<n;i++)B.level([C.at(u0,W*i/n),C.at(u1-.04,W*i/n),C.at(u1-.04,W*(i+1)/n),C.at(u0,W*(i+1)/n)],h,dark,.92+.16*noise(k,i))
    B.level([C.at(u1-.04,0),C.at(u1,0),C.at(u1,W),C.at(u1-.04,W)],h,lip)
    B.upright(C.at(u1,0),C.at(u1,W),[h-rise,h-rise],[h,h],C.at(u0-1,W/2),shade)
    if(k%7===6&&late())yield
  }
  B.level([C.at(C.edgeAt(C.STEPS),0),C.at(C.DOWN,0),C.at(C.DOWN,W),C.at(C.edgeAt(C.STEPS),W)],C.FOOT,dark)
  // The beam it rests on, seen from the ditch: its cheeks stepping with it, the underside, and the foot in the earth.
  const under=u=>C.plane(u)-C.BEAM,foot=6.45
  for(const [v,from] of [[0,1],[W,W-1]]){
    for(let k=0;k<C.STEPS;k++){const u0=C.edgeAt(k),u1=C.edgeAt(k+1),h=C.TOP-rise*k;B.upright(C.at(u0,v),C.at(u1,v),[under(u0),under(u1)],[h,h],C.at(3,from),concrete)}
    B.upright(C.at(foot,v),C.at(C.DOWN,v),[14,14],[C.FOOT,C.FOOT],C.at(3,from),concrete,.9)
  }
  const [a,b,c,d]=[C.at(C.FROM,0),C.at(foot,0),C.at(foot,W),C.at(C.FROM,W)]
  B.face([[...a],[...b],[...c],[...d]].map((p,i)=>[p[0],under(i===1||i===2?foot:C.FROM),p[1]]),[0,-1,0],concrete,.55)
  L.upright(a,d,[14,14],[21.1,21.1],C.at(-3,C.WIDE/2),lime)
  B.upright(b,c,[14.2,14.2],[under(foot),under(foot)],C.at(9,W/2),concrete,.75)
}
// ---- The ditch ----
function* ditch(B,W,street){
  const s=C.STAIRS,out=street
  const floor=(ring,h)=>courses(ring,1,0,1.5,.02,(p,n)=>courses(p,0,1,1.5,.02,(q,m)=>B.level(q,h,flags,.9+.14*noise(n,m)),q=>B.level(q,h,seam)),p=>B.level(p,h,seam))
  const h=(x,z)=>14.4+.0113*(z-479),low=R.clip(C.rings.north,(x,z)=>z-s.back)
  floor(low,h);floor(R.clip(R.clip(C.rings.north,(x,z)=>s.back-z),x=>x-s.foot),h);yield
  floor([C.at(C.FROM,0),C.at(6.45,0),C.at(6.45,C.WIDE),C.at(C.FROM,C.WIDE)],h);floor(C.rings.south,h);yield
  {const f={},at=(x,z)=>{C.find(x,z,f);return f.walk};const m=middle(C.rings.slope) // the slope in slabs that follow it
    courses(C.rings.slope,.832,-.555,1.5,0,(p,n)=>courses(p,.555,.832,1.5,.02,(q,k)=>B.level(q.map(([x,z])=>[x,z]),(x,z)=>at(x+(m[0]-x)*1e-6,z+(m[1]-z)*1e-6),flags,.9+.14*noise(n,k)),q=>B.level(q,(x,z)=>at(x+(m[0]-x)*1e-6,z+(m[1]-z)*1e-6),seam)))}
  yield
  // The steps down to the museum's door.
  const flight=(x0,x1,z0,z1,h0,h1,n)=>{for(let k=0;k<n;k++){ // rising to the east from h0 to h1
    const a=x0+(x1-x0)*k/n,b=x0+(x1-x0)*(k+1)/n,t=h0+(h1-h0)*(k+1)/n
    B.level([[a,z0],[b,z0],[b,z1],[a,z1]],t,dark,.95+.1*noise(k,n));B.upright([a,z0],[a,z1],[t-(h1-h0)/n,t-(h1-h0)/n],[t,t],[a+1,z0],shade,1.3)
  }}
  flight(s.x0,s.x1,s.z0,s.z1,s.turn,17.95,C.COUNT.down)
  const wall=(z0,z1)=>[C.corner[0]+.3148*(C.corner[1]-z0),C.corner[0]+.3148*(C.corner[1]-z1)] // where the limestone begins
  const [w0,w1]=wall(s.z0,s.z1);B.level([[w0-.05,s.z0],[s.x0,s.z0],[s.x0,s.z1],[w1-.05,s.z1]],s.turn,dark)
  for(let k=0;k<C.COUNT.turn;k++){const a=s.z1+.75*k/C.COUNT.turn,b=s.z1+.75*(k+1)/C.COUNT.turn,t=s.turn+(s.low-s.turn)*k/C.COUNT.turn,r=(s.turn-s.low)/C.COUNT.turn;B.level([[wall(a,a)[0]-.05,a],[s.x0,a],[s.x0,b],[wall(b,b)[0]-.05,b]],t,dark);B.upright([w1-.1,b],[s.x0,b],[t-r,t-r],[t,t],[s.x0,a-1],shade,1.3)}
  B.level([[wall(s.z1+.75,0)[0]-.05,s.z1+.75],[s.x0,s.z1+.75],[s.x0,s.back],[wall(s.back,0)[0]-.05,s.back]],s.low,dark)
  for(let k=0;k<C.COUNT.back;k++){const n=C.COUNT.back,a=s.x0+(s.foot-s.x0)*k/n,b=s.x0+(s.foot-s.x0)*(k+1)/n,t=s.low+(s.out-s.low)*k/n,r=(s.low-s.out)/n;B.level([[a,s.z1],[b,s.z1],[b,s.back],[a,s.back]],t,dark,.95+.1*noise(k,9));B.upright([b,s.z1],[b,s.back],[t-r,t-r],[t,t],[a-1,s.z1],shade,1.3)}
  const inner=[s.x0+1.4,s.z1+1]
  volume(W,B,[[s.x0,s.z1-.1],[C.rings.north[2][0],s.z1-.1],[C.rings.north[2][0],s.z1+.1],[s.x0,s.z1+.1]],14,17.95,concrete,.02,.08)
  volume(W,B,[[w1-.9,s.back],[s.side,s.back],[s.side,s.back+.2],[w1-.9,s.back+.2]],14,16.5,concrete,.02,.08)
    B.upright([s.side,s.back],[s.foot,s.back],[14.3,14.3],[s.low+(s.out-s.low)*(s.side-s.x0)/(s.foot-s.x0),s.out],[526.5,s.back-1],concrete,.8);yield
  // The earth's edges, up to the square; the wall beside the old stair.
  const edge=(a,b,from,tint=lime,foot=12.5)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3)),P=line(a,b);for(let i=0;i<n;i++){const p=P(i/n),q=P((i+1)/n);W.upright(p,q,[foot,foot],[out(...p)+.03,out(...q)+.03],[2*p[0]-from[0],2*p[1]-from[1]],tint)}}
  const [,nw,ne]=C.rings.north
  edge(nw,[s.x1,nw[1]],inner);edge([s.x1,s.z0],[s.x1,s.z1],inner);edge([ne[0],s.z1],[s.x1,s.z1],inner);edge([ne[0],s.z1],C.rings.north[3],inner);yield
  const m=middle(C.rings.south),q=C.rings.slope,k=middle(q)
  edge(C.rings.south[1],C.rings.south[2],m);edge(C.rings.south[2],C.rings.south[3],m);edge(q[1],q[2],k);edge(q[2],q[3],k);edge(q[3],q[4],k)
  // The low wall between the two floors, and the parapet over the slope.
  const D=C.divider;volume(W,B,band(D.a,D.b,D.thick),12.5,D.top,cap)
  const I=C.rim,P=line(I.a,I.b),n=8
  for(let i=0;i<n;i++){
    const p=P(i/n),r=P((i+1)/n),g=[out(p[0]+.3,p[1]+.5),out(r[0]+.3,r[1]+.5)],ring=band(p,r,I.thick),c=middle(ring),top=g.map(v=>v+I.top),T0=[top[0],top[1],top[1],top[0]]
    ring.forEach((a,j)=>{const b=ring[(j+1)%4];if(j%2&&!(i===0&&j===3||i===n-1&&j===1))return;W.upright(a,b,[T0[j]-1.6,T0[(j+1)%4]-1.6],[T0[j]-.12,T0[(j+1)%4]-.12],c,lime);B.upright(a,b,[T0[j]-.12,T0[(j+1)%4]-.12],[T0[j],T0[(j+1)%4]],c,cap)})
    B.face(ring.map((a,j)=>[a[0],T0[j],a[1]]),[0,1,0],cap)
  }
}
// The long bench: hollow concrete beams on slanted steel legs.
export const BENCH=5.8
export const beams=()=>C.bench.lengths.flatMap(([a,b])=>{const n=Math.round((b-a)/BENCH);return Array.from({length:n},(_,i)=>[a+(b-a)*i/n+.015,a+(b-a)*(i+1)/n-.015])})
function bench(B,street){
  const {x0,x1}=C.bench
  for(const [a,b] of beams()){
    const y=street((x0+x1)/2+.6,(a+b)/2)+C.bench.top,low=y-.43,ring=[[x0,a],[x1,a],[x1,b],[x0,b]],m=middle(ring)
    ring.forEach((p,i)=>B.upright(p,ring[(i+1)%4],[low,low],[y,y],m,cast,.97))
    B.level(ring,y,cast,1.05);B.face(ring.map(p=>[p[0],low,p[1]]),[0,-1,0],cast,.55)
    const n=Math.round((b-a)/1.2),d=(b-a)/n
    for(let i=0;i<n;i++)for(const x of [x1-.2,x0+.72]){ // a leg like a steep V on its side
      const z=a+d*i+d*.2,g=street(x+.3,z)
      bar(B,[x,low,z],[x,g,z+d*.32],.05,iron);bar(B,[x,low,z+d*.62],[x,g,z+d*.32],.05,iron)
    }
  }
}
// ---- Glass ----
// The sheets between steel posts: [a, b, foot and top at both ends].
export function panes(street){
  const out=[]
  for(const r of C.rails){
    if(r.stair){
      const n=6,from=.1,to=C.DOWN+.75,h=u=>C.plane(Math.max(0,u))
      for(let i=0;i<n;i++){const u0=from+(to-from)*i/n,u1=from+(to-from)*(i+1)/n;out.push({a:C.at(u0,r.v),b:C.at(u1,r.v),lo:[h(u0),h(u1)],stair:u0<C.DOWN,base:u0<6.3})}
    }else{
      const l=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),n=Math.max(1,Math.round(l/1.4)),P=line(r.a,r.b)
      for(let i=0;i<n;i++){const a=P(i/n),b=P((i+1)/n);out.push({a,b,lo:[street(a[0]+.6,a[1]),street(b[0]+.6,b[1])]})}
    }
  }
  return out
}
function glass(B,G,street){
  for(const {a,b,lo} of panes(street)){
    const m=[a[0]+(b[1]-a[1]),a[1]-(b[0]-a[0])],top=lo.map(v=>v+C.RAIL)
    G.upright(a,b,lo.map(v=>v+.12),top.map(v=>v-.04),m,white)
    bar(B,[a[0],top[0],a[1]],[b[0],top[1],b[1]],.055,steel)
    bar(B,[a[0],lo[0]+.1,a[1]],[b[0],lo[1]+.1,b[1]],.03,steel)
    for(const [p,l,t] of [[a,lo[0],top[0]],[b,lo[1],top[1]]])bar(B,[p[0],t,p[1]],[p[0],l-.1,p[1]],.05,steel)
  }
}
// ---- The old stair ----
// A turned shape round x,z: [radius, height] pairs from below.
export function turned(B,x,z,rows,tint,n=8){
  for(let i=1;i<rows.length;i++){
    const [r0,h0]=rows[i-1],[r1,h1]=rows[i],ring=r=>Array.from({length:n},(_,k)=>{const a=(k+.5)/n*Math.PI*2;return [x+Math.cos(a)*r,z+Math.sin(a)*r]}),p=ring(r0),q=ring(r1)
    for(let k=0;k<n;k++){const l=(k+1)%n,a=(k+1)/n*Math.PI*2,f=[[p[k][0],h0,p[k][1]],[p[l][0],h0,p[l][1]],[q[l][0],h1,q[l][1]],[q[k][0],h1,q[k][1]]]
      B.face(r0<.001?[f[0],f[2],f[3]]:r1<.001?f.slice(0,3):f,[Math.cos(a),Math.abs(h1-h0)<.001?(r1<r0?9:-9):(r0-r1)/Math.abs(h1-h0),Math.sin(a)],tint,.86+.14*Math.cos(a*2+1))}
  }
}
export const posts=C.pillars.flatMap(p=>[-1,1].map(side=>({...p,side,c:side<0?C.SOUTH-C.PILLAR/2+.05:C.NORTH+C.PILLAR/2-.05})))
function* old(B,W,street){
  for(let i=0;i<C.flights.length;i++){
    const f=C.flights[i],r=(f.h1-f.h0)/f.steps,d=(f.s1-f.s0)/f.steps,m=C.on(f.s1+2,C.MID)
    for(let k=0;k<f.steps;k++){
      const s=f.s0+d*k,h=f.h0+r*(k+1),q=(s0,s1)=>[C.on(s0,C.SOUTH),C.on(s1,C.SOUTH),C.on(s1,C.NORTH),C.on(s0,C.NORTH)]
      B.level(q(s,s+.035),h,brownLip);B.level(q(s+.035,s+d),h,brown,.9+.2*noise(k,i))
      B.upright(C.on(s,C.SOUTH),C.on(s,C.NORTH),[h-r,h-r],[h,h],m,brownRise)
    }
    const s0=f.s1,s1=C.flights[i+1]?.s0??C.LONG,h1=C.flights[i+1]?.h0??C.oldAt(C.LONG)
    for(let k=0,n=Math.max(1,Math.round((s1-s0)/1.2));k<n;k++){const a=s0+(s1-s0)*k/n,b=s0+(s1-s0)*(k+1)/n,H=s=>f.h1+(h1-f.h1)*(s-s0)/(s1-s0),p=[[a,C.SOUTH],[b,C.SOUTH],[b,C.NORTH],[a,C.NORTH]].map(([s,c])=>{const q=C.on(s,c);return [q[0],H(s),q[1]]});B.face(p,[0,1,0],brown,.95+.12*noise(k,i+20))}
    if(late())yield
  }
  // The parapets, level from one pillar to the next, and the earth's edge beside the topmost steps.
  const walk={}
  for(const side of [-1,1]){
    const c0=side<0?C.SOUTH:C.NORTH,c1=c0+side*C.PARAPET
    for(const [s0,s1,top] of C.parapets){const lowest=(C.find(...C.on(s0+.01,C.MID),walk),walk.walk)-1.2;volume(W,B,[C.on(s0,c0),C.on(s1,c0),C.on(s1,c1),C.on(s0,c1)],Math.min(lowest,side<0&&s0<8?12.5:99),top)}
    for(let k=0;k<3;k++){
      const a=24.6+(C.LONG-24.6)*k/3,b=24.6+(C.LONG-24.6)*(k+1)/3,h=[a,b].map(s=>{const p=C.on(s,c0+side*.05);C.find(...C.on(Math.min(s,C.LONG-.01),C.MID),walk);return [walk.walk,Math.max(walk.walk,street(...p))+.02]})
      W.upright(C.on(a,c0),C.on(b,c0),h.map(v=>v[0]-.4),h.map(v=>v[1]),C.on(a,c0+side),lime)
    }
  }
  yield
  for(const {s,c,top,lantern,urn} of posts){
    const h=C.PILLAR/2,ring=[C.on(s-h,c-h),C.on(s+h,c-h),C.on(s+h,c+h),C.on(s-h,c+h)],[x,z]=C.on(s,c)
    C.find(...C.on(Math.max(.01,s-h),C.MID),walk)
    volume(W,B,ring,Math.min(walk.walk-1.2,s<8?12.5:99),top-.02,cap,.09,.2)
    if(lantern){ // cast iron: a foot, a slim post, the six-sided head
      turned(B,x,z,[[.2,top-.02],[.2,top+.12],[.13,top+.2],[.07,top+.5],[.055,top+.55],[.05,top+1.45],[.09,top+1.5],[.06,top+1.56],[.13,top+1.68]],green)
      turned(B,x,z,[[.25,top+2.2],[.29,top+2.22],[.2,top+2.36],[.09,top+2.44],[.05,top+2.56],[0,top+2.66]],green,6)
      for(let k=0;k<6;k++){const a=(k+.5)/6*Math.PI*2,p=[Math.cos(a),Math.sin(a)];bar(B,[x+p[0]*.13,top+1.68,z+p[1]*.13],[x+p[0]*.25,top+2.21,z+p[1]*.25],.022,greenDark)}
    }
    if(urn)turned(B,x,z,[[.17,top-.02],[.17,top+.05],[.08,top+.12],[.08,top+.16],[.24,top+.34],[.3,top+.52],[.25,top+.62],[.31,top+.66],[.31,top+.7],[.17,top+.8],[.05,top+.86],[.06,top+.92],[0,top+1]],green)
    if(late())yield
  }
  // The handrail in the middle, along every flight.
  for(const f of C.flights){
    const A=C.on(f.s0-.1,C.MID),E=C.on(f.s1+.35,C.MID),a=[A[0],f.h0+1,A[1]],b=[E[0],f.h1+.98,E[1]]
    bar(B,a,b,.05,steel);for(const t of [.02,.5,.98]){const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];bar(B,p,[p[0],p[1]-1.1,p[2]],.045,steel)}
  }
}
// ---- What stands on the square ----
function* standing(B,street){
  for(const [x,z] of C.poles){if(late())yield;const g=street(x,z);turned(B,x,z,[[.06,g-.1],[.055,g+3],[.035,C.POLE]],steel,6);turned(B,x,z,[[.02,C.POLE],[.06,C.POLE+.05],[0,C.POLE+.12]],steel,6)}
  yield
  // B2202: square posts of brushed steel; the arm leaves as one bar and forks round two floodlights before a bright cross piece.
  for(const [x,z,top] of C.masts){
    const g=street(x,z),end=x-C.ARM,[from,wide]=C.FORK
    bar(B,[x,g-.2,z],[x,top+.07,z],.28,silver);bar(B,[x,g-.05,z],[x,g+.03,z],.5,steel)
    bar(B,[x+.14,top,z],[x-from,top,z],.17,silver)
    for(const s of [-1,1])bar(B,[x-from+.1,top,z+s*.05],[end,top,z+s*wide],.12,silver)
    bar(B,[end,top,z-wide-.07],[end,top,z+wide+.07],.16,bright)
    for(const [o,w] of [[1.7,.42],[.85,.5]]){const h=wide*(1-o/(C.ARM-from));bar(B,[end+o+.4,top+.02,z-h],[end+o+.4,top+.02,z+h],.06,bright);bar(B,[end+o-.3,top-.1,z],[end+o+.3,top-.1,z],w,iron)}
    if(late())yield
  }
  for(const [x,z] of C.planters){ // a square of wood on concrete round the tree
    if(late())yield
    const g=street(x,z),y=g+.45,R0=.95,r=.5,q=(a)=>[[x-a,z-a],[x+a,z-a],[x+a,z+a],[x-a,z+a]],o=q(R0),i=q(r)
    for(let k=0;k<4;k++){const l=(k+1)%4;B.level([o[k],o[l],i[l],i[k]],y,wood);B.upright(o[k],o[l],[y-.09,y-.09],[y,y],[x,z],wood,.85);B.upright(o[k].map((v,j)=>v+((j?z:x)-v)*.14),o[l].map((v,j)=>v+((j?z:x)-v)*.14),[g-.1,g-.1],[y-.08,y-.08],[x,z],cast,.8);const m=[2*i[k][0]-x,2*i[k][1]-z];B.upright(i[k],i[l],[g+.3,g+.3],[y,y],[(o[k][0]+o[l][0])/2*3-2*x,(o[k][1]+o[l][1])/2*3-2*z],wood,.6)}
    B.level(i,g+.34,rgb(0x3f3429))
  }
}
// Six flags in one mesh, each hanging out in a light wind in its own folds.
const BLOWS=[-.52,.85] // where to
export function cloths(){
  const pos=[],uv=[],index=[],L=1.9,H=1.2,n=12,l=Math.hypot(...BLOWS),d=BLOWS.map(v=>v/l),side=[-d[1],d[0]]
  C.poles.forEach(([x,z],i)=>{
    const base=pos.length/3,ph=i*1.7
    for(let j=0;j<=n;j++)for(let k=0;k<=3;k++){
      const s=j/n,t=k/3,w=(.05+.16*s)*Math.sin(s*7.5+ph+t*.9),droop=s*s*(.42+.12*noise(i,3))+.05*Math.sin(s*5+ph)*s
      pos.push(x-560+d[0]*(L*s*.9+.05)+side[0]*w,C.POLE-.12-H*t-droop,z-575+d[1]*(L*s*.9+.05)+side[1]*w);uv.push(s,1-t)
      if(j<n&&k<3){const a=base+j*4+k;index.push(a,a+4,a+1,a+1,a+4,a+5)}
    }
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(index);g.computeVertexNormals();return g
}

// ---- What stands in the way ----
// {solids, lids}: as vabaduse-art.js obstacles. street(x,z): metres above the sea.
export function barriers(street){
  const solids=[],lids=[],ring=(q,top,more)=>{ // a box from its first edge and its depth
    const [a,b,c]=q,l=Math.hypot(c[0]-b[0],c[1]-b[1]),n=[(c[0]-b[0])/l,(c[1]-b[1])/l];const s=solidOf(a,b,n,l,top,more);solids.push(s);return s
  }
  const wall=(a,b,thick,top,more)=>ring(band(a,b,thick),top,more)
  for(const b of C.blocks)ring(b.ring,b.top)
  // What the ditch's walls hold up: under the terrace behind the stair, and the foot of the stair.
  const slab=(u0,u1,v0,v1)=>[C.at(u0,v0),C.at(u1,v0),C.at(u1,v1),C.at(u0,v1)]
  ring(slab(-1.2,-.03,0,C.WIDE),20.4);ring(slab(6.42,6.85,0,C.WIDE),17.6)
  for(const [u0,u1] of [[C.FROM,2],[2,4.2],[4.2,6.42]])lids.push(ringOf(slab(u0,u1,0,C.WIDE),C.plane(u1)-.2,{base:C.plane(u1)-C.BEAM-R.datum}))
  wall(C.divider.a,C.divider.b,C.divider.thick,C.divider.top)
  {const n=4,P=line(C.rim.a,C.rim.b);for(let i=0;i<n;i++){const a=P(i/n),b=P((i+1)/n);wall(a,b,C.rim.thick,Math.max(street(a[0]+.3,a[1]+.5),street(b[0]+.3,b[1]+.5))+C.rim.top)}}
  const {x0,x1}=C.bench
  for(const [a,b] of beams())ring([[x0,a],[x1,a],[x1,b],[x0,b]],street(x1,(a+b)/2)+C.bench.top,{base:street(x1,(a+b)/2)+C.bench.top-.43-R.datum})
  for(const {a,b,lo,base} of panes(street))wall(a,b,.1,Math.min(...lo)+C.RAIL+.03,base?{base:Math.min(...lo)-C.BEAM-R.datum}:{})
  // The earth beside the ditch under the bench, up to the square.
  wall([x0+.16,504.65],[x0+.16,516.05],.3,18)
  const s=C.STAIRS
  wall([s.x0,s.z1],[C.rings.north[2][0]+.3,s.z1],.2,17.95);wall([C.rings.north[2][0]+.16,s.z1],[C.rings.north[2][0]+.16,487.5],.3,18);wall([524.4,s.back+.1],[s.side,s.back+.1],.2,16.5)
  for(const side of [-1,1]){const c0=side<0?C.SOUTH:C.NORTH,c1=c0+side*C.PARAPET;for(const [s0,s1,top] of C.parapets)ring([C.on(s0,c0),C.on(s1,c0),C.on(s1,c1),C.on(s0,c1)],top)}
  for(const {s,c,top,lantern,urn} of posts){const h=C.PILLAR/2;ring([C.on(s-h,c-h),C.on(s+h,c-h),C.on(s+h,c+h),C.on(s-h,c+h)],top+(lantern?C.LANTERN:urn?C.URN:0))}
  for(const f of C.flights){const n=Math.max(1,Math.round((f.s1-f.s0)/1.2));for(let i=0;i<n;i++){const a=f.s0+(f.s1-f.s0)*i/n,b=f.s0+(f.s1-f.s0)*(i+1)/n;wall(C.on(a,C.MID),C.on(b,C.MID),.07,f.h0+(f.h1-f.h0)*i/n+1)}}
  const post=(x,z,r,top)=>ring([[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],top)
  for(const [x,z] of C.poles)post(x,z,.07,C.POLE)
  for(const [x,z,top] of C.masts)post(x,z,.2,top)
  for(const [x,z] of C.planters)post(x,z,.95,street(x,z)+.45)
  return {solids,lids}
}
const ringOf=(q,top,more)=>{const [a,b,c]=q,l=Math.hypot(c[0]-b[0],c[1]-b[1]);return solidOf(a,b,[(c[0]-b[0])/l,(c[1]-b[1])/l],l,top,more)}
// Where one sits there, and the lamps: the lanterns' and those at the ends of the masts' arms.
export function seats(street){
  const list=beams().map(([a,b])=>seat(C.bench.x1-.32,(a+b)/2,0,0,0,street(C.bench.x1,(a+b)/2)+C.bench.top-R.datum,b-a-.6,-Math.PI/2))
  for(const [x,z] of C.planters)for(let k=0;k<4;k++){const a=k*Math.PI/2;list.push(seat(x-Math.sin(a)*.7,z-Math.cos(a)*.7,0,0,0,street(x,z)+.45-R.datum,1.7,a))}
  return list
}
// The lantern by the hill only glows: a street lamp's light two metres from the slope burns it yellow.
export const lamps=street=>[
  ...posts.filter(p=>p.lantern&&p.side<0).map(p=>{const [x,z]=C.on(p.s,p.c);return [x,p.top+1.95-R.datum,z]}),
  ...C.masts.map(([x,z,top])=>[x-C.ARM+.85,top-.4-R.datum,z,true])]

// ---- On the tile ----
let cloth=null
export function* columnSide(t){
  if(!holds(t))return
  const street=(x,z)=>terrain(t,x,z)+R.datum,B=builder(4),W=builder(5),G=builder(4)
  yield* stair(B,W);yield* ditch(B,W,street);for(const b of C.blocks)volume(W,B,b.ring,12.4,b.top,slate,.07,.2)
  yield;bench(B,street);if(late())yield;glass(B,G,street);yield
  yield* old(B,W,street);yield* standing(B,street)
  if(late())yield
  const g=group(t.g,560,-R.datum,575),stone=yield* B.meshing(yield* outsideSteps(),'Võidusamba trepid');yield
  const lime=yield* limestoneSteps();if(late())yield
  const walls=yield* W.meshing(lime,'Võidusamba paekivimüürid');if(late())yield
  const sheets=yield* G.meshing(clearGlass(true),'Võidusamba klaaspiirded');if(late())yield
  for(const m of [stone,walls])m.castShadow=m.receiveShadow=true
  sheets.renderOrder=2
  cloth??=new T.MeshStandardMaterial({map:flagMaterial(estonia).map,side:T.DoubleSide,roughness:.9});if(late())yield
  const flags=new T.Mesh(cloths(),cloth);flags.name='Võidusamba lipud';flags.userData.tileGeometry=true;flags.castShadow=true
  g.add(stone,walls,sheets,flags);if(late())yield
  const {solids,lids}=barriers(street)
  t.solids.push(...solids);(t.lids??=[]).push(...lids);(t.covers??=[]).push(...lids)
  if(late())yield
  ;(t.benches??=[]).push(...seats(street));(t.lamps??=[]).push(...lamps(street))
  for(const p of posts.filter(p=>p.lantern)){if(late())yield;const [x,z]=C.on(p.s,p.c);lit(t.g,0xfff0cf,LAMP,x,p.top+1.95-R.datum,z,.24,.4,.24)}
}
