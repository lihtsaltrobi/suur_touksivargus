// B2074: what a luxury home looks like, drawn from the same boxes one walks on and bumps into (luxury-rules.js), so the house from the
// street is the house from inside. Three meshes and the glass: the house from afar with dark panes that glow at night; from near the
// house with its boards, battens, frames and rooms; the glass one sees through, and the pool's water. The furniture is a group of its own
// (a home's owner has theirs in it, plugins/home; who looks in from the street sees what the home is sold with). All of it is made in
// small steps while one comes near (luxury.js), and nothing in it is moved or made in a frame but the water's waves.
import {T,group,box,cyl,orb,baking,batching} from './art.js'
import {shine} from './car-shine.js'
import {late} from './build-steps.js'
import {lit,lampsOf} from './luxury-light.js'
import {catalog,angle,lift} from './plugins/home/layout.js'
import {furniture} from './plugins/home/piece.js'
import {neonSign} from './plugins/home/neon-sign.js'
import {grounds} from './luxury-plot.js'
import {own,dim,LED,PANEL,PANE,AQUA,TAIL,FIRE,BEACON,skins} from './luxury-details.js'

const paint=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
const clear=new T.MeshStandardMaterial({color:0x8fb4c2,transparent:true,opacity:.17,roughness:.06,metalness:.2,side:T.DoubleSide,depthWrite:false})
const sea=new T.MeshStandardMaterial({color:0x3fbccf,transparent:true,opacity:.66,roughness:.08,metalness:.1,depthWrite:false})
// What shines by itself after dark: the colour and how much (over 2: warm lamplight behind a pane).
// Under 0: a roof's outside, which no lamp of the rooms below it lights.
const glows=[[LED,1.25],[PANEL,1.9],[PANE,2.62],[AQUA,.7],[TAIL,1.5],[FIRE,1.6],[BEACON,1.4],...skins.map(c=>[c,-1])]
// Of each home: its plaster, ceilings (high: over a tall room, trim: battens or a frame of light there), the metal of its frames; grid: small panes.
const looks={
  tormilind:{plaster:0xf3eee4,ceiling:0xf5f0e6,high:0xcfae82,trim:'battens',frame:0x54443a,stone:0xcbc2b0,line:0xb0a692},
  pilvepiir:{plaster:0xe4d8c2,ceiling:0xe9dfcd,high:0x26324e,trim:'light',frame:0xb9924a,stone:0xcbc2b0,line:0xb0a692},
  katlamaja:{plaster:0xe8dfd0,ceiling:0xcdbfa8,high:0x4c5358,frame:0x24282a,stone:0xcbc2b0,line:0x6f6961,grid:true},
  klindimaja:{plaster:0xece5d8,ceiling:0xe8d3ae,high:0xd9b98a,trim:'battens',frame:0x8a6a42,stone:0xd6ccb8,line:0xb5aa95},
  paadimaja:{plaster:0xf1eee5,ceiling:0xefe9dc,high:0xd8b98c,frame:0xe9e6dc,stone:0xc9c4b8,line:0xaeb3b0,tiles:[0xd8e2de,0xc2d2d0]},
  mannimaja:{plaster:0xefe6d6,ceiling:0xe6cda4,high:0xd2a873,trim:'battens',frame:0x3a322b,stone:0x9c968a,line:0x8d877b,water:0x24403a,tiles:[0x2c3a36,0x35463f]},
  kiviait:{plaster:0xefe8da,ceiling:0xb98c5c,high:0x7a5636,trim:'battens',frame:0x2c2a28,stone:0xcfc6b2,line:0xaca28c,grid:true,tiles:[0x6fa3a0,0x5c908d]}
}
const tone={stonefloor:0xd9d1c1,deck:0xa87f5a,concrete:0xb4b2ab,gloss:0x262c36,garagedoor:0x37302b,sauna:0xc9995f,chimney:0x474441,timber:0x3b322c,oak:0xc5a075,oakstep:0xc5a075,
  roof:0x5b6063,highroof:0x2e3235,marble:0xece7dd,midnight:0x1d2840,walnut:0x62432f,walnutfloor:0x6a4630,goldroof:0x1a2136,brassstep:0xece7dd,door:0x7a4f30,pane:PANE,trim:0xffffff,
  brick:0x976050,screed:0x9a958c,tile:0x5f7f80,grate:0x3b4144,ironstep:0x33383b,irondoor:0x2f3a3d,corten:0xa0552f,petrol:0x2f5f63,slate:0x4c5358,iron:0x24282a,rock:0xb7ab95,crag:0xb3a78f,limewall:0xd8cfbc,limestep:0xe2dac9,sod:0x6f8f4a,
  weather:0x7089a0,whiteboard:0xefece2,log:0xb98650,moss:0x6c8a48,fieldstone:0x8f8a80,bank:0xc6bca6,oakbox:0x8a6644}
// far: from afar, dark panes and no small things; cast: only what throws the shadow.
const jag=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)}
export function* house(h,o,far,cast=false){
  const L=looks[h.id],col=m=>L[m]??tone[m],put=(c,x0,x1,y0,y1,z0,z1)=>box(o,c,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
  for(const b of h.parts){
    if(late())yield
    const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,{y0,y1}=b,long=Math.max(b.w,b.d),along=b.w>=b.d,mid=along?b.z:b.x,t=Math.min(b.w,b.d)
    // Along a wall: from u0 to u1 (metres from its first end), v0 to v1 across it from its middle, y.
    const run=(c,u0,u1,v0,v1,a,e)=>along?put(c,x0+u0,x0+u1,a,e,mid+v0,mid+v1):put(c,mid+v0,mid+v1,a,e,z0+u0,z0+u1)
    if(b.m==='boiler'||b.m==='stack'||b.quad)continue // luxury-details.js
    if(b.leaf&&!far){for(const u of [0,long])run(L.stone,Math.max(0,u-.14),Math.min(long,u+.14),-.12,.12,y0,y1);continue}
    if(b.arch){const r=long/2,n=far?8:18,X=b.along==='x'
      for(let i=0;i<n;i++){const u=(i+.5)/n*long-r,y=y0+Math.sqrt(r*r-u*u);run(col(b.m),i/n*long,(i+1)/n*long,-t/2,t/2,Math.min(y,y1-.01),y1)}
      if(!far)for(let i=0,k=Math.max(9,Math.round(r*7));i<k;i++){const a=(i+.5)/k*Math.PI,u=Math.cos(a)*(r+.03),q=box(o,dim(col(b.m),i%2?.74:.86),X?b.x+u:b.x,y0+Math.sin(a)*(r+.03),X?b.z:b.z+u,X?.24:t+.06,Math.PI*r/k+.03,X?t+.06:.24);if(X)q.rotation.z=a;else q.rotation.x=-a}
      continue}
    if(b.rail&&b.m==='iron'){run(L.frame,0,long,-.03,.03,y1-.05,y1);if(!far){for(const y of [y0+.3,y0+.6])run(L.frame,0,long,-.012,.012,y,y+.025);const n=Math.max(1,Math.round(long/1.3));for(let i=0;i<=n;i++){const u=Math.max(.02,Math.min(long-.02,long*i/n));run(L.frame,u-.02,u+.02,-.02,.02,y0,y1)}}continue}
    if(b.rail){if(cast)continue
      if(!far)run(L.frame,0,long,-.035,.035,y1-.05,y1)
      else run(0x9fb8c2,0,long,-.02,.02,y0,y1)
      continue
    }
    if(b.glass){
      if(far&&!cast)run(PANE,0,long,-.04,.04,y0+.06,y1-.06)
      if(b.win&&L.grid&&!far){const n=Math.max(2,Math.round(long/.6)),m=Math.max(2,Math.round((y1-y0)/.75));run(L.frame,0,long,-.06,.06,y0,y0+.06);for(let i=0;i<=n;i++){const u=Math.max(.02,Math.min(long-.02,long*i/n));run(L.frame,u-.018,u+.018,-.04,.04,y0,y1)}for(let i=1;i<m;i++)run(L.frame,0,long,-.035,.035,y0+(y1-y0)*i/m-.018,y0+(y1-y0)*i/m+.018);continue}
      const n=Math.max(1,Math.round(long/(y1-y0>5?2.3:1.9))),w=y1-y0>5?.05:.035
      run(L.frame,0,long,-.06,.06,y0,y0+.07);run(L.frame,0,long,-.06,.06,y1-.1,y1)
      for(let i=0;i<=n;i++){const u=Math.max(w,Math.min(long-w,long*i/n));run(L.frame,u-w,u+w,-.075,.075,y0,y1)}
      if(y1-y0>5)run(L.frame,0,long,-.05,.05,y0+3.2,y0+3.28)
      continue
    }
    put(col(b.m),x0,x1,y0,y1,z0,z1)
    if(b.m==='goldroof'){for(const [a,c,e,g] of [[x0-.02,x1+.02,z0-.02,z0+.02],[x0-.02,x1+.02,z1-.02,z1+.02],[x0-.02,x0+.02,z0,z1],[x1-.02,x1+.02,z0,z1]])put(0xc79c4a,a,c,y0+.05,y1-.03,e,g);put(LED,x0+.5,x1-.5,y0-.02,y0,z0+.42,z0+.5);put(LED,x0+.5,x1-.5,y0-.02,y0,z1-.5,z1-.42)}
    if(b.m==='roof'||b.m==='highroof'||b.m==='slate'){put(dim(col(b.m),.7),x0-.03,x1+.03,y1-.06,y1+.04,z0-.03,z1+.03);put(col(b.m),x0+.2,x1-.2,y1,y1+.05,z0+.2,z1-.2)}
    if(b.m==='crag'||b.m==='sod'||b.m==='bank'||b.m==='moss')yield* wild(b,far,put,col)
    if(far)continue
    // ---- What only shows from near.
    if(b.wall||b.solid){
      if(b.m==='timber')for(const v of [-1,1])for(let u=.1;u<long;u+=.24)run(dim(tone.timber,1.32),u,u+.09,v>0?t/2:-t/2-.035,v>0?t/2+.035:-t/2,y0,y1)
      if(b.m==='stone'&&y1-y0>1){for(let y=y0+.45,k=0;y<y1-.1;y+=.45,k++){run(L.line,0,long,-t/2-.006,t/2+.006,y-.012,y+.012);for(let u=k%2?.55:1.1;u<long;u+=1.1)run(L.line,u-.01,u+.01,-t/2-.006,t/2+.006,y-.45,y)}}
      if(b.m==='brick'&&y1-y0>1){
        for(let y=Math.ceil((y0+.05)/.32)*.32;y<y1-.05;y+=.32)run(dim(tone.brick,.74),0,long,-t/2-.004,t/2+.004,y-.014,y+.014)
        for(let i=0,n=long*(y1-y0)*.5;i<n;i++){const u=jag(i,b.x+y0)*(long-.4),y=y0+Math.floor(jag(i,b.z+3)*(y1-y0-.3)/.32)*.32+.02;run(dim(tone.brick,.8+jag(i,7)*.5),u,u+.36,-t/2-.007,t/2+.007,y,Math.min(y1,y+.27))}
      }
      if(b.m==='limewall'&&y1-y0>1)for(let y=y0+.6,k=0;y<y1+.3;y+=.6,k++){const e=Math.min(y,y1);if(y<y1-.1)run(L.line,0,long,-t/2-.005,t/2+.005,y-.01,y+.01);for(let u=k%2?.8:1.6;u<long;u+=1.6)run(L.line,u-.008,u+.008,-t/2-.005,t/2+.005,y-.6,e)}
      if(b.m==='rock')for(let y=y0,k=0;y<y1-.05;k++){const high=.35+jag(k,b.x)*.5,e=Math.min(y1,y+high);for(let u=0,n=0;u<long;n++){const w=.7+jag(n+k*9,b.z)*1.3,d=t/2+jag(n,k+b.w)*.17;run(dim(tone.rock,.82+jag(n*3,k)*.3),u,Math.min(long,u+w),-d,d,y+.01,e);u+=w}y=e;if(late())yield}
      if(b.m==='weather'||b.m==='whiteboard')for(let y=y0+.24;y<y1;y+=.24)run(dim(tone[b.m],.8),0,long,-t/2-.018,t/2+.018,y-.022,y)
      if(b.m==='log')for(let y=y0,k=0;y<y1-.04;y+=.32,k++){const e=Math.min(y1,y+.27);run(dim(tone.log,.9+jag(k,b.x)*.2),0,long,-t/2-.045,t/2+.045,y+.03,e);run(dim(tone.log,.55),0,long,-t/2-.01,t/2+.01,e,Math.min(y1,e+.05))}
      if(b.m==='fieldstone'||b.m==='bank')for(let y=y0,k=0;y<y1-.05;k++){const e=Math.min(y1-.02,y+.3+jag(k,b.z)*.35);for(let u=0,n=0;u<long;n++){const w=.4+jag(n+k*7,b.x)*.8,d=t/2+jag(n,k+3)*.07;run(dim(col(b.m),.78+jag(n*5,k)*.36),u,Math.min(long,u+w),-d,d,y+.015,e);u+=w}y=e;if(late())yield}
      if(b.m==='corten'||b.m==='petrol')for(let u=.4;u<long;u+=.4)run(dim(tone[b.m],.8),u-.02,u+.02,-t/2-.02,t/2+.02,y0,y1)
      if(b.m==='walnut'||b.m==='midnight'){
        const line=b.m==='walnut'?dim(tone.walnut,.72):0xb08a44
        for(let u=.6;u<long;u+=1.2)run(line,u-.012,u+.012,-t/2-.008,t/2+.008,y0,y1)
        if(b.m==='midnight')run(line,0,long,-t/2-.01,t/2+.01,y0+1.02,y0+1.06)
      }
      if(b.m==='sauna')for(let y=y0+.16;y<y1;y+=.16)run(dim(tone.sauna,.8),0,long,-t/2-.004,t/2+.004,y-.008,y+.008)
      if(b.m==='garagedoor'){for(let y=y0+.3;y<y1;y+=.3)run(dim(tone.garagedoor,.6),0,long,-t/2-.012,t/2+.012,y-.015,y+.015);for(let u=0;u<=long;u+=long/4)run(L.stone,Math.max(0,u-.14),Math.min(long,u+.14),-t/2-.06,t/2+.06,y0,y1)}
      if(b.m==='chimney'){
        for(let y=y0+.7;y<y1;y+=.7)run(dim(tone.chimney,.72),0,long,-t/2-.008,t/2+.008,y-.012,y+.012)
        run(0xc9a878,-.12,long+.12,-t/2-.14,t/2+.14,y0+1.62,y0+1.72)
      }
      if(b.m==='plaster'&&y0===h.floors[b.f].y)run(0xffffff,0,long,-t/2-.012,t/2+.012,y0,y0+.1)
    }
    if(b.slab){
      const lines=(step,axis,c,w=.012)=>{if(axis==='x')for(let z=z0+step;z<z1-.05;z+=step)put(c,x0,x1,y1,y1+.004,z-w,z+w);else for(let x=x0+step;x<x1-.05;x+=step)put(c,x-w,x+w,y1,y1+.004,z0,z1)}
      if(b.m==='deck')lines(.28,b.w>=b.d?'x':'z',dim(tone.deck,.66))
      if(b.m==='oak'||b.m==='walnutfloor')lines(.26,'x',dim(tone[b.m],.8),.008)
      if(b.m==='stonefloor'){lines(1.2,'x',L.line);lines(1.2,'z',L.line)}
      if(b.m==='marble'){lines(1.6,'x',0xb99a5c);lines(1.6,'z',0xb99a5c)}
      if(b.m==='screed'){lines(3,'x',L.line);lines(3,'z',L.line)}
      if(b.m==='tile'){lines(.6,'x',dim(tone.tile,1.35),.008);lines(.6,'z',dim(tone.tile,1.35),.008)}
      if(b.m==='grate'){lines(.12,b.w>=b.d?'z':'x',dim(tone.grate,.55),.02)}
      if(b.m==='concrete'){lines(2.45,'z',dim(tone.concrete,.8),.02)}
    }
  }
  // ---- Stairs: steps that float between two strings, with a rail on the open side.
  for(const s of h.stairs||[]){
    const len=s.way==='x'?s.w:s.d,wide=s.way==='x'?s.d:s.w,n=Math.round((s.to-s.y)/.18),rise=(s.to-s.y)/n,run=len/n
    for(let i=0;i<n;i++){
      const u=(i+.5)*run-len/2,x=s.x+(s.way==='x'?u*s.up:0),z=s.z+(s.way==='z'?u*s.up:0),y=s.y+rise*(i+1)
      box(o,col(s.m),x,y-.04,z,s.way==='x'?run+.04:wide,.08,s.way==='x'?wide:run+.04)
      if(!far)box(o,LED,x,y-.085,z,s.way==='x'?.03:wide-.3,.012,s.way==='x'?wide-.3:.03)
      if(!far&&i%3===1){const side=s.way==='x'?[x,z-wide/2+.04]:[x+wide/2-.04,z];box(o,L.frame,side[0],y+.47,side[1],.03,.94,.03)}
    }
    if(!far){
      const slope=Math.atan2(s.to-s.y,len),side=s.way==='x'?[s.x,s.z-wide/2+.04]:[s.x+wide/2-.04,s.z],r=box(o,L.frame,side[0],(s.y+s.to)/2+1.03,side[1],s.way==='x'?Math.hypot(len,s.to-s.y):.05,.05,s.way==='x'?.05:Math.hypot(len,s.to-s.y))
      if(s.way==='x')r.rotation.z=slope*s.up;else r.rotation.x=-slope*s.up
    }
    if(late())yield
  }
  // ---- The pool's basin: tiles, a step to sit on, a line of light.
  for(const q of h.pools){
    const x0=q.x-q.w/2,x1=q.x+q.w/2,z0=q.z-q.d/2,z1=q.z+q.d/2,b=q.y-q.deep,top=h.walk.filter(s=>s.to===undefined&&s.y>q.y&&s.y<q.y+.4).reduce((m,s)=>Math.min(m,s.y),q.y+.1)
    const [T0,T1]=L.tiles||[0xa9dbe0,0x8fcfd6]
    put(T0,x0-.2,x1+.2,b-.15,b,z0-.2,z1+.2)
    for(const [a,c,e,g] of [[x0-.2,x0,z0-.2,z1+.2],[x1,x1+.2,z0-.2,z1+.2],[x0,x1,z0-.2,z0],[x0,x1,z1,z1+.2]])put(T1,a,c,b,top-.01,e,g)
    if(far)continue
    for(const [a,c,e,g] of [[x0-.16,x1+.16,z0-.16,z0-.02],[x0-.16,x1+.16,z1+.02,z1+.16],[x0-.16,x0-.02,z0,z1],[x1+.02,x1+.16,z0,z1]])put(0xe9e4d8,a,c,top,top+.03,e,g)
    if(q.w>q.d){for(let x=x0+1.5;x<x1;x+=1.5)put(0x86c6cf,x-.02,x+.02,b,b+.006,z0,z1);put(AQUA,x0,x1,q.y-.5,q.y-.44,z0,z0+.02);put(AQUA,x0,x1,q.y-.5,q.y-.44,z1-.02,z1)}
    else{for(let z=z0+1.5;z<z1;z+=1.5)put(0x86c6cf,x0,x1,b,b+.006,z-.02,z+.02);put(AQUA,x0,x0+.02,q.y-.5,q.y-.44,z0,z1);put(AQUA,x1-.02,x1,q.y-.5,q.y-.44,z0,z1)}
  }
  if(late())yield
  if(!far)yield* rooms(h,o,put,L)
  yield* own[h.id](h,o,far,put,L)
}
// Rock with its seams and grass on its head; a roof that is a meadow.
function* wild(b,far,put,col){
  const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,{y0,y1}=b,G=[0x6f8f4a,0x7d9a50,0x64843f]
  put(G[0],x0-.12,x1+.12,y1-.02,y1+.14,z0-.12,z1+.12)
  if(b.m==='sod')put(0xd6ccb8,x0-.06,x1+.06,y0-.02,y1-.1,z0-.06,z1+.06)
  if(far)return
  if(b.m==='moss')put(G[1],x0,x1,y1,y1+.02,z0,z1)
  if(b.m==='crag')for(let y=Math.max(y0,-.2),k=0;y<y1-.1;k++){ // beds of stone, some standing out
    const e=Math.min(y1-.02,y+.45+jag(k,b.x)*.75),q=jag(k*5,b.z)*.24;put(dim(col('crag'),.8+jag(k,3)*.34),x0-q,x1+q,y+.04,e,z0-q,z1+q);y=e
    if(late())yield
  }
  for(let i=0,n=b.m==='moss'?0:Math.min(240,b.w*b.d*.7);i<n;i++){const x=x0+jag(i,1.3+b.x)*b.w,z=z0+jag(i,4.7+b.z)*b.d,s=.18+jag(i,9)*.34;put(i%17===0?0xd9c65c:i%23===0?0x9a7fb0:G[i%3],x-.05,x+.05,y1+.1,y1+.1+s,z-.05,z+.05);if(i%40===39&&late())yield}
}
// The ceilings with their lamps, the sauna's benches, the garage's marks.
function* rooms(h,o,put,L){
  for(const f of h.floors)for(const q of f.zones){
    if(q.high>20)continue
    const y=f.y+q.high,x0=q.x-q.w/2,x1=q.x+q.w/2,z0=q.z-q.d/2,z1=q.z+q.d/2,wood=q.kind==='saun'
    if(q.ceil!==false)for(const [a,b,c,d] of q.ceil||[[x0,z0,x1,z1]])put(wood?tone.sauna:q.high>5?L.high:L.ceiling,a,c,y-.012,y+.0,b,d)
    if(q.high>5&&L.trim==='battens')for(let x=x0+.2;x<x1;x+=.4)put(dim(L.high,.8),x-.06,x+.06,y-.09,y-.012,z0,z1)
    if(q.high>5&&L.trim==='light')for(const [a,c,e,g] of [[x0+.7,x1-.7,z0+.7,z0+.78],[x0+.7,x1-.7,z1-.78,z1-.7],[x0+.7,x0+.78,z0+.7,z1-.7],[x1-.78,x1-.7,z0+.7,z1-.7]])put(LED,a,c,y-.05,y-.012,e,g)
    if(wood){
      put(tone.sauna,x0,x1,f.y,f.y+.012,z0,z1)
      put(tone.sauna,x0,x0+.7,f.y+.86,f.y+.94,z0,z1);put(dim(tone.sauna,.65),x0,x0+.66,f.y,f.y+.86,z0+.05,z1-.05)
      put(tone.sauna,x0+.7,x0+1.2,f.y+.41,f.y+.49,z0,z1-.4);put(dim(tone.sauna,.65),x0+.72,x0+1.16,f.y,f.y+.41,z0,z1-.5)
      for(let z=z0+.12;z<z1;z+=.12)put(dim(tone.sauna,.78),x0,x0+.7,f.y+.94,f.y+.944,z-.008,z+.008)
      put(0x3a3a3c,x0+1.75,x0+2.35,f.y,f.y+.8,z0+.12,z0+.72);for(let i=0;i<6;i++)orb(o,0x8b8b88,x0+1.86+(i%3)*.19,f.y+.86,z0+.3+(i>2?.22:0),.2,.16,.2)
      cyl(o,0x3a3a3c,x0+2.05,f.y+1.95,z0+.42,.14,2.3,.14);put(LED,x0+.02,x0+.05,f.y+.55,f.y+.58,z0+.1,z1-.1)
    }
    if(q.kind==='garaaž')for(const c of h.cars){ // each bay between two lines, a strip of light over it
      const s=Math.sin(c.a),k=Math.cos(c.a),side=Math.abs(k)>.5
      for(const d of [-1.42,1.42])side?put(0xf2efe6,c.x+d-.04,c.x+d+.04,c.y+.001,c.y+.008,c.z-2.4,c.z+2.4):put(0xf2efe6,c.x-2.5,c.x+2.5,c.y+.001,c.y+.008,c.z+d-.04,c.z+d+.04)
      side?put(PANEL,c.x-.07,c.x+.07,y-.05,y-.012,c.z-2.2,c.z+2.2):put(PANEL,c.x-2.2,c.x+2.2,y-.05,y-.012,c.z-.07,c.z+.07)
    }
    if(late())yield
  }
  for(const l of lampsOf(h))if(l.hang){cyl(o,L.frame,l.x,(l.y+l.hang)/2+.2,l.z,.03,l.hang-l.y,.03);cyl(o,0x2f5f63,l.x,l.y+.2,l.z,.3,.22,.3);cyl(o,0x2f5f63,l.x,l.y+.06,l.z,.56,.12,.56);cyl(o,PANEL,l.x,l.y,l.z,.44,.03,.44)}
  else if(l.panel&&l.panel!=='garaaž'){cyl(o,PANEL,l.x,l.y-.0,l.z,.24,.03,.24);cyl(o,L.frame,l.x,l.y+.012,l.z,.32,.03,.32)}
}
// ---- Made meshes.
const unseen=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
// A leaf of a garage door, hung from its upper edge: it rolls up into it (luxury.js).
export function shutter(g,{w,y0,y1},L={stone:0x2a2521},c=tone.garagedoor){
  const high=y1-y0;box(g,c,0,-high/2,0,w-.24,high,.1);for(let y=.3;y<high;y+=.3)box(g,dim(c,.6),0,-y,0,w-.24,.03,.125);box(g,L.stone,0,-high+.06,0,w-.24,.1,.14)
}
function* baked(h,o,key){
  o.updateMatrixWorld(true)
  const geo=yield* baking([o]);o.clear()
  if(late())yield
  const c=geo.attributes.color.array,n=c.length/3,out=new Float32Array(n),q=glows.map(([hex,k])=>[...new T.Color(hex).toArray(),k])
  for(let i=0;i<n;i++){if(i%6000===5999&&late())yield;for(const [r,g,b,k] of q)if(Math.abs(c[i*3]-r)+Math.abs(c[i*3+1]-g)+Math.abs(c[i*3+2]-b)<2e-5)out[i]=k}
  geo.setAttribute('aGlow',new T.BufferAttribute(out,1));geo.computeBoundingSphere()
  const m=new T.Mesh(geo,lit(h,paint,true));m.name=key;m.castShadow=m.receiveShadow=true;m.userData.own=true;o.add(m);return m
}
export function* outline(h,root){ // from afar
  const o=group(root);o.visible=false;yield* house(h,o,true);const m=yield* baked(h,o,'Luksuskodu kaugelt '+h.id);return {o,m}
}
export function* whole(h,root,under){
  const o=group(root);o.visible=false
  yield* house(h,o,false);if(h.plot&&under)yield* grounds(h,o,under,looks[h.id],m=>looks[h.id][m]??tone[m])
  const m=yield* baked(h,o,'Luksuskodu '+h.id);m.castShadow=false
  // Its shadow is thrown by a plain shell with open windows: a tenth of the corners.
  const plain=group(o);yield* house(h,plain,true,true);const shade=yield* baked(h,plain,'Luksuskodu vari');shade.material=unseen;shade.receiveShadow=false
  const leaves=[]
  for(const b of h.parts)if(b.leaf){const g=group(o,b.x,b.y1,b.z);shutter(g,b,looks[h.id]);const q=yield* baked(h,g,'Garaažiuks');leaves.push({g,x:b.x,w:b.w})}
  // The glass: a pane a stretch of wall, in one mesh.
  const at=[],panes=h.parts.filter(b=>b.glass&&!b.flat&&!b.quad)
  for(const b of h.parts)if(b.flat){const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,y=b.y1;at.push(x0,y,z0,x0,y,z1,x1,y,z1,x0,y,z0,x1,y,z1,x1,y,z0)}
  for(const b of panes){const X=b.w>=b.d,[x0,x1,z0,z1]=X?[b.x-b.w/2,b.x+b.w/2,b.z,b.z]:[b.x,b.x,b.z-b.d/2,b.z+b.d/2],p=[[x0,b.y0,z0],[x1,b.y0,z1],[x1,b.y1,z1],[x0,b.y1,z0]];at.push(...p[0],...p[1],...p[2],...p[0],...p[2],...p[3])}
  for(const {quad:q} of h.parts)if(q)at.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.computeVertexNormals()
  const glass=new T.Mesh(g,clear);glass.renderOrder=3;glass.userData.own=true;glass.name='Luksuskodu klaas';o.add(glass)
  const L=looks[h.id],wave=L.water?Object.assign(sea.clone(),{opacity:.82}):sea;if(L.water)wave.color.set(L.water)
  const waters=h.pools.map(q=>{const nx=Math.round(q.w/.6),nz=Math.round(q.d/.6),s=new T.Mesh(new T.PlaneGeometry(q.w,q.d,nx,nz).rotateX(-Math.PI/2),lit(h,wave));s.position.set(q.x,q.y,q.z);s.renderOrder=2;s.receiveShadow=true;s.userData.own=true;o.add(s);return s})
  const rest=waters.map(s=>Float32Array.from(s.geometry.attributes.position.array))
  return {o,m,glass,waters,leaves,tick(t){waters.forEach((s,k)=>{const a=s.geometry.attributes.position,R=rest[k];for(let i=0;i<a.count;i++)a.array[i*3+1]=Math.sin(t*1.7+R[i*3]*1.9)*.012+Math.sin(t*2.3+R[i*3+2]*2.6+R[i*3])*.01;a.needsUpdate=true})}}
}
// Furniture in the home's frame, lit by its lamps after dark.
export function* furnished(h,root,items){
  const o=group(root)
  for(const item of items){if(late())yield;const g=group(o,item.x,lift(item),item.z,angle(item));if(item.s)neonSign(g,item.s);else furniture(g,item.t)}
  yield* batching(o);relight(h,o);return o
}
export function relight(h,o){o.traverse(m=>{if(m.isMesh&&!m.userData.own&&m.material?.isMeshStandardMaterial&&!m.material.userData.home){const was=m.material;m.material=lit(h,was);m.material.userData.home=true}})}
