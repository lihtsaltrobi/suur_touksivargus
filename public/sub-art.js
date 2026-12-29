// B2091: a submarine as it grows: keel, ribs, plate by plate, the engine and the fittings seen through the open top, then deck, tower, fins
// and paint. Made by hand here, one mesh coloured by its corners and one of glass; made again only when a piece is added (keyOf).
// The bow is +z, the middle of the hull is the origin. Used in the hall (plugins/laevatehas) and on the water (yard-launch.js).
import {T} from './art.js'
import {models} from './yard-lines.js'

const N=18,M=16 // sections along, points round; a plate is one section of two points
const glass=new T.MeshStandardMaterial({color:0xbfe9f5,transparent:true,opacity:.42,roughness:.08,metalness:.1,emissive:0x2a5a6a,emissiveIntensity:.35,depthWrite:false});glass.name='sub glass'
// Both sides: one sees into the open hull. Shared by all ships, so a ship that is taken away leaves it (tileGeometry in art.js dispose).
const paint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.62,metalness:.08,side:T.DoubleSide});paint.name='sub paint'
export const looks={
  vaatleja:{top:0xffc21a,low:0xb8432f,trim:0xf4f1e6,tower:.15,nose:true},
  aknalaev:{top:0xf26a3d,low:0x274a63,trim:0xfff4dc,tower:.02},
  kuldkala:{top:0x18508a,low:0x5b2233,trim:0xe8b84a,tower:-.02}
}
// The hull's radius at t: 0 the stern, 1 the bow.
export function radius(t,R){return R*(t<.4?.13+.87*Math.sin(Math.min(1,t/.4)*Math.PI/2)**.85:t<.82?1:Math.sqrt(Math.max(0,1-((t-.82)/.185)**2)))}
// How far the parts are, from a ship's stage and what is done of it (yard-rules.js): hull, engine, fit 0..1.
export function stateOf(s,need){
  const f=k=>Math.max(0,Math.min(1,k)),i=['hull','engine','fit'].indexOf(s.stage),d=need?f(s.done/need):1
  return i<0?{hull:1,engine:1,fit:1}:{hull:i>0?1:d,engine:i>1?1:i===1?d:0,fit:i===2?d:0}
}
const plates=(()=>{const l=[];for(let j=0;j<M/2;j++)for(let i=0;i<N;i++){l.push({i,j})}
  // From the keel up, each row from the middle to the ends. Strip 0 is at the bottom.
  const height=j=>-Math.cos((j+.5)/(M/2)*Math.PI*2);return l.map(q=>({...q,h:height(q.j)})).sort((a,b)=>a.h-b.h||Math.abs(a.i-8.5)-Math.abs(b.i-8.5)||a.j-b.j)})()
const open=q=>q.h>.6&&q.i>=5&&q.i<=11 // the hole in the top through which things are lowered
export const keyOf=(model,s)=>model+[Math.floor(s.hull*40),Math.floor(s.engine*12),Math.floor(s.fit*30)].join('.')

const c=new T.Color()
function builder(){
  const pos=[],col=[]
  const tri=(a,b,d,k)=>{c.setHex(k);for(const p of [a,b,d]){pos.push(p[0],p[1],p[2]);col.push(c.r,c.g,c.b)}}
  const quad=(a,b,d,e,k)=>{tri(a,b,d,k);tri(a,d,e,k)}
  const o={tri,quad,
    box(k,x,y,z,w,h,d,turn=0){
      const C=Math.cos(turn),S=Math.sin(turn),v=(i,j,l)=>{const u=i*w/2,t=l*d/2;return [x+u*C+t*S,y+j*h/2,z-u*S+t*C]}
      const a=v(-1,-1,1),b=v(1,-1,1),e=v(1,1,1),f=v(-1,1,1),g=v(-1,-1,-1),p=v(1,-1,-1),q=v(1,1,-1),r=v(-1,1,-1)
      quad(a,b,e,f,k);quad(p,g,r,q,k);quad(b,p,q,e,k);quad(g,a,f,r,k);quad(f,e,q,r,k);quad(g,p,b,a,k)
    },
    // A round thing from ring to ring: [[along, radius, up?]], along the axis ('y' or 'z' or 'x').
    round(k,x,y,z,rings,axis='y',n=10,flat=1){
      const at=(t,r,a)=>axis==='y'?[x+Math.cos(a)*r*flat,y+t,z-Math.sin(a)*r]:axis==='z'?[x+Math.cos(a)*r,y+Math.sin(a)*r,z+t]:[x+t,y+Math.cos(a)*r,z+Math.sin(a)*r]
      for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
        const a=j/n*Math.PI*2,b=(j+1)/n*Math.PI*2,[t0,r0]=rings[i-1],[t1,r1]=rings[i]
        const p=at(t0,r0,a),q=at(t0,r0,b),s=at(t1,r1,b),u=at(t1,r1,a);if(r0>0)tri(p,q,s,k);if(r1>0)tri(p,s,u,k)
      }
    },
    mesh(){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
      geo.computeVertexNormals();geo.computeBoundingSphere();const m=new T.Mesh(geo,paint);m.castShadow=m.receiveShadow=true;m.userData.tileGeometry=true;return m
    }
  };return o
}
const disc=(k,r,t=.06)=>[[-t/2,.001],[-t/2,r],[t/2,r],[t/2,.001]]

export function submarine(model,s){
  const {long:L,wide:R}=models[model],look=looks[model],g=new T.Group(),b=builder(),w=builder();let glassy=false
  const z=t=>(t-.5)*L,ring=(t,a,k=0)=>{const r=Math.max(0,radius(t,R)-k);return [Math.sin(a)*r,-Math.cos(a)*r,z(t)]}
  const raw=i=>[0x8d969c,0x7f898f,0x99a1a5,0x868e90][(i*7)%4],nose=look.nose?N-3:N
  // Keel and ribs.
  const ribs=Math.round(Math.min(1,s.hull/.22)*(N/2+1))
  if(s.hull<1||s.fit<.5){
    b.box(0x5b4a3e,0,-R+.1,z(.5),.3,.22,L*.8)
    for(let k=0;k<ribs;k++){const t=(k*2)/N,q=Math.min(.995,Math.max(.004,t));if(look.nose&&q>.84)continue
      for(let j=0;j<M;j++){const a=j/M*Math.PI*2,e=(j+1)/M*Math.PI*2,d=.07/L,p=ring(q-d,a,.05),p1=ring(q-d,e,.05),p2=ring(q+d,e,.05),p3=ring(q+d,a,.05),i0=ring(q-d,a,.2),i1=ring(q-d,e,.2),i2=ring(q+d,e,.2),i3=ring(q+d,a,.2),k=0x9a5a40
        b.quad(p,p3,p2,p1,k);b.quad(i0,i1,i2,i3,k);b.quad(p,p1,i1,i0,k);b.quad(p3,i3,i2,p2,k)}}
  }
  // Plates. The lower strakes and the upper ones take their colours from the stern forward at the end.
  const some=s.hull>=1?plates.length:Math.floor(Math.max(0,(s.hull-.2)/.8)*plates.length),shut=s.fit>=.5,done=Math.max(0,(s.fit-.6)/.35)*N
  for(let n=0;n<some;n++){
    const q=plates[n];if(q.i>=nose||!shut&&open(q))continue
    const t0=q.i/N+.0008,t1=(q.i+1)/N-.0008,k=q.i<done?q.h<-.15?look.low:q.h<.12?look.trim:look.top:raw(q.i*3+q.j*5)
    for(let m=0;m<2;m++){
      const a=(q.j*2+m)/M*Math.PI*2+(m?0:.004),e=(q.j*2+m+1)/M*Math.PI*2-(m?.004:0)
      b.quad(ring(t0,a),ring(t0,e),ring(t1,e),ring(t1,a),k);b.quad(ring(t0,a,.07),ring(t1,a,.07),ring(t1,e,.07),ring(t0,e,.07),0x6d6258)
    }
    if(q.i===nose-1){for(let m=0;m<2;m++){const a=(q.j*2+m)/M*Math.PI*2,e=(q.j*2+m+1)/M*Math.PI*2;b.quad(ring(t1,a),ring(t1,e),ring(t1,e,.12),ring(t1,a,.12),look.trim)}}
  }
  // Inside: the floor, the engine that is lowered in, then what makes it a home.
  if(s.hull>=1&&!shut||look.nose){
    b.box(0x7a6a55,0,-R*.42,z(.55),R*1.5,.08,L*.6)
    for(const t of [.3,.68])b.box(0xb9b2a0,0,-.1,z(t),R*1.45,R*1.2,.08)
  }
  if(s.engine>.25&&!shut){
    b.box(0x3f7d5a,0,-R*.12,z(.38),R*.8,R*.55,L*.13);for(let i=0;i<4;i++)b.round(0xc9ced1,R*.18*(i%2?1:-1),R*.2,z(.34+i*.028),[[0,.13],[.22,.13],[.22,.001]],'y',8)
    if(s.engine>.5)b.round(0xd98a3a,-R*.55,.05,z(.31),[[0,.08],[L*.15,.08]],'z',6);if(s.engine>.7)b.round(0xc9473b,0,-R*.1,z(.27),disc(0,R*.32,.14),'z',12)
  }
  if(s.engine>.85){ // the shaft, the ring round the screw and the screw itself
    const x=z(0);b.round(0x3a4046,0,0,x-.55,[[0,.09],[.7,.13]],'z',8);b.round(0xd8a63c,0,0,x-.62,[[0,.001],[.02,.17],[.2,.15],[.2,.001]],'z',8)
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2,r=R*.52,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],p=(k,l,m)=>[u[0]*k+v[0]*l,u[1]*k+v[1]*l,x-.5+m];const A=p(.1,-.08,-.07),B=p(.1,.08,.07),C=p(r,.26,.1),D=p(r*.92,-.18,-.12);b.quad(A,B,C,D,0xe0b04a);b.quad(D,C,B,A,0xb98a30)}
  }
  if(s.fit>.08&&!shut)for(let i=0;i<Math.min(3,Math.floor(s.fit/.08));i++){const x=z(.48+i*.06);b.box(0xc9473b,-R*.5,-.15,x,R*.42,.12,L*.05);b.box(0xf4f1e6,-R*.5,-.06,x+L*.018,R*.36,.08,L*.012);b.box(0x8a5a36,R*.5,-.3,x,R*.4,.5,L*.045);b.box([0x7ff0b0,0xffb340,0x7fd8ff][i],R*.42,.02,x,.05,.18,L*.03)}
  if(s.hull>=1&&!look.nose){const r=radius(1,R);b.round(look.trim,0,0,z(1)-.05,[[0,r],[.1,r*1.12],[.18,r*.8]],'z',12);b.round(0xfff0c0,0,0,z(1)+.1,[[0,r*.8],[.07,r*.5],[.09,.001]],'z',12)} // the lamp in the bow
  // Fins at the stern and the planes; rudders above and below.
  const gold=model==='kuldkala',fin=gold?look.trim:look.top
  if(s.fit>.2){for(const d of [-1,1]){const x=z(.06),r=radius(.08,R);wing(b,fin,d,r*.7,0,x,R*(gold?1.35:1),L*.085,.12);if(s.fit>.3)wing(b,fin,d,R*.92,-R*.1,z(.74),R*.62,L*.06,.1)}}
  if(s.fit>.36){const x=z(.06);for(const d of [-1,1]){const h=R*(d>0?gold?1.35:1.05:.75),p=[0,d*R*.2,x+L*.045],q=[0,d*R*.2,x-L*.04],e=[0,d*(R*.2+h),x-L*.055],f=[0,d*(R*.2+h),x-L*.01];slab(b,fin,p,q,e,f,.12)}}
  // The deck, the tower on it, its hatch and masts; a rail.
  const tz=z(.5+look.tower),tw=R*(gold?.82:.62),tl=L*(gold?.2:.16),th=R*(gold?1.05:.85)
  if(s.fit>.52)b.box(done>N*.4?look.trim:0x9aa2a6,0,R*.97,z(.53),R*.72,.16,L*(look.nose?.5:.58))
  if(s.fit>.58){
    const k=done>N*.5?look.top:0x8d969c,y=R*1.02,out=(u,v)=>[u*tw/2,v*tl/2],shape=[[0,1.15],[.7,.85],[1,.3],[1,-.45],[.6,-1],[0,-1.2]],full=[...shape,...shape.slice(1,-1).reverse().map(([u,v])=>[-u,v])]
    for(let i=0;i<full.length;i++){const [a,p]=out(...full[i]),[e,q]=out(...full[(i+1)%full.length]),S=.86;b.quad([e,y,tz+q],[a,y,tz+p],[a*S,y+th,tz+p*S],[e*S,y+th,tz+q*S],k);b.tri([0,y+th,tz],[e*S,y+th,tz+q*S],[a*S,y+th,tz+p*S],look.trim)}
    if(gold)b.box(look.trim,0,y+th*.72,tz,tw*1.0,.1,tl*.98)
    b.round(0x3a4046,0,y+th,tz-tl*.08,[[0,.32],[.12,.32],[.16,.26],[.16,.001]],'y',10)
  }
  if(s.fit>.7){const y=R*1.02+th;b.round(0x4b545c,.12,y,tz+tl*.22,[[0,.06],[R*.75,.06]],'y',6);b.box(0x4b545c,.12,y+R*.78,tz+tl*.22+.07,.14,.14,.26);b.round(0xc9ced1,-.14,y,tz-tl*.3,[[0,.03],[R*.95,.015]],'y',5);b.box(0xe34b3f,-.14,y+R*.95,tz-tl*.3,.09,.09,.09)}
  if(s.fit>.78)for(const d of [-1,1]){for(let i=0;i<4;i++)b.round(0xe9eef0,d*R*.33,R*1.05,z(.24+i*.065),[[0,.022],[.5,.022]],'y',5);b.box(0xe9eef0,d*R*.33,R*1.05+.5,z(.3375),.035,.035,L*.2)}
  // Windows. The scientists' ship has a great round nose, the tourists' a row of panes, the millionaire's a few and a dome.
  if(look.nose&&s.fit>.42){
    const t=nose/N,r=radius(t,R);w.round(0xffffff,0,0,z(t),[[0,r*.97],[r*.35,r*.92],[r*.68,r*.74],[r*.92,r*.4],[r,.001]],'z',14);glassy=true
    b.round(look.trim,0,0,z(t)-.06,[[0,r*1.04],[.16,r*1.04]],'z',16);b.box(0x3a4046,0,-r*.42,z(t)-.1,r*1.1,.08,.9);b.box(0xc9473b,0,-r*.18,z(t)-.35,.46,.4,.12);b.box(0xc9473b,0,-r*.34,z(t)-.1,.46,.1,.5)
    b.round(0x4b545c,R*.72,-R*.62,z(t)-.3,[[0,.07],[1.3,.05]],'z',6);b.box(0xffc21a,R*.72,-R*.62,z(t)+1.1,.24,.1,.24)
  }
  const pane=(t,a,r)=>{for(const d of [-1,1]){const p=[d*Math.sin(a)*radius(t,R),-Math.cos(a)*radius(t,R),z(t)],o=[d*Math.sin(a),-Math.cos(a),0],up=[-d*Math.cos(a)*-1*0,1,0]
    const e=[d*Math.cos(a),Math.sin(a),0];void up;const at=(k,l,m)=>[p[0]+o[0]*m+e[0]*l,p[1]+o[1]*m+e[1]*l,p[2]+k]
    for(let i=0;i<8;i++){const u=i/8*Math.PI*2,v=(i+1)/8*Math.PI*2,A=at(Math.cos(u)*r,Math.sin(u)*r,.05),B=at(Math.cos(v)*r,Math.sin(v)*r,.05),C=at(Math.cos(v)*r*1.28,Math.sin(v)*r*1.28,.02),D=at(Math.cos(u)*r*1.28,Math.sin(u)*r*1.28,.02),O=at(0,0,.07)
      if(d>0){b.tri(O,B,A,0x8fdcf2);b.quad(A,B,C,D,look.trim)}else{b.tri(O,A,B,0x8fdcf2);b.quad(B,A,D,C,look.trim)}}}}
  if(s.fit>.45){if(model==='aknalaev')for(let i=0;i<7;i++)pane(.3+i*.075,1.62,R*.2);else if(gold){for(let i=0;i<4;i++)pane(.36+i*.1,1.68,R*.15);if(s.fit>.66){const y=R*1.02+th*.35;w.round(0xffffff,0,y,tz+tl*.62,[[0,tw*.42],[tw*.25,tw*.38],[tw*.42,tw*.2],[tw*.46,.001]],'y',12);b.round(look.trim,0,y-.08,tz+tl*.62,[[0,tw*.45],[.1,tw*.45]],'y',12);glassy=true}}else for(let i=0;i<3;i++)pane(.42+i*.1,1.6,R*.13)}
  g.add(b.mesh());if(glassy){const m=w.mesh();m.material=glass;m.castShadow=false;m.renderOrder=2;g.add(m)}
  g.userData={long:L,wide:R,tower:{y:R*1.02,h:th,z:tz,l:tl},kind:model}
  return g
}
function slab(b,k,p,q,e,f,t){
  const m=(a,d)=>[a[0]+d*t/2,a[1],a[2]],P=[p,q,e,f]
  b.quad(...P.map(a=>m(a,1)),k);b.quad(...P.map(a=>m(a,1)).reverse(),k);b.quad(...P.map(a=>m(a,-1)).reverse(),k);b.quad(...P.map(a=>m(a,-1)),k)
  for(let i=0;i<4;i++){const a=P[i],d=P[(i+1)%4];b.quad(m(a,1),m(d,1),m(d,-1),m(a,-1),k);b.quad(m(a,-1),m(d,-1),m(d,1),m(a,1),k)}
}
function wing(b,k,d,x,y,z,w,l,t){
  const A=[d*x,y,z+l*.6],B=[d*(x+w),y,z+l*.1],C=[d*(x+w*.95),y,z-l*.4],D=[d*x,y,z-l*.5],v=(p,s)=>[p[0],p[1]+s*t/2,p[2]],P=[A,B,C,D]
  b.quad(...P.map(p=>v(p,1)),k);b.quad(...P.map(p=>v(p,1)).reverse(),k);b.quad(...P.map(p=>v(p,-1)),k);b.quad(...P.map(p=>v(p,-1)).reverse(),k)
  for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4];b.quad(v(p,1),v(q,1),v(q,-1),v(p,-1),k);b.quad(v(p,-1),v(q,-1),v(q,1),v(p,1),k)}
}
