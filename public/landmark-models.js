// B2004: draws the famous big buildings of Tallinn: one mesh with one material a building, one draw call, all from one
// atlas made here once. Where the walls and roofs stand is measured (landmark-models-rules.js, the Land Board's 3D
// buildings); what they are made of and where the windows, doors and names are is dressed on by hand here (`looks`).
// Lennusadam's shells are worked out as curves. Snow, wet and wear come from the shaders every house has. After dark
// some of the windows are lit boxes, which go with the tile's own batch. Far off: tools/skyline-landmarks.mjs.
import {late} from './build-steps.js'
import {T,group,sign,lit} from './art.js'
import {snowy,cover} from './winter.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {ROOM,LAMP,SIGN} from './lit-rules.js'
import {snap,distance} from './landmark-rules.js'
import {within} from './roadway.js'
import {landmarkSigns} from './parody-names.js'
import {openings,lining,offset} from './underpass-rules.js'
import {shapeOf,roofs,solidsOf,normal,hangar,dome,edge,end,span,hangarWorld,hangarRoof,FOYER,TOWER} from './landmark-models-rules.js'
import {Pile} from './piles.js'
import {floats} from './pile-art.js'

const DATUM=14.8
// ---- The atlas ---- 1024 × 2048, 64 px a metre: 16 m wide, repeating that way only. [y, height in px, bay in metres].
const W=1024,H=2048,M=64
const BAND={plain:[0,48,16],lime:[48,128,16],tall:[176,240,4],small:[416,176,4],ribbon:[592,176,4],curtain:[768,208,1.6],hotel:[976,192,3.2],
  copper:[1168,128,16],panel:[1296,128,16],concrete:[1424,128,16],seam:[1552,48,4],felt:[1600,48,16],shop:[1648,224,4],hangar:[1872,176,4]}
// What of a window's bay is glass, in metres from its left and in shares of the row's height: where a light may burn.
const PANE={tall:[1.1,2.9,.14,.78],small:[1.3,2.7,.27,.75],ribbon:[.1,3.9,.3,.75],curtain:[.08,1.52,.08,.7],hotel:[.25,2.95,.32,.8],shop:[.12,3.88,.06,.74],hangar:[.2,3.8,.1,.9]}
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
let material=null
// B1982: in steps: all at once it held one picture up for 40 ms on a console.
function* atlas(){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d'),rnd=seeded(2004),rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const grey=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`
  const speckle=(y,h,n,a=.07)=>{for(let i=0;i<n;i++)rect(rnd()*W,y+rnd()*h,1+rnd()*2,1+rnd()*2,rnd()<.5?`rgba(30,30,28,${a})`:`rgba(255,255,255,${a})`)}
  const streaks=(y,h,n)=>{for(let i=0;i<n;i++){const x=rnd()*W,l=h*(.2+rnd()*.8),s=g.createLinearGradient(0,y,0,y+l);s.addColorStop(0,'rgba(50,50,46,.13)');s.addColorStop(1,'rgba(50,50,46,0)');rect(x,y,2+rnd()*10,l,s)}}
  // Glass that mirrors the sky at the top and the street below, each pane a little its own.
  const pane=(x,y,w,h,k=1)=>{const v=rnd()*16-8,s=g.createLinearGradient(0,y,0,y+h);s.addColorStop(0,`rgb(${(150+v)*k|0},${(172+v)*k|0},${(186+v)*k|0})`);s.addColorStop(.5,`rgb(${(88+v)*k|0},${(108+v)*k|0},${(122+v)*k|0})`);s.addColorStop(1,`rgb(${(54+v)*k|0},${(66+v)*k|0},${(76+v)*k|0})`);rect(x,y,w,h,s)}
  const base=(name,v)=>{const [y,h]=BAND[name];rect(0,y,W,h,grey(v));return [y,h]}
  if(late())yield
  {const [y,h]=base('plain',238);speckle(y,h,260,.05)}
  if(late())yield
  {const [y,h]=base('lime',150);for(let j=0;j<4;j++){let x=-rnd()*60;while(x<W){const w=60+rnd()*90,v=212+rnd()*34;rect(x+1,y+j*h/4+1,w-2,h/4-2,`rgb(${v|0},${v-3|0},${v-9|0})`);x+=w}}speckle(y,h,1500,.08)}
  // A tall window of 1913: a stone surround with a keystone, a cross of glazing bars, a sill.
  if(late())yield
  {const [y,h]=base('tall',238);speckle(y,h,700,.05);for(let k=0;k<4;k++){const x=k*256+70,w=116,t=y+h*.22,b=h*.64
    rect(x-13,t-14,w+26,b+26,grey(252));rect(x+w/2-10,t-26,20,30,grey(255));rect(x-18,t+b+6,w+36,9,grey(214));pane(x,t,w,b)
    for(const u of [0,w/2-2.5,w-5])rect(x+u,t,5,b,grey(232));for(const q of [0,b*.3,b*.65,b-5])rect(x,t+q,w,5,grey(232))}}
  if(late())yield
  {const [y,h]=base('small',238);speckle(y,h,500,.05);for(let k=0;k<4;k++){const x=k*256+83,w=90,t=y+h*.25,b=h*.48;rect(x-8,t-8,w+16,b+16,grey(250));pane(x,t,w,b);rect(x+w/2-2,t,4,b,grey(226));rect(x,t+b*.32,w,4,grey(226));rect(x-11,t+b+6,w+22,7,grey(206))}}
  if(late())yield
  {const [y,h]=base('ribbon',236);speckle(y,h,400,.05);for(let k=0;k<4;k++){for(let i=0;i<2;i++)pane(k*256+3+i*128,y+h*.25,122,h*.45);rect(k*256,y,2,h,grey(196))}rect(0,y+h*.25-4,W,4,grey(120));rect(0,y+h*.7,W,4,grey(120))}
  if(late())yield
  {const [y,h]=base('curtain',128);const w=W/10;for(let k=0;k<10;k++){pane(k*w+3,y+h*.3,w-6,h*.62);rect(k*w+3,y+3,w-6,h*.27,`rgb(${104+rnd()*16|0},${124+rnd()*16|0},${134+rnd()*16|0})`);rect(k*w-2,y,4,h,grey(168));rect(k*w+3,y+h*.62,w-6,3,grey(112))}rect(0,y+h*.92,W,h*.08,grey(150));rect(0,y+h*.29,W,3,grey(168))}
  // Hotel Viru: a grid of light concrete, a pair of windows and a brown panel under them in every square.
  if(late())yield
  {const [y,h]=base('hotel',232);const w=W/5;for(let k=0;k<5;k++){rect(k*w+12,y+20,w-24,h-30,'#8d8279');pane(k*w+16,y+h*.2,w-32,h*.5,.9);rect(k*w+w/2-3,y+h*.2,6,h*.5,grey(214));rect(k*w+12,y+h*.7,w-24,5,grey(206))}speckle(y,h,500,.06);streaks(y,h,24)}
  if(late())yield
  {const [y,h]=base('copper',226);for(let k=0;k<32;k++){rect(k*32,y,32,h,grey(214+rnd()*30));rect(k*32,y,2.5,h,grey(150));rect(k*32+2.5,y,2,h,grey(250))}rect(0,y,W,2,grey(170));streaks(y,h,60);speckle(y,h,900,.07)}
  if(late())yield
  {const [y,h]=base('panel',234);for(let k=0;k<8;k++)for(let j=0;j<2;j++){rect(k*128,y+j*h/2,128,h/2,grey(228+rnd()*14));rect(k*128,y+j*h/2,2,h/2,grey(170));rect(k*128,y+j*h/2,128,2,grey(178))}speckle(y,h,300,.04)}
  if(late())yield
  {const [y,h]=base('concrete',200);for(let j=0;j<16;j++)rect(0,y+j*8,W,8,grey(192+rnd()*26));for(let k=0;k<9;k++){const x=rnd()*W,r=30+rnd()*60,s=g.createRadialGradient(x,y+h/2,0,x,y+h/2,r);s.addColorStop(0,'rgba(80,78,70,.17)');s.addColorStop(1,'rgba(80,78,70,0)');rect(x-r,y,2*r,h,s)}streaks(y,h,60);speckle(y,h,2200,.09)}
  // Roofs are read along one line only: standing seams, and rolls of felt.
  if(late())yield
  {const [y,h]=base('seam',224);for(let k=0;k<32;k++){rect(k*32,y,32,h,grey(218+rnd()*18));rect(k*32,y,3,h,grey(158));rect(k*32+3,y,2,h,grey(248))}}
  if(late())yield
  {const [y,h]=base('felt',226);for(let k=0;k<16;k++){rect(k*64,y,64,h,grey(216+rnd()*22));rect(k*64,y,2,h,grey(186))}}
  if(late())yield
  {const [y,h]=base('shop',216);for(let k=0;k<4;k++){const x=k*256;for(let i=0;i<2;i++)pane(x+8+i*122,y+h*.26,118,h*.68);rect(x,y,8,h,grey(150));rect(x,y+h*.24,256,5,grey(120));rect(x,y+h*.94,256,h*.06,grey(110));rect(x+8,y+6,240,h*.16,grey(196))}}
  // The hangars' windows: steel bars, many small panes, some of them renewed.
  if(late())yield
  {const [y,h]=base('hangar',120);for(let k=0;k<4;k++)for(let i=0;i<6;i++)for(let j=0;j<5;j++)pane(k*256+14+i*39,y+10+j*(h-20)/5,35,(h-20)/5-4,.8+rnd()*.5);for(let k=0;k<4;k++)rect(k*256,y,12,h,grey(196))}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8
  return map
}
// Made the way Linnahall's is, so the graphics card has its program already. (A node test has no canvas.)
function* painting(){
  if(material)return
  const map=typeof document==='undefined'?null:yield* atlas()
  material??=varied(wetted(snowy(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.94}),'roof'),'building'),'building')
}

// ---- The mesh ----
const rgb=new Map(),tone=c=>{if(Array.isArray(c))return c;let v=rgb.get(c);if(!v)rgb.set(c,v=new T.Color(c).toArray());return v}
const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
// Cuts a convex polygon of [t,y] to the side of a line a·t+b·y ≥ c.
function cut(poly,a,b,c){
  const out=[]
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c
    if(d>=0)out.push(p)
    if(d>1e-6&&e<-1e-6||d<-1e-6&&e>1e-6){const f=d/(d-e);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
  }
  return out
}
const convex=r=>{for(let i=0;i<r.length;i++){const [a,b,c]=[r[i],r[(i+1)%r.length],r[(i+2)%r.length]];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<-.02)return false}return true}
function builder(){
  const pos=new Pile(),uv=new Pile(),col=new Pile(),nor=new Pile(),lights=[] // B1982: piles.js
  let tris=0
  const tri=(a,b,c,ua,ub,uc,k,na,nb,nc)=>{
    tris++;pos.three(a);pos.three(b);pos.three(c);uv.push(ua[0],ua[1],ub[0],ub[1]);uv.push(uc[0],uc[1])
    if(!na){const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=Math.sqrt(x*x+y*y+z*z)||1;na=nb=nc=[x/l,y/l,z/l]}
    nor.three(na);nor.three(nb);nor.three(nc)
    // In winter the snow (winter.js roof) takes the roof's own colour off: the tiles are built again when the season changes.
    for(let i=0;i<3;i++){const n=i?i>1?nc:nb:na,w=cover.snow.value*Math.max(0,Math.min(1,(n[1]-.55)/.25));col.push(k[0]+(1-k[0])*w,k[1]+(1-k[1])*w,k[2]+(1-k[2])*w)}
  }
  // px along the band and a share up it.
  const at=(band,px,f)=>{const [y,h]=BAND[band];return [px/W,1-(y+h-3-Math.max(0,Math.min(1,f))*(h-6))/H]}
  const poly=(ring,uvs,k)=>{for(let i=2;i<ring.length;i++)tri(ring[0],ring[i-1],ring[i],uvs[0],uvs[i-1],uvs[i],k)}
  const one=['plain',8,.5]
  const plain=(ring,colour)=>{const u=at(...one);poly(ring,ring.map(()=>u),tone(colour))}
  // A box standing on y, turned by a (as a group turns), its sides in one colour or one band.
  const box=(x,y,z,w,h,d,a,colour,{band='plain',bottom=false,top=true}={})=>{
    const c=Math.cos(a),s=Math.sin(a),P=(u,q,v)=>[x+u*c+v*s,y+q,z-u*s+v*c],k=tone(colour),a2=w/2,b=d/2
    for(const [p,q,len] of [[[-a2,b],[a2,b],w],[[a2,b],[a2,-b],d],[[a2,-b],[-a2,-b],w],[[-a2,-b],[-a2,b],d]])
      poly([P(p[0],0,p[1]),P(q[0],0,q[1]),P(q[0],h,q[1]),P(p[0],h,p[1])],[at(band,0,0),at(band,len*M,0),at(band,len*M,1),at(band,0,1)],k)
    if(top)plain([P(-a2,h,b),P(a2,h,b),P(a2,h,-b),P(-a2,h,-b)],colour)
    if(bottom)plain([P(-a2,0,-b),P(a2,0,-b),P(a2,0,b),P(-a2,0,b)],colour)
  }
  // A beam from p to q, square, r thick.
  const beam=(p,q,r,colour)=>{
    const d=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize(),u=new T.Vector3(0,1,0).cross(d);if(u.lengthSq()<.01)u.set(1,0,0);u.normalize().multiplyScalar(r/2)
    const v=d.clone().cross(u),C=(o,i)=>{const [a,b]=[[1,1],[-1,1],[-1,-1],[1,-1]][i%4];return [o[0]+u.x*a+v.x*b,o[1]+u.y*a+v.y*b,o[2]+u.z*a+v.z*b]}
    for(let i=0;i<4;i++)plain([C(p,i),C(p,i+1),C(q,i+1),C(q,i)],colour)
  }
  return {tri,poly,plain,box,beam,at,lights,tris:()=>tris,geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',floats(pos,3));g.setAttribute('normal',floats(nor,3))
    g.setAttribute('uv',floats(uv,2));g.setAttribute('color',floats(col,3));for(const l of [pos,uv,col,nor])l.clear();return g
  }}
}
// ---- Walls ----
// Rows of a band from y0 to y1, as many as fit best with each about `tall` metres.
export const stack=(y0,y1,band,tall=BAND[band][1]/M,more)=>{const n=Math.max(1,Math.round((y1-y0)/tall)),d=(y1-y0)/n;return y1-y0<.05?[]:Array.from({length:n},(_,k)=>[y0+k*d,y0+(k+1)*d,band,more])}
// Which stretch of wall each measured piece belongs to, so the windows run on over the seams and end whole at corners.
function stretches(walls,line){
  const groups=new Map()
  for(const f of walls){
    const [nx,,nz]=f.n,l=Math.hypot(nx,nz);f.out=[nx/l,nz/l];f.along=[nz/l,-nx/l]
    const t=f.ring.map(p=>p[0]*f.along[0]+p[2]*f.along[1]),off=f.ring.reduce((s,p)=>s+p[0]*f.out[0]+p[2]*f.out[1],0)/f.ring.length
    f.t=[Math.min(...t),Math.max(...t)];f.off=off
    const key=Math.round(Math.atan2(nz,nx)*30)+','+Math.round(off*1.5);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f)
  }
  for(const g of groups.values()){
    g.sort((a,b)=>a.t[0]-b.t[0]);let run=null
    for(const f of g){if(!run||f.t[0]>run.b+.4)run={a:f.t[0],b:f.t[1],faces:[]};run.b=Math.max(run.b,f.t[1]);run.faces.push(f);f.run=run}
  }
  // A bent wall of short pieces: metres along the ground ring instead.
  const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  let sign=0;for(let i=1;i<line.length;i++)sign+=line[i-1][0]*line[i][1]-line[i][0]*line[i-1][1]
  return (x,z)=>{let best=Infinity,s=0;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)),d=Math.hypot(x-a-dx*f,z-b-dz*f);if(d<best){best=d;s=at[i-1]+f*(at[i]-at[i-1])}}return best<1.5?(sign>0?-s:s):null}
}
// fl: how high the ground lies over the shape's base there: the storeys are counted from it.
function wall(B,f,look,gaps,at,round,fl){
  const {along:[ax,az],out:[ox,oz],run}=f,place=(t,y,o=0)=>[ax*t+ox*(f.off+o),y,az*t+oz*(f.off+o)]
  let ring=f.ring.map(p=>[p[0]*ax+p[2]*az,p[1]<.06?-1.6:p[1]]) // its foot goes down into the ground
  const parts=convex(ring)?[ring]:T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(...q)),[]).map(t=>t.map(i=>ring[i]))
  let pieces=parts
  if(gaps&&f.lo<.1){
    const A=[at[0]+ax*f.t[0]+ox*f.off,at[1]+az*f.t[0]+oz*f.off],C=[at[0]+ax*f.t[1]+ox*f.off,at[1]+az*f.t[1]+oz*f.off]
    for(const [u0,u1] of openings(A,C,gaps)){
      const a=f.t[0]+u0,b=f.t[0]+u1,top=gaps.top
      pieces=pieces.flatMap(p=>[cut(p,0,1,top),cut(cut(p,0,-1,-top),-1,0,-a),cut(cut(p,0,-1,-top),1,0,b)]).filter(p=>p.length>2)
    }
  }
  const bent=run.b-run.a<3.4&&round(ax*(f.t[0]+f.t[1])/2+ox*f.off,az*(f.t[0]+f.t[1])/2+oz*f.off)
  const s0=typeof bent==='number'?bent-(f.t[0]+f.t[1])/2:null,k0=tone(look.tint||'#ffffff')
  for(const [r0,r1,band,more] of look.rows){
    const y0=r0+fl,y1=r1+fl,bay=BAND[band][2],wide=more?.bay||bay,L=run.b-run.a,n=Math.max(1,Math.round(L/wide)),px=s0!==null?t=>(t+s0)*M*(bay/wide):bay<16?t=>(t-run.a)/L*n*bay*M:t=>t*M
    const lo=r0<=.01?-3:y0,k=more?.tint?tone(more.tint):k0
    for(const p of pieces){
      const q=cut(cut(p,0,1,lo),0,-1,-y1);if(q.length<3)continue
      B.poly(q.map(([t,y])=>place(t,y)),q.map(([t,y])=>B.at(band,px(t),(y-y0)/(y1-y0))),k)
    }
    // A light in some of the windows: a thin box over the pane, dark glass by day.
    const g=PANE[band];if(!g||!more?.lights||s0!==null)continue
    for(let b=0;b<n;b++)if(noise(b+y0*7.3,run.a+f.off)<more.lights){
      const w=(g[1]-g[0])/bay*L/n,t=run.a+(b+(g[0]+g[1])/2/bay)*L/n,h=(g[3]-g[2])*(y1-y0),y=y0+(g[2]+g[3])/2*(y1-y0)
      if(t<f.t[0]||t>=f.t[1])continue
      const hit=(t,y)=>pieces.some(p=>{const l=[...p,p[0]];return within(l,t,y)})
      if(hit(t-w/2+.05,y-h/2+.05)&&hit(t+w/2-.05,y+h/2-.05)&&hit(t-w/2+.05,y+h/2-.05)&&hit(t+w/2-.05,y-h/2+.05))for(const [o,q] of band==='tall'||band==='small'||band==='hotel'?[[-w/4,w/2-.12],[w/4,w/2-.12]]:[[0,w-.06]])B.lights.push([...place(t+o,y,.02),q,h-.1,Math.atan2(ox,oz)])
    }
  }
}
// A moulding along the top edges of a wall: proud metres out and high metres tall.
function cornice(B,f,colour,high=.6,proud=.35){
  const [ax,az]=f.along,[ox,oz]=f.out,r=f.ring
  for(let i=0;i<r.length;i++){
    const p=r[i],q=r[(i+1)%r.length],l=Math.hypot(p[0]-q[0],p[2]-q[2])
    if(l<.5||p[1]<f.hi-2.5||(q[0]-p[0])*ax+(q[2]-p[2])*az>0||Math.abs(p[1]-q[1])>.3)continue
    const P=(e,o,d)=>[e[0]+ox*o,e[1]+d,e[2]+oz*o]
    B.plain([P(q,proud,.12-high),P(p,proud,.12-high),P(p,proud,.12),P(q,proud,.12)],colour)
    B.plain([P(q,proud,.12),P(p,proud,.12),P(p,-.05,.12),P(q,-.05,.12)],colour)
    B.plain([P(p,proud,.12-high),P(q,proud,.12-high),P(q,-.05,.12-high),P(p,-.05,.12-high)],colour)
  }
}
function roofFace(B,f,[band,tint]){
  const k=tone(tint),[nx,ny,nz]=f.n,l=Math.hypot(nx,nz),[ux,uz]=l>.08?[nz/l,-nx/l]:[.8,.6] // seams run down the slope
  const at=p=>B.at(band,(p[0]*ux+p[2]*uz)*M,.5)
  const flat=p=>new T.Vector2(p[0],p[2]),all=[...f.ring,...f.holes.flat()]
  for(let [a,b,c] of T.ShapeUtils.triangulateShape(f.ring.map(flat),f.holes.map(h=>h.map(flat)))){
    const n=normal([all[a],all[b],all[c]]);if(n[1]*ny<0)[b,c]=[c,b]
    B.poly([all[a],all[b],all[c]],[at(all[a]),at(all[b]),at(all[c])],k)
  }
}

// ---- What each is made of ---- c: a face's middle [x,y,z] in game metres (y above the base).
const glassy=(y0,y1,lights=.2,tall)=>stack(y0,y1,'curtain',tall,{lights})
const looks={
  // 1913, by Lindgren and Lönn: pale yellow plaster on a limestone foot, tall windows, green copper roofs in steps.
  estonia:{
    floor:1.5,
    wall(f){
      const top=f.hi
      if(f.lo>11)return {tint:'#f1ddc2',rows:top-f.lo>2.6&&f.area>14?[...stack(f.lo,top-2.6,'plain'),[Math.max(f.lo,top-2.6),top,'small',{lights:.1}]]:stack(f.lo,top,'plain',9)}
      if(top<7)return {tint:'#efe0ca',rows:[[0,1,'lime',{tint:'#c9c2b2'}],[1,Math.max(1.1,top-.9),'shop',{lights:.5}],[Math.max(1.1,top-.9),top,'plain']]}
      return {tint:'#f1ddc2',rows:[[0,1.3,'lime',{tint:'#c9c2b2'}],[1.3,5.2,'small',{lights:.25}],[5.2,5.5,'plain',{tint:'#fff4e2'}],[5.5,11.3,'tall',{lights:.35}],[11.3,14.4,'small',{lights:.12}],[14.4,Math.max(14.5,top),'plain']]}
    },
    cornice:f=>f.hi>9&&f.area>3?'#fff3df':null,
    roof:f=>f.hi<8?['felt','#a9aaa2']:['seam',f.n[1]>.985?'#a3bba8':'#9dbda6'],
    doors:[{at:[944,437],w:9,h:3.6},{at:[915,456],w:4,h:3.4},{at:[976,408],w:4,h:3.4}],
    signs:[{at:[944,437],text:landmarkSigns.estonia,size:.9,y:4.9,bg:'#f1ddc2',fg:'#5b4a35'}]
  },
  // 2006, by Vapaavuori: a lens in the limestone slope: dolomite on the bent side, green copper on the long straight one
  // and in the fins of the roof, glass between.
  kumu:{
    floor:14,
    wall(f,c){
      const [nx,nz]=f.out
      if(nx>.4&&nz<0)return {tint:'#8dbba3',rows:[...stack(0,4.6,'lime',2,{tint:'#d9d4c6'}),...stack(4.6,8.6,'copper',4),...stack(8.6,10.6,'ribbon',2,{lights:.2,tint:'#9cc3b0'}),...stack(10.6,f.hi,'copper',4)]} // the long side
      if(f.lo>4)return {tint:'#a9c3b6',rows:f.hi-f.lo>1.6?glassy(f.lo,f.hi,.3,3):stack(f.lo,f.hi,'copper',4)}
      if(c[0]>3548||c[2]<200)return {tint:'#8dbba3',rows:[...stack(0,3.6,'shop',3.6,{lights:.5,tint:'#dfe6e4'}),...stack(3.6,f.hi,'copper',4)]}
      return {tint:'#e2dccd',rows:[...stack(0,3,'lime'),...glassy(3,6.4,.4,3.4),...stack(6.4,7.8,'lime'),...stack(7.8,Math.min(f.hi,9.4),'ribbon',1.6,{lights:.25,tint:'#e2dccd'}),...stack(9.4,f.hi,'lime')]}
    },
    roof:f=>f.n[1]<.93||f.hi>15&&f.n[1]<.995?['seam','#8dbba3']:['felt','#8f9a92'],
    doors:[{at:[3479,194],w:7,h:3.6,canopy:2.2},{at:[3500,227],w:6,h:2.8,canopy:1.8}],
    signs:[{at:[3490,216],text:landmarkSigns.kumu,size:1.6,y:9.6,bg:'#e2dccd',fg:'#2c3d36'}]
  },
  // The terminal: a glass hall under a white band, the roof of 1980 rising out of it in slopes, and the pier with its bridges.
  airport:{
    wall(f,c){
      if(f.lo>7)return {tint:'#e4e7e8',rows:f.hi-f.lo>2.5&&f.area>20?glassy(f.lo,f.hi,.25,3.4):stack(f.lo,f.hi,'panel')}
      const bridge=c[0]>3748&&(c[2]<2401.5||c[2]>2433.8)&&c[0]<3947
      if(bridge)return {tint:'#e9ecec',rows:[...stack(0,4.2,'panel',2,{tint:'#8e979c'}),...stack(4.2,f.hi,'ribbon',4,{lights:.2,bay:4})]}
      const top=Math.min(f.hi,9.6)
      return {tint:'#eef0f0',rows:[...glassy(0,Math.max(.1,top-1.5),.35,3.9),...stack(Math.max(.1,top-1.5),f.hi,'panel',1.5)]}
    },
    roof:f=>f.n[1]<.985?['seam','#aab3b8']:['felt','#b9bdbd'],
    doors:[{at:[3692,2377],w:9,h:3.4,canopy:4},{at:[3692,2467],w:9,h:3.4,canopy:4},{at:[3692,2340],w:9,h:3.4,canopy:4}],
    signs:[{at:[3692,2420],text:landmarkSigns.airport,size:2.6,top:true,bg:'#1c3f63',fg:'#ffffff'}]
  },
  // The old shopping centre at the foot of the hotel and the tower of 1972: 23 floors of concrete grid.
  viruhotell:{
    floor:1.3,
    tall:[{h:70,ring:[[1148.2,191],[1195.7,186.9],[1198.8,213.8],[1150.4,217.8]]}],
    wall(f){
      if(f.hi>58&&f.hi-f.lo>8){
        const long=Math.abs(f.out[1])>.9,foot=Math.max(f.lo,12.2)
        return long?{tint:'#dcd8d0',rows:[...stack(0,4.2,'shop',4.2,{lights:.5}),...stack(4.2,foot,'curtain',4),...stack(foot,66,'hotel',3,{lights:.16}),...stack(66,f.hi,'ribbon',4,{lights:.3,tint:'#8f8780'})]}
          :{tint:'#d2cdc4',rows:[...stack(0,foot,'panel'),...stack(foot,f.hi,'concrete',4,{tint:'#e6e1d8'})]}
      }
      if(f.lo>8)return {tint:'#d9dbd8',rows:f.hi-f.lo>5&&f.area>40?glassy(f.lo,f.hi,.2,3.4):stack(f.lo,f.hi,'panel')}
      return {tint:'#d8d6cf',rows:[...stack(0,4.4,'shop',4.4,{lights:.6}),...stack(4.4,Math.min(f.hi,12),'panel',2,{tint:'#dcd8cd'}),...f.hi>12?glassy(12,f.hi,.2,3.4):[]]}
    },
    roof:()=>['felt','#8d9190'],
    doors:[{at:[1171,177],w:8,h:3.4,canopy:3.4},{at:[1153.7,238.5],w:7,h:3.4,canopy:2.2},{at:[1175,300],w:6,h:3.4,canopy:2.2}],
    signs:[{at:[1171,175],text:landmarkSigns.viruhotell,size:2.8,y:67.5,w:15,bg:'#3a2620',fg:'#f3efe6',tower:true},{at:[1152,250],text:'VIRU KESKUS',size:1.7,y:9.3,bg:'#2f6f5b',fg:'#ffffff'}]
  },
  // The new half of 2004: green glass towards Narva road, light panels, the wing on pillars over Gonsiori street.
  viru:{
    floor:2,
    wall(f,c){
      if(f.lo>7)return {tint:'#d9dbd8',rows:f.hi-f.lo>3&&f.area>20?glassy(f.lo,f.hi,.2,3.4):stack(f.lo,f.hi,'panel')}
      if(c[2]<170)return {tint:'#a9c9b8',rows:[...stack(0,4.4,'shop',4.4,{lights:.6,tint:'#dfe3df'}),...glassy(4.4,f.hi-1,.25,3.5),...stack(f.hi-1,f.hi,'panel')]}
      if(c[2]>296)return {tint:'#dfe1de',rows:[...stack(0,4.4,'panel'),...stack(4.4,f.hi,'ribbon',3.4,{lights:.25})]}
      return {tint:'#e0ded6',rows:[...stack(0,4.4,'shop',4.4,{lights:.6}),...f.hi>16.5?glassy(4.4,Math.max(5,f.hi-6),.2,3.5):[],...stack(f.hi>16.5?Math.max(5,f.hi-6):4.4,f.hi,'panel')]}
    },
    roof:f=>f.n[1]<.97?['seam','#8fa79c']:['felt','#8d9190'],
    doors:[{at:[1237,172],w:8,h:3.6,canopy:2.4},{at:[1300.2,226],w:7,h:3.6,canopy:2.4},{at:[1252,302],w:5,h:3.2,canopy:1.6}],
    signs:[{at:[1300,215],text:'VIRU KESKUS',size:2.2,y:17,bg:'#2f6f5b',fg:'#ffffff'},{at:[1275,143],text:'VIRU KESKUS',size:2.2,y:33,bg:'#2f6f5b',fg:'#ffffff'}]
  },
  // 2009: a glass bow towards the opera, warm stone behind it and flats with ribbon windows on top.
  solaris:{
    floor:3.8,
    wall(f,c){
      if(f.lo>10)return {tint:'#d8d3c8',rows:f.hi-f.lo>2.4&&f.area>16?stack(f.lo,f.hi,'ribbon',3.2,{lights:.25}):stack(f.lo,f.hi,'panel')}
      const nose=c[2]<552
      if(nose)return {tint:'#cfdde0',rows:[...stack(0,4.6,'shop',4.6,{lights:.7}),...glassy(4.6,Math.min(f.hi,19),.35,3.6),...stack(19,f.hi,'ribbon',3.2,{lights:.25,tint:'#d8d3c8'})]}
      return {tint:'#c9b495',rows:[...stack(0,4.6,'shop',4.6,{lights:.5,tint:'#d9d2c4'}),...stack(4.6,13.5,'lime'),...stack(13.5,f.hi,'ribbon',3.5,{lights:.22,tint:'#cfc0a6'})]}
    },
    roof:f=>f.n[1]<.93?['seam','#8b8f8f']:['felt','#9a9c98'],
    doors:[{at:[1000,549],w:9,h:4,canopy:2.6},{at:[944,496],w:8,h:4,canopy:2.6},{at:[1021,596],w:7,h:3.6,canopy:2}],
    signs:[{at:[938,501],text:landmarkSigns.solaris,size:1.6,y:12,bg:'#23282b',fg:'#ffd36b',w:7},{at:[1000,545],text:landmarkSigns.solaris,size:2.4,y:17.5,bg:'#23282b',fg:'#ffd36b'}]
  },
  // 2018: long dark walls with bent ends, light slats round them, ramps in two drums and the wheel on the roof.
  t1:{
    floor:1.2,
    under:42, // what was measured of the wheel: two bits of its rim, as posts
    wall(f,c){
      if(f.lo>18)return {tint:'#6b7178',rows:stack(f.lo,f.hi,'panel')}
      const drum=Math.hypot(c[0]-3314,c[2]-1600)<13||Math.hypot(c[0]-3470,c[2]-1600)<13
      if(drum)return {tint:'#c9cccb',rows:stack(0,f.hi,'concrete',3)}
      const slats=f.out[1]<-.2||c[0]<3300||c[0]>3515
      if(slats)return {tint:'#5c646c',rows:[...stack(0,5,'shop',5,{lights:.55,tint:'#b9c0c4'}),...stack(5,8,'panel',3),...stack(8,f.hi-4,'copper',4,{tint:'#aeb6bb'}),...stack(f.hi-4,f.hi,'panel',2)]}
      return {tint:'#737b83',rows:[...stack(0,5,'panel',2.5,{tint:'#9aa1a5'}),...stack(5,f.hi,'panel',4)]}
    },
    roof:f=>f.n[1]<.99&&f.area<60?['seam','#c8d4da']:['felt','#7d8285'],
    doors:[{at:[3404,1481],w:12,h:5,canopy:3},{at:[3309,1510],w:9,h:4.4,canopy:3},{at:[3470,1470],w:9,h:4.4,canopy:3},{at:[3466,1544],w:9,h:4.4,canopy:2.4}],
    signs:[{at:[3440,1470],text:landmarkSigns.t1,size:3.8,y:18,w:13,bg:'#2b3136',fg:'#ff5a4d'},{at:[3330,1500],text:landmarkSigns.t1,size:2.6,y:18,w:9,bg:'#2b3136',fg:'#ff5a4d'}],
    extras(B,y0){wheel(B)}
  },
  // Ochre walls over a grey foot, glass where one goes in.
  ulemiste:{
    floor:2.1,
    wall(f,c){
      if(f.lo>7)return {tint:'#c3c6c5',rows:stack(f.lo,f.hi,'panel')}
      const west=c[0]<3340,glass=west&&c[2]>1808&&c[2]<1868||c[2]<1712&&c[0]>3385&&c[0]<3425
      if(glass)return {tint:'#dfe5e6',rows:[...stack(0,4.4,'shop',4.4,{lights:.7}),...glassy(4.4,Math.max(4.5,f.hi-1),.4,3.4),...stack(Math.max(4.5,f.hi-1),f.hi,'panel')]}
      return {tint:'#deb96c',rows:[...stack(0,1.2,'concrete',1.2),...stack(1.2,Math.max(1.3,f.hi-1.4),'plain',5),...stack(Math.max(1.3,f.hi-1.4),f.hi,'panel',1.4,{tint:'#dcd9cf'})]}
    },
    roof:f=>f.n[1]<.97?['seam','#bcd0d8']:['felt','#b9bab4'],
    doors:[{at:[3297,1837],w:14,h:4.4,canopy:4,main:true},{at:[3405,1704],w:12,h:4.2,canopy:3.4},{at:[3405,1980],w:7,h:3.6,canopy:2.4}],
    signs:[{at:[3297,1838],text:landmarkSigns.ulemiste,size:3.2,y:13.4,bg:'#a3282e',fg:'#ffffff'},{at:[3400,1703],text:landmarkSigns.ulemiste,size:2.4,y:8.8,bg:'#a3282e',fg:'#ffffff'}]
  },
  // Light walls on a long slope to the bay, sea-green glass at the doors.
  rocca:{
    floor:1.5,
    wall(f,c){
      if(f.lo>7)return {tint:'#cfd3d2',rows:stack(f.lo,f.hi,'panel')}
      const south=f.out[1]>.6
      if(south)return {tint:'#dfe3df',rows:[...stack(0,2.6,'panel',2.6,{tint:'#9ba6a4'}),...stack(2.6,Math.max(2.7,Math.min(8,f.hi-1)),'curtain',4,{lights:.4,tint:'#bfe0da'}),...stack(Math.max(2.7,Math.min(8,f.hi-1)),f.hi,'panel')]}
      return {tint:'#e6e3da',rows:[...stack(0,1.4,'concrete',1.4),...stack(1.4,f.hi,'panel',2)]}
    },
    roof:f=>f.n[1]<.9?['seam','#a5b0ae']:['felt','#a7aaa6'],
    doors:[{at:[-4545,1376],w:12,h:4.6,canopy:4,foot:.5},{at:[-4640,1421],w:12,h:4.6,canopy:4,foot:1.7}],
    signs:[{at:[-4600,1402],text:landmarkSigns.rocca,size:3,y:10.5,bg:'#1d5c63',fg:'#ffffff'},{at:[-4735,1465],text:landmarkSigns.rocca,size:2.4,y:9,bg:'#1d5c63',fg:'#ffffff'}]
  }
}
// The wheel on T1: 38 m across, its hub 57 m over the street, where the measuring found its rim; it does not turn.
export const WHEEL={x:3334.5,z:1571.3,r:19,y:56.8,a:.236,cabins:27}
function wheel(B){
  const {r,y,a,cabins}=WHEEL,[x,z]=[WHEEL.x-B.at0[0],WHEEL.z-B.at0[1]],c=Math.cos(a),s=Math.sin(a),P=(t,q,o)=>[x+Math.cos(t)*q*c+o*s,y+Math.sin(t)*q,z-Math.cos(t)*q*s+o*c],N=27,white='#e9ecee',steel='#aeb6bb'
  for(let k=0;k<N;k++){const t=k*2*Math.PI/N,u=t+2*Math.PI/N
    for(const o of [-1,1])B.beam(P(t,r,o),P(u,r,o),.28,white)
    if(k%3===0){for(const o of [-1,1])B.beam([x+o*s*1.4,y,z+o*c*1.4],P(t,r,o),.14,steel)}
    B.beam(P(t,r,-1),P(t,r,1),.16,steel)}
  for(let k=0;k<cabins;k++){const t=(k+.5)*2*Math.PI/cabins,q=P(t,r+1.5,0);B.box(q[0],q[1]-1.1,q[2],1.7,2,1.8,a,'#f4f6f6',{bottom:true})}
  B.box(x,y-1,z,2,2,4.4,a,steel,{bottom:true})
  for(const o of [-1,1])for(const u of [-1,1])B.beam([x+u*11*c+o*5.5*s,34.8,z-u*11*s+o*5.5*c],[x+o*2.4*s,y,z+o*2.4*c],.9,white)
}
// ---- Lennusadam ----
function* hangars(B){
  const pale='#c9c8c1',wallTint='#d9d7cf',k=tone(pale),[X,Z]=hangar.at,at=(u,y,v)=>{const [x,z]=hangarWorld(u,v);return [x-X,y,z-Z]}
  const nor=(fn,u,v)=>{const e=.05,a=(fn(u+e,v)-fn(u-e,v))/(2*e),b=(fn(u,v+e)-fn(u,v-e))/(2*e),l=Math.hypot(a,1,b),c=Math.cos(hangar.angle),s=Math.sin(hangar.angle),x=-a/l,z=-b/l;return [x*c-z*s,1/l,x*s+z*c]}
  // A bent sheet over [u0,u1] × [v0,v1]; its concrete's boards run along v. Normals are kept inside, so valleys stay sharp.
  const sheet=function*(fn,u0,u1,v0,v1,n,m,tint=k){for(let j=0;j<m;j++)for(let i=0;i<n;i++){if(late())yield
    const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n,c=v0+(v1-v0)*j/m,d=v0+(v1-v0)*(j+1)/m,q=[[a,c],[a,d],[b,d],[b,c]],In=([u,v])=>[Math.max(u0+.06,Math.min(u1-.06,u)),Math.max(v0+.06,Math.min(v1-.06,v))]
    const p=q.map(([u,v])=>at(u,fn(u,v),v)),nn=q.map(o=>nor(fn,...In(o))),t=q.map(([u,v])=>B.at('concrete',v*M*.5,.03+.94*((u-u0)/(u1-u0))))
    B.tri(p[0],p[1],p[2],t[0],t[1],t[2],tint,nn[0],nn[1],nn[2]);B.tri(p[0],p[2],p[3],t[0],t[2],t[3],tint,nn[0],nn[2],nn[3])}}
  const F=hangar.edge.from
  for(const d of hangar.domes)yield* sheet(dome,-F,F,d-18,d+18,12,12)
  for(const d of hangar.domes)for(const s of [-1,1])yield* sheet((u,v)=>edge(v),s<0?-hangar.W/2:F,s<0?-F:hangar.W/2,d-18,d+18,1,12)
  yield* sheet((u)=>end(u),-17,17,-hangar.L/2,span[0],12,2)
  // The step between the high shell and the edge shell, and the lip of the edge shells: 35 cm of concrete.
  const strip=(p,q,lo,hi,out,band='concrete',tint=wallTint,cells=null)=>{ // [u,v] to [u,v], heights at both ends
    const P=[at(p[0],lo[0],p[1]),at(q[0],lo[1],q[1]),at(q[0],hi[1],q[1]),at(p[0],hi[0],p[1])],n=normal(P),o=[out[0],0,out[1]],t0=cells?cells[0]*BAND[band][2]*M:0,t1=cells?cells[1]*BAND[band][2]*M:Math.hypot(p[0]-q[0],p[1]-q[1])*M
    const top=Math.max(...hi),low=Math.min(...lo),f=y=>(y-low)/(top-low||1),uvs=[B.at(band,t0,f(lo[0])),B.at(band,t1,f(lo[1])),B.at(band,t1,f(hi[1])),B.at(band,t0,f(hi[0]))]
    if(n[0]*o[0]+n[2]*o[2]<0){P.reverse();uvs.reverse()}
    B.poly(P,uvs,tone(tint))
  }
  for(const s of [-1,1])for(const d of hangar.domes)for(let j=0;j<12;j++){
    if(late())yield
    const a=d-18+j*3,b=a+3,ea=edge(a+1e-4),eb=edge(b-1e-4),R=hangar.W/2
    strip([s*F,a],[s*F,b],[ea-.1,eb-.1],[Math.max(ea,dome(F,a+1e-4)),Math.max(eb,dome(F,b-1e-4))],[s,0])
    strip([s*R,a],[s*R,b],[ea-.7,eb-.7],[ea,eb],[s,0],'concrete',pale)
    // Under the shell the wall stands back a little: a foot of concrete, then small panes up to the curve.
    const w=R-.55
    strip([s*w,a],[s*w,b],[-1.6,-1.6],[2.4,2.4],[s,0])
    strip([s*w,a],[s*w,b],[2.4,2.4],[6.2,6.2],[s,0],'hangar','#c4ccd0',[j,j+1])
    strip([s*w,a],[s*w,b],[6.2,6.2],[7,7],[s,0])
    if(Math.min(ea,eb)>10.6)strip([s*w,a],[s*w,b],[7,7],[ea-.65,eb-.65],[s,0],'hangar','#c4ccd0',[j,j+1])
    else strip([s*w,a],[s*w,b],[7,7],[ea-.65,eb-.65],[s,0])
    if(j%4===1||j%4===2)B.lights.push([...at(s*(w+.03),4.3,(a+b)/2),2.6,3,Math.atan2(s,0)+0-hangar.angle])
  }
  // Piers where two shells meet: they carry them.
  for(const s of [-1,1])for(const v of [span[0],hangar.domes[0]+18,hangar.domes[1]+18,span[1]])B.box(...at(s*(hangar.W/2-.5),-1.6,v),1.6,edge(v)+1.5,2.2,-hangar.angle,wallTint)
  // The ends: corner blocks, and at the sea end the wall under the last shell.
  for(const s of [-1,1])for(const [v0,v1] of [[-hangar.L/2,span[0]],[span[1],hangar.L/2]])B.box(...at(s*(17+hangar.W/2)/2,-1.6,(v0+v1)/2),hangar.W/2-17,TOWER+1.6,v1-v0,-hangar.angle,wallTint,{band:'concrete'})
  for(let i=0;i<12;i++){
    if(late())yield
    const a=-17+i*34/12,b=a+34/12,n=-hangar.L/2,s=span[1]
    strip([a,n],[b,n],[-1.6,-1.6],[3,3],[0,-1]);strip([a,n],[b,n],[3,3],[8.4,8.4],[0,-1],'hangar','#c4ccd0',[i,i+1]);strip([a,n],[b,n],[8.4,8.4],[end(a),end(b)],[0,-1])
    // The front: a sheet of glass up to the first shell, over the low foyer.
    const top=[dome(a,s-1e-3),dome(b,s-1e-3)]
    strip([a,s+.02],[b,s+.02],[FOYER-.2,FOYER-.2],[Math.min(12.4,top[0]-.6),Math.min(12.4,top[1]-.6)],[0,1],'hangar','#cfdadf',[i,i+1])
    strip([a,s+.05],[b,s+.05],top.map(y=>Math.min(12.4,y-.6)),top.map(y=>y+.02),[0,1],'concrete',pale)
    if(i%3===1)B.lights.push([...at((a+b)/2,8.6,s+.06),2.4,4.4,-hangar.angle])
  }
  for(const s of [-1,1])strip([s*17,span[0]],[s*17,-hangar.L/2],[TOWER-.2,TOWER-.2],[end(17),end(17)],[s,0])
  for(const [v,o] of [[span[0],-1],[span[1],1]]){const q=v-o*1e-3
    for(const s of [-1,1]){strip([s*F,v],[s*hangar.W/2,v],[TOWER-.3,TOWER-.3],[edge(q),edge(q)],[0,o]);strip([s*F,v],[s*17.02,v],[FOYER-1,FOYER-1],[edge(q),edge(q)],[0,o])}
    if(o<0)for(let i=0;i<12;i++){const a=-F+i*F/6,b=a+F/6;strip([a,v],[b,v],[end(a)-.2,end(b)-.2],[Math.max(end(a),dome(a,q)),Math.max(end(b),dome(b,q))],[0,-1])}}
  // The foyer: dark glass under a slab, the way in.
  const v=(span[1]+hangar.L/2)/2-.5,d=hangar.L/2-span[1]-1
  B.box(...at(0,-1.6,v),34,FOYER-.6+1.6,d,-hangar.angle,'#cfd6da',{band:'curtain'})
  B.box(...at(0,FOYER-.6,v+.3),34,.6,d+.6,-hangar.angle,pale,{bottom:true})
  // Lanterns: a ring of windows and a low cap.
  for(const c of hangar.domes){const {r,foot,top}=hangar.lantern,n=20,q=(i,rr)=>[Math.cos(i*2*Math.PI/n)*rr,c+Math.sin(i*2*Math.PI/n)*rr]
    for(let i=0;i<n;i++){if(late())yield;const a=q(i,r),b=q(i+1,r),A=q(i,r+.35),C=q(i+1,r+.35),out=[(a[0]+b[0])/2,(a[1]+b[1])/2-c]
      strip(a,b,[foot,foot],[top-.7,top-.7],out,'hangar','#aab4ba',[0,.45]);strip(A,C,[top-.7,top-.7],[top-.3,top-.3],out,'plain','#8d9399')
      B.plain([at(C[0],top-.3,C[1]),at(A[0],top-.3,A[1]),at(0,top+.5,c)],'#8d9399')
      if(i%4===0)B.lights.push([...at((a[0]+b[0])/2*1.005,(foot+top)/2,c+((a[1]+b[1])/2-c)*1.005),1.5,2,Math.atan2(out[0],out[1])-hangar.angle])}}
}
const hangarDoors=[{at:[215,-1419],w:7,h:3.4,canopy:0}],hangarSigns=[{at:[222,-1419],text:landmarkSigns.lennusadam,size:1.5,y:4.6,bg:'#1d293b',fg:'#ffffff'}]

// ---- The building ---- in steps: a few milliseconds each, the tile's builder asks for the next (build-steps.js).
export function* mesh(e,raw,at0){
  const B=builder();B.at0=at0
  if(e.model==='lennusadam'){yield* hangars(B);return B}
  const shape=raw.faces[0]?.ring?raw:shapeOf(raw),L=looks[e.model],seen=shape.faces.filter(f=>!(L.under&&f.hi>L.under)),walls=seen.filter(f=>f.wall),round=stretches(walls,shape.foot.reduce((a,b)=>b[0].length>a[0].length?b:a)[0]),gaps=shape.gaps.length?shape.gaps:null
  if(gaps)gaps.top=Math.min(...gaps.map(g=>g.high))
  yield
  for(const f of walls){
    const c=[0,1,2].map(k=>f.ring.reduce((s,p)=>s+p[k],0)/f.ring.length+(k?k===2?at0[1]:0:at0[0]))
    const fl=L.floor||0,up={...f,lo:f.lo<.1?0:f.lo-fl,hi:f.hi-fl};if(up.hi<.1)continue
    wall(B,f,L.wall(up,c),gaps,at0,round,fl)
    const col=L.cornice?.(up,c);if(col)cornice(B,f,col)
    if(late())yield
  }
  yield
  for(const f of seen)if(!f.wall&&f.n[1]>0){roofFace(B,f,L.roof({...f,lo:f.lo-(L.floor||0),hi:f.hi-(L.floor||0)}));if(late())yield}
  yield
  // A street under the house: its side walls, the pillars and the ceiling.
  if(gaps){
    const line=shape.foot[0][0].map(([x,z])=>[x+at0[0],z+at0[1]]),{walls:sides,pillars}=lining({line},gaps),top=gaps.top,V=(p,y)=>[p[0]-at0[0],y,p[1]-at0[1]]
    for(const [a,b] of sides){const l=Math.hypot(a[0]-b[0],a[1]-b[1])*M;B.poly([V(a,-1.6),V(b,-1.6),V(b,top),V(a,top)],[B.at('concrete',0,0),B.at('concrete',l,0),B.at('concrete',l,1),B.at('concrete',0,1)],tone('#c9c8c2'));B.poly([V(b,-1.6),V(a,-1.6),V(a,top),V(b,top)],[B.at('concrete',l,0),B.at('concrete',0,0),B.at('concrete',0,1),B.at('concrete',l,1)],tone('#c9c8c2'))}
    for(const [x,z,dx,dz] of pillars)B.box(x-at0[0],-1.6,z-at0[1],.6,top+1.6,.6,Math.atan2(-dz,dx),'#c9c8c2')
    for(const g of gaps){
      if(late())yield
      // Only what lies in the house: the strip in slices of a metre and a half, those whose middle is under it.
      const a=offset(g.line,g.half),b=offset(g.line,-g.half)
      for(let k=1;k<g.line.length;k++){const n=Math.ceil(Math.hypot(g.line[k][0]-g.line[k-1][0],g.line[k][1]-g.line[k-1][1])/1.5),at=(l,f)=>[l[k-1][0]+(l[k][0]-l[k-1][0])*f,l[k-1][1]+(l[k][1]-l[k-1][1])*f]
        for(let i=0;i<n;i++){const m=at(g.line,(i+.5)/n);if(!within(line,...m))continue
          const q=[at(a,i/n),at(a,(i+1)/n),at(b,(i+1)/n),at(b,i/n)].map(p=>V(p,top+.01));if(normal(q)[1]>0)q.reverse();B.plain(q,'#a9a8a2')}}
    }
  }
  for(const [x,z] of shape.ends){ // a garage door where a drive stops at the wall
    const s=snap(e.outline,[x,z]);if(s&&s.e<3)door(B,s,at0,{w:Math.min(4.4,s.len-.4),h:3.4,garage:true})
  }
  yield
  L.extras?.(B)
  return B
}
// Doors on a wall: a dark opening with glass leaves, a frame, and a slab over it.
function door(B,s,at0,{w,h,canopy=0,garage=false},foot=0){
  const a=Math.atan2(s.nx,s.nz),x=s.x-at0[0],z=s.z-at0[1],P=(u,y,o)=>[x+s.tx*u+s.nx*o,y,z+s.tz*u+s.nz*o],face=(u0,u1,y0,y1,o,band,px,tint)=>{const q=[P(u0,y0,o),P(u1,y0,o),P(u1,y1,o),P(u0,y1,o)],uv=[B.at(band,0,0),B.at(band,px,0),B.at(band,px,1),B.at(band,0,1)];const n=normal(q);if(n[0]*s.nx+n[2]*s.nz<0){q.reverse();uv.reverse()}B.poly(q,uv,tone(tint))}
  B.box(...P(0,foot-.6,0),w+.5,h+.85,.3,a,garage?'#8b8f93':'#3b4247')
  if(garage){face(-w/2,w/2,foot,foot+h,.17,'panel',w*M,'#c9ccca');return}
  const n=Math.max(2,Math.round(w/1.1))
  face(-w/2,w/2,foot+.05,foot+h,.17,'curtain',n*1.6*M,'#c9d6dc')
  for(let k=0;k<=n;k++)if(k%2===0)B.box(...P(-w/2+k*w/n,foot,.17),.07,h,.06,a,'#b9bec1',{top:false})
  if(canopy)B.box(...P(0,foot+h+.3,canopy/2),w+2.4,.28,canopy,a,'#4a5257',{bottom:true})
}
// The solids of a landmark with its base at y0, for the game and the tests.
export function wallsOf(e,raw,y0,at0){
  if(e.model==='lennusadam'){
    const line=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>hangarWorld(u*hangar.W/2,v*hangar.L/2)),h=y0+hangar.lantern.top
    const c=Math.cos(hangar.angle),s=Math.sin(hangar.angle)
    return {solids:[{line,h,minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1])),
      roofAt:(x,z)=>{const a=x-hangar.at[0],b=z-hangar.at[1];return y0+(hangarRoof(a*c+b*s,-a*s+b*c)??TOWER)}}],lids:[]}
  }
  const tall=(looks[e.model].tall||[]).map(t=>({h:t.h,line:t.ring.map(([x,z])=>[x-at0[0],z-at0[1]])})),shape=shapeOf(raw)
  return solidsOf(shape,y0,roofs(shape),tall,looks[e.model].under)
}
export const doorsOf=e=>e.model==='lennusadam'?hangarDoors:looks[e.model].doors||[]
// By the tile that holds its middle (landmark.js).
export function* landmarkModel(t,e){
  if(!e.shape&&e.model!=='lennusadam')return
  const at0=e.model==='lennusadam'?hangar.at:e.shape.at,base=e.model==='lennusadam'?hangar.base:e.shape.base,fl=looks[e.model]?.floor||0,y0=t.grid?base-DATUM:-fl
  const work=mesh(e,e.shape,at0);let step=work.next();while(!step.done){yield;step=work.next()}
  const B=step.value,g=group(t.g,at0[0],y0,at0[1]);g.name=e.name
  for(const d of doorsOf(e)){
    if(late())yield
    const s=snap(e.outline,d.at);if(!s||s.e>8)continue
    const foot=t.grid?d.foot??Math.max(0,Math.min(22,t.height(s.x+s.nx,s.z+s.nz)-y0)):fl
    door(B,s,at0,d,foot)
    const a=Math.atan2(s.nx,s.nz),w=d.w+2.4
    if(d.canopy)(t.covers??=[]).push({x:s.x+s.nx*d.canopy/2,z:s.z+s.nz*d.canopy/2,w,d:d.canopy,h:y0+foot+d.h+.58,a,c:Math.cos(a),s:Math.sin(a)})
    lit(g,0xfff0d0,LAMP,s.x+s.nx*(d.canopy?d.canopy/2:.35)-at0[0],foot+d.h+(d.canopy?.26:.05),s.z+s.nz*(d.canopy?d.canopy/2:.35)-at0[1],d.w*.8,.06,.3).rotation.y=a
  }
  yield
  const geo=B.geometry();yield
  yield* painting()
  const o=new T.Mesh(geo,material);o.name=e.name;o.userData.tileGeometry=true;o.castShadow=o.receiveShadow=true;g.add(o)
  yield
  for(const [x,y,z,w,h,a] of B.lights){if(late())yield;lit(g,0x5d7180,ROOM,x,y,z,w,h,.05).rotation.y=a}
  for(const s of e.model==='lennusadam'?hangarSigns:looks[e.model].signs||[]){
    if(late())yield
    const q=snap(e.outline,s.at);if(!q)continue
    const a=Math.atan2(q.nx,q.nz),w=Math.min(s.w||s.size*.78*s.text.length+1.6,q.len-.5),y=(s.top?s.y??11.6:s.y)+fl,x=q.x-at0[0],z=q.z-at0[1]
    if(s.top)for(const u of [-w/3,0,w/3])lit(g,0x50585e,SIGN,x+q.tx*u,y-1.6,z+q.tz*u,.2,1.6,.2)
    sign(g,s.text,x+q.nx*.32,y,z+q.nz*.32,w,s.size,s.bg,s.fg).rotation.y=a
  }
  yield
  const {solids,lids}=wallsOf(e,e.shape,y0,at0);t.solids.push(...solids);(t.lids??=[]).push(...lids)
}
