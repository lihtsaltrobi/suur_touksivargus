// B2378: the houses of Hiiumaa outside Kärdla, each in its own frame (hiiu-place.js lots: u along its front, v out of it, y up from its floor). Drawn from the parts of
// town-kit.js. env: {base: how deep the foot goes, snow, g(u,v): the ground there, sign, lamp}. Pure geometry: no three.js; tests/hiiumaa.test.mjs.
import {thatch,stoneFence,colours} from './old-farm-kit.js'
import {SNOW,ring,flat,plate,pane,arched,door,steps,stop} from './town-kit.js'
import {cross} from './hiiu-things.js'

const LIME=0xe6e2d6,STAIN=0xcdc6b4,SHINGLE=0x85817a
// Limewashed field stone: the coat in big uneven pieces, one darker where the wall shows through.
export function washed(s,f,d0,d1,y0,y1,c=LIME,o=0,worn=.16){
  const n=Math.max(1,Math.round((d1-d0)/1.1)),m=Math.max(1,Math.round((y1-y0)/.95)),P=[];for(let j=0;j<=m;j++)P.push(Array.from({length:n+1},(_,i)=>f.P(d0+(d1-d0)*i/n,y0+(y1-y0)*j/m,o+(i&&i<n&&j&&j<m?.05*s.r():0))))
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)s.quad(P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i],s.r()<worn*(j?1:2)?STAIN:c,.94+.09*s.r())
}
// Four walls that lean in by `in` from y0 to y1.
function taper(s,[u0,u1,v0,v1],y0,y1,inset,c,worn){
  const m=Math.max(1,Math.round((y1-y0)/1)),at=(j)=>{const t=j/m*inset;return ring(u0+t,u1-t,v0+t,v1-t)}
  for(let j=0;j<m;j++){const A=at(j),B=at(j+1),ya=y0+(y1-y0)*j/m,yb=y0+(y1-y0)*(j+1)/m;for(const k of 'senw'){const a=A[k],b=B[k],n=3;for(let i=0;i<n;i++)s.quad(a.P(a.l*i/n,ya),a.P(a.l*(i+1)/n,ya),b.P(b.l*(i+1)/n,yb),b.P(b.l*i/n,yb),s.r()<worn?STAIN:c,.93+.1*s.r())}}
}
// A roof of four slopes through [y, half its width]… in rows of shingles round cu,cv.
export function pyramid(s,cu,cv,rings,c,{snow=false,row=.42}={}){
  const P=(y,h)=>[[cu-h,y,cv+h],[cu+h,y,cv+h],[cu+h,y,cv-h],[cu-h,y,cv-h]]
  for(let j=1;j<rings.length;j++){
    const [ya,a]=rings[j-1],[yb,b]=rings[j],n=Math.max(1,Math.round(Math.hypot(yb-ya,b-a)/row))
    for(let i=0;i<n;i++){const t=i/n,q=(i+1)/n,A=P(ya+(yb-ya)*t,a+(b-a)*t+.035),B=P(ya+(yb-ya)*q,a+(b-a)*q);for(let k=0;k<4;k++){const e=(k+1)%4;s.quad(A[k],A[e],B[e],B[k],snow&&(j<2||k===1)?SNOW:c,.82+.3*s.r())}}
  }
  const [y,h]=rings[0],U=P(y-.02,h+.035);s.quad(U[3],U[2],U[1],U[0],0x5a4a3c,.7)
}
// ---- The chapel of Kassari: limewashed stone under reed, its tower leaning in to a flared roof of shingles; the vestry behind, graves round it, a stone fence to the road.
export function kabel(s,{base,snow,g}){
  const N=ring(-4.3,4.3,-6.7,6.6),wall=3.1,rise=4.3
  for(const k of 'senw'){const f=N[k];washed(s,f,0,f.l,-base,wall)}
  // The gables, up to the reed.
  for(const k of ['s','n']){const f=N[k],n=8;for(let i=0;i<n;i++){const a=f.l*i/n,b=f.l*(i+1)/n,h=d=>wall+rise*(1-Math.abs(d/f.l*2-1))-.05;s.quad(f.P(a,wall),f.P(b,wall),f.P(b,h(b)),f.P(a,h(a)),s.r()<.2?STAIN:LIME,.94+.08*s.r())}}
  const at=s.at.length;thatch(s,13.3,8.6,wall,rise,{hip:0,snow,over:.5,moss:.5});turned(s,at,-.05)
  const win={trim:0xd6d0c0,rim:.09,bars:false}
  for(const k of ['e','w'])for(const v of [-4.2,.4,3.9]){const f=N[k];if(k==='e'&&v<-4)continue;arched(s,f,f.at(v),1,.72,1.25,win);bars(s,f,f.at(v),1,.72,1.25)}
  for(const u of [-1.9,1.9]){arched(s,N.n,N.n.at(u),1,.8,1.45,win);bars(s,N.n,N.n.at(u),1,.8,1.45)}
  pane(s,N.n,N.n.at(0),5.1,.5,.7,{trim:0x8a744e,cols:1,rows:1,sill:false,glass:0x9a8250})
  // The tower: a broader foot, then walls that lean in.
  const T=[-2.15,2.15,5,9.05];taper(s,T,-base,3.3,.12,LIME,.24);taper(s,[-1.95,1.95,5.2,8.85],3.3,9.5,.42,LIME,.18)
  const top=ring(-1.95,1.95,5.2,8.85),foot=ring(...T);for(const k of 'senw'){const f=foot[k];s.quad(f.P(.1,3.3,-.12),f.P(f.l-.1,3.3,-.12),f.P(f.l-.2,3.42,-.24),f.P(.2,3.42,-.24),STAIN,1.05)}
  arched(s,foot.s,2.15,-.05,1.55,2.35,{trim:STAIN,glass:0x4a2c24,rim:.14,bars:false,o:.02});flat(s,foot.s,2.13,2.17,0,2.2,0x2b1a15,1,.075);s.box(0xb9b5a8,0,-.1,9.45,2.2,.28,.9);stop(s,0,9.45,2.2,.9,.04,0)
  const inn=y=>-.42*(y-3.3)/6.2+.05
  for(const k of 'sew'){const f=top[k],d=f.l/2;arched(s,f,d,7.7,.72,1.15,{...win,glass:0x6a4330,o:inn(8.3)})}
  arched(s,top.s,1.95,4.1,.32,.6,{...win,glass:0x33251d,o:inn(4.4)});arched(s,top.e,1.8,5.9,.28,.4,{...win,glass:0x33251d,o:inn(6.1)})
  pyramid(s,0,7.02,[[9.45,2.05],[10.15,1.12],[14.1,.07]],SHINGLE,{snow})
  s.pole(0x33312e,[0,14,7.02],[0,15.1,7.02],.025,4);s.quad([.04,14.72,7.02],[.62,14.76,7.02],[.62,15,7.02],[.04,15,7.02],0x33312e);s.quad([.04,15,7.02],[.62,15,7.02],[.62,14.76,7.02],[.04,14.72,7.02],0x33312e)
  // The vestry, lower, its own small roof against the nave.
  const V=ring(4.3,7,-6.4,-3.6);for(const k of 'sen')washed(s,V[k],0,V[k].l,-base,2.1);door(s,V.s,V.s.at(5.5),.05,.95,1.85,{tone:0x5a3b2c,trim:STAIN})
  s.quad([4.3,3.15,-3.25],[7.35,2.1,-3.25],[7.35,2.1,-6.75],[4.3,3.15,-6.75],snow?SNOW:SHINGLE,.9);s.quad([4.3,3.05,-6.75],[7.35,2,-6.75],[7.35,2,-3.25],[4.3,3.05,-3.25],0x5a4a3c,.7)
  s.tri([4.3,2.1,-3.6],[7,2.1,-3.6],[4.3,3.05,-3.6],LIME);s.tri([7,2.1,-6.4],[4.3,2.1,-6.4],[4.3,3.05,-6.4],LIME)
  // The fence of field stones to the road, with a wooden gate that has a cross on it.
  for(const l of fences){fence(s,l,g,.95);for(let i=1;i<l.length;i++){const [a,b]=l[i-1],[c,d]=l[i],L=Math.hypot(c-a,d-b),n=Math.ceil(L/3);for(let j=0;j<n;j++){const t=(j+.5)/n,u=a+(c-a)*t,v=b+(d-b)*t;stop(s,u,v,L/n,.7,g(u,v)+.95,Math.atan2(-(d-b),c-a))}}}
  const gv=20.5;for(const e of [-1,1]){const y=g(e*1.5,gv);s.box(0x77705f,e*1.5,y+1,gv,.2,2.3,.2);stop(s,e*1.5,gv,.22,.22,y+2.1,0);for(let i=0;i<5;i++)s.box(0x6a4b38,e*1.5+e*.02,y+.75,gv-.2-i*.26,.05,1.3+.25*Math.sin(i*.7),.16);s.box(0x6a4b38,e*1.5+e*.06,y+.5,gv-.7,.05,.1,1.3);stop(s,e*1.52,gv-.75,.1,1.3,y+1.3,0)}
  const y=Math.max(g(-1.5,gv),g(1.5,gv))+2.15;for(let i=0;i<8;i++){const a=i/8,b=(i+1)/8,h=t=>y+.35*Math.sin(Math.PI*t);s.pole(0x8b8472,[-1.75+3.5*a,h(a),gv],[-1.75+3.5*b,h(b),gv],.09,4)}
  s.box(0x8b8472,0,y+.85,gv,.15,1.2,.1);s.box(0x8b8472,0,y+1.02,gv,.72,.15,.1)
  graves(s,g,snow)
}
// stoneFence() works in the world's own metres: the line is taken there and the frame put back.
function fence(s,l,g,high){
  const {x,y,z,c,s:n}=s,w=([u,v])=>[x+u*c+v*n,z-u*n+v*c];stoneFence(s,l.map(w),(X,Z)=>y+g((X-x)*c-(Z-z)*n,(X-x)*n+(Z-z)*c),high);s.frame(x,y,z,Math.atan2(n,c))
}
const bars=(s,f,d,y,w,h)=>{for(const e of [-.17,.17])flat(s,f,d+e*w-.012,d+e*w+.012,y,y+h*.86,0x1d1a17,1,.11);for(const t of [.3,.6])flat(s,f,d-w/2,d+w/2,y+h*t-.012,y+h*t+.012,0x1d1a17,1,.11)}
// What was drawn along u since `from` is turned to lie along v, its middle moved to v.
function turned(s,from,v){
  for(let i=from;i<s.at.length;i+=3){const e=s.at[i]-s.x,f=s.at[i+2]-s.z,u=e*s.c-f*s.s,w=e*s.s+f*s.c;const U=-w,W=u+v;s.at[i]=s.x+U*s.c+W*s.s;s.at[i+2]=s.z-U*s.s+W*s.c}
}
export const fences=[[[-26,13],[-26,20.5],[-1.9,20.5]],[[1.9,20.5],[27,20.5],[27,12]]]
// The graveyard: [u, v, look, height].
export const graves0=(()=>{const o=[];for(let i=0;i<46;i++){const e=i%2?1:-1,row=Math.floor(i/2)%5,k=Math.floor(i/10);o.push([e*(9.5+row*3.1+(i*7%5)*.2),11-k*4.6+(i*13%7)*.25,[5,3,5,6,5,3][i%6],.75+.1*(i*11%5)])}return o})()
function graves(s,g,snow){
  const {x,y,z,c,s:n}=s,a=Math.atan2(n,c)
  for(const [u,v,look,h] of graves0){
    const Y=g(u,v);if(look===6){s.box(0x8d8c88,u,Y+.35,v,.55,.8,.18,.1);stop(s,u,v,.55,.2,Y+.75,0);continue}
    cross(s,x+u*c+v*n,y+Y,z-u*n+v*c,a,h,.04,look,snow);s.frame(x,y,z,a);stop(s,u,v,.4,.12,Y+h,0);s.box(snow?SNOW:0x5f7a3e,u,Y+.02,v+.9,.8,.16,1.7)
  }
}
// ---- Leiger, the giant of Hiiumaa, in bronze as tall as two men, a boulder on his shoulder, in the middle of the crossing where the road to Sääretirp begins.
const BRONZE=0x5f5038,GREENED=0x6b7059
// A limb from a to b, ra thick there and rb here.
function limb(s,a,b,ra,rb,n=7,c=BRONZE){
  const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),[x,y,z]=d.map(v=>v/l),h=Math.abs(y)>.9?[1,0,0]:[0,1,0],p=[h[1]*z-h[2]*y,h[2]*x-h[0]*z,h[0]*y-h[1]*x],m=Math.hypot(...p),P=p.map(v=>v/m),Q=[y*P[2]-z*P[1],z*P[0]-x*P[2],x*P[1]-y*P[0]]
  const ring=(o,r)=>Array.from({length:n},(_,i)=>{const t=i*2*Math.PI/n;return o.map((v,k)=>v+(P[k]*Math.cos(t)+Q[k]*Math.sin(t))*r)}),A=ring(a,ra),B=ring(b,rb)
  for(let i=0;i<n;i++){const j=(i+1)%n;s.quad(A[i],A[j],B[j],B[i],s.r()<.18?GREENED:c,.8+.3*s.r())}
  for(let i=1;i<n-1;i++){s.tri(B[0],B[i],B[i+1],c,1.05);s.tri(A[0],A[i+1],A[i],c,.8)}
}
export function leiger(s,{base,snow}){
  s.lathe(0x85827b,0,0,[[-base,1.7],[.18,1.62],[.42,1.25],[.5,.7]],9,.18);const y=.48,L=(a,b,ra,rb,n)=>limb(s,[a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],ra,rb,n)
  // Striding: the left leg before, the right behind, heavy boots.
  L([.3,.14,.55],[.27,.95,.3],.17,.19);L([.27,.95,.3],[.2,1.78,.02],.2,.27);L([-.3,.14,-.5],[-.3,.95,-.22],.17,.19);L([-.3,.95,-.22],[-.2,1.78,-.02],.2,.27)
  for(const [u,v] of [[.31,.64],[-.3,-.42]])s.box(BRONZE,u,y+.1,v,.3,.22,.66,0,0,.85)
  // The long shirt, the belt, the chest and the shoulders.
  const ring=(h,a,b,w=0)=>Array.from({length:10},(_,i)=>{const t=i*Math.PI/5;return [Math.cos(t)*a,y+h,Math.sin(t)*b+w]}),R=[ring(1.42,.52,.44),ring(1.95,.44,.36),ring(2.05,.45,.37),ring(2.6,.54,.38,.03),ring(2.92,.5,.3,.02),ring(3.06,.2,.18,.03)]
  for(let j=1;j<R.length;j++)for(let i=0;i<10;i++){const e=(i+1)%10;s.quad(R[j-1][i],R[j][i],R[j][e],R[j-1][e],j===2?0x40382a:s.r()<.15?GREENED:BRONZE,.82+.28*s.r())}
  for(let i=1;i<9;i++)s.tri(R[0][0],R[0][i],R[0][i+1],0x3a3226,.7)
  // The head turned a little to the sea: beard, hair, a flat cap.
  L([.02,3,.05],[.03,3.2,.07],.13,.13);s.lathe(BRONZE,.04,.1,[[y+3.12,.1],[y+3.24,.19],[y+3.42,.21],[y+3.55,.17],[y+3.62,.06]],8,.06);limb(s,[.05,y+3.26,.22],[.06,y+2.95,.3],.15,.05,6,0x564832);s.box(BRONZE,.05,y+3.37,.31,.07,.1,.09);s.lathe(0x4d4230,.03,.08,[[y+3.5,.25],[y+3.56,.27],[y+3.64,.2],[y+3.67,.06]],8)
  // The right arm holds the boulder on the shoulder, the left swings.
  L([-.5,2.82,.03],[-.86,2.5,.2],.16,.13);L([-.86,2.5,.2],[-.72,3.08,.3],.13,.1);L([.5,2.82,.03],[.72,2.25,-.14],.16,.13);L([.72,2.25,-.14],[.74,1.75,.08],.12,.1);s.lathe(BRONZE,.74,.1,[[y+1.56,.06],[y+1.66,.12],[y+1.78,.09]],6)
  for(const [a,b,h,r] of [[-.56,0,3.3,.46]]){const n=8,q=[[-.34,.6],[-.08,1],[.18,.86],[.36,.4]].map(([v,k])=>Array.from({length:n},(_,i)=>{const t=i*2*Math.PI/n,o=r*k*(.86+.28*s.r());return [a+Math.cos(t)*o,y+h+v,b+Math.sin(t)*o]}));for(let j=1;j<4;j++)for(let i=0;i<n;i++){const e=(i+1)%n;s.quad(q[j-1][i],q[j][i],q[j][e],q[j-1][e],0x6a5c45,.75+.35*s.r())}for(let i=1;i<n-1;i++){s.tri(q[3][0],q[3][i+1],q[3][i],snow?SNOW:0x6a5c45,1.1);s.tri(q[0][0],q[0][i],q[0][i+1],0x54482f,.7)}}
}
