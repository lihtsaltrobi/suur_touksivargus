// B2378: what stands on the shores of Ristna and Tahkuna, each in its own frame as in hiiu-houses.js: the gun pits of the old coast battery with their shelter, its tower
// for finding the range, the surfers' beach, and the memorial to the children lost with the ferry Estonia. env: {base, snow, g(u,v)}. Pure geometry: no three.js.
import {colours} from './old-farm-kit.js'
import {SNOW,stop,ring,flat,door} from './town-kit.js'

const RUST=0x6f4330,CONCRETE=0xa7a296,MOSSY=0x8d8d78
const tones=[0x8d8a84,0x9b8f85,0x7d7f86,0xa08478,0xb0aca2]
// A boulder of w metres at u,v, its foot at y.
function boulder(s,u,y,v,w,snow){
  const n=6,r=s.r,c=tones[Math.floor(r()*tones.length)],R=[[-.12,.5],[.22,.54],[.5,.34]].map(([h,k])=>Array.from({length:n},(_,i)=>{const t=i*2*Math.PI/n+.4,o=w*k*(.8+.4*r());return [u+Math.cos(t)*o,y+h*w,v+Math.sin(t)*o]})),top=[u,y+.56*w,v]
  for(let j=1;j<R.length;j++)for(let i=0;i<n;i++){const e=(i+1)%n;s.quad(R[j-1][i],R[j][i],R[j][e],R[j-1][e],c,.78+.36*r())}
  for(let i=0;i<n;i++)s.tri(R[2][i],top,R[2][(i+1)%n],snow?SNOW:c,1.05)
}
// ---- The memorial: four tall posts of rusty steel that lean to the sea, a pole through their top, and on the long rod inside them the bell. On a mound of stones.
export const LEAN=.19,BELL={y:2.05,v:.34}
export function malestus(s,{base,snow,g}){
  for(let i=0;i<150;i++){const a=i*2.39996,r=.9+3.1*Math.sqrt((i+.5)/150),u=Math.cos(a)*r,v=Math.sin(a)*r,h=.75*(1-((r-.9)/3.1)**1.4);boulder(s,u,g(u,v)+h-.18,v,.42+.5*s.r(),snow)}
  s.lathe(0x7d7a72,0,0,[[-base,3.4],[g(0,0)+.1,3.1],[.62,1.5]],12,.1)
  const t=Math.tan(LEAN),L=([u,y,v])=>[u,y+.6,v-y*t],P=(u,y,v)=>L([u,y,v])
  // The heavy block the frame stands on.
  const q=[[-.95,.95],[.95,.95],[.95,-.95],[-.95,-.95]];for(let i=0;i<4;i++){const [a,b]=q[i],[c,d]=q[(i+1)%4];s.quad(P(a,-.5,b),P(c,-.5,d),P(c*.92,.55,d*.92),P(a*.92,.55,b*.92),RUST,.8+.14*(i%2))}
  s.quad(...q.map(([a,b])=>P(a*.92,.55,b*.92)),RUST,1.05)
  const at=(e,f,y)=>{const k=.74-.03*y;return P(e*k,y,f*k)},bar=(a,b,r=.075)=>s.pole(RUST,a,b,r,4,.9)
  for(const e of [-1,1])for(const f of [-1,1])bar(at(e,f,.5),at(e,f,6.2),.085)
  for(const y of [5.6,6.15]){bar(at(-1.12,1,y),at(1.12,1,y));bar(at(-1.12,-1,y),at(1.12,-1,y));bar(at(1,-1.1,y),at(1,1.1,y));bar(at(-1,-1.1,y),at(-1,1.1,y))}
  bar(P(0,5.2,0),P(0,8.6,0),.06);s.pole(0x54402f,P(0,5.4,0),[0,BELL.y+.62,-BELL.v-.25],.035,5)
  // The bell hangs upright whatever leans round it.
  s.lathe(0x5b4a2c,0,-BELL.v-.25,[[BELL.y,.2],[BELL.y+.08,.185],[BELL.y+.26,.12],[BELL.y+.4,.1],[BELL.y+.47,.03]],10);s.pole(0x3c3326,[0,BELL.y-.34,-BELL.v-.25],[0,BELL.y+.1,-BELL.v-.25],.018,4)
}
// When the bell sounds: only in a strong wind, a stroke now and then, at the same moment for everybody. Time goes in slots of so many seconds; the stroke of a slot,
// seconds into it and how loud, or null.
export const SLOT=7,STRONG=.95
export function toll(slot,wind){
  if(!(wind>STRONG))return null
  const v=Math.sin(slot*78.233)*43758.5453,n=v-Math.floor(v);return n<Math.min(.7,.25+(wind-STRONG)*.9)?{after:n*6,loud:Math.min(1,.35+(wind-STRONG)*.9)}:null
}
// ---- A gun pit of the battery: a ring of concrete open behind, an earth bank round it, niches for shells, the iron ring the gun turned on, and beside it the shelter
// of its crew under earth. The sea is towards -v.
export const PIT={r:4.6,wall:.45,bank:8.6,high:1.25}
export function kahuripesa(s,{snow,g}){
  const {r,wall,bank,high}=PIT,n=22,open=.62,arc=2*Math.PI-open*2,P=(i,R,y)=>{const a=open+arc*i/n;return [Math.sin(a)*R,y,Math.cos(a)*R]},grass=snow?SNOW:0x76853f
  for(let i=0;i<n;i++){
    const k=.86+.18*s.r(),c=s.r()<.3?MOSSY:CONCRETE,out=j=>{const q=P(j,bank,0);return g(q[0],q[2])-.1}
    s.quad(P(i+1,r,-.4),P(i,r,-.4),P(i,r,high),P(i+1,r,high),c,k*.9);s.quad(P(i+1,r,high),P(i,r,high),P(i,r+wall,high),P(i+1,r+wall,high),snow?SNOW:c,k*1.1)
    s.quad(P(i,bank,out(i)),P(i+1,bank,out(i+1)),P(i+1,r+1.9,high-.04),P(i,r+1.9,high-.04),grass,.9+.14*s.r());s.quad(P(i,r+1.9,high-.04),P(i+1,r+1.9,high-.04),P(i+1,r+wall,high-.04),P(i,r+wall,high-.04),grass,.94+.1*s.r())
    if(i%4===2){const a=open+arc*(i+.5)/n;s.box(0x2b2a27,Math.sin(a)*(r-.01),.55,Math.cos(a)*(r-.01),.85,.62,.06,a)}
    const a=open+arc*(i+.5)/n,m=(r+bank-1.2)/2;stop(s,Math.sin(a)*m,Math.cos(a)*m,2*(bank-1.2)*Math.sin(arc/n/2)+.1,bank-1.2-r,high,a)
  }
  // The ends of the wall, where the way in is.
  for(const [i,e] of [[0,-1],[n,1]]){const A=P(i,r,0),C=P(i,bank,0),l=[[A[0],-.4,A[2]],[C[0],g(C[0],C[2])-.2,C[2]],[...P(i,r+1.9,high-.04)],[A[0],high,A[2]]];if(e>0)l.reverse();s.quad(...l,MOSSY,.9)}
  s.lathe(0x8f8b80,0,0,[[-.3,r-.02],[.03,r-.04]],n);s.lathe(CONCRETE,0,0,[[0,1.35],[.2,1.3]],16);for(let i=0;i<16;i++){const a=i*Math.PI/8;s.box(0x5f4434,Math.sin(a)*1.02,.25,Math.cos(a)*1.02,.07,.16,.07,a)}s.lathe(0x3a2f28,0,0,[[.2,.5],[.22,.48]],10);stop(s,0,0,2.3,2.3,.26,0)
  // The shelter: a low concrete room, its dark door towards the way in.
  const U=9.4,V=6.2,Y=g(U,V),W=ring(U-2.6,U+2.6,V-2.2,V+2.2);for(const k of 'senw'){const f=W[k];flat(s,f,0,f.l,Y-.6,Y+2.05,k==='s'?CONCRETE:MOSSY,.9)}
  const e=.35,a=[[-1,1],[1,1],[1,-1],[-1,-1]];for(let i=0;i<4;i++){const [p,q]=a[i],[x,y]=a[(i+1)%4];s.quad([U+p*(2.6+e),Y+2,V+q*(2.2+e)],[U+x*(2.6+e),Y+2,V+y*(2.2+e)],[U+x*1.5,Y+2.75,V+y*1.1],[U+p*1.5,Y+2.75,V+q*1.1],grass,.92+.08*(i%2))}
  s.quad(...a.map(([p,q])=>[U+p*1.5,Y+2.75,V+q*1.1]),grass,1.04);flat(s,W.s,2,3.2,Y-.1,Y+1.75,0x1d1b19,1,.02);flat(s,W.s,1.85,3.35,Y+1.75,Y+1.95,CONCRETE,1.1,.05);stop(s,U,V,5.2,4.4,Y+2.6,0)
}
// ---- The tower for finding the range: bare concrete, three floors, a long slit to the sea under the flat roof.
export function tulejuht(s,{base,snow}){
  const W=ring(-2.2,2.2,-2.2,2.2);for(const k of 'senw'){const f=W[k];for(let y=-base;y<9.9;y+=1.1)flat(s,f,0,f.l,y,Math.min(9.9,y+1.1),s.r()<.3?MOSSY:CONCRETE,.86+.16*s.r());flat(s,f,.3,f.l-.3,8.35,8.95,0x1f1e1c,1,.03);if(k!=='s')flat(s,f,1.9,2.5,4.4,5.3,0x1f1e1c,1,.03)}
  s.box(CONCRETE,0,10.05,0,5.2,.35,5.2);if(snow)s.box(SNOW,0,10.28,0,5.1,.12,5.1);door(s,W.s,2.2,0,.95,1.9,{trim:CONCRETE,tone:0x5f4a3c})
  for(const u of [-.3,.3])s.pole(colours.iron,[u,10.2,-1.6],[u,11.3,-1.6],.03,4)
}
// ---- The surfers' beach: a small hut of driftwood boards, the boards on their rack, a line of flags and the bench round the fire.
const DECKS=[0xe9e3d2,0xd9573c,0x3f8fa8,0xf0b93a,0xe9e3d2,0x5aa469]
export function surf(s,{base,snow,g}){
  const W=ring(-2.1,2.1,-1.5,1.5),c=snow?SNOW:0x8a8f93;for(const k of 'senw'){const f=W[k],n=Math.round(f.l/.2);for(let i=0;i<n;i++)flat(s,f,i*f.l/n,(i+1)*f.l/n,-base,2.35+(k==='e'||k==='w'?.3:0),[0x9b9182,0xa89e8d,0x8b8274][Math.floor(s.r()*3)],.86+.24*s.r())}
  for(const [e,y0,y1] of [[1,2.3,2.85],[-1,2.85,2.3]]){if(e<0)continue;s.quad([-2.5,y0,2.2],[2.5,y0,2.2],[2.5,y1,-1.9],[-2.5,y1,-1.9],c,1);s.quad([-2.5,y1-.08,-1.9],[2.5,y1-.08,-1.9],[2.5,y0-.08,2.2],[-2.5,y0-.08,2.2],0x6b5f4e,.7)}
  door(s,W.s,1,0,.9,1.9,{trim:0x6b5f4e,tone:0x3f8fa8});flat(s,W.s,2.2,3.7,.95,1.9,0x2c3a42,1,.03);s.box(0x9b9182,.85,.9,1.72,1.7,.07,.4)
  // The rack.
  for(const u of [3.4,6.6]){const y=g(u,.6);s.pole(0x8b8472,[u,y-.3,.6],[u,y+1.55,.6],.06,5)}{const y=Math.max(g(3.4,.6),g(6.6,.6));s.pole(0x8b8472,[3.2,y+1.4,.6],[6.8,y+1.4,.6],.05,5);stop(s,5,.75,3.6,.7,y+1.9,0)
    DECKS.forEach((t,i)=>{const u=3.65+i*.52,n=8,l=2.15+.25*(i%3),P=(k,o)=>{const h=k/n,w=.27*Math.sin(Math.PI*Math.min(1,.12+h*.95))**.6;return [u+o*w,y-.02+h*l*.97,1.12-h*.42-l*.02]};for(let k=0;k<n;k++){s.quad(P(k,-1),P(k,1),P(k+1,1),P(k+1,-1),t,1.02);const B=q=>[q[0],q[1],q[2]-.06];s.quad(B(P(k,1)),B(P(k,-1)),B(P(k+1,-1)),B(P(k+1,1)),t,.7)}s.pole(0x4a4038,[u,y+.1,1.1],[u,y+l*.9,.73],.018,3)})}
  // Two flags that say where the current runs.
  for(const [u,t] of [[-5.5,0xd03a2c],[9.5,0xd03a2c]]){const y=g(u,3);s.pole(0xd8d4c8,[u,y-.4,3],[u,y+4.2,3],.035,5);for(const f of [0,1]){const q=[[u,y+3.5,3],[u+1.05,y+3.6,3.12],[u+1.05,y+4.15,3.1],[u,y+4.15,3]];if(f)q.reverse();s.quad(...q,t,1)}stop(s,u,3,.14,.14,y+4,0)}
  // The fire and the logs round it.
  {const u=-4.6,v=5.5,y=g(u,v);for(let i=0;i<9;i++){const a=i*.698;boulder(s,u+Math.cos(a)*.62,g(u+Math.cos(a)*.62,v+Math.sin(a)*.62)-.03,v+Math.sin(a)*.62,.28,snow)}for(let i=0;i<4;i++){const a=i*.8;s.pole(0x2b241e,[u-Math.cos(a)*.35,y+.06,v-Math.sin(a)*.35],[u+Math.cos(a)*.35,y+.14,v+Math.sin(a)*.35],.05,5)}
    for(const a of [.4,2.4,4.6]){const x=u+Math.cos(a)*1.9,w=v+Math.sin(a)*1.9,h=g(x,w)+.24,l=.95,p=-Math.sin(a)*l,q=Math.cos(a)*l;s.pole(snow?SNOW:0xa79f90,[x-p,h,w-q],[x+p,h,w+q],.22,7,1,true);s.pole(0xa79f90,[x+p,h,w+q],[x-p,h,w-q],.215,7,1,true);stop(s,x,w,1.9,.44,h+.22,Math.atan2(-q,p))}}
}
