// B2001: draws Linnahall from its parts (linnahall-rules.js): one mesh with one material, so the whole building is one
// draw call, and its lamps go with the tile's other street things. The picture is one atlas made here once: limestone
// courses, paving, paving with weeds in its joints, treads and copings, and a strip of doors, grilles and made-up
// graffiti. Snow, the wet and the patches of older and newer stone come from the shaders every house has. Far off, where
// its tile is not built, the skyline shows it as plain boxes (tools/skyline-linnahall.mjs).
import {T,group} from './art.js'
import {snowy} from './winter.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {parkLamp} from './road-lamps.js'
import {grounds} from './clearings.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {parts,rects,faces,walls,topOf,partAt,world,angle,origin,liftOf,groundAt,onQuay,posts,lamps,pad,planters} from './linnahall-rules.js'

grounds.push(onQuay) // no bench or tree on the quay's steps; the rest is the landmark's outline

// ---- The atlas ---- 1024 × 2048, 128 px a metre; 8 m wide, repeating that way only.
const W=1024,H=2048,M=128
const BAND={wall:[0,384],floor:[384,512],weeds:[896,512]} // y, height in px
const TREADS=[1412,1460,1508],TREAD=44,RISERS=[1556,1582],RISER=20,COPING=[1606,60]
const PLAIN=[1000,1690],SPOTS={doors:[8,1680,240,360],grille:[264,1680,150,130],vent:[264,1830,150,60],
  art0:[430,1676,520,180],art1:[430,1864,290,176],art2:[728,1864,290,176],soil:[270,1900,140,140]}
let material=null
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
function atlas(){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d'),rnd=seeded(1980)
  const grey=(v,warm=0,a=1)=>`rgba(${Math.round(v+warm)},${Math.round(v+warm*.45)},${Math.round(v-warm*.7)},${a})`
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);if(x+w>W)g.fillRect(x-W,y,w,h)}
  const speckle=(y,h,n,k=1)=>{for(let i=0;i<n;i++)rect(rnd()*W,y+rnd()*h,1+rnd()*2*k,1+rnd()*2*k,rnd()<.55?'rgba(48,46,42,.17)':'rgba(255,252,242,.14)')}
  const stain=(y,h,n,dark)=>{for(let i=0;i<n;i++){const x=rnd()*W,q=y+rnd()*h,r=20+rnd()*70;for(const d of [0,-W,W]){const s=g.createRadialGradient(x+d,q,0,x+d,q,r);s.addColorStop(0,dark);s.addColorStop(1,'rgba(0,0,0,0)');g.save();g.beginPath();g.rect(0,y,W,h);g.clip();g.fillStyle=s;g.fillRect(x+d-r,q-r,2*r,2*r);g.restore()}}}
  // Limestone courses 32 to 64 px (25 to 50 cm) high, blocks of uneven length, each a little its own grey.
  let y=0
  rect(0,0,W,384,grey(92,5))
  for(const h of [48,64,40,56,48,64,64]){
    let x=0;const row=[];while(x<W-50){const w=Math.min(W-x,62+rnd()*120);row.push([x,w]);x+=w}
    if(x<W)row.at(-1)[1]+=W-x
    for(const [x,w] of row){const v=150+rnd()*38;rect(x+1.5,y+1.5,w-3,h-3,grey(v,3+rnd()*7));rect(x+1.5,y+1.5,w-3,2,'rgba(255,255,248,.2)');rect(x+1.5,y+h-4,w-3,2.5,'rgba(40,38,34,.2)')}
    y+=h
  }
  speckle(0,384,5200);stain(0,384,16,'rgba(52,50,44,.2)')
  for(let i=0;i<46;i++){const x=rnd()*W,h=60+rnd()*250,w=3+rnd()*14,s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'rgba(38,38,34,.24)');s.addColorStop(1,'rgba(38,38,34,0)');g.save();g.translate(0,rnd()*(384-h));g.fillStyle=s;g.fillRect(x,0,w,h);g.restore()} // where water runs down
  // Paving: slabs of 1 × ½ m in courses, some cracked; the second kind with moss and grass in the joints.
  for(const [y0,green] of [[384,0],[896,1]]){
    rect(0,y0,W,512,green?'#5d6146':grey(104,4))
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*128+(j%2?64:0),y=y0+j*64,gap=green?2.5+rnd()*4:1.6,v=(green?146:158)+rnd()*30
      for(const d of x+128>W?[0,-W]:[0]){g.fillStyle=grey(v,3+rnd()*6);g.fillRect(x+d+gap,y+gap,128-2*gap,64-2*gap)}
      if(rnd()<(green?.5:.16)){g.strokeStyle=green?'rgba(66,76,40,.8)':'rgba(58,56,50,.6)';g.lineWidth=green?2.5:1.4;g.beginPath();let u=x+8+rnd()*110;g.moveTo(u,y+2);for(let k=1;k<5;k++)g.lineTo(u+=rnd()*28-14,y+k*15);g.stroke()}
    }
    speckle(y0,512,6200);stain(y0,512,green?26:14,'rgba(50,50,42,.17)')
    if(green)for(let i=0;i<620;i++){const j=Math.floor(rnd()*8),on=rnd()<.6,x=on?rnd()*W:(Math.floor(rnd()*8)+(j%2?.5:0))*128+rnd()*5-2,q=y0+j*64+(on?rnd()*6-3:rnd()*64);if(q>y0+4&&q<y0+504)rect(x,q,2+rnd()*7,2+rnd()*4,['#6f7d3e','#5d6b34','#85904e','#4e5a2e'][Math.floor(rnd()*4)])}
  }
  // Treads: the front edge worn light, dirt and a line of moss at the back. Risers, copings.
  for(const [k,y0] of TREADS.entries()){
    rect(0,y0-2,W,TREAD+4,grey(166+k*5,5))
    for(let x=rnd()*60;x<W;x+=150+rnd()*110)rect(x,y0-2,2,TREAD+4,grey(88,4))
    rect(0,y0,W,5,grey(205,5,.75));rect(0,y0+TREAD-7,W,9,'rgba(62,60,50,.5)')
    for(let i=0;i<30+k*45;i++)rect(rnd()*W,y0+TREAD-7+rnd()*5,3+rnd()*10,2+rnd()*3,rnd()<.6?'#69753d':'#57602f')
    speckle(y0,TREAD,560)
  }
  for(const [k,y0] of RISERS.entries()){rect(0,y0-2,W,RISER+4,grey(116+k*8,4));for(let x=rnd()*90;x<W;x+=150+rnd()*110)rect(x,y0-2,2,RISER+4,grey(70,3));rect(0,y0-2,W,4,'rgba(30,30,28,.4)');speckle(y0,RISER,240)}
  rect(0,COPING[0]-2,W,COPING[1]+4,grey(176,5));for(let x=0;x<W;x+=128)rect(x,COPING[0]-2,2,COPING[1]+4,grey(104,4))
  speckle(COPING[0],COPING[1],900);stain(COPING[0],COPING[1],9,'rgba(50,50,44,.2)')
  // ---- What is stuck on: doors, grilles, soil, plain white, paint.
  rect(0,1670,W,H-1670,grey(158,5))
  {const [x,y0,w,h]=SPOTS.doors;rect(x,y0,w,h,'#23272a');for(let i=0;i<4;i++){rect(x+6+i*59,y0+8,50,h-12,'#0d1114');rect(x+9+i*59,y0+12,44,h*.42,i%2?'#1b272c':'#152026')}
    for(let i=0;i<4;i++)rect(x+44+i*59-(i%2?36:0),y0+h*.55,4,36,'#8b8f8e');rect(x,y0,w,7,'#4b4d4a')
    g.save();g.beginPath();g.rect(x+124,y0+150,110,h-154);g.clip();rect(x+124,y0+150,110,h-154,'#7c6f58');for(let k=0;k<6;k++)rect(x+124,y0+150+k*36,110,2,'#4e4534');g.restore()} // one of them boarded up
  {const [x,y0,w,h]=SPOTS.grille;rect(x,y0,w,h,'#101315');for(let k=0;k<11;k++)rect(x+4+k*14,y0,4,h,'#6b665c');for(const q of [0,h/2-3,h-6])rect(x,y0+q,w,6,'#5a554c')}
  {const [x,y0,w,h]=SPOTS.vent;rect(x,y0,w,h,'#17191a');for(let k=0;k<6;k++)rect(x,y0+k*10+2,w,4,'#777366')}
  {const [x,y0,w,h]=SPOTS.soil;rect(x,y0,w,h,'#5d5a3c');for(let i=0;i<1500;i++)rect(x+rnd()*(w-6),y0+rnd()*(h-6),2+rnd()*4,2+rnd()*4,['#6f7d3e','#586732','#7d7448','#4c4a33','#8a9152'][Math.floor(rnd()*5)])}
  rect(PLAIN[0]-24,PLAIN[1]-14,48,40,'#ffffff')
  // Graffiti, all made up: a wave with a word, a gull, a sun over three houses.
  const word=(text,x,y,size,fill,line,tilt)=>{g.save();g.translate(x,y);g.rotate(tilt);g.transform(1,0,-.18,1,0,0);g.font=`900 ${size}px Arial Black, Arial, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.2;g.strokeStyle=line;g.strokeText(text,0,0);g.fillStyle=fill;g.fillText(text,0,0);g.lineWidth=size*.03;g.strokeStyle='rgba(255,255,255,.75)';g.strokeText(text,-size*.03,-size*.04);g.restore()}
  const clip=([x,y,w,h],draw)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);draw(w,h);g.restore()}
  clip(SPOTS.art0,(w,h)=>{
    for(const [k,c] of ['#2b6f8f','#3c93ad','#9fd2d8'].entries()){g.strokeStyle=c;g.lineWidth=12;g.beginPath();for(let x=8;x<w-8;x+=6)g.lineTo(x,h-14-k*15+Math.sin(x/26+k)*8);g.stroke()}
    word('MERI',w*.3,h*.42,92,'#f2c14e','#20333d',-.05);word('ON LÄHEDAL',w*.71,h*.44,38,'#eef0ea','#20333d',.03)})
  clip(SPOTS.art1,(w,h)=>{g.strokeStyle='#23272a';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(30,74);g.quadraticCurveTo(86,10,140,84);g.quadraticCurveTo(196,10,258,70);g.stroke();word('KAJAKAS',w/2,128,46,'#d9574a','#f0eee6',.02)})
  clip(SPOTS.art2,(w,h)=>{g.fillStyle='#e88b3a';g.beginPath();g.arc(w/2,92,58,Math.PI,0);g.fill();for(const [x,q,c] of [[38,64,'#4a6fa5'],[112,82,'#7a5a96'],[190,58,'#3f8f74']]){g.fillStyle=c;g.fillRect(x,164-q,62,q);g.fillStyle='#f6e7b0';for(const u of [12,36])g.fillRect(x+u,176-q,13,15)}})
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8
  return map
}
// (A node test has no canvas.)
const looks=()=>material??=varied(wetted(snowy(new T.MeshStandardMaterial({map:typeof document==='undefined'?null:atlas(),vertexColors:true,roughness:.94}),'roof'),'building'),'building')

// ---- The mesh ----
const GREEN=[[.30,.36,.14],[.38,.42,.18],[.44,.42,.2]] // the weeds, which give way (walk-through.js)
// Corners in the frame (w, height above sea level, v) as x, y, z = w, h, -v of a group turned by the building's angle.
function builder(){
  const pos=[],uv=[],col=[]
  const poly=(corners,tint)=>{ // [w,h,v,px,py]… convex, counter-clockwise from the front
    for(let i=2;i<corners.length;i++)for(const q of [corners[0],corners[i-1],corners[i]]){pos.push(q[0],q[1],-q[2]);uv.push(q[3]/W,1-q[4]/H);col.push(...tint)}
  }
  return {poly,geometry(){
    const g=new T.BufferGeometry(),a=new Float32Array(pos)
    g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.computeVertexNormals();return g
  }}
}
const noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const shade=(k,warm=0)=>[k*(1+warm),k,k*(1-warm)]
// A flat rectangle at height h laid with a band of the atlas, in squares of 8 × 4 m, each a little its own shade.
function lay(B,w0,w1,v0,v1,h,tint=1){
  for(let j=Math.floor(v0/4);j*4<v1;j++)for(let i=Math.floor(w0/8);i*8<w1;i++){
    const a=Math.max(w0,i*8),b=Math.min(w1,i*8+8),c=Math.max(v0,j*4),d=Math.min(v1,j*4+4)
    if(b-a<.001||d-c<.001)continue
    const n=noise(i+.5,j+h),band=n<.4?BAND.weeds:BAND.floor,shift=Math.floor(noise(j,i+h)*8)*M,k=tint*(.93+.13*noise(i*3.1,j*1.7+h))
    const P=(w,v)=>[w,h,v,(w-i*8)*M+shift+i*W,band[0]+3+(v-j*4)*M*(band[1]-6)/512]
    B.poly([P(a,c),P(b,c),P(b,d),P(a,d)],shade(k,.012*(n-.5)))
  }
}
// Cuts a polygon [[t,y],…] to lo ≤ y ≤ hi.
function between(poly,lo,hi){
  for(const [edge,sign] of [[lo,1],[hi,-1]]){
    const out=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=(a[1]-edge)*sign,db=(b[1]-edge)*sign
      if(da>=0)out.push(a)
      if(da>0&&db<0||da<0&&db>0){const f=da/(da-db);out.push([a[0]+(b[0]-a[0])*f,edge])}
    }
    poly=out
  }
  return poly
}
// An upright face from one place to another, its foot and top at both ends, laid with courses at true height.
function upright(B,from,to,lo,hi,out,tint=1,band=BAND.wall){
  const len=Math.hypot(to[0]-from[0],to[1]-from[1]);if(len<.001)return
  const tw=(to[0]-from[0])/len,tv=(to[1]-from[1])/len
  const face=[[0,lo[0]],[len,lo[1]],[len,hi[1]],[0,hi[0]]],high=band[1]/M
  const along=out[0]?from[1]:from[0],way=out[0]?tv:tw
  for(let k=Math.floor(Math.min(...lo)/high);k*high<Math.max(...hi);k++){
    const p=between(face,k*high,k*high+high);if(p.length<3)continue
    const run=p.map(([t,y])=>[from[0]+tw*t,y,from[1]+tv*t,(along+way*t)*M+Math.floor(noise(k,along)*4)*256,band[0]+band[1]-2-(y-k*high)*M*(band[1]-4)/band[1]])
    if(front(run,out)<0)run.reverse()
    B.poly(run,shade(tint*(.95+.08*noise(k,len+along))))
  }
}
// Whether corners [w,h,v] face the way out [dw,dv]: positive when they do.
function front(q,[dw,dv]){
  let nx=0,nz=0
  for(let i=2;i<q.length;i++){
    const a=q[0],b=q[i-1],c=q[i],ux=b[0]-a[0],uy=b[1]-a[1],uz=a[2]-b[2],x=c[0]-a[0],y=c[1]-a[1],z=a[2]-c[2]
    nx+=uy*z-uz*y;nz+=ux*y-uy*x
  }
  return nx*dw-nz*dv
}
// A level or sloping top laid with one strip of the atlas (copings, water, soil).
function strip(B,{p,w0,w1,v0,v1},y0,h,tint){
  const long=w1-w0>v1-v0,P=(w,v)=>[w,edge(p,w,v),v,(long?w:v)*M,y0+2+(long?(v-v0)/(v1-v0):(w-w0)/(w1-w0))*(h-4)]
  B.poly([P(w0,v0),P(w1,v0),P(w1,v1),P(w0,v1)],tint)
}
const edge=(p,w,v)=>{const q=topOf(p,w,v);if(p.h0===p.h1)return q;const [a,b,t]=p.along==='w'?[p.w0,p.w1,w]:[p.v0,p.v1,v];return p.h0+(p.h1-p.h0)*(t-a)/(b-a)}
function steps(B,{p,w0,w1,v0,v1}){
  const byW=p.along==='w',[a,b]=byW?[p.w0,p.w1]:[p.v0,p.v1],d=(b-a)/p.steps,rise=(p.h1-p.h0)/p.steps
  const from=Math.round(((byW?w0:v0)-a)/d),to=Math.round(((byW?w1:v1)-a)/d)
  for(let k=from;k<to;k++){
    const s0=a+k*d,s1=s0+d,h=p.h0+rise*(rise>0?k+1:k),y0=TREADS[Math.floor(noise(k,p.w0+p.v0)*3)],shift=Math.floor(noise(p.v0,k)*16)*64,k1=.96+.08*noise(k,p.h1)
    // The worn edge is where the step ends in the air: at its near side going up, at its far side going down.
    const y=s=>(s===s0)===(rise>0)?y0+1:y0+TREAD-1
    const P=(w,v,s)=>[w,h,v,(byW?v:w)*M+shift,y(s)]
    if(byW)B.poly([P(s0,v0,s0),P(s1,v0,s1),P(s1,v1,s1),P(s0,v1,s0)],shade(k1))
    else B.poly([P(w0,s0,s0),P(w1,s0,s0),P(w1,s1,s1),P(w0,s1,s1)],shade(k1))
    const s=rise>0?s0:s1,way=rise>0?-1:1,ry=RISERS[k%2],low=h-Math.abs(rise),run=byW
      ?[[s,low,v0,v0*M+shift,ry+RISER-1],[s,low,v1,v1*M+shift,ry+RISER-1],[s,h,v1,v1*M+shift,ry+1],[s,h,v0,v0*M+shift,ry+1]]
      :[[w0,low,s,w0*M+shift,ry+RISER-1],[w1,low,s,w1*M+shift,ry+RISER-1],[w1,h,s,w1*M+shift,ry+1],[w0,h,s,w0*M+shift,ry+1]]
    if(front(run,byW?[way,0]:[0,way])<0)run.reverse()
    B.poly(run,shade(k1))
  }
}
// Something stuck on a wall: wall 'w' or 'v' at that line, out ±1, its middle along the wall and its foot, in metres.
function stuck(B,name,wall,at,out,mid,foot,wide,high,tint=1){
  const [x,y,w,h]=SPOTS[name],q=at+out*.03,left=(wall==='v'?out<0:out>0)?1:-1 // so that it reads from outside
  const P=(u,z,px,py)=>wall==='v'?[mid+u*left*wide/2,z,q,px,py]:[q,z,mid+u*left*wide/2,px,py]
  const run=[P(-1,foot,x+1,y+h-1),P(1,foot,x+w-1,y+h-1),P(1,foot+high,x+w-1,y+1),P(-1,foot+high,x+1,y+1)]
  B.poly(run,shade(tint))
}
const plain=(B,corners,rgb)=>B.poly(corners.map(q=>[...q,...PLAIN]),rgb)
// Builds the mesh; ground(w,v): the height of the bare ground there above sea level.
export function* model(ground){
  const B=builder(),green=GREEN
  for(const r of rects()){
    const {p}=r
    if(p.steps)steps(B,r)
    else if(p.look==='coping'){
      // A coping lies a little over its wall's faces.
      const o=.05,side=r.w1-r.w0<=r.v1-r.v0,q={...r,...side?{w0:r.w0-o,w1:r.w1+o}:{v0:r.v0-o,v1:r.v1+o}},slab=.1
      const lift=p2=>({...p2,p:{...p,w0:p.along==='w'?p.w0:q.w0,w1:p.along==='w'?p.w1:q.w1}})
      strip(B,lift(q),COPING[0],COPING[1],shade(1.03))
      const ends=side?[[[q.w0,q.v0],[q.w0,q.v1],[-1,0]],[[q.w1,q.v0],[q.w1,q.v1],[1,0]]]:[[[q.w0,q.v0],[q.w1,q.v0],[0,-1]],[[q.w0,q.v1],[q.w1,q.v1],[0,1]]]
      for(const [from,to,out] of ends){
        const at=([w,v])=>edge(p,Math.min(p.w1,Math.max(p.w0,w)),Math.min(p.v1,Math.max(p.v0,v))),h0=at(from),h1=at(to),long=side?q=>q[1]:q=>q[0]
        const run=[[from[0],h0-slab,from[1],long(from)*M,COPING[0]+COPING[1]-2],[to[0],h1-slab,to[1],long(to)*M,COPING[0]+COPING[1]-2],[to[0],h1,to[1],long(to)*M,COPING[0]+COPING[1]-14],[from[0],h0,from[1],long(from)*M,COPING[0]+COPING[1]-14]]
        if(front(run,out)<0)run.reverse()
        B.poly(run,shade(.9))
      }
    }else if(p.look==='water')plain(B,[[r.w0,p.h0,r.v0],[r.w1,p.h0,r.v0],[r.w1,p.h0,r.v1],[r.w0,p.h0,r.v1]],[.035,.06,.05])
    else if(p.look==='soil'){
      const [x,y,w,h]=SPOTS.soil,P=(a,b)=>[a,p.h0,b,x+4+(a-r.w0)/(r.w1-r.w0)*(w-8),y+4+(b-r.v0)/(r.v1-r.v0)*(h-8)]
      B.poly([P(r.w0,r.v0),P(r.w1,r.v0),P(r.w1,r.v1),P(r.w0,r.v1)],shade(1))
    }else lay(B,r.w0,r.w1,r.v0,r.v1,p.h0,p.h0>18?.8:1) // the roofs are darker felt and gravel
    if(p.under!==null)B.poly([[r.w0,p.under,r.v1],[r.w1,p.under,r.v1],[r.w1,p.under,r.v0],[r.w0,p.under,r.v0]].map(q=>[...q,q[0]*M,BAND.floor[0]+8+Math.min(496,(q[2]-r.v0)/(r.v1-r.v0)*496)]),shade(.62))
  }
  yield
  for(const f of faces()){
    if(f.p.steps&&!f.lo)continue // a flight's end, down in the ground
    const out=f.in.map(d=>-d),lo=f.lo||[f.from,f.to].map(q=>Math.min(ground(...q),ground(q[0]+out[0]*2,q[1]+out[1]*2))-.8)
    upright(B,f.from,f.to,lo,f.hi,out,f.p.under!==null?.9:1)
  }
  yield
  for(const q of posts)for(const [dw,dv] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const a=dw?[q.w+dw*q.r,q.v-q.r]:[q.w-q.r,q.v+dv*q.r],b=dw?[q.w+dw*q.r,q.v+q.r]:[q.w+q.r,q.v+dv*q.r],y=ground(q.w,q.v)-.5
    upright(B,a,b,[y,y],[9.35,9.35],[dw,dv],.85)
  }
  // Doors in the dark walls: the lower ones in the slot of the city steps and in the service yard, the foyer's on the court.
  const g0=ground(0,12)
  stuck(B,'doors','v',14,-1,.5,g0,5.6,3.3)
  for(const w of [-6,.5,7])stuck(B,'doors','v',174.4,-1,w,10.4,5.2,3.2)
  for(const w of [-6,.5,7])stuck(B,'doors','v',186,-1,w,15.55,5,2.7)
  for(const w of [-5,6])stuck(B,'doors','v',271,1,w,10.35,5.6,3.1)
  for(const w of [-60,-46,-28,34,50,63])stuck(B,'doors','v',176,-1,w,Math.max(4.6,ground(w,175))-.1,4.4,3)
  for(const w of [-50,-38,-26,28,40,52])stuck(B,'vent','v',259.5,1,w,17.1,3,1)
  for(const v of [70,86,102,118,134])for(const [w,o] of [[-27.6,-1],[27.6,1]])stuck(B,'grille','w',w,o,v,ground(w,v)+1.6,2.6,2.2)
  for(const v of [186,206,236,256])for(const [w,o] of [[-61.5,-1],[62,1]])stuck(B,'vent','w',w,o,v,14.6,3,1)
  for(const v of [318,350,384])for(const [w,o] of [[-27.6,-1],[28.2,1]])stuck(B,'grille','w',w,o,v,ground(w,v)+.7,1.7,1.4)
  // Paint, where people get to with a can.
  const art=[['art0','w',-27.6,-1,78,1.1,8.4,2.9],['art2','w',-27.6,-1,126,1,4.4,2.6],['art1','w',27.6,1,94,1,4.4,2.6],['art0','w',27.6,1,142,1,8,2.8],
    ['art1','v',24,1,-8,1,4.2,2.5],['art0','v',54,-1,3,1,8,2.8],['art2','v',24,1,12,.9,4,2.4],['art1','w',-27.6,-1,364,.5,3.8,2.3],['art0','w',28.2,1,367,.4,6.8,2.4],['art2','w',28.2,1,333,.4,3.2,1.9]]
  for(const [name,wall,at,out,mid,up,wide,high] of art)stuck(B,name,wall,at,out,mid,(wall==='w'?ground(at+out,mid):ground(mid,at+out))+up,wide,high,.95)
  stuck(B,'art1','v',193.5,-1,0,19.2,4.6,2.7,.95);stuck(B,'art2','v',217.5,1,6,19.2,4,2.4,.95)
  // The helicopters' circle and its H, worn white.
  const y=5.42,white=[.44,.42,.34]
  for(let k=0;k<40;k++)if(noise(k,3)>.12){
    const a=k*Math.PI/20,b=a+Math.PI/20,P=(r,t)=>[pad.w+Math.cos(t)*r,y,pad.v+Math.sin(t)*r]
    plain(B,[P(pad.r-.5,a),P(pad.r,a),P(pad.r,b),P(pad.r-.5,b)],white)
  }
  for(const [a,b,c,d] of [[-2.6,-1.8,-3.4,3.4],[1.8,2.6,-3.4,3.4],[-1.8,1.8,-.45,.45]])plain(B,[[pad.w+a,y,pad.v+c],[pad.w+b,y,pad.v+c],[pad.w+b,y,pad.v+d],[pad.w+a,y,pad.v+d]],white)
  yield
  // Weeds in the joints: tufts of a few blades, by the parapets, at the feet of the walls and thick in the planters.
  const tuft=(w,v,h,size,n)=>{for(let k=0;k<3;k++){
    const t=noise(n,k)*6.283,r=size*(.2+.35*noise(k,n+7)),dw=Math.cos(t)*r,dv=Math.sin(t)*r,tip=[w+dw*1.7,h+size*(.7+.5*noise(n+k,5)),v+dv*1.7],q=.035+.03*size
    const rgb=green[Math.floor(noise(n,k+9)*3)],A=[w-dv/r*q,h-.02,v+dw/r*q],C=[w+dv/r*q,h-.02,v-dw/r*q]
    plain(B,[A,C,tip],rgb);plain(B,[C,A,tip],rgb)
  }}
  let n=0
  for(let k=0;k<640;k++){
    const v=noise(k,1)*400,side=Math.floor(noise(k,2)*4),w=[-26.7,26.7,-4+noise(k,4)*8,-26+noise(k,4)*52][side]+(side<2?(noise(k,6)-.5)*.5:0),p=partAt(w,v)
    if(!p||p.look!=='floor'||p.steps||p.h0>21||p.h0!==p.h1)continue
    tuft(w,v,p.h0,.16+.3*noise(k,8),n++)
  }
  for(const v of planters)for(let k=0;k<20;k++)tuft((noise(k,v)-.5)*5,v+(noise(v,k)-.5)*5,10.85,.4+.55*noise(k,v+3),n++)
  return B.geometry()
}
// The building, by the tile that holds its middle (landmark.js), and its walls, which stand in the way.
export function* linnahall(t){
  const known=!!t.grid,lift=liftOf(known),bare=(w,v)=>groundAt(w,v,known)
  const work=model(bare);let step=work.next();while(!step.done){yield;step=work.next()}
  const mesh=new T.Mesh(step.value,looks()),g=group(t.g,origin[0],lift,origin[1],angle)
  mesh.name='Linnahall';mesh.userData.tileGeometry=true;mesh.userData.softTones=GREEN;mesh.castShadow=mesh.receiveShadow=true
  g.name='Linnahall';g.add(mesh)
  yield
  const list=walls(known);t.solids.push(...list);(t.lids??=[]).push(...list.filter(b=>b.base!=null))
  for(const q of posts){const [x,z]=world(q.w,q.v);t.solids.push({x,z,w:q.r*2,d:q.r*2,h:9.3+lift,a:angle,c:Math.cos(angle),s:Math.sin(angle)})}
  t.lamps??=[]
  for(const [w,v] of lamps){
    const [x,z]=world(w,v),p=partAt(w,v),y=p.h0+lift,stands=group(t.g,x,y,z,angle)
    parkLamp(stands)
    keep(stand(t,thing('lamp',x,y,z),[stands],post(x,z,.09,y+4)),t.lamps,[x,y+3.7,z,0,.2])
  }
}
