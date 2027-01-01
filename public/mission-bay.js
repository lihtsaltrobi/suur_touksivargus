// B2394: what whoever holds the lamp of a lighthouse sees (the kind `beam` of mission-isle.js): the bay by moonlight, small, high over the clouds, looked at from above.
// It is made once for each time the lamp is taken: everything that stands is one mesh with its light painted in, and what moves on the water are drawn
// textures that slide (sliding(), so no shader of its own). Its measure: S of ours is a metre of the bay; x east, -z out to sea.
import {T,group,box,cyl,orb,spire,sign,dispose} from './art.js'
import {treeParts} from './tree-model.js'
import {coastAt,shoalsOf,L} from './mission-isle.js'
export const S=.05
export const paint=o=>new T.MeshBasicMaterial({vertexColors:true,fog:false,...o}),over=o=>paint({transparent:true,depthWrite:false,...o}),shine=o=>over({blending:T.AdditiveBlending,side:T.DoubleSide,...o})
const rnd=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)},mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const rgb=hex=>{const c=new T.Color(hex);return [c.r,c.g,c.b]},blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))

// ---- Meshes of plain lists: corners, colours and, for a texture, its places.
export const list=()=>({at:[],tone:[],uv:[]})
export const meshOf=(q,material)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.at,3));g.setAttribute('color',new T.Float32BufferAttribute(q.tone,3));if(q.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));const m=new T.Mesh(g,material);m.frustumCulled=false;return m}
// A sheet of cells: at(i,j) gives a corner's [x,y,z], tone(i,j) its colour, uv(x,z,i,j) its place in the texture.
export function sheet(nx,nz,at,tone,uv=null,q=list()){
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)for(const [a,b] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){const p=at(i+a,j+b);q.at.push(...p);q.tone.push(...tone(i+a,j+b,p));if(uv)q.uv.push(...uv(p[0],p[2],i+a,j+b))}
  return q
}
// The moon stands low over the sea: what looks up or out to sea is light, what looks at us is dark and blue.
const moon=[.22,.72,-.66],night=(c,n,k=1)=>{const l=(.3+.75*Math.max(0,n[0]*moon[0]+n[1]*moon[1]+n[2]*moon[2]))*k;return [c[0]*l*.72,c[1]*l*.86,c[2]*l*1.12+.006]}
function facet(q,a,b,c,tone,own=false){
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1
  const t=own?tone:night(tone,n.map(k=>k/l));q.at.push(...a,...b,...c);q.tone.push(...t,...t,...t)
}
// Loose boxes, balls, posts and cones of `g` into the list with the night on them; `lit` are colours that shine by themselves.
const LIT=new Set([0xffdf8a,0xffc964])
function gather(g,q){
  g.updateMatrixWorld(true);const v=new T.Vector3()
  g.traverse(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,hex=o.material.color.getHex(),c=rgb(hex),get=i=>{v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);return [v.x,v.y,v.z]}
    for(let i=0;i<n;i+=3)facet(q,get(i),get(i+1),get(i+2),c,LIT.has(hex))
  })
  return q
}

// ---- The textures: white on nothing, the colour comes from the corners. Drawn once for the page.
const drawn=new Map()
function texture(name,w,h,draw,repeat=true){
  let t=drawn.get(name)
  if(!t){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=x.strokeStyle='#fff';x.lineCap='round';draw(x,w,h);t=new T.CanvasTexture(c);if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;drawn.set(name,t)}
  return t
}
// The same picture, sliding on its own.
const slid=new WeakSet(),sliding=t=>{const q=t.clone();q.needsUpdate=true;slid.add(q);return q}
// A pen that goes on over the edge, so that the picture repeats without a seam.
const wrapped=(x,w,h,draw)=>{for(const a of [-w,0,w])for(const b of [-h,0,h]){x.save();x.translate(a,b);draw();x.restore()}}
const wavelets=()=>texture('bay:waves',256,256,(x,w,h)=>{ // crests: long low arcs, thin at their ends
  for(let i=0;i<30;i++){const u=rnd(i)*w,v=(i+.5)/30*h,l=14+rnd(i+50)*34,b=3+rnd(i+90)*5;wrapped(x,w,h,()=>{x.globalAlpha=.35+.5*rnd(i+20);x.beginPath();x.moveTo(u-l,v);x.quadraticCurveTo(u,v-b,u+l,v);x.quadraticCurveTo(u,v-b+3.4,u-l,v);x.fill()})}
})
const glitter=()=>texture('bay:glitter',256,256,(x,w,h)=>{ // short flat sparks, as the moon breaks on them
  for(let i=0;i<90;i++){const u=rnd(i+200)*w,v=rnd(i+300)*h,l=3+rnd(i+400)**2*20;wrapped(x,w,h,()=>{x.globalAlpha=.4+.6*rnd(i+500);x.beginPath();x.ellipse(u,v,l,1.1+l*.09,0,0,7);x.fill()})}
})
export const surf=()=>texture('bay:surf',256,64,(x,w,h)=>{ // foam along a shore: a scalloped line, holes in it, a thin one behind
  for(let i=0;i<9;i++){const u=(i+.5)/9*w,r=15+rnd(i+600)*9,v=20+rnd(i+610)*7;wrapped(x,w,0,()=>{x.globalAlpha=.9;x.lineWidth=5+rnd(i+620)*4;x.beginPath();x.arc(u,v-r*.55,r,.35,Math.PI-.35);x.stroke();x.globalAlpha=.4;x.lineWidth=2;x.beginPath();x.arc(u+5,v+13-r*.5,r*1.1,.5,Math.PI-.6);x.stroke()})}
  x.globalCompositeOperation='destination-out';x.globalAlpha=.8;for(let i=0;i<26;i++){x.beginPath();x.arc(rnd(i+700)*w,18+rnd(i+720)*26,1+rnd(i+740)*2.6,0,7);x.fill()}
})
export const breakers=k=>texture('bay:break'+k,256,256,(x,w)=>{ // what breaks over a shoal: torn arcs all round, more of them towards the sea
  const c=w/2
  for(let i=0;i<46;i++){const a=rnd(i+k*100)*Math.PI*2,r=c*(.34+.56*rnd(i+k*100+50)),l=.12+rnd(i+k*100+70)*.42*(r<c*.6?1.3:.8);x.globalAlpha=(.35+.65*rnd(i+k*100+30))*(r>c*.82?.55:1);x.lineWidth=2+rnd(i+k*100+10)*9*(1-Math.abs(r/c-.62));x.beginPath();x.arc(c,c,r,a,a+l);x.stroke();if(i%3===0){x.beginPath();x.arc(c+Math.cos(a+l)*r,c+Math.sin(a+l)*r,2+rnd(i)*4,0,7);x.fill()}}
},false)
const haze=()=>texture('bay:haze',128,128,(x,w,h)=>{for(let i=0;i<26;i++){const u=rnd(i+800)*w,v=rnd(i+820)*h,r=14+rnd(i+840)*22;wrapped(x,w,h,()=>{const g=x.createRadialGradient(u,v,1,u,v,r);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.fillStyle=g;x.fillRect(u-r,v-r,2*r,2*r)})}})

// ---- What stands: the land with its trees, farms and stones, and the rocks of the shoals.
const SPRUCE=rgb(0x2f5a3e),PINE=rgb(0x557a3c),BIRCH=rgb(0x86ad52),BUSH=rgb(0x6c8646)
function plant(q,kind,base,x,z,h,turn){
  const p=treeParts(kind);if(!p){const g=new T.Group();spire(g,0x2f5a3e,x,h*.5,z,h*.5,h,h*.5);gather(g,q);return}
  const k=h/6,c=Math.cos(turn)*k,s=Math.sin(turn)*k
  for(const name in p){const {at,tone}=p[name];for(let i=0;i<at.length;i+=9){const v=n=>[x+at[i+n]*c+at[i+n+2]*s,at[i+n+1]*k,z-at[i+n]*s+at[i+n+2]*c];facet(q,v(0),v(3),v(6),name==='wood'?[tone[i],tone[i+1],tone[i+2]]:base.map(b=>b*Math.min(1.3,tone[i]*2)))}}
}
function farm(g,x,z,a,w,wall,lit){ // a low house, its roof and the windows somebody is up behind
  const o=group(g,x,.12,z,a);box(o,new T.Color(wall).multiplyScalar(1.9).getHex(),0,.16,0,w,.34,.44)
  for(const s of [-1,1]){const r=box(o,0xa8705c,0,.43,s*.13,w+.1,.045,.4);r.rotation.x=s*.72;for(let i=0;i<lit;i++)box(o,0xffdf8a,(i-(lit-1)/2)*w*.34,.18,s*.225,.1,.12,.01)}
  box(o,0x6d5148,w*.22,.58,0,.09,.2,.09)
}
function standing(d,ease){
  const q=list(),g=new T.Group(),z=(u,more=0)=>-(coastAt(d,u)+more)*S,lights=[]
  // The ground: the wet edge, the sand, the heath, and the forest's floor rising a little.
  const bands=[[9,-.05,0x3e3a30],[2,.03,0x8f8262],[-9,.09,0xa3946d],[-20,.13,0x6a7a48],[-60,.16,0x3e6044],[-620,.3,0x2e4b39]].map(([v,y,c])=>[v,y,rgb(c)]),U=i=>(-1800+i*40)
  for(let j=0;j<bands.length-1;j++)for(let i=0;i<90;i++){const at=(a,b)=>{const [v,y]=bands[j+b],u=U(i+a);return [u*S,y,z(u,v+(b||j?Math.sin((i+a)*1.7+j+b)*2.4:0))]},a=at(0,0),b=at(0,1),c=at(1,0),e=at(1,1),t=blend(bands[j][2],bands[j+1][2],.4+.2*rnd(i*7+j));facet(q,a,b,c,t);facet(q,b,e,c,t)}
  const homes=[[-470,64,.3,1.15,0x8f8a78,2],[-418,82,-.5,.8,0x7a3b32,1],[-150,74,.1,1.2,0xa79f8c,2],[-96,98,.7,.75,0x6f6a5c,1],[205,70,-.25,1.1,0x7a3b32,2],[262,92,.4,.9,0xa79f8c,1],[470,66,.15,1.2,0x8f8a78,2]]
  for(const [u,v,a,w,c,n] of homes){farm(g,u*S,z(u,-v),a,w,c,n);lights.push([u*S,z(u,-v)])}
  for(let i=0;i<300;i++){
    const u=-1100+(i*97.3)%2200,v=32+190*rnd(i+5)**1.35+(i%4)*7;if(homes.some(h=>Math.abs(u-h[0])<30&&Math.abs(v-h[1])<(v<h[1]?60:20)))continue
    const k=rnd(i+40),kind=k<.5?'spruce':k<.8?'pine':'birch',big=v<50?.72:1;plant(q,kind,kind==='spruce'?SPRUCE:kind==='pine'?PINE:BIRCH,u*S,z(u,-v),(1.25+.75*rnd(i+60))*big,i)
  }
  for(let i=0;i<70;i++){const u=-900+(i*131.7)%1800;plant(q,'bush',BUSH,u*S,z(u,-(17+14*rnd(i+90))),.9+.7*rnd(i+95),i)}
  for(let i=0;i<90;i++){const u=-900+(i*67.9)%1800,s=.1+.28*rnd(i+110)**2;orb(g,i%3?0x8d8f8c:0x6f7372,u*S,.05,z(u,6*rnd(i+120)-3+(i%5?0:12)),s,s*.8,s)} // an island of stones
  for(const u of [-150,205]){const o=group(g,u*S,0,z(u,12),.1);box(o,0x7a6a52,0,.13,-.1,.16,.04,1.9);for(const k of [-.8,-.2,.4])cyl(o,0x4a4034,.06,.04,k,.04,.24,.04)} // a jetty below a farm
  for(const [u,v,r] of shoalsOf(d,ease))for(let i=0;i<13;i++){const a=i*2.4+u,k=r*.66*Math.sqrt((i+.4)/13),s=(.34+.62*rnd(i+u))*(i%4?1:1.3),o=orb(g,i%3?0x7b8183:0x5f6668,(u+Math.sin(a)*k)*S,.02+s*.1,-(v+Math.cos(a)*k)*S,s*1.15,s*.72,s);o.rotation.set(rnd(i)*.5,i,rnd(i+3)*.4)}
  gather(g,q);dispose(g);return {q,lights}
}

// ---- The water.
const DEEP=rgb(0x0e2d4a),MID=rgb(0x164a63),SHALLOW=rgb(0x2b7478),FAR=rgb(0x3d5b80),GREY=rgb(0x1b3440),FARGREY=rgb(0x34424e)
function water(d,wild){
  const rows=[14];while(rows.at(-1)>-62)rows.push(rows.at(-1)-(1.1+Math.max(0,-rows.at(-1))*.035)) // small faces near by, large far off
  const nx=84,w=z=>150+Math.max(0,-z)*2,jit=(i,j)=>[(rnd(i*31+j*17)-.5)*.5,(rnd(i*13+j*41)-.5)*.6]
  const at=(i,j)=>{const z=rows[j],[a,b]=j&&j<rows.length-1?jit(i,j):[0,0],c=w(z)/nx;return [(i-nx/2+a)*c,0,z+b]}
  const tone=([x,,z],n)=>{const u=x/S,v=-z/S,off=v-coastAt(d,u),far=step(620,1240,v);let c=blend(SHALLOW,MID,step(0,95,off));c=blend(c,DEEP,step(70,420,off));for(const [a,b,r] of d.shoals)c=blend(c,SHALLOW,.75*(1-step(r*.5,r*1.5,Math.hypot(u-a,v-b))));if(wild>1)c=blend(c,GREY,.5);c=blend(c,wild>1?FARGREY:FAR,far);return c.map(k=>k*(1+(rnd(n)-.5)*.13*(1-far)))}
  const q=list();let n=0
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<nx;i++){const a=at(i,j),b=at(i+1,j),c=at(i,j+1),e=at(i+1,j+1);for(const t of (i+j)%2?[[a,b,c],[c,b,e]]:[[a,b,e],[a,e,c]]){const m=[0,1,2].map(k=>(t[0][k]+t[1][k]+t[2][k])/3);facet(q,...t,tone(m,++n),true)}}
  return meshOf(q,paint())
}
// Crests that slide over it, faint far off. size: metres of ours a picture is wide.
function crests(size,strength,wild){
  const map=sliding(wavelets()),c=wild>1?[.75,.82,.86]:[.55,.78,.9]
  const m=meshOf(sheet(12,14,(i,j)=>[(i-6)*13,.03,12-j*4.6],(i,j)=>c.map(k=>k*strength*(1-step(-6,-44,12-j*4.6))),(x,z)=>[x/size,-z/size*1.25]),shine({map}));return m
}

// ---- The whole of it. look(): what is seen now, {ship:{u,v,h}|null, aim:{u,v}, src, fire, keeper, way:[[u,v,bad],…], at: the camera's side, time, dt}.
export function bayOf(d,s,parent,halo){
  const wild=d.wind||1,g=group(parent,d.lamp.x,420,d.lamp.z),put=(o,u,v,y=0)=>o.position.set(u*S,y,-v*S),flat=o=>{o.rotation.x=-Math.PI/2;return o}
  const {q:land,lights}=standing(d,s.ease),add=m=>{g.add(m);return m},small=(c,scale,x,y,z,opacity=1)=>{const h=halo(c);h.position.set(x,y,z);h.scale.setScalar(scale);h.material.opacity=opacity;return add(h)}
  add(water(d,wild));add(meshOf(land,paint()))
  const pool=(c,w,h,opacity)=>{const m=flat(new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:c,map:halo().material.map,transparent:true,opacity,depthWrite:false,fog:false,blending:T.AdditiveBlending})));m.scale.set(w,h,1);return add(m)}
  // The warm light before the farms: one mesh.
  const glows=list();for(const [x,z] of lights)sheet(10,10,(i,j)=>[x+(i-5)*.26,.2,z+.25+(j-5)*.26],(i,j)=>{const k=.34*Math.max(0,1-Math.hypot(i-5,j-5)/5)**1.6;return [k,k*.66,k*.3]},null,glows)
  add(meshOf(glows,shine()))
  // The sky at the edge: a dark slope with a light foot, stars, and the moon, who comes along with the eye as the real one does.
  const sky=group(g),foot=rgb(wild>1?0x34424e:0x3d5b80),high=rgb(wild>1?0x141c24:0x101b36)
  sky.add(meshOf(sheet(8,8,(i,j)=>[(i-4)*34,j*5-.4,-61.8],(i,j)=>blend(foot,high,step(0,4.5,j))),paint()))
  const stars=list();for(let i=0;i<(wild>1?0:90);i++){const x=(rnd(i+900)-.5)*190,y=7+rnd(i+930)*30,r=.06+.1*rnd(i+960)**3,b=.35+.65*rnd(i+990);facet(stars,[x-r,y,-61.4],[x+r,y,-61.4],[x,y+r*1.7,-61.4],[b,b,b],true);facet(stars,[x+r,y,-61.4],[x-r,y,-61.4],[x,y-r*1.7,-61.4],[b,b,b],true)}
  if(stars.at.length)sky.add(meshOf(stars,paint()))
  const side=9,up=4.6,disc=new T.Mesh(new T.CircleGeometry(1.5,28),new T.MeshBasicMaterial({color:wild>1?0x8f9aa2:0xfff4d8,fog:false}));disc.position.set(side,up,-61);if(wild<=1)sky.add(disc)
  const gleam=halo(wild>1?0x6f7f8c:0xbfd2f0);gleam.position.set(side,up,-60.6);gleam.scale.setScalar(wild>1?26:20);gleam.material.opacity=wild>1?.35:.5;sky.add(gleam)
  // Its path: sparks between two drifts, widest near by; narrow and close together under the moon.
  const lane=(size,k)=>{const map=sliding(glitter()),c=wild>1?[.3,.34,.38]:[1,.93,.72],W=j=>mix(3.6,6.5,j/14);const m=meshOf(sheet(8,14,(i,j)=>[side*mix(.35,1,(j/14)**1.1)+(i-4)/4*W(j),.05,-3-j*4.1],(i,j)=>{const a=(1-Math.abs(i-4)/4)**1.5*k*step(0,3,j)*mix(.75,1.15,j/14);return c.map(v=>v*a)},(x,z)=>[x/size,-z/size*1.7]),shine({map}));sky.add(m);return m}
  const lanes=[lane(7,.85),lane(4.6,.7)],waves=[add(crests(11,wild>1?.5:.24,wild)),add(crests(6.5,wild>1?.38:.16,wild))]
  // Foam: along the whole shore, and twice over the shoals, one fading as the other comes.
  const strand=(off,wide,k)=>{const map=sliding(surf());return add(meshOf(sheet(90,1,(i,j)=>{const u=-1800+i*40;return [u*S,.045,-(coastAt(d,u)+off+j*wide)*S]},()=>[k*.8,k*.92,k],(x,z,i,j)=>[i*.23,j]),shine({map})))}
  const foam=[strand(-1,13,.75),strand(9,16,.34)]
  const rocks=shoalsOf(d,s.ease),torn=(k,wide)=>add(meshOf(rocks.reduce((q,[u,v,r],n)=>sheet(1,1,(i,j)=>[(u+(i-.5)*2*r*wide)*S,.06,-(v+(j-.5)*2*r*wide)*S],()=>[.8,.92,1],(x,z,i,j)=>n%2?[1-i,j]:[i,j],q),list()),shine({map:breakers(k)})))
  const broken=[torn(1,1),torn(2,1.12)]
  const rings=rocks.map(([u,v,r])=>{const m=flat(new T.Mesh(new T.RingGeometry(r*S-.045,r*S+.045,56),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,fog:false})));put(m,u,v,.1);m.visible=false;return add(m)})
  // The ship: one mesh with its windows lit, its lamps, their light on the water, and the wake.
  const ship=group(g),hull=new T.Group();vessel(hull);ship.add(meshOf(gather(hull,list()),paint()));dispose(hull);ship.scale.setScalar(.36)
  for(const [c,x,y,z,k] of [[0xfff2cf,0,5.4,-3.4,4.6],[0xff5a4d,-2.1,1.9,-1.4,2.3],[0x58e08a,2.1,1.9,-1.4,2.3],[0xffc964,0,2.2,2.4,5.2]]){const h=halo(c);h.position.set(x,y,z);h.scale.setScalar(k);ship.add(h)} // red to port, green to starboard
  const wakeMap=sliding(surf()),wake=meshOf([-1,1].reduce((q,s)=>sheet(1,10,(i,j)=>[s*(1.1+j*.62+i*(.7+j*.16)),.12,3+j*3],(i,j)=>{const k=.85*(1-j/10)**1.4;return [k*.8,k*.93,k]},(x,z,i,j)=>[j*.35,s>0?i:1-i],q),list()),shine({map:wakeMap}));ship.add(wake)
  const gold=pool(0xffc27a,2.6,3.4,.34)
  // Open water: two lit buoys and their light in it.
  const mid=coastAt({coast:d.way},d.gate),buoys=new T.Group();for(const v of [mid-75,mid+75]){const o=group(buoys,d.gate*S,0,-v*S);cyl(o,0x2f9a5c,0,.12,0,.34,.24,.34);spire(o,0x2f9a5c,0,.5,0,.26,.6,.26);small(0x58e08a,1.9,d.gate*S,.95,-v*S,.9);put(pool(0x3fd07c,1.6,2.6,.3),d.gate,v,.07)}
  add(meshOf(gather(buoys,list()),paint()));dispose(buoys);sign(g,'LAHTINE VESI',d.gate*S,1.9,-mid*S,3.4,.62,'#123322','#9ff0bd',true)
  // The course, one mesh: nine dashes laid anew each time.
  const N=9,course=meshOf({at:new Array(N*18).fill(0),tone:new Array(N*18).fill(0),uv:[]},over({opacity:.95,side:T.DoubleSide}))
  add(course)
  // The light: its pool, the sparks it finds on the water, a thin edge to aim by, and the beam itself, soft at its sides with the haze going through it.
  const spot=pool(0xffe7a8,L.spot*3.1*S,L.spot*3.1*S,.8),found=sliding(glitter()),R=L.spot*1.25*S,sparks=add(meshOf(sheet(10,10,(i,j)=>[(i-5)/5*R,.07,(j-5)/5*R],(i,j)=>{const k=1.1*Math.max(0,1-Math.hypot(i-5,j-5)/5)**.7;return [k,k*.9,k*.6]},(x,z)=>[x/5,-z/5*1.5]),shine({map:found})))
  const edge=add(flat(new T.Mesh(new T.RingGeometry(L.spot*S-.05,L.spot*S+.03,48),new T.MeshBasicMaterial({color:0xfff2cf,transparent:true,opacity:.5,depthWrite:false,fog:false}))))
  const drift=sliding(haze()),shaft=(wide,k,map)=>{const m=meshOf(sheet(10,8,(i,j)=>[(i-5)/5*mix(.05,wide,j/8),0,-j/8],(i,j)=>{const a=Math.cos((i-5)/5*Math.PI/2)**2*k*mix(.8,.5,j/8)*(1-step(6.4,8,j)*.75);return [a,a*.82,a*.42]},map?(x,z,i,j)=>[(i-5)*.11*mix(.4,1,j/8),j*.28]:null),shine(map?{map}:{}));m.frustumCulled=false;return add(m)}
  const ray=[shaft(1,.34,null),shaft(1.25,.42,drift)]
  // The false light and the keeper with her torch.
  const fire=group(g),flame=meshOf((()=>{const q=list();for(const [c,w,h] of [[[1,.42,.1],.34,.62],[[1,.8,.36],.2,.42]])for(let i=0;i<5;i++){const a=i*1.257,b=a+1.257;facet(q,[Math.sin(a)*w/2,0,Math.cos(a)*w/2],[Math.sin(b)*w/2,0,Math.cos(b)*w/2],[0,h,0],c,true)}return q})(),paint({side:T.DoubleSide}));fire.add(flame)
  const blaze=halo(0xff8a3a);blaze.position.y=.4;fire.add(blaze);const warm=pool(0xff8a3a,4.4,3,.5),name=sign(g,'VALE TULI',0,0,0,2.3,.5,'#3a1608','#ffb27a',true)
  const torch=halo(0xffefc8);torch.scale.setScalar(1.2);add(torch);const before=pool(0xffefc8,1.7,1.7,.55),who=sign(g,'ÕIE',0,0,0,1.1,.46,'#122c43','#ffd34d',true)
  const eye=new T.Vector3(),from=new T.Vector3(),dir=new T.Vector3(),side3=new T.Vector3(),up3=new T.Vector3(),back=new T.Vector3(),basis=new T.Matrix4()
  return {g,
    // where the camera stands, from this place on; and how the picture is cut
    eye:(x,narrow)=>{eye.set(x,18.5,14.5);return {x:eye.x,y:eye.y,z:eye.z,pitch:-.6,fov:narrow?76:55}},
    look({ship:o,aim,src,fire:f,keeper,way,at:cx,time,dt,lit=1}){
      const wind=wild>1?2.2:1
      waves[0].material.map.offset.set(time*.006*wind,time*.011*wind);waves[1].material.map.offset.set(-time*.012*wind,time*.017*wind)
      lanes[0].material.map.offset.set(time*.011,time*.008);lanes[1].material.map.offset.set(-time*.016,time*.006);lanes[0].material.opacity=.82+.18*Math.sin(time*1.7);lanes[1].material.opacity=.82-.18*Math.sin(time*1.7)
      foam[0].material.map.offset.set(time*.004,.05*Math.sin(time*.8));foam[0].material.opacity=.75+.25*Math.sin(time*.8);foam[1].material.map.offset.set(-time*.006,(time*.07)%1*.5-.25);foam[1].material.opacity=Math.sin((time*.07)%1*Math.PI)
      const beat=.5+.5*Math.sin(time*1.05);broken[0].material.opacity=.3+.7*beat;broken[1].material.opacity=(.25+.6*(1-beat))*(wild>1?1.3:1)
      sky.position.x=cx;gleam.scale.setScalar((wild>1?26:20)+.5*Math.sin(time*.6))
      rings.forEach((m,i)=>{const [u,v,r]=rocks[i],l=o?Math.hypot(o.u-u,o.v-v)-r:999,k=1-step(30,130,l);m.visible=k>.02;if(m.visible){m.material.opacity=k*.75;m.material.color.setHex(l<45?0xff6a4d:0xffffff)}})
      ship.visible=gold.visible=!!o
      if(o){put(ship,o.u,o.v,.02+.03*Math.sin(time*1.4));ship.rotation.set(.02*Math.sin(time*.9)*wind,-o.h,.05*Math.sin(time*1.1)*wind);wakeMap.offset.x=time*.35;put(gold,o.u,o.v-6,.065)}
      const p=course.geometry.attributes.position,c=course.geometry.attributes.color;let n=0
      for(let i=0;i<N;i++){const q=way[i],z=way[i+1]||(q&&way[i-1]?[2*q[0]-way[i-1][0],2*q[1]-way[i-1][1]]:null);if(!q||!z){for(let k=0;k<6;k++,n++)p.setXYZ(n,0,-1,0);continue}
        const x=q[0]*S,y=-q[1]*S;let a=z[0]*S-x,b=-z[1]*S-y;const l=Math.hypot(a,b)||1;a/=l;b/=l;const e=.19,w=.055+.012*(N-i)/N,t=(q[2]?[1,.35,.28]:[.62,.94,.74]).map(k=>k*(1-i*.05))
        for(const [s,r] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]){p.setXYZ(n,x+a*e*s-b*w*r,.14,y+b*e*s+a*w*r);c.setXYZ(n,...t);n++}}
      p.needsUpdate=c.needsUpdate=true
      const tint=src===1?0xe9ffc4:0xffdf9a;put(spot,aim.u,aim.v,.055);put(edge,aim.u,aim.v,.11);put(sparks,aim.u,aim.v);spot.material.color.setHex(tint);edge.material.color.setHex(tint);edge.material.opacity=src===1?.8:.5
      found.offset.set(aim.u*S/5+time*.02,aim.v*S/5*1.5+time*.012)
      from.set(cx*.92+1.6,13.5,13.5);dir.set(aim.u*S,.05,-aim.v*S).sub(from);const l=dir.length();dir.multiplyScalar(1/l);back.copy(dir).negate();eye.set(cx,18.5,14.5).sub(from);side3.crossVectors(dir,eye).normalize();up3.crossVectors(side3,dir)
      for(const m of ray){basis.makeBasis(side3,up3,back);m.quaternion.setFromRotationMatrix(basis);m.position.copy(from);m.scale.set(L.spot*S*.95,1,l)}
      drift.offset.set(time*.012,-time*.05);ray[1].material.opacity=.75+.1*Math.sin(time*.9)
      fire.visible=name.visible=warm.visible=!!f;if(f){const k=1+.16*Math.sin(time*11)+.1*Math.sin(time*17.3);put(fire,f[0],f[1]-9,.1);flame.scale.set(1+.1*Math.sin(time*13),k,1);flame.rotation.y=time*1.3;blaze.scale.setScalar(2.9+.5*k);put(warm,f[0],f[1]-7,.19);warm.material.opacity=.4+.12*k;put(name,f[0],f[1]-9,1.5)}
      torch.visible=who.visible=before.visible=!!keeper;if(keeper){const [u,v]=keeper;put(torch,u,v-9,.34);put(before,u,v-7,.19);put(who,u,v-20,.9)}
    },
    // The pictures stay for the next time; only their sliding copies and the meshes go.
    clear(){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(slid.has(o.material.map))o.material.map.dispose();o.material.dispose()}});dispose(g)}
  }
}
// A small cargo ship, its bow to -z: a hull with a light waterline, the deck, the house aft with its windows, a mast and two hatches.
function vessel(g){
  for(let i=0;i<9;i++){const t=i/8,z=(t-.5)*13,w=4.2*(t<.3?.22+t*2.6:1)*(t>.94?.86:1),h=1.5+(t<.25?(.25-t)*3:0);box(g,0x35424b,0,h*.5,z,w,h,1.52);box(g,0xb0483a,0,.12,z,w*1.01,.3,1.54);box(g,0xd7dde0,0,h+.05,z,w*1.02,.14,1.54)}
  box(g,0xf4f1e8,0,2.6,4,3.3,2.2,2.6);box(g,0xf4f1e8,0,4.2,4.1,2.7,1.1,1.9);box(g,0x35424b,0,4.85,4.1,3,.16,2.2);cyl(g,0xb23a2f,0,5.5,4.8,.9,1.5,.9)
  for(const s of [-1,1])for(const z of [3.2,4,4.8])box(g,0xffdf8a,s*1.66,2.8,z,.05,.5,.44);for(const x of [-.9,0,.9]){box(g,0xffdf8a,x,4.25,3.13,.62,.5,.05);box(g,0xffc964,x,2.8,5.32,.5,.5,.05)}
  for(const z of [-2.6,.4])box(g,0x8f8262,0,1.85,z,2.6,.55,2.2);cyl(g,0x6b5b48,0,3.6,-4.2,.18,4,.18)
}
