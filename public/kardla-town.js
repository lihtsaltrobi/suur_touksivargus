// B2378: more of Kärdla (kardla-place.js: where; kardla-houses.js: how a house is drawn and what env holds): the bus station, the pharmacy, the other houses
// of Keskväljak, the pavilions of the market and the song stage in the park. Pure geometry of town-kit.js.
import * as K from './town-kit.js'
import {lean} from './kardla-houses.js'
const {white,GLASS,SNOW}=K
const row=(k,us,y,w,h,o={})=>us.map(u=>[k,u,y,w,h,'pane',o])
// A round window.
function porthole(s,f,d,y,r,trim){const n=10,P=(a,q,o)=>f.P(d+Math.cos(a)*q,y+Math.sin(a)*q,o);for(let i=0;i<n;i++){const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;s.tri(f.P(d,y,.09),P(a,r,.09),P(b,r,.09),GLASS);s.quad(P(a,r,.1),P(a,r+.13,.1),P(b,r+.13,.1),P(b,r,.1),trim)}for(const a of [0,Math.PI/4,Math.PI/2,Math.PI*.75])s.pole(trim,P(a,r,.1),P(a+Math.PI,r,.1),.018,3)}

// The bus station: pale blue boards under a hipped roof of dark red tiles that comes down over an open waiting porch on white posts.
export function bussijaam(s,e){
  const {base,snow}=e,c=0xa9bccb,roof=0x7d3b33,W=K.house(s,{cu:3.6,cv:4.95,l:12.4,d:4.9,h:2.85,foot:.18,paint:c,
    open:[...row('s',[-.6,6.6],.95,1.95,1.5,{cols:4,rows:2}),['e',4.6,.18,1.1,2.15,'door',{tone:0x5d6a74}],...row('e',[6.5],1.1,.9,1.3)]},base,snow)
  porthole(s,W.s,W.s.at(3.1),1.75,.42,white)
  // The porch: a back wall with small high windows, a bench along it, posts with two arms under the eaves.
  const P=K.ring(-10,-2.6,2.9,7.4);s.box(0xa59e8f,-6.3,.09-base/2,5.15,7.4,.18+base,4.5)
  {const f=K.face([-10,3.1],[-2.6,3.1]);K.boarded(s,f,0,f.l,.18,3.03,c);for(const d of [1,2.8,4.6,6.4])K.pane(s,f,d,1.95,1,.6,{cols:3,rows:1});s.box(0x6c7f8d,-6.3,.62,3.55,6.9,.06,.42);for(const u of [-9.4,-6.3,-3.2])s.box(0x6c7f8d,u,.4,3.55,.08,.45,.36)
    const b=K.face([-2.6,3],[-10,3]);K.boarded(s,b,0,b.l,-base,3.03,c);const q=K.face([-10,2.9],[-10,3.1]);K.boarded(s,q,0,q.l,.18,3.03,c,'up')}
  for(const u of [-9.85,-7.45,-5.05,-2.75]){s.box(white,u,1.6,7.2,.14,2.85,.14);for(const g of [-1,1])if(u+g*.5>-10.3&&u+g*.5<-2.3)s.pole(white,[u,2.3,7.2],[u+g*.55,2.95,7.2],.045,4)}s.box(white,-9.85,1.6,5.2,.14,2.85,.14);K.plate(s,P.s,0,P.s.l,2.86,3.03,white,.06)
  s.quad([-10,3.02,7.4],[-10,3.02,3],[-2.6,3.02,3],[-2.6,3.02,7.4],0xd9d6ca,.8)
  K.roof(s,{cv:5,l:20,d:4.9,y:3.03,rise:2.55,ends:[[3.4,0],[3.4,0]],over:.55,out:.55,tone:roof,snow})
  // The wing behind, and the tall dormer over the street side under a hip of its own.
  K.house(s,{cu:3.35,cv:-2.5,l:10,d:9.9,h:2.85,foot:.18,rise:2.9,turn:1,ends:[[0,0],[3.2,0]],paint:c,tone:roof,out:.5,open:[...row('e',[-5,-1.6],1,1.1,1.4),...row('w',[-5,-1.6],1,1.1,1.4),...row('n',[1,5.6],1,1.1,1.4)]},base,snow)
  K.dormer(s,{u:3.2,v:6.6,w:3.3,y0:3.9,y1:5.5,rise:1.75,deep:4.2,c,tone:roof,snow,hip:1.7,windows:[[1.65,4.15,1.5,1.3,{cols:4,rows:2}]]})
  K.chimney(s,5.6,1.5,4.6,6.9,{w:.6,d:.6})
  e.sign('KÄRDLA BUSSIJAAM',-6.3,2.6,7.32,3.2,.34,'#f2f1ec','#2f5f86');e.lamp(-7.6,2.9,5.2,.5,.06,.2);e.lamp(-4.6,2.9,5.2,.5,.06,.2)
}
// The pharmacy: a long yellow house of two storeys with a stair tower over its door in the middle, its frames the colour of brick.
export function apteek(s,e){
  const {base,snow}=e,c=0xc9b25e,t=0x9a6650,tin=0xa3abb0,W=K.house(s,{l:21.6,d:11,h:5.7,foot:.45,rise:2.5,ends:[[4.6,0],[4.6,0]],paint:c,lay:'up',trim:t,corners:t,band:t,upper:{from:2.95},kind:'tin',tone:tin,edge:0xb9a56a,over:.7,out:.7,
    open:[...[...row('s',[-9.1,-6.2,-3.4,3.4,6.2,9.1],1.2,1.6,1.45,{cols:3,rows:2}),...row('s',[-9.1,-6.2,-3.4,3.4,6.2,9.1],4.15,1.6,1.4,{cols:3,rows:2})],...row('w',[-3,0,3],1.25,1.2,1.5),...row('e',[-3,0,3],1.25,1.2,1.5),...row('w',[-3,0,3],4.15,1.2,1.4),...row('e',[-3,0,3],4.15,1.2,1.4),...row('n',[-8.4,-5,-1.6,1.8,5.2,8.6],1.25,1.2,1.45),...row('n',[-8.4,-5,-1.6,1.8,5.2,8.6],4.15,1.2,1.4)],stacks:[[-4.6,.3,.1,{tone:white}],[4.6,.3,.1,{tone:white}]]},base,snow)
  K.plate(s,W.s,0,W.s.l,1,1.1,t,.06)
  const B=K.ring(-1.7,1.7,5.5,6.35),H=8.1;for(const k of ['s','e','w']){const f=B[k];K.flat(s,f,0,f.l,-base,.45,0xa59e8f);K.boarded(s,f,0,f.l,.45,H,c,'up');for(const d of [0,f.l])K.plate(s,f,d?d-.15:-.05,d?d+.05:.15,.45,H,t,.06)}
  {const b=K.ring(-1.7,1.7,1.2,5.5);for(const k of ['e','w','n'])K.boarded(s,b[k],0,b[k].l,5.9,H,c,'up')}
  const f=B.s,m=1.7;K.door(s,f,m,.45,1.9,2.2,{trim:t,tone:0xa77f68});for(const q of [-.5,.5]){K.pane(s,f,m+q,3.75,.62,1.7,{trim:t,cols:1,rows:2});K.pane(s,f,m+q,6,.62,1.55,{trim:t,cols:2,rows:3})}
  K.roof(s,{cv:3.8,turn:1,l:5.2,d:3.4,y:H,rise:.55,ends:[[0,0],[0,0]],over:.45,out:.4,kind:'tin',tone:tin,snow,edge:0xe2dccb});K.gable(s,f,H,.55,{c})
  K.steps(s,f,m,.45,5,3,{tone:0xa8a398,deep:.36,rise:.15});for(const q of [-1.45,1.45]){const d=m+q,r=f.P(d,0,.7);K.stop(s,r[0],r[2],.1,1.15,1.35,f.a);s.pole(0x45484b,f.P(d,1.35,.15),f.P(d,.9,1.25),.03,4);s.pole(0x45484b,f.P(d,.9,1.25),f.P(d,-.1,1.25),.03,4)}
  e.sign('ROHUPOISI APTEEK',0,3.16,6.46,3.1,.42,'#8a2f2a','#fdf6e6')
}
// The shop on the corner of the square: a long front of glass under a white band, a tower of stairs at its end.
export function kauplus(s,e){
  const {base,snow}=e,c=0xd9d6cc,f=K.ring(-20.6,17.2,-13.3,9.95),H=7.2;for(const k of 'senw'){const w=f[k];K.flat(s,w,0,w.l,-base,.3,0x8f8c86,1,.04);K.flat(s,w,0,w.l,.3,H,c,k==='n'?.94:1);K.plate(s,w,-.1,w.l+.1,H-.15,H+.15,0x6d7478,.12)}
  s.quad([-20.6,H,9.95],[17.2,H,9.95],[17.2,H,-13.3],[-20.6,H,-13.3],snow?SNOW:0x8d9296)
  // Glass of two storeys between white posts, a red band over it.
  const S=f.s;for(const [a,b] of [[2.2,S.at(10)]]){K.flat(s,S,a,b,.45,3.1,GLASS,1.5,.03);K.flat(s,S,a,b,3.75,6.1,GLASS,1.25,.03);const n=12;for(let i=0;i<=n;i++){const d=a+(b-a)*i/n;K.plate(s,S,d-.07,d+.07,.45,6.15,white,.09)}for(const y of [1.3,4.6])K.flat(s,S,a,b,y-.03,y+.03,white,1,.07);K.plate(s,S,a-.1,b+.1,3.1,3.75,0xb5352f,.16)}
  for(let i=0;i<9;i++)K.pane(s,f.w,2+i*2.4,4.1,1.5,1.3,{rows:1});for(let i=0;i<12;i++)K.pane(s,f.n,2.5+i*3,4.1,1.6,1.3,{rows:1});K.door(s,f.n,8,.3,2.6,2.6,{kind:'slant',tone:0x77706a});K.door(s,f.n,20,.3,2.6,2.6,{kind:'slant',tone:0x77706a})
  const q=K.ring(10.9,15.6,9.8,13.3);for(const k of ['s','e','w']){const w=q[k];K.flat(s,w,0,w.l,-base,.3,0x8f8c86);K.flat(s,w,0,w.l,.3,3.1,GLASS,1.5);for(let i=0;i<=4;i++){const d=w.l*i/4;K.plate(s,w,Math.max(0,d-.06),Math.min(w.l,d+.06),.3,3.1,white,.05)}K.plate(s,w,-.3,w.l+.3,3.1,3.5,0xb5352f,.3)}s.quad([10.6,3.5,13.6],[15.9,3.5,13.6],[15.9,3.5,9.9],[10.6,3.5,9.9],snow?SNOW:0x8d9296);K.door(s,q.s,2.35,.15,2,2.4,{kind:'glass',tone:0xd9d9d4});K.steps(s,q.s,2.35,.15,3,1)
  const r=K.ring(17.2,20.5,-8.9,7.7);for(const k of ['s','e','n']){const w=r[k];K.flat(s,w,0,w.l,-base,5.2,0xbfb9ab);K.plate(s,w,-.1,w.l+.1,5.1,5.35,0x6d7478,.1)}s.quad([17.2,5.2,7.7],[20.5,5.2,7.7],[20.5,5.2,-8.9],[17.2,5.2,-8.9],snow?SNOW:0x8d9296)
  for(const [u,v] of [[-9,-4],[2,-6],[9,1]])s.box(0xb7bcbf,u,H+.55,v,2.6,1.1,1.8)
  e.sign('HIIU KAUP',-5,6.72,10.02,5.2,.8,'#b5352f','#ffffff');e.sign('KOHVIK TEISEL KORRUSEL',-5,3.42,10.17,5,.4,'#b5352f','#fbe9cf')
}
// Offices and the savings bank: grey slats and tall glass under two roofs that lean against each other.
export function kontorid(s,e){
  const {base,snow}=e,c=0x8f9596,pale=0xd8d9d4,main=K.ring(-16.3,12.7,-10.6,.5),low=K.ring(-8.8,12.6,.5,5.6)
  const part=(R,keys,h)=>{for(const k of keys){const f=R[k],n=Math.max(2,Math.round(f.l/2.3)),w=f.l/n;K.flat(s,f,0,f.l,-base,.3,0x77756f,1,.03);K.boarded(s,f,0,f.l,.3,h,c,'up');for(let i=0;i<n;i++)if((i*7+f.l|0)%5!==2){const d=(i+.5)*w;K.flat(s,f,d-w*.3,d+w*.3,.5,h-.9,GLASS,1.15+.2*s.r(),.05);for(const q of [-.3,0,.3])K.plate(s,f,d+w*q-.04,d+w*q+.04,.5,h-.9,pale,.09);K.plate(s,f,d-w*.3,d+w*.3,3.05,3.5,pale,.08)}K.plate(s,f,-.1,f.l+.1,h-.35,h,pale,.16)}}
  part(main,['n','w','e'],8);part(low,['s','w','e'],6.2);K.flat(s,main.s,0,main.s.l,6,8,pale)
  // The high roof falls to the back, the low one to the square.
  const C=snow?SNOW:0xa9afb2,slab=(u0,u1,v0,v1,y0,y1)=>{s.quad([u0,y1,v1],[u1,y1,v1],[u1,y0,v0],[u0,y0,v0],C);s.quad([u0,y1-.3,v1],[u1,y1-.3,v1],[u1,y1,v1],[u0,y1,v1],pale);s.quad([u1,y0-.3,v0],[u0,y0-.3,v0],[u0,y0,v0],[u1,y0,v0],pale,.9);s.quad([u1,y1-.3,v1],[u1,y0-.3,v0],[u1,y0,v0],[u1,y1,v1],pale,.95);s.quad([u0,y0-.3,v0],[u0,y1-.3,v1],[u0,y1,v1],[u0,y0,v0],pale,.95);s.quad([u0,y0-.3,v0],[u1,y0-.3,v0],[u1,y1-.3,v1],[u0,y1-.3,v1],pale,.7)}
  slab(-16.9,13.3,-11.2,1.1,8.1,9.3);slab(-9.4,13.2,.5,6.3,6.9,6.35)
  {const g=K.ring(-16.3,12.7,-10.6,.5);s.tri(g.e.P(g.e.l,8),g.e.P(0,8),g.e.P(0,9.1),c);s.tri(g.w.P(0,8),g.w.P(g.w.l,8),g.w.P(g.w.l,9.1),c)}
  K.door(s,low.s,low.s.at(-5.8),.15,2,2.4,{kind:'glass',tone:0xd9d9d4});K.plate(s,low.s,low.s.at(-7.6),low.s.at(-4),2.95,3.15,0x3f5f4c,1.1);K.steps(s,low.s,low.s.at(-5.8),.15,2.8,1)
  for(const k of [0,1,2])s.box(0x26303a,-9+k*5,9.02+.02*k,-4.6,3.6,.08,1.8,0,0) // panels of the sun on the roof
  e.sign('HIIU HOIUS',-5.8,3.55,5.76,3.3,.55,'#3f5f4c','#f3efe0')
}
// The white house beside it, its entrance under an arch.
export function valge(s,e){
  const {base,snow}=e,c=0xe4e2da,W=K.house(s,{cv:1.2,l:17.4,d:12,h:3.1,foot:.35,rise:4.1,ends:[[2,.5],[2,.5]],paint:c,lay:'smooth',corners:0xd2cfc4,tone:0x554a46,out:.5,
    open:[...row('s',[-6.9,-4,4,6.9],1.1,1.3,1.5,{rows:2}),...row('n',[-7,-4,-1,5.6],1.1,1.3,1.5,{rows:2}),...row('w',[-1.6,1.4,4.4],1.1,1.2,1.5,{rows:2}),...row('e',[-1.6,1.4,4.4],1.1,1.2,1.5,{rows:2}),['w',1.2,4.3,1.3,1.2],['e',1.2,4.3,1.3,1.2]],stacks:[[-2.5,1,.3],[4.5,1,.3]]},base,snow)
  const g=K.ring(-2,2,6.9,8.1);for(const k of ['s','e','w']){const f=g[k];K.flat(s,f,0,f.l,-base,4,c)}K.gable(s,g.s,4,1.7,{c,lay:'smooth'});K.roof(s,{cv:5.9,turn:1,l:4.5,d:4,y:4,rise:1.7,over:.3,out:.3,tone:0x554a46,snow})
  K.arched(s,g.s,2,.35,2,3.1,{trim:0xb9b4a6,bars:false,glass:0x4a4f52});K.door(s,g.s,2,.35,1.5,2.05,{tone:0x6d4a33,o:.1});K.steps(s,g.s,2,.35,3,2);e.lamp(0,3.75,8.2,.16,.24,.14);return W
}
// The pavilions of the market: small houses of boards, each under a low roof of its own to four sides, with a hatch and a shelf to the yard.
const pavilion=(c,tone,l,d,{kind='sheet',sides=['s'],h=2.5}={})=>(s,e)=>{
  const {base,snow}=e,hip=Math.min(l,d)/2,W=K.house(s,{l,d,h,foot:.18,rise:1.25,ends:[[hip,0],[hip,0]],paint:c,lay:'up',kind,tone,edge:0x6d5b45,over:.65,out:.65,corners:0xd9d2c0,
    open:[['n',l*.2,.18,.95,2,'door',{tone:0x77664c}],['n',-l*.22,1.15,1,1],['w',0,1.15,1.1,1],['e',0,1.15,1.1,1]]},base,snow)
  for(const k of sides){const f=W[k],m=f.l/2,w=f.l*.62;K.flat(s,f,m-w/2,m+w/2,1.05,2.2,0x3b342c,1,.05);K.plate(s,f,m-w/2-.1,m+w/2+.1,.95,1.05,0x9a7b55,.5);for(const q of [-.5,0,.5])K.plate(s,f,m+w*q-.05,m+w*q+.05,1.05,2.2,0xd9d2c0,.07)
    {const q=f.P(m,0,.25);K.stop(s,q[0],q[2],w+.2,.5,1.05,f.a)}
    for(let i=0;i<Math.round(w/.42);i++){const q=f.P(m-w/2+.25+i*.42,1.13,.28);s.box([0xc7452f,0xe0a02e,0x6f9a3c,0x8d5a37,0xe9e2cf][(i*3+(l*10|0))%5],q[0],q[1],q[2],.3,.16,.26,f.a)}
    const u=f.P(m,2.33,.45);s.quad(f.P(m-w/2-.1,2.25,.9),f.P(m+w/2+.1,2.25,.9),f.P(m+w/2+.1,2.5,0),f.P(m-w/2-.1,2.5,0),snow?SNOW:0xb9472f,1);s.quad(f.P(m+w/2+.1,2.22,.9),f.P(m-w/2-.1,2.22,.9),f.P(m-w/2-.1,2.47,0),f.P(m+w/2+.1,2.47,0),0x8d6a50,.8)}
}
export const turg1=(s,e)=>{pavilion(0x8d9a62,0x7b6a5f,9.8,8.3,{sides:['s','e']})(s,e)}
export const turg2=(s,e)=>{pavilion(0xb98f52,0x5f6a63,7.3,6.7)(s,e)}
export const turg3=(s,e)=>{pavilion(0x9c5f42,0x7b6a5f,7.9,7)(s,e)}
export const turg4=(s,e)=>{pavilion(0xc2b184,0x6b4a40,7.1,5.5)(s,e)}
export const turg5=(s,e)=>{pavilion(0x6f8a7c,0x7b6a5f,4.9,4.5)(s,e)}
export const turg6=(s,e)=>{pavilion(0xb98f52,0x6b4a40,8,6.7,{sides:['s','w']})(s,e)}
export const turg7=(s,e)=>{pavilion(0x8a6a48,0x5f6a63,10.8,3.8)(s,e)}
// The stage of the town park: a low round floor of dark boards on steps, two wings of turquoise boards, rows of turquoise benches on blocks of wood before it.
export const rows=Array.from({length:11},(_,i)=>{const v=13+i*2.35,w=8.6+i*.5;return [[-w-1.4-4.5,-w-1.4,v+1.1],[-w,w,v],[w+1.4,w+5.9,v+1.1]].slice(...(i<8?[0,3]:[1,2]))}).flat()
export function laululava(s,e){
  const {base,snow}=e,wood=0x4b423b,blue=0x4fa8a4,n=20;s.lathe(wood,0,0,[[-base,8.6],[.24,8.6],[.25,8],[.48,8],[.49,7.4],[.72,7.4],[.73,.02]],n)
  for(let i=0;i<14;i++){const u=-6.5+i,l=Math.sqrt(Math.max(.5,7.1**2-u*u));s.box(snow?SNOW:0x5c524a,u,.74,0,.94,.05,l*2,0,0,.9+.15*s.r())}
  for(const g of [-1,1]){const A=g<0?[-7.9,-1]:[2.6,-4.9],B=g<0?[-2.6,-4.9]:[7.9,-1];for(const f of [K.face(A,B),K.face(B,A)]){const front=f.P(0,0,1)[2]>f.P(0,0,0)[2],hi=d=>{const t=front?d/f.l:1-d/f.l,q=g<0?t:1-t;return 3.1+.5*q+(q>.8?1:0)},m=22;for(let i=0;i<m;i++){const a=f.l*i/m,b=f.l*(i+1)/m,y=hi((a+b)/2);s.quad(f.P(a,.6,.06),f.P(b,.6,.06),f.P(b,y,.06),f.P(a,y,.06),blue,i%2?.9:1)}}
    K.stop(s,(A[0]+B[0])/2,(A[1]+B[1])/2,6.6,.3,4,Math.atan2(A[1]-B[1],B[0]-A[0]));for(let i=0;i<4;i++){const u=A[0]+(B[0]-A[0])*(i+.5)/4,v=A[1]+(B[1]-A[1])*(i+.5)/4;s.pole(0x5a4a3a,[u,.7,v-.15],[u+.1*g,.7,v-1.7],.07,4);s.pole(0x5a4a3a,[u,2.7,v-.15],[u+.1*g,.5,v-1.7],.06,4)}}
  for(const [a,b,v] of rows){K.stop(s,(a+b)/2,v,b-a,.5,e.g((a+b)/2,v)+.5,0);const k=Math.max(2,Math.round((b-a)/2.6));for(let i=0;i<k;i++){const u=a+(b-a)*(i+.5)/k;s.lathe(0x6d5842,u,v,[[e.g(u,v)-.3,.17],[e.g(u,v)+.42,.16],[e.g(u,v)+.43,.01]],6)}
    const m=Math.max(1,Math.round((b-a)/4));for(let i=0;i<m;i++){const p=a+(b-a)*i/m,q=a+(b-a)*(i+1)/m,yp=e.g(p,v)+.45,yq=e.g(q,v)+.45;for(const z of [-.13,.13])for(const [t,w] of [[.05,.11]]){const P=(u,y,o)=>[u,y,v+z+o];s.quad(P(p,yp+t,w),P(q,yq+t,w),P(q,yq+t,-w),P(p,yp+t,-w),snow?SNOW:blue,.95+.1*s.r());s.quad(P(p,yp,w),P(q,yq,w),P(q,yq+t,w),P(p,yp+t,w),blue,.82);s.quad(P(q,yq,-w),P(p,yp,-w),P(p,yp+t,-w),P(q,yq+t,-w),blue,.75)}}}
  for(const u of [-5.2,5.2])e.lamp(u,2.9,-2.75,.5,.2,.12)
}
// The tourist information of the square: a low pavilion of pale boards with a deep eave.
export function info(s,e){
  const {base,snow}=e;K.house(s,{l:11.7,d:4.2,h:2.5,foot:.15,rise:.9,ends:[[2.1,0],[2.1,0]],paint:0x9c7a55,lay:'up',kind:'tin',tone:0x5d666b,edge:0x4c4f50,over:.9,out:.9,corners:0x6b5138,open:[...row('s',[-4.2,-2,2.2,4.4],.7,1.7,1.6,{rows:1}),['s',.1,.15,1.1,2.15,'door',{kind:'glass',tone:0x6b5138}],...row('n',[-4,4],1.2,1.2,1,{rows:1})]},base,snow)
  e.sign('HIIUMAA INFO',-3.1,2.5,2.2,2.6,.36,'#2f6b4f','#f6f2e4');e.sign('i',4.9,2.5,2.2,.4,.36,'#2f5f86','#ffffff')
}
// What stands on the square: the fountain, two taps of artesian water, the children's boat, benches, tubs.
export function valjak(s,e){
  const y=(u,v)=>e.g(u,v),snow=e.snow,stone=0xa9a49a
  {const u=12,v=3,b=y(u,v);s.lathe(stone,u,v,[[b-.5,2.3],[b+.45,2.3],[b+.5,2.05],[b+.3,1.95]],14);s.lathe(snow?SNOW:0x6fa3b8,u,v,[[b+.3,2],[b+.33,.3]],14);s.lathe(stone,u,v,[[b+.2,.42],[b+.95,.3],[b+1.1,.85],[b+1.2,.8]],10);if(!snow){s.lathe(0xcfe6ef,u,v,[[b+1.2,.16],[b+1.9,.1],[b+2.25,.02]],6);for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),q=Math.sin(a);s.pole(0xd6eaf2,[u+c*.1,b+2.1,v+q*.1],[u+c*.75,b+1.75,v+q*.75],.03,3);s.pole(0xd6eaf2,[u+c*.75,b+1.75,v+q*.75],[u+c*1.15,b+.35,v+q*1.15],.025,3)}}}
  for(const [u,v] of [[-8,-8],[3,-13]]){const b=y(u,v);s.box(stone,u,b+.45,v,.42,1.1,.42);s.box(0x8a8578,u,b+1.05,v,.56,.12,.56);s.pole(0x6b7072,[u,b+.8,v+.2],[u,b+.74,v+.42],.035,6);s.pole(0x6b7072,[u,b+.74,v+.42],[u,b+.62,v+.44],.03,6);s.lathe(0x8f8a80,u,v+.55,[[b-.1,.36],[b+.12,.38],[b+.1,.28],[b+.04,.05]],8);if(!snow)s.pole(0xd6eaf2,[u,b+.63,v+.44],[u,b+.1,v+.5],.016,4)}
  // The little ship: planks, a mast, a white sail, a string of flags.
  {const u=-1.5,v=-24,b=y(u,v),n=7,h=i=>({w:1.15*Math.sin(Math.PI*(.12+.76*i/n))**.7,x:-2.7+5.4*i/n,t:.9+.35*(2*i/n-1)**2});for(let i=0;i<n;i++){const p=h(i),q=h(i+1);for(const g of [-1,1]){const a=[[u+p.x,b+.05,v+g*p.w*.45],[u+q.x,b+.05,v+g*q.w*.45],[u+q.x,b+q.t,v+g*q.w],[u+p.x,b+p.t,v+g*p.w]];s.quad(...(g>0?a:a.slice().reverse()),i%2?0xe6e3da:0xdedbd1);const k=[[u+p.x,b+.35,v+g*p.w*.9],[u+q.x,b+.35,v+g*q.w*.9],[u+q.x,b+q.t,v+g*q.w*.99],[u+p.x,b+p.t,v+g*p.w*.99]];s.quad(...(g>0?k.slice().reverse():k),0x8a3a34,.9)}s.quad([u+p.x,b+.36,v+p.w*.9],[u+q.x,b+.36,v+q.w*.9],[u+q.x,b+.36,v-q.w*.9],[u+p.x,b+.36,v-p.w*.9],snow?SNOW:0xa98a62)}
    for(const [i,g] of [[0,-1],[n,1]]){const p=h(i),a=[[u+p.x,b+.05,v-p.w*.45],[u+p.x,b+.05,v+p.w*.45],[u+p.x,b+p.t,v+p.w],[u+p.x,b+p.t,v-p.w]];s.quad(...a,0xdedbd1);s.quad(...a.slice().reverse(),0xdedbd1,.85)}
    s.pole(0x6b5138,[u+.2,b+.3,v],[u+.2,b+5,v],.06,6);s.pole(0x6b5138,[u+.2,b+1.3,v],[u-1.9,b+1.5,v],.04,5);for(const q of [[[u+.1,b+1.45,v],[u+.1,b+4.7,v],[u-1.85,b+1.6,v]],[[u+.35,b+4.5,v],[u+.35,b+1.4,v],[u+2.5,b+1.5,v]]]){s.tri(...q,0xf0eee6);s.tri(...q.slice().reverse(),0xf0eee6,.94)}
    for(let i=0;i<7;i++){const t=(i+.5)/7,x=u+.2+(i%2?1:-1)*0+2.4*t,yy=b+5-3.3*t,f=[[x,yy,v+.04],[x+.24,yy-.3,v+.04],[x+.06,yy-.42,v+.04]],c=[0xc8352f,0x2f5f9a,0xe7b62c,0x3f8a4f][i%4];s.tri(...f,c);s.tri(...f.reverse(),c)}}
  for(const [u,v,a] of [[8.2,3,Math.PI/2],[15.8,3,-Math.PI/2],[12,7.2,Math.PI],[3.5,-20,0]])K.bench(s,u,y(u,v),v,a)
  for(const [u,v] of [[8.6,7],[15.4,7],[8.6,-1],[15.4,-1]])K.tub(s,u,y(u,v),v,{snow})
}
