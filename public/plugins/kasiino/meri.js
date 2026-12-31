// B2234 (the study was B2083, dev/casino/meri.js): the casino's VIP floor, style "Süvameri": a hall on the bottom of the Baltic. Blue walls that stand like waves,
// round windows into the sea, mother-of-pearl, silver and amber; in the middle a tower of water with the bar round it, over everything the surface of the sea
// from below and a shoal of sprats. All of it is drawn as plan.js M has it: u to the right and v back towards the lift one came by; the molds themselves are
// turned into the room (settle). A generator like the hall's: a few milliseconds a step, first what is large (k.big()), then the small things.
import {rgb,mix,dice} from './mold.js'
import {studio,at,sprat} from './sheet.js'
import * as F from './pieces.js'
import {M,V,rouletteSeats,jackSeats,pokerSeats,stools} from './plan.js'
import {brass,walnut} from './tamm.js'
import {limits} from '../../casino-rules.js'
import {late} from '../../build-steps.js'

const R=Math.PI/2,TAU=Math.PI*2,{put}=F,{X,Z,H}=M
const silver=0xd5e2ea,pearl=0xe6eef0,deep=0x0a2442,foam=0xbdf4f4,amber=0xffa733,honey=0xffc66a
const P={metal:silver,wood:0x1c4a6c,woodDark:0x0c2238,felt:0x0c4f78,pad:rgb(0xe0702c,1.4),seat:rgb(0xff8a34,1.75),seatBack:rgb(0xf07424,1.6),cabinet:0x0e2440,lacquer:0x16385c,sofa:rgb(0xff8a34,1.6),sofaBack:rgb(0xf07424,1.5),top:0x8fb8c6,lamp:honey,pot:silver,piano:0xeef4f6}
// The surface of the sea from below: how high it hangs.
const swell=(x,z)=>.34*Math.sin(x*.62+Math.sin(z*.31)*1.6)+.26*Math.sin(z*.83+x*.27+1.2)+.16*Math.sin(x*1.35-z*.9)+.09*Math.sin(x*2.3+z*1.9)
const top=(x,z)=>{const d=Math.hypot(x,z);return H+.45+swell(x,z)*(.55+.45*Math.min(1,d/6))+1.9*Math.exp(-d*d/42)}
// A sprat n long, its nose along +x. few: a phone's, half the corners.
export function fish(m,s=1,k=0xe8f4f8,few=false){
  const line=few?[[.5,0],[.12,.085],[-.34,.022]]:[[.5,0],[.36,.055],[.12,.085],[-.12,.065],[-.34,.022]],w=few?[0,.045,.008]:[0,.03,.045,.032,.008],c=[mix(k,0x35708c,.75),k],p=(u,v,z)=>[u*s,v*s,z*s]
  for(let i=0;i+1<line.length;i++)for(const d of [-1,1]){const [a,ya]=line[i],[b,yb]=line[i+1],q=(A,B,C,D,kk)=>d>0?m.quad(D,C,B,A,kk,{step:9}):m.quad(A,B,C,D,kk,{step:9});q(p(a,ya,0),p(b,yb,0),p(b,yb*.1,d*w[i+1]),p(a,ya*.1,d*w[i]),c[0]);q(p(a,ya*.1,d*w[i]),p(b,yb*.1,d*w[i+1]),p(b,-yb,0),p(a,-ya,0),c[1])}
  const t=[p(-.32,0,0),p(-.5,.12,0),p(-.44,0,0)],u=[p(-.32,0,0),p(-.44,0,0),p(-.5,-.12,0)];for(const q of [t,u]){m.tri(q[0],q[1],q[2],c[0]);m.tri(q[0],q[2],q[1],c[0])}
}
// A drop of amber that glows, on its silver cap.
const drop=(k,x,y,z,r,h,s=1)=>{k.g.lathe(0,x,y,z,[[0,-h*.5],[r*.72,-h*.38],[r,-h*.12],[r*.7,h*.2],[r*.28,h*.42],[0,h*.52]],10,{flat:true,ks:i=>rgb(mix(0xff8a1e,0xffe29a,[.9,1,.8,.4,.1,0][i]),s)});k.s.lathe(silver,x,y+h*.4,z,[[r*.34,0],[r*.3,.05],[.012,.1]],6)}
const bubbles=(k,x,z,r,y0,y1,n,d,s=.045,skin=false)=>{for(let i=0;i<n;i++){const a=d()*TAU,q=skin?r:r*Math.sqrt(d());k.g.ball(rgb(foam,.5+.5*d()),x+Math.sin(a)*q,y0+(y1-y0)*d(),z+Math.cos(a)*q,s*(.4+d()),5)}}
// Glass over water: a breath of light laid on, by the mold of soft things.
const glassy=(k,f,v=.15)=>{k.h.alpha=.1;f(k.h,c=>rgb(c,v));k.h.alpha=0}

export const meri={
  id:'meri',name:'Süvameri',P,clear:.3,vest:0x123a60,tie:0xffa733,
  print:{felt:'#0c4f78',line:'#d6f2f4',plate:'#0a2340',plateInk:'#dff6f8',name:'SÜVAMERI',motto:'Õnn ujub parves',bets:limits.vip.bet.automaat.min+'–'+limits.vip.bet.automaat.max},
  air:{sky:rgb(0x9adcf0,.52),side:rgb(0x86c4e6,.5),floor:rgb(0x4aa8c8,.42)},
  // In the room's own places, for the light is worked out there.
  lamps:[
    ...Array.from({length:6},(_,i)=>{const a=i/6*TAU;return [Math.sin(a)*2.6,2.6+(i%3)*1.6,Math.cos(a)*2.6,0x7deaf2,6.5,1.4,15]}),...Array.from({length:6},(_,i)=>{const a=i/6*TAU+.4;return [Math.sin(a)*6.4,6.2,Math.cos(a)*6.4,0x9fe8ff,4.4,1.6,12]}),
    ...[-1,1].flatMap(s=>[-7.6,-.2,7.4].map(v=>[s*10.6,3.2,v,honey,3.2,.9,7])),...[...M.roulette,...M.jack,...M.poker].map(([u,v])=>[u,2.9,v,0xffd9a0,4.4,.7,5.5,1]),
    ...[-2.4,2.4].map(u=>[u,4.6,-7.4,0xffe6c4,4.6,.9,8]),[0,3.4,10.2,honey,3.4,.9,7],[5.8,3.1,9.4,honey,2.6,.9,6],[-6.1,3.1,9,honey,2.8,.9,6],[-9.4,3,-9,honey,2.6,.9,6],[9.5,3,-9,honey,2.6,.9,6]
  ].map(([u,y,v,c,k,r,far,down])=>({p:[M.x-u,y,M.z-v],c,k,r,far,...down&&{n:[0,-1,0]}})),
  dark:(p,n)=>1-.4*Math.exp(-p[1]*2.4)*(n[1]<.5?1:0),
  matcap:()=>studio(g=>{
    const q=g.createLinearGradient(0,0,0,256);for(const [t,c] of [[0,'#f4feff'],[.16,'#c2e2ea'],[.34,'#7fa6b6'],[.5,'#4a6a80'],[.54,'#22394e'],[.7,'#4c6f86'],[.86,'#a48a68'],[1,'#e0b070']])q.addColorStop(t,c);g.fillStyle=q;g.fillRect(0,0,256,256)
    const lit=(x,y,r,c)=>{const e=g.createRadialGradient(x,y,0,x,y,r);e.addColorStop(0,c);e.addColorStop(1,'rgba(200,240,255,0)');g.fillStyle=e;g.fillRect(0,0,256,256)}
    lit(88,54,52,'rgba(255,255,255,1)');lit(184,88,28,'rgba(230,252,255,.95)');lit(56,180,50,'rgba(255,196,120,.5)')
  }),
  // Blue-black stone; inlaid lines of pearl run round the tower like rings on water, pools of blue under the tables, a stream from the lift.
  *floor(g){
    const r=dice(23);g.fillStyle='#0f2c44';g.fillRect(-X,-Z,2*X,2*Z)
    for(let i=0;i<110;i++){g.strokeStyle=`rgba(${r()<.6?'70,130,160':'8,20,34'},${.1+r()*.16})`;g.lineWidth=.02+r()*.09;g.beginPath();let x=-X+r()*2*X,z=-Z+r()*2*Z;g.moveTo(x,z);for(let j=0;j<6;j++){x+=(r()-.4)*2.2;z+=(r()-.5)*1.4;g.lineTo(x,z)}g.stroke();if(late())yield}
    const ripple=(q0,a,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=0;i<=160;i++){const t=i/160*TAU,q=q0+a*Math.sin(t*7+q0*1.7)+a*.6*Math.sin(t*4-q0);g[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}g.closePath();g.stroke()}
    for(let i=0;i<14;i++){const q=4.75+i*.62+i*i*.018;ripple(q,.09+i*.022,i%3?.045:.13,i%3?'rgba(190,235,240,.5)':'rgba(214,240,240,.85)');if(late())yield}ripple(4.42,.03,.09,'#ffb24a')
    const pool=(x,z,w,h,a)=>{g.save();g.translate(x,z);g.rotate(-a);const path=e=>{g.beginPath();for(let i=0;i<=90;i++){const t=i/90*TAU,c=Math.cos(t),s=Math.sin(t),q=1+.05*Math.sin(t*3+x)+.035*Math.sin(t*5+z);g[i?'lineTo':'moveTo'](Math.sign(c)*Math.abs(c)**.72*(w/2-e)*q,Math.sign(s)*Math.abs(s)**.72*(h/2-e)*q)}g.closePath()}
      path(0);g.fillStyle='#dcecee';g.fill();path(.1);g.fillStyle='#0d4a62';g.fill();g.save();g.clip();for(let j=0;j<16;j++){g.strokeStyle=j%2?'#137089':'#0a3a52';g.lineWidth=.2;g.beginPath();for(let i=0;i<=40;i++){const u=-w/2+w*i/40;g[i?'lineTo':'moveTo'](u,-h/2+j*.36+.16*Math.sin(u*2.4+j*.9))}g.stroke()}for(let i=0;i<5;i++)sprat(g,-w/2+.7+r()*(w-1.4),-h/2+.6+r()*(h-1.2),.0072,r()*.7-.35);g.restore();path(.26);g.strokeStyle='#ffb24a';g.lineWidth=.05;g.stroke();g.restore()}
    for(const [u,v,a] of M.roulette){pool(u+.3,v,7,4.7,a);yield}for(const [u,v,a] of M.jack){pool(u,v+.3,5.3,4.8,a);yield}for(const [u,v,a] of M.poker){pool(u,v,5.9,4.6,a);yield}
    for(let i=0;i<9;i++){g.strokeStyle=i%4?'rgba(150,215,225,.5)':'#dcecee';g.lineWidth=i%4?.05:.1;g.beginPath();for(let z=Z;z>=5.2;z-=.25){const x=(-1+i/4)*1.35*(1-.1*Math.sin(z*.9))+.16*Math.sin(z*1.1+i*.4);g[z===Z?'moveTo':'lineTo'](x,z)}g.stroke()}
  },
  face(k,r,h,o){ // the bar's front: a wave of pearl over a glowing depth
    k.g.lathe(0,0,0,0,[[r+.02,.12],[r+.02,.45],[r+.02,h-.08]],72,{...o,ks:i=>[rgb(0x1fb6c6,.9),rgb(0x0e6a88,.8),rgb(0x0a3a5c,.7)][i]})
    const n=k.lite?44:88;for(let j=0;j<4;j++)for(let i=0;i<n;i++){const t=q=>o.from+(o.to-o.from)*q/n,w=a=>.22+j*.24+.075*Math.sin(a*14+j*1.3),f=.1+j*.012,p=(a,y,e)=>[Math.sin(a)*(r+e),y,Math.cos(a)*(r+e)],a=t(i),b=t(i+1);k.s.quad(p(a,w(a)-.045,f),p(b,w(b)-.045,f),p(b,w(b)+.045,f+.03),p(a,w(a)+.045,f+.03),mix(pearl,0x6fb4c8,j*.18));k.s.quad(p(a,w(a)+.045,f+.03),p(b,w(b)+.045,f+.03),p(b,w(b)+.05,.02),p(a,w(a)+.05,.02),silver)}
    k.s.lathe(silver,0,0,0,[[r+.12,.0],[r+.12,.1],[r+.02,.12]],72,o);k.s.lathe(silver,0,0,0,[[r+.02,h-.1],[r+.15,h-.07],[r+.15,h-.02]],72,o)
  }
}
export {P,silver}
// Everything drawn from now on into k's molds is given as M has it.
export const settle=k=>{for(const q of k.all)q.m=[-1,0,0,0,1,0,0,0,-1,M.x,0,M.z]}
// A round window r wide into the sea, its face to +z: depth, light from above, wrack and a few sprats.
function porthole(k,r,seed){
  const {m,s,g}=k,n=k.lite?22:40;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,c=t=>mix(0x0f5f88,0x7fe9ee,Math.max(0,Math.sin(t))**.8);g.tri([0,0,0],[Math.cos(a)*r,Math.sin(a)*r,0],[Math.cos(b)*r,Math.sin(b)*r,0],0,{ks:[rgb(0x2aa4c0,.7),rgb(c(a),.75),rgb(c(b),.75)]})}
  s.tube(silver,Array.from({length:n+1},(_,i)=>[Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r,.06]),.11,8);for(let i=0;i<12;i++)s.ball(silver,Math.cos(i/12*TAU)*r,Math.sin(i/12*TAU)*r,.17,.04,6)
  for(let i=0;i<5;i++){const u=-.65+i*.34,v=-.35+.3*((i*2+seed)%4);if(Math.hypot(u,v)<r-.3)g.at(u,v,.06,(i+seed)%2?0:Math.PI,()=>fish(g,.42+.07*(i%3),rgb(0xbfe8f0,.9),k.lite))}
  for(let i=0;i<4;i++){const u=-.75+i*.45,w=j=>u+.09*Math.sin(j*.9+i+seed);for(let j=0;j<5;j++)m.quad([w(j),-1.0+j*.2,.03],[w(j)+.09,-1.0+j*.2,.03],[w(j+1)+.09,-.8+j*.2,.03],[w(j+1),-.8+j*.2,.03],0x1c6a50,{step:9})}
}
// The lift's frame in a wall whose face is +z, walnut and brass as upstairs; w the opening's half, h its height.
export function liftFrame(k,y,name,wide=1.62){
  const {m,s,g}=k,w=V.half,h=V.top;m.quad([-w-.1,y-.004,.01],[w+.1,y-.004,.01],[w+.1,y-.004,-.24],[-w-.1,y-.004,-.24],0x4a3418);for(const d of [-1,1]){m.box(walnut,d*(w+.055),y+h/2,-.12,.1,h,.24,{skip:'tb'});if(d>0)m.box(walnut,0,y+h+.06,-.115,w*2+.2,.1,.23);m.box(walnut,d*(w+.2),y+h/2+.1,.05,.36,h+.2,.14,{skip:'kb'});s.box(brass,d*(w+.03),y+h/2,.09,.07,h,.2,{skip:'kb'});s.box(brass,d*(w+.385),y+h/2+.1,.08,.035,h+.2,.12,{skip:'kb'})}
  m.box(walnut,0,y+h+.27,.05,w*2+.76,.54,.14,{skip:'k'});s.box(brass,0,y+h+.03,.09,w*2+.1,.07,.2,{skip:'k'});s.box(brass,0,y+h+.55,.08,w*2+.8,.045,.16,{skip:'k'});g.box(rgb(0xffc878,1),0,y+h-.012,.1,w*2,.02,.05,{skip:'k'})
  k.p.card(0xffffff,0,y+h+.29,.125,wide,.3,at(name))
}

export function* seaHall(k){
  const {m,s,g}=k,rd=dice(5),few=k.lite;settle(k)
  // ---- The walls: standing waves, a warm glow low down, blue light rising to the ceiling. Seen from inside.
  const hgt=(y,r)=>{const h=y/(H+1.3);return h<.42?mix(mix(0x8a4a2a,0x14446a,Math.min(1,Math.abs(h-.2)*3.6)),0x081d36,r*.55):mix(mix(0x14446a,0x1c86a4,(h-.42)*1.5),deep,r*.6)}
  const wall=function*(from,to,point,skip=()=>false){const n=Math.round(Math.abs(to-from)/(few?.5:.25)),ys=[0,.9,1.9,3,4.2,5.4,6.6,H+1.5];for(let i=0;i<n;i++){const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;for(let j=0;j+1<ys.length;j++){if(skip((a+b)/2,ys[j]))continue
      const w=(t,y)=>.5+.5*Math.sin(t*2.1+.55*Math.sin(y*1.1+t*.4)),q=(t,y)=>point(t,y,.05+.16*w(t,y)),c=(t,y)=>hgt(y,w(t,y));m.quad(q(a,ys[j]),q(b,ys[j]),q(b,ys[j+1]),q(a,ys[j+1]),0,{ks:[c(a,ys[j]),c(b,ys[j]),c(b,ys[j+1]),c(a,ys[j+1])],step:9})}if(late())yield}}
  yield* wall(Z,-Z,(t,y,d)=>[-X+d,y,t]);yield* wall(-Z,Z,(t,y,d)=>[X-d,y,t])
  const door=V.half+.1;yield* wall(X,-X,(t,y,d)=>[t,y,Z-d*(Math.abs(t)<1.6?.2:1)],(t,y)=>Math.abs(t)<door&&y<1.95);m.quad([door+.1,V.top,Z-.06],[-door-.1,V.top,Z-.06],[-door-.1,3.1,Z-.06],[door+.1,3.1,Z-.06],0x14446a)
  yield* wall(-X,X,(t,y,d)=>[t,y,-Z+d])
  for(const [d,v] of M.windows){put(k,d*(X-.24),3.35,v,-d*R,()=>porthole(k,1.35,v*7|0));if(late())yield}
  for(const [u,v,a] of [[-8.3,Z-.24,Math.PI],[9.6,Z-.24,Math.PI],[-8.9,-Z+.24,0],[8.9,-Z+.24,0]]){put(k,u,3.5,v,a,()=>porthole(k,1.2,u*3|0));if(late())yield}
  // Drops of amber between the windows, a skirting and a cornice of silver.
  for(const [u,v,a] of [[-X+.28,.0,R],[-X+.28,7.4,R],[-X+.28,-7.9,R],[X-.28,.1,-R],[X-.28,7.5,-R],[X-.28,-7.6,-R],[-4.4,Z-.28,Math.PI],[4.1,Z-.28,Math.PI],[7.7,Z-.28,Math.PI]]){s.lathe(silver,u,2.85,v,[[0,-.3],[.15,-.26],[.18,-.2]],10);drop(k,u,2.88,v,.17,.52,1);k.flare(0xff9a30,u+Math.sin(a)*.05,2.88,v+Math.cos(a)*.05,1.1,a,.45);if(late())yield}
  for(const d of [-1,1]){s.box(silver,d*(X-.13),.09,0,.24,.18,2*Z,{step:3});for(const [a,b] of d>0?[[-X,-1.35],[1.35,X]]:[[-X,X]])s.box(silver,(a+b)/2,.09,d*(Z-.13),b-a,.18,.24,{step:3})}
  // ---- Columns of water: light in glass with bubbles rising, held by silver.
  const col=0x57dce4;for(const [u,v] of M.columns){m.cyl(0x0a2036,u,.17,v,.54,.34,24);s.ring(silver,u,.34,v,.5,.05,24,6);g.lathe(0,u,.36,v,[[.34,0],[.34,1.4],[.34,3.2],[.34,5.2],[.34,H-.9]],18,{ks:i=>[rgb(0x8ff6f2,.95),rgb(0x34c2d2,.82),rgb(0x1580a4,.68),rgb(0x1f93b4,.66),rgb(col,.8)][i]})
    glassy(k,(q,c)=>q.lathe(c(0xc8fafa),u,.36,v,[[.41,0],[.41,H-1]],18));bubbles(k,u,v,.325,.5,H-1,few?16:60,rd,.032,true);s.lathe(silver,u,H-.75,v,[[.38,0],[.46,.06],[.42,.12],[.8,.75],[1,1.2]],24);k.pool(0x3fd6e0,u,.014,v,1.4,.4);if(late())yield}
  // ---- The ceiling: light where the waves turn to the middle.
  {const n=few?30:50,q=2*X/n,w=2*Z/n,e=(x,z)=>[x,top(x,z),z],c=(x,z)=>{const d=.2,sx=(top(x+d,z)-top(x-d,z))/(2*d),sz=(top(x,z+d)-top(x,z-d))/(2*d),r=Math.hypot(x,z)+.01,f=Math.max(0,(sx*x+sz*z)/r*-1.1+.35+.45*swell(x,z)),near=Math.exp(-r*r/80);return rgb(mix(mix(0x062a50,0x1290b4,Math.min(1,f*.75+near*.45)),0xa8f6f4,Math.min(1,Math.max(0,f-.5)*1.2*(.12+near)+Math.exp(-r*r/16)*.5)),1)}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=-X+i*q,z=-Z+j*w,a=[x,z],b=[x+q,z],d=[x+q,z+w],f=[x,z+w];g.tri(e(...a),e(...b),e(...d),0,{ks:[c(...a),c(...b),c(...d)]});g.tri(e(...a),e(...d),e(...f),0,{ks:[c(...a),c(...d),c(...f)]});if(late())yield}}
  yield* stage(k,rd);yield* centre(k);k.big();yield* things(k)
}
// ---- The stage: a great shell of pearl; over it the name.
function* stage(k){
  const {m,s,g}=k,{half:h,y,front}=M.stage;m.box(0x0c2238,0,y/2,(front-Z)/2,h*2,y,Z+front,{skip:'bk'});s.quad([-h,y+.01,front],[h,y+.01,front],[h,y+.01,-Z],[-h,y+.01,-Z],0x1f5a78);s.box(silver,0,y,front+.02,h*2,.07,.06);g.box(rgb(foam,.95),0,y-.07,front+.03,h*2,.03,.03)
  const n=17,rib=(i,t)=>{const a=Math.PI*(.02+.96*i/n),r=t*5*(1+.035*Math.cos((i%1)*TAU)),b=.75*Math.sin(t*R);return [Math.cos(a)*r*.9,y+Math.sin(a)*r+.05,-Z+3.55-3*Math.cos(t*1.3)-b*.2]},parts=k.lite?5:8
  for(let i=0;i<n;i++){for(let j=0;j<parts;j++){const t=j/parts,u=(j+1)/parts,f=i+.5,c=(q,v)=>mix(mix(0xff9a86,0xfff2ea,Math.min(1,v*1.15)),0x5fa8c0,q?.55:0),pull=(p,w)=>[p[0],p[1],p[2]-.26*w],A=rib(i,t),B=rib(i,u),C=pull(rib(f,u),u),D=pull(rib(f,t),t),E=rib(i+1,u),G=rib(i+1,t);m.quad(D,A,B,C,0,{ks:[c(1,t),c(0,t),c(0,u),c(1,u)].map(e=>rgb(e,1.15)),step:2});m.quad(G,D,C,E,0,{ks:[c(0,t),c(1,t),c(1,u),c(0,u)].map(e=>rgb(e,1.15)),step:2})}if(late())yield}
  const e=k.lite?4:8,rim=[];for(let i=0;i<=n*e;i++){const p=rib(i/e,1),q=.3*Math.abs(Math.sin(i/e*Math.PI)),a=Math.PI*(.02+.96*i/e/n);rim.push([p[0]+Math.cos(a)*q,p[1]+Math.sin(a)*q,p[2]+.04])}s.tube(silver,rim,.09,7);g.tube(rgb(honey,1),rim.map(p=>[p[0]*1.02,p[1]*1.01,p[2]-.12]),.05,5);yield
  m.box(0x0a2340,0,H-.62,-Z+2.2,3.9,.98,.1);k.p.card(0xffffff,0,H-.62,-Z+2.26,3.6,.9,at('plate'));s.tube(silver,[[-1.98,H-1.13],[1.98,H-1.13],[1.98,H-.11],[-1.98,H-.11],[-1.98,H-1.13]].map(([u,v])=>[u,v,-Z+2.26]),.045,6)
  for(const d of [-1,1])for(let j=0;j<3;j++)s.tube(mix(silver,0x4fb0c8,j*.3),Array.from({length:22},(_,i)=>{const x=d*(2.1+3*i/21);return [x,H-.95+j*.27+.16*Math.sin(x*1.6+j*.7),-Z+2.1-.45*i/21]}),Array.from({length:22},(_,i)=>.065*(1-i/24)),5)
}
// ---- The tower of water on the bar's island: its far side bright towards the top, a bed of sand, stones, amber and bladderwrack.
function* centre(k){
  const {m,s,g}=k,r=dice(41),{r:Rt,y0,h}=M.tower,few=k.lite;F.ringBar(k,P,M.bar.r0,M.bar.r1,meri);yield
  for(const [q,y,e] of [[2.75,0,1.0],[2.45,1.0,.34]]){m.lathe(P.woodDark,0,y,0,[[q,0],[q,e-.04]],48);s.lathe(silver,0,y+e-.04,0,[[q,0],[q+.03,.01],[q+.03,.035],[q,.045],[q-.5,.046]],48);g.lathe(rgb(foam,.95),0,y+e-.07,0,[[q+.004,-.03],[q+.006,0]],48)}
  s.lathe(silver,0,1.32,0,[[2.44,0],[2.44,.04],[2.3,.08],[2.22,.16],[2.14,.2]],56)
  const tone=[0x0a3f5e,0x0d5878,0x1277a0,0x1e9cbc,0x46c8d8,0x9cf0ee,0xe6fffa];g.lathe(0,0,y0,0,[0,.12,.3,.5,.7,.88,1].map(t=>[Rt-.1,h*t]),56,{inside:true,ks:(i,t)=>rgb(mix(tone[i],0x04202e,.18+.18*Math.sin(t*TAU*9+i)),.92)})
  g.disc(0,0,y0+.12,0,Rt-.1,36,{ks:[rgb(0xcfa868,.6),rgb(0x5a6a58,.5)]});for(let i=0;i<46;i++){const a=r()*TAU,q=1.8*Math.sqrt(r()),u=Math.sin(a)*q,v=Math.cos(a)*q;i%3?g.ball(rgb([0x6f8a90,0x3f5a66,0x8a8270][i%3],.6),u,y0+.16,v,.1+r()*.2,7,{sy:.6,flat:true}):g.ball(rgb(i%2?amber:honey,.95),u,y0+.18,v,.07+r()*.1,7,{sy:.75,flat:true})}yield
  for(let i=0;i<(few?10:22);i++){const a=r()*TAU,q=.5+1.3*r(),tall=.8+r()*2.1,u=Math.sin(a)*q,v=Math.cos(a)*q,c=mix(0x1a7a50,0x7a8a2c,r());for(let j=0;j<8;j++){const w=t=>[u+.16*Math.sin(t*.9+i),y0+.15+tall*t/8,v+.16*Math.cos(t*.7+i*2)],A=w(j),B=w(j+1),e=.06*(1-j/9);for(const f of [0,R,2*R,3*R]){const x=Math.cos(a+f)*e,z=-Math.sin(a+f)*e;g.quad([A[0]-x,A[1],A[2]-z],[A[0]+x,A[1],A[2]+z],[B[0]+x,B[1],B[2]+z],[B[0]-x,B[1],B[2]-z],rgb(c,.75),{step:9})}}if(late())yield}
  bubbles(k,0,0,1.7,y0+.3,y0+h,few?30:80,r,.05)
  // Glass with its bright edges, the silver collar from which the shoal bursts out, foam where it meets the ceiling.
  glassy(k,(q,c)=>{q.lathe(c(0xd8ffff),0,y0,0,[[Rt,0],[Rt,h]],56);for(let i=0;i<8;i++)q.at(0,0,0,i/8*TAU+.2,()=>q.quad([-.09,y0,Rt+.02],[.09,y0,Rt+.02],[.09,y0+h,Rt+.02],[-.09,y0+h,Rt+.02],c(0xffffff)))})
  s.lathe(silver,0,y0+h,0,[[2.1,-.1],[2.24,-.05],[2.24,.08],[2.1,.12]],56)
  for(let i=0;i<20;i++){const a=i/20*TAU,q=[];for(let j=0;j<=9;j++){const t=j/9;q.push([Math.sin(a+t*.9)*(2.2+t*t*2.7),y0+h+.05+t*1.55+.22*Math.sin(t*5),Math.cos(a+t*.9)*(2.2+t*t*2.7)])}s.tube(mix(pearl,0x55c4d6,(i%2)*.5),q,q.map((_,j)=>.13*(1-j/9)+.015),6);if(late())yield}
  for(let i=0;i<(few?24:60);i++){const a=r()*TAU,q=2+r()*2.6;g.ball(rgb(foam,.8+.2*r()),Math.sin(a)*q,y0+h+.3+r()*1.3,Math.cos(a)*q,.03+r()*.09,5)}
}
const stool=(k,q,...o)=>{put(k,q.x,0,q.z,q.a+Math.PI,()=>F.stool(k,P,...o));k.dark(q.x,q.z,.45,.5)}
// ---- What the mirror leaves out: the tables and chairs, the lamps over them, the bottles, the lounges, the lift's frame.
function* things(k){
  const {s}=k,lamp=(u,v,a)=>{put(k,u,0,v,a,()=>{const n=7;s.lathe(silver,0,3.75,0,[[0,-.03],[.8,0],[.8,.05],[0,.08]],24,{sx:1.5,sz:.55});for(const e of [-.9,.9])s.cyl(silver,e,5.8,0,.012,4.1,4,{top:false});for(let i=0;i<n;i++){const x=(i-3)*.32,z=.16*Math.sin(i*2.3),y=2.95+.24*Math.sin(i*1.7);drop(k,x,y,z,.13+.035*(i%3),.42+.07*((i*2)%3));s.cyl(silver,x,(y+.2+3.75)/2,z,.008,3.55-y,3,{top:false})}});k.pool(0xffb050,u,.94,v,1.5,.14)}
  for(const t of M.roulette){put(k,t[0],0,t[1],t[2],()=>F.roulette(k,P,{live:true}));k.dark(t[0],t[1],1.7,.75,{sx:1.8,a:t[2]});yield;for(const q of rouletteSeats(t))stool(k,q);lamp(...t);yield}
  for(const t of M.jack){put(k,t[0],0,t[1],t[2],()=>F.blackjack(k,P,{live:true}));k.dark(t[0],t[1],1.8,.72,{sx:1.1,a:t[2]});if(late())yield;for(const q of jackSeats(t))stool(k,q);lamp(...t);yield}
  for(const t of M.poker){put(k,t[0],0,t[1],t[2],()=>F.pokerTable(k,P));k.dark(t[0],t[1],1.8,.7,{sx:1.3,a:t[2]});if(late())yield;for(const q of pokerSeats(t))stool(k,q);lamp(...t);yield}
  for(const [i,u] of M.machines.entries()){put(k,u,0,Z-.55,Math.PI,()=>F.slot(k,P,[1,3][i]));stool(k,{x:u,z:Z-1.57,a:Math.PI},.56,.3);k.pool([0x36c8ff,0xe26bff][i],u,.016,Z-1.3,1.1,.16);if(late())yield}
  for(const [i,q] of stools.entries()){stool(k,q,.78,.24);if(i%3)F.glass(k,Math.sin(q.a)*(M.bar.r1-.3),1.172,Math.cos(q.a)*(M.bar.r1-.3),i);if(late())yield}
  for(let i=0;i<20;i++){const a=i/20*TAU;k.dark(Math.sin(a)*(M.bar.r1-.1),Math.cos(a)*(M.bar.r1-.1),1,.32)}
  for(let i=0;i<(k.lite?44:72);i++){const a=i/(k.lite?44:72)*TAU;F.bottle(k,Math.sin(a)*2.6,1.0,Math.cos(a)*2.6,i*5);if(late())yield}
  put(k,1.5,M.stage.y,-Z+1.9,.5,()=>F.piano(k,P,P.piano));k.dark(1.5,-Z+1.9,1.4,.6,{y:M.stage.y+.02});put(k,-1.35,M.stage.y,-8.9,0,()=>F.mic(k,P));yield
  for(const [u,v] of M.lounges){put(k,u,0,v,0,()=>{F.table(k,P);F.glass(k,.12,.52,.1,1);F.glass(k,-.14,.52,-.05,2)});k.dark(u,v,1.7,.5);for(let i=0;i<3;i++){const b=i*2.09+(u>0?.6:-.6);put(k,u+Math.sin(b)*1.08,0,v+Math.cos(b)*1.08,b+Math.PI,()=>F.armchair(k,P));if(late())yield}}
  put(k,0,0,Z-.05,Math.PI,()=>liftFrame(k,0,'plate3'));k.pool(0xffb040,0,.018,Z-1.1,1.6,.3);for(const [u,v] of M.columns)k.dark(u,v,1,.6)
}
export function seaFloor(f){f.m=[-1,0,0,0,1,0,0,0,-1,M.x,0,M.z];f.quad([-X,0,Z],[X,0,Z],[X,0,-Z],[-X,0,-Z],0xffffff,{t:[[0,0],[1,0],[1,1],[0,1]],step:.8})}
// ---- What lives: the shoal under the ceiling, a whirl that widens over the whole floor, and two layers in the tower. About the tower's own middle.
export function* shoal(m,few){
  const r=dice(41);for(let i=0,n=few?170:640;i<n;i++){const t=i/n,a=t*TAU*3.4+(r()-.5)*.5,q=3+6.6*t**.85+(r()-.5)*1.6,y=6.05-.95*Math.sin(t*5.2+.4)*(.4+.6*t)+(r()-.5)*.9*(.7+.5*t),x=Math.sin(a)*q,z=Math.cos(a)*q;if(y<4.5||q>10.6)continue
    m.at(x,y,z,a+(r()-.5)*.35,()=>fish(m,.44+r()*.26,mix(mix(0xe6f6fa,0x8fc4d4,r()*.6),0xffb04a,r()<.14?.85:0),few),1,(r()-.5)*.5);if(late())yield}
}
export function* swarm(m,j,few){
  const r=dice(9+j),{y0,h}=M.tower;for(let i=0,n=few?60:170;i<n;i++){const a=r()*TAU,q=.55+j*.6+(r()-.5)*.6;m.at(Math.sin(a)*q,y0+.8+(h-1.1)*r(),Math.cos(a)*q,a+(j%2?Math.PI:0),()=>fish(m,.32+r()*.14,rgb(0xd8f4fa,1),few),1,(r()-.5)*.4);if(late())yield}
}
