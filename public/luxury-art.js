// B2074: what a luxury home looks like, drawn from the same boxes one walks on and bumps into (luxury-rules.js), so the house from the
// street is the house from inside. Three meshes and the glass: the house from afar with dark panes that glow at night; from near the
// house with its boards, battens, frames and rooms; the glass one sees through, and the pool's water. The furniture is a group of its own
// (a home's owner has theirs in it, plugins/home; who looks in from the street sees what the home is sold with). All of it is made in
// small steps while one comes near (luxury.js), and nothing in it is moved or made in a frame but the water's waves.
import {T,litLevel,group,box,cyl,orb,sign,bake,baking,batching} from './art.js'
import {shine} from './car-shine.js'
import {late} from './build-steps.js'
import {lit,lampsOf} from './luxury-light.js'
import {catalog,angle,lift} from './plugins/home/layout.js'
import {furniture} from './plugins/home/piece.js'
import {neonSign} from './plugins/home/neon-sign.js'

const paint=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
const clear=new T.MeshStandardMaterial({color:0x8fb4c2,transparent:true,opacity:.17,roughness:.06,metalness:.2,side:T.DoubleSide,depthWrite:false})
const sea=new T.MeshStandardMaterial({color:0x3fbccf,transparent:true,opacity:.66,roughness:.08,metalness:.1,depthWrite:false})
// What shines by itself after dark: the colour and how much (over 2: warm lamplight behind a pane).
const LED=0xffe3b0,PANEL=0xfff0d2,PANE=0x33485a,AQUA=0x7fe6f0,TAIL=0xffd48c
const glows=[[LED,1.25],[PANEL,1.9],[PANE,2.62],[AQUA,.7],[TAIL,1.5]]
const looks={
  tormilind:{plaster:0xf3eee4,ceiling:0xf5f0e6,high:0xcfae82,frame:0x54443a,stone:0xcbc2b0,line:0xb0a692},
  pilvepiir:{plaster:0xe4d8c2,ceiling:0xe9dfcd,high:0x26324e,frame:0xb9924a,stone:0xcbc2b0,line:0xb0a692}
}
const tone={stonefloor:0xd9d1c1,deck:0xa87f5a,concrete:0xb4b2ab,gloss:0x262c36,garagedoor:0x37302b,sauna:0xc9995f,chimney:0x474441,timber:0x3b322c,oak:0xc5a075,oakstep:0xc5a075,
  roof:0x5b6063,highroof:0x2e3235,marble:0xece7dd,midnight:0x1d2840,walnut:0x62432f,walnutfloor:0x6a4630,goldroof:0x1a2136,brassstep:0xece7dd,door:0x7a4f30,pane:PANE,trim:0xffffff}
const dim=(hex,k)=>new T.Color(hex).multiplyScalar(k).getHex()
export function* house(h,o,far){
  const L=looks[h.id],col=m=>L[m]??tone[m],put=(c,x0,x1,y0,y1,z0,z1)=>box(o,c,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
  for(const b of h.parts){
    if(late())yield
    const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,{y0,y1}=b,long=Math.max(b.w,b.d),along=b.w>=b.d,mid=along?b.z:b.x,t=Math.min(b.w,b.d)
    // Along a wall: from u0 to u1 (metres from its first end), v0 to v1 across it from its middle, y.
    const run=(c,u0,u1,v0,v1,a,e)=>along?put(c,x0+u0,x0+u1,a,e,mid+v0,mid+v1):put(c,mid+v0,mid+v1,a,e,z0+u0,z0+u1)
    if(b.rail){
      if(!far)run(L.frame,0,long,-.035,.035,y1-.05,y1)
      else run(0x9fb8c2,0,long,-.02,.02,y0,y1)
      continue
    }
    if(b.glass){
      if(far){run(PANE,0,long,-.04,.04,y0+.06,y1-.06)}
      const n=Math.max(1,Math.round(long/(y1-y0>5?2.3:1.9))),w=y1-y0>5?.05:.035
      run(L.frame,0,long,-.06,.06,y0,y0+.07);run(L.frame,0,long,-.06,.06,y1-.1,y1)
      for(let i=0;i<=n;i++){const u=Math.max(w,Math.min(long-w,long*i/n));run(L.frame,u-w,u+w,-.075,.075,y0,y1)}
      if(y1-y0>5)run(L.frame,0,long,-.05,.05,y0+3.2,y0+3.28)
      continue
    }
    put(col(b.m),x0,x1,y0,y1,z0,z1)
    if(b.m==='goldroof'){for(const [a,c,e,g] of [[x0-.02,x1+.02,z0-.02,z0+.02],[x0-.02,x1+.02,z1-.02,z1+.02],[x0-.02,x0+.02,z0,z1],[x1-.02,x1+.02,z0,z1]])put(0xc79c4a,a,c,y0+.05,y1-.03,e,g);put(LED,x0+.5,x1-.5,y0-.02,y0,z0+.42,z0+.5);put(LED,x0+.5,x1-.5,y0-.02,y0,z1-.5,z1-.42)}
    if(b.m==='roof'||b.m==='highroof'){put(dim(col(b.m),.7),x0-.03,x1+.03,y1-.06,y1+.04,z0-.03,z1+.03);put(col(b.m),x0+.2,x1-.2,y1,y1+.05,z0+.2,z1-.2)}
    if(far)continue
    // ---- What only shows from near.
    if(b.wall||b.solid){
      if(b.m==='timber')for(const v of [-1,1])for(let u=.1;u<long;u+=.24)run(dim(tone.timber,1.32),u,u+.09,v>0?t/2:-t/2-.035,v>0?t/2+.035:-t/2,y0,y1)
      if(b.m==='stone'&&y1-y0>1){for(let y=y0+.45,k=0;y<y1-.1;y+=.45,k++){run(L.line,0,long,-t/2-.006,t/2+.006,y-.012,y+.012);for(let u=k%2?.55:1.1;u<long;u+=1.1)run(L.line,u-.01,u+.01,-t/2-.006,t/2+.006,y-.45,y)}}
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
    const x0=q.x-q.w/2,x1=q.x+q.w/2,z0=q.z-q.d/2,z1=q.z+q.d/2,b=q.y-q.deep
    put(0xa9dbe0,x0-.2,x1+.2,b-.15,b,z0-.2,z1+.2)
    for(const [a,c,e,g] of [[x0-.2,x0,z0-.2,z1+.2],[x1,x1+.2,z0-.2,z1+.2],[x0,x1,z0-.2,z0],[x0,x1,z1,z1+.2]])put(0x8fcfd6,a,c,b,-.01,e,g)
    if(far)continue
    for(const [a,c,e,g] of [[x0-.16,x1+.16,z0-.16,z0-.02],[x0-.16,x1+.16,z1+.02,z1+.16],[x0-.16,x0-.02,z0,z1],[x1+.02,x1+.16,z0,z1]])put(0xe9e4d8,a,c,0,.03,e,g)
    if(q.w>q.d){for(let x=x0+1.5;x<x1;x+=1.5)put(0x86c6cf,x-.02,x+.02,b,b+.006,z0,z1);put(AQUA,x0,x1,q.y-.5,q.y-.44,z0,z0+.02);put(AQUA,x0,x1,q.y-.5,q.y-.44,z1-.02,z1)}
    else{for(let z=z0+1.5;z<z1;z+=1.5)put(0x86c6cf,x0,x1,b,b+.006,z-.02,z+.02);put(AQUA,x0,x0+.02,q.y-.5,q.y-.44,z0,z1);put(AQUA,x1-.02,x1,q.y-.5,q.y-.44,z0,z1)}
  }
  if(late())yield
  if(!far)yield* rooms(h,o,put,L)
  yield* (h.id==='tormilind'?shore:sky)(h,o,far,put,L)
}
// The ceilings with their lamps, the sauna's benches, the garage's marks.
function* rooms(h,o,put,L){
  for(const f of h.floors)for(const q of f.zones){
    if(q.high>20)continue
    const y=f.y+q.high,x0=q.x-q.w/2,x1=q.x+q.w/2,z0=q.z-q.d/2,z1=q.z+q.d/2,wood=q.kind==='saun'
    put(wood?tone.sauna:q.high>4?L.high:L.ceiling,x0,x1,y-.012,y+.0,z0,z1)
    if(q.high>4&&h.id==='tormilind')for(let x=x0+.2;x<x1;x+=.4)put(dim(L.high,.8),x-.06,x+.06,y-.09,y-.012,z0,z1)
    if(q.high>4&&h.id==='pilvepiir')for(const [a,c,e,g] of [[x0+.7,x1-.7,z0+.7,z0+.78],[x0+.7,x1-.7,z1-.78,z1-.7],[x0+.7,x0+.78,z0+.7,z1-.7],[x1-.78,x1-.7,z0+.7,z1-.7]])put(LED,a,c,y-.05,y-.012,e,g)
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
  for(const l of lampsOf(h))if(l.panel&&l.panel!=='garaaž'){cyl(o,PANEL,l.x,l.y-.0,l.z,.24,.03,.24);cyl(o,L.frame,l.x,l.y+.012,l.z,.32,.03,.32)}
}
// ---- What is each home's own.
function* shore(h,o,far,put,L){
  // Bronze fins hold the hall's high roof; the boxes glow along their lower edge.
  for(let x=-7.4;x<6;x+=2.23)put(L.frame,x-.07,x+.07,0,7,-4.62,-4.1)
  if(far)return
  for(const [a,c] of [[-18.1,-8.2],[6.2,19.1]])put(LED,a,c,3.1,3.14,-8.02,-7.96)
  put(LED,-7.8,5.8,3.12,3.15,3.46,3.5);put(LED,-18.1,19.1,-.16,-.13,-17.42,-17.38)
  // The ceiling under the balconies and over the terrace's edge is oak.
  for(const [a,c] of [[-18.3,-8],[6,19.3]])put(L.high,a,c,3.09,3.1,-8.2,-4.05)
  // The door and its glass, the hearth's opening behind the fireplace, house number and bell.
  put(tone.door,-1.98,-.02,0,2.58,6.02,6.18);for(let y=.32;y<2.5;y+=.32)put(dim(tone.door,.78),-1.98,-.02,y-.01,y+.01,6.0,6.2);put(0xc9a24b,-.3,-.24,.8,1.5,6.18,6.26);put(0xc9a24b,-.3,-.24,.8,1.5,5.94,6.02)
  put(0x17120f,5.55,5.66,.25,1.2,-.75,.75)
  yield
}
function* sky(h,o,far,put,L){
  // The house stands clear of the roof on a set-back base of dark louvres, a line of light under its edge.
  put(0x1a1f2b,-14.6,14.8,-2.2,-.5,-5.6,5.6);put(LED,-16.1,16.1,-.52,-.5,-6.7,-6.6);put(LED,-16.1,16.1,-.52,-.5,6.6,6.7);put(LED,-16.2,-16.1,-.52,-.5,-6.6,6.6)
  if(!far)for(let y=-2;y<-.6;y+=.2)put(0x323a4c,-14.68,14.88,y,y+.05,-5.68,5.68)
  // Brass fins along the long sides, closer together towards the bedroom.
  for(let x=-6.9,k=0;x<16.2;x+=k<5?2.3:1.55,k++){put(0xc79c4a,x-.03,x+.03,-.1,6.6,-6.98,-6.62);put(0xc79c4a,x-.03,x+.03,-.1,6.6,6.66,7)}
  // Four slender columns hold the roof out over the terrace.
  for(const z of [-6.4,6.4])put(0xc79c4a,-8.3,-8.18,0,6.6,z-.06,z+.06)
  if(far)return
  yield
  // The lift's two leaves and its lamp; the car lift's plate in the floor and its frame at the back of the gallery.
  put(0x9c7a3e,4.9,6.7,0,2.45,6.28,6.36);put(0xc79c4a,5.0,5.78,.04,2.35,6.24,6.3);put(0xc79c4a,5.82,6.6,.04,2.35,6.24,6.3);put(PANEL,5.55,6.05,2.52,2.6,6.26,6.32)
  put(0x4a5262,8,8.06,.003,.012,.5,6);put(0xf0b63a,15.4,15.5,.003,.012,.4,6.2);put(0xf0b63a,8.9,9,.003,.012,.4,6.2)
  put(LED,7.9,15.9,3.2,3.23,.12,.16)
  // The bar's back wall: three shelves with bottles, lit from behind.
  for(const y of [1.25,1.7,2.15]){put(0xc79c4a,2.2,3.8,y,y+.03,6.12,6.34);put(LED,2.2,3.8,y-.02,y,6.3,6.33);for(let i=0;i<11;i++)cyl(o,[0x2f6b4f,0x8a4b2a,0xb9d3d8,0x6b2a3c,0xc9a24b][(i*3+Math.round(y*10))%5],2.3+i*.14,y+.17,6.22,.07,.26+(i%3)*.04,.07)}
}
// ---- The plot of the villa, where the ground goes its own way: under(x, z) is the ground there in the home's frame.
export function* grounds(h,o,under){
  const put=(c,x,y,z,w,hh,d)=>box(o,c,x,y,z,w,hh,d),L=looks[h.id],P=h.plot
  // The court's paving and the drive follow the ground in bands; three wide steps go up to the door, a ramp to the garage.
  const band=(c,x0,x1,z0,z1,step,line)=>{for(let z=z0;z<z1-.01;z+=step){const e=Math.min(z1,z+step),m=(z+e)/2,a=under((x0+x1)/2,z)+.05,b=under((x0+x1)/2,e)+.05,q=put(c,(x0+x1)/2,(a+b)/2-.13,m,x1-x0,.3,Math.hypot(e-z,b-a)+.02);q.rotation.x=Math.atan2(a-b,e-z);if(line)put(line,(x0+x1)/2,(a+b)/2+.021,e,x1-x0,.004,.03)}}
  const [cx0,cz0,cx1,cz1]=P.court,[dx0,dz0,dx1,dz1]=P.drive
  band(0xbcb3a2,cx0,cx1,cz0+1.6,cz1,1.5,L.line);if(late())yield
  band(0x8f8a82,dx0,dx1,dz0+3.6,dz1,2.4,0x7b766f)
  {const [x0,z0,x1,z1]=P.apron;band(0x8f8a82,x0,x1,z0,z1,1.9)}
  {const a=0,b=under(12.5,dz0+3.6)+.05,q=put(0x9b968d,12.5,(a+b)/2-.13,dz0+1.8,dx1-dx0,.3,Math.hypot(3.6,a-b)+.04);q.rotation.x=Math.atan2(a-b,3.6)}
  const low=under(-1,8);for(let i=0;i<3;i++)put(0xd3cab8,-1,low+(0-low)*(3-i)/3-.3,6.9+i*.55,4.6+i*.9,.6,.7)
  // Low stone walls, clipped hedges behind them, a gate in the gap; lamps on the wall's ends.
  for(const [x0,z0,x1,z1] of P.walls){const n=Math.max(1,Math.round(Math.max(x1-x0,z1-z0)/4));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,c=x1-x0>z1-z0?z0:z0+(z1-z0)*i/n,d=x1-x0>z1-z0?z1:z0+(z1-z0)*(i+1)/n,X=x1-x0>z1-z0,m=under((a+b)/2,(c+d)/2);put(L.stone,X?(a+b)/2:(x0+x1)/2,m+.35,X?(z0+z1)/2:(c+d)/2,X?b-a:x1-x0,1.4,X?z1-z0:d-c);put(dim(L.stone,1.12),X?(a+b)/2:(x0+x1)/2,m+1.07,X?(z0+z1)/2:(c+d)/2,(X?b-a:x1-x0)+.1,.07,(X?z1-z0:d-c)+.1)}}
  if(late())yield
  for(const [x,z] of [[-3.4,18.18],[1.4,18.18],[5.9,18.18]]){const y=under(x,z);put(L.stone,x,y+.75,z,.6,1.7,.6);put(PANEL,x,y+1.72,z,.34,.24,.34);put(tone.timber,x,y+1.88,z,.6,.08,.6)}
  const green=[0x47704a,0x3d6343,0x567f4e]
  const hedge=(x0,z0,x1,z1,high=1.15)=>{const X=x1-x0>z1-z0,n=Math.max(1,Math.round(Math.max(x1-x0,z1-z0)/1.2));for(let i=0;i<n;i++){const u=(i+.5)/n,x=X?x0+(x1-x0)*u:(x0+x1)/2,z=X?(z0+z1)/2:z0+(z1-z0)*u;put(green[i%3],x,under(x,z)+high/2,z,X?(x1-x0)/n+.03:x1-x0,high+(i%2)*.05,X?z1-z0:(z1-z0)/n+.03)}}
  hedge(-17.8,7.4,-17,17.6);hedge(-16.4,17.1,-3.9,17.8);hedge(2,17.1,5.4,17.8);hedge(-19.7,-17,-18.7,17,1.7);hedge(19.7,-17,20.7,15.6,1.7)
  if(late())yield
  // Beds with grasses along the front, and three pines that lean from the sea wind.
  for(const [x0,x1] of [[-17,-3.4],[1.6,5.4]]){const y=under((x0+x1)/2,7);put(0x5f4a38,(x0+x1)/2,y+.08,7,x1-x0,.26,1);for(let x=x0+.3;x<x1;x+=.42){const k=(x*7.3%1+1)%1,z=6.75+k*.5;const q=box(o,[0xb9a35c,0x8fa05a,0x7d5f86][Math.floor(k*3)],x,y+.45+k*.12,z,.09,.6+k*.25,.09);q.rotation.z=(k-.5)*.5;const r=box(o,0x7e9450,x+.14,y+.38,z+.1,.07,.5,.07);r.rotation.z=.3-k*.4}if(late())yield}
  for(const [x,z,s,a] of [[-12.5,12.6,1,.12],[-7.4,14.6,.8,.16],[-14.6,15.2,.66,.1]]){
    const y=under(x,z),q=group(o,x,y,z);q.rotation.z=a
    put(0xcfc6b3,x,y+.04,z,2.2*s,.14,2.2*s)
    cyl(q,0x9a5f3d,0,2.1*s,0,.26*s,4.4*s,.26*s);for(const [u,v,w,r] of [[0,4.7,0,2.1],[.9,4,.5,1.5],[-.8,3.7,-.4,1.4],[.2,5.5,-.1,1.4]])orb(q,green[Math.round(r*5)%3],u*s,v*s,w*s,r*1.25*s,r*.72*s,r*1.15*s)
  }
  // Along the drive a low light every four metres.
  for(const z of [19.6,22.4])for(const x of [dx0-.35,dx1+.35]){const y=under(x,z);put(0x3b3530,x,y+.25,z,.12,.6,.12);put(LED,x,y+.5,z,.14,.08,.14)}
}
// ---- Made meshes.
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
  yield* house(h,o,false);if(h.plot&&under)yield* grounds(h,o,under)
  const m=yield* baked(h,o,'Luksuskodu '+h.id)
  // The glass: a pane a stretch of wall, in one mesh.
  const at=[],panes=h.parts.filter(b=>b.glass)
  for(const b of panes){const X=b.w>=b.d,[x0,x1,z0,z1]=X?[b.x-b.w/2,b.x+b.w/2,b.z,b.z]:[b.x,b.x,b.z-b.d/2,b.z+b.d/2],p=[[x0,b.y0,z0],[x1,b.y0,z1],[x1,b.y1,z1],[x0,b.y1,z0]];at.push(...p[0],...p[1],...p[2],...p[0],...p[2],...p[3])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.computeVertexNormals()
  const glass=new T.Mesh(g,clear);glass.renderOrder=3;glass.userData.own=true;glass.name='Luksuskodu klaas';o.add(glass)
  const waters=h.pools.map(q=>{const nx=Math.round(q.w/.6),nz=Math.round(q.d/.6),s=new T.Mesh(new T.PlaneGeometry(q.w,q.d,nx,nz).rotateX(-Math.PI/2),lit(h,sea));s.position.set(q.x,q.y,q.z);s.renderOrder=2;s.receiveShadow=true;s.userData.own=true;o.add(s);return s})
  const rest=waters.map(s=>Float32Array.from(s.geometry.attributes.position.array))
  return {o,m,glass,waters,tick(t){waters.forEach((s,k)=>{const a=s.geometry.attributes.position,R=rest[k];for(let i=0;i<a.count;i++)a.array[i*3+1]=Math.sin(t*1.7+R[i*3]*1.9)*.012+Math.sin(t*2.3+R[i*3+2]*2.6+R[i*3])*.01;a.needsUpdate=true})}}
}
// Furniture in the home's frame, lit by its lamps after dark.
export function* furnished(h,root,items){
  const o=group(root)
  for(const item of items){if(late())yield;const g=group(o,item.x,lift(item),item.z,angle(item));if(item.s)neonSign(g,item.s);else furniture(g,item.t)}
  yield* batching(o);relight(h,o);return o
}
export function relight(h,o){o.traverse(m=>{if(m.isMesh&&!m.userData.own&&m.material?.isMeshStandardMaterial&&!m.material.userData.home){const was=m.material;m.material=lit(h,was);m.material.userData.home=true}})}
