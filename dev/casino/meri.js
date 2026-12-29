// B2083, style B "Süvameri": the hall lies on the bottom of the Baltic. Deep blue, mother-of-pearl, silver and amber; in the
// middle a tower of water from which a shoal of silver sprats swirls out under the waves of the ceiling.
import {T,group} from './art.js'
import {Mold,rgb,mix,dice} from './plugins/kasiino/mold.js'
import {studio,at,sprat} from './plugins/kasiino/sheet.js'
import {put,bottle,railing,curtain} from './plugins/kasiino/pieces.js'

const R=Math.PI/2,TAU=Math.PI*2
const silver=0xd5e2ea,pearl=0xe6eef0,night=0x0d2c4a,deep=0x0a1f3a,teal=0x14778c,sea=0x29b6c8,foam=0xbdf4f4,amber=0xffa733,honey=0xffc66a
const P={metal:silver,wood:0x1c4a6c,woodDark:0x0c2238,felt:0x0c4f78,pad:rgb(0xe0702c,1.4),seat:rgb(0xff8a34,1.75),seatBack:rgb(0xf07424,1.6),cabinet:0x0e2440,lacquer:0x16385c,sofa:rgb(0xff8a34,1.6),sofaBack:rgb(0xf07424,1.5),top:0x8fb8c6,lamp:honey,pot:silver,piano:0xeef4f6}
// The gallery's edge runs in waves; so do the walls.
const edgeAt=(L,z)=>L.edge+.1+.62*Math.sin(z*.62+.5),along=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n))
// The surface of the sea from below: y over the floor.
const swell=(x,z)=>.34*Math.sin(x*.62+Math.sin(z*.31)*1.6)+.26*Math.sin(z*.83+x*.27+1.2)+.16*Math.sin(x*1.35-z*.9)+.09*Math.sin(x*2.3+z*1.9)
const top=(L,x,z)=>{const d=Math.hypot(x,z);return L.H+.45+swell(x,z)*(.55+.45*Math.min(1,d/6))+1.9*Math.exp(-d*d/42)}
// A sprat of n long, its nose along +x.
function fish(m,s=1,k=0xe8f4f8){
  const line=[[.5,0],[.36,.055],[.12,.085],[-.12,.065],[-.34,.022]],w=[0,.03,.045,.032,.008],c=[mix(k,0x35708c,.75),k,mix(k,0xffffff,.4)],p=(u,v,z)=>[u*s,v*s,z*s]
  for(let i=0;i<4;i++)for(const d of [-1,1]){const [a,ya]=line[i],[b,yb]=line[i+1],q=(A,B,C,D,kk)=>d>0?m.quad(D,C,B,A,kk):m.quad(A,B,C,D,kk);q(p(a,ya,0),p(b,yb,0),p(b,yb*.1,d*w[i+1]),p(a,ya*.1,d*w[i]),c[0]);q(p(a,ya*.1,d*w[i]),p(b,yb*.1,d*w[i+1]),p(b,-yb,0),p(a,-ya,0),c[1])}
  for(const d of [-1,1]){const t=[p(-.32,0,.002*d),p(-.5,.12,0),p(-.44,0,0)],u=[p(-.32,0,.002*d),p(-.44,0,0),p(-.5,-.12,0)];for(const q of [t,u])d>0?m.tri(q[0],q[1],q[2],c[0]):m.tri(q[0],q[2],q[1],c[0])}
}
// A drop of amber that glows, on its line of silver.
const drop=(k,x,y,z,r,h,s=1)=>{k.g.lathe(0,x,y,z,[[0,-h*.5],[r*.72,-h*.38],[r,-h*.12],[r*.7,h*.2],[r*.28,h*.42],[0,h*.52]],10,{flat:true,ks:i=>rgb(mix(0xff8a1e,0xffe29a,[.9,1,.8,.4,.1,0][i]),s)});k.s.lathe(silver,x,y+h*.4,z,[[r*.34,0],[r*.3,.05],[.012,.1]],8)}
const bubbles=(k,x,z,r,y0,y1,n,d,s=.045,skin=false)=>{for(let i=0;i<n;i++){const a=d()*TAU,q=skin?r:r*Math.sqrt(d());k.g.ball(rgb(foam,.5+.5*d()),x+Math.sin(a)*q,y0+(y1-y0)*d(),z+Math.cos(a)*q,s*(.4+d()),6)}}

export const meri={
  id:'meri',name:'Süvameri',P,mood:'kodu',clear:.34,veil:.16,vest:0x123a60,tie:0xffa733,
  print:{felt:'#0c4f78',line:'#d6f2f4',plate:'#0a2340',plateInk:'#dff6f8',name:'SÜVAMERI',motto:'Õnn ujub parves'},
  air:{sky:rgb(0x9adcf0,.52),side:rgb(0x86c4e6,.5),floor:rgb(0x4aa8c8,.42)},
  lamps:L=>[
    ...Array.from({length:6},(_,i)=>{const a=i/6*TAU;return {p:[Math.sin(a)*2.6,3.2+(i%3)*2,Math.cos(a)*2.6],c:0x7deaf2,k:7,r:1.4,far:15}}),...Array.from({length:6},(_,i)=>{const a=i/6*TAU+.4;return {p:[Math.sin(a)*7,8,Math.cos(a)*7],c:0x9fe8ff,k:5,r:1.6,far:13}}),
    ...[-1,1].flatMap(s=>[-4.6,0,4.6,9.2].flatMap(z=>[{p:[s*14.2,3.7,z],c:honey,k:3.6,r:.9,far:6.5},{p:[s*13.6,8.2,z],c:0x7fd8f0,k:3.6,r:1.1,far:8}])),
    ...[...L.roulette,...L.jack].map(([x,z])=>({p:[x,2.9,z],c:0xffd9a0,k:4.4,r:.7,far:5.5,n:[0,-1,0]})),
    ...[-3,0,3].map(x=>({p:[x,6,-10.6],c:0xffe6c4,k:4.6,r:.9,far:8})),...[-1,1].map(s=>({p:[s*8,3.4,12.8],c:honey,k:3,r:.9,far:7})),{p:[0,4,13.2],c:honey,k:3,r:1,far:7}],
  dark:(p,n)=>1-.4*Math.exp(-p[1]*2.4)*(n[1]<.5?1:0),
  dealer:()=>({fit:[4,4,1,3,1,2]}),
  matcap:()=>studio(g=>{
    const q=g.createLinearGradient(0,0,0,256);for(const [t,c] of [[0,'#f4feff'],[.16,'#c2e2ea'],[.34,'#7fa6b6'],[.5,'#4a6a80'],[.54,'#22394e'],[.7,'#4c6f86'],[.86,'#a48a68'],[1,'#e0b070']])q.addColorStop(t,c);g.fillStyle=q;g.fillRect(0,0,256,256)
    const spot=(x,y,r,c)=>{const e=g.createRadialGradient(x,y,0,x,y,r);e.addColorStop(0,c);e.addColorStop(1,'rgba(200,240,255,0)');g.fillStyle=e;g.fillRect(0,0,256,256)}
    spot(88,54,52,'rgba(255,255,255,1)');spot(184,88,28,'rgba(230,252,255,.95)');spot(56,180,50,'rgba(255,196,120,.5)')
  }),
  floor(g,L){
    // Blue-black stone; inlaid lines of pearl run round the tower like rings on water.
    const {X,Z}=L,r=dice(23);g.fillStyle='#0f2c44';g.fillRect(-X,-Z,2*X,2*Z)
    for(let i=0;i<150;i++){g.strokeStyle=`rgba(${r()<.6?'70,130,160':'8,20,34'},${.1+r()*.16})`;g.lineWidth=.02+r()*.09;g.beginPath();let x=-X+r()*2*X,z=-Z+r()*2*Z;g.moveTo(x,z);for(let j=0;j<6;j++){x+=(r()-.4)*2.2;z+=(r()-.5)*1.4;g.lineTo(x,z)}g.stroke()}
    const ripple=(R1,a,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=0;i<=160;i++){const t=i/160*TAU,q=R1+a*Math.sin(t*7+R1*1.7)+a*.6*Math.sin(t*4-R1);g[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}g.closePath();g.stroke()}
    for(let i=0;i<17;i++){const q=4.75+i*.62+i*i*.018;ripple(q,.09+i*.022,i%3?.045:.13,i%3?'rgba(190,235,240,.5)':'rgba(214,240,240,.85)')}
    ripple(4.42,.03,.09,'#ffb24a')
    const pool=(x,z,w,h,a)=>{g.save();g.translate(x,z);g.rotate(-a);const path=e=>{g.beginPath();for(let i=0;i<=90;i++){const t=i/90*TAU,c=Math.cos(t),s=Math.sin(t),q=1+.05*Math.sin(t*3+x)+.035*Math.sin(t*5+z);g[i?'lineTo':'moveTo'](Math.sign(c)*Math.abs(c)**.72*(w/2-e)*q,Math.sign(s)*Math.abs(s)**.72*(h/2-e)*q)}g.closePath()}
      path(0);g.fillStyle='#dcecee';g.fill();path(.1);g.fillStyle='#0d4a62';g.fill();g.save();g.clip();for(let j=0;j<16;j++){g.strokeStyle=j%2?'#137089':'#0a3a52';g.lineWidth=.2;g.beginPath();for(let i=0;i<=40;i++){const u=-w/2+w*i/40;g[i?'lineTo':'moveTo'](u,-h/2+j*.36+.16*Math.sin(u*2.4+j*.9))}g.stroke()}for(let i=0;i<5;i++)sprat(g,-w/2+.7+r()*(w-1.4),-h/2+.6+r()*(h-1.2),.0072,r()*.7-.35);g.restore();path(.26);g.strokeStyle='#ffb24a';g.lineWidth=.05;g.stroke();g.restore()}
    for(const [x,z,a] of L.roulette)pool(x+(x<0?.3:-.3),z,7.4,4.9,a);for(const [x,z,a] of L.jack)pool(x,z+.3,5.5,5,a)
    for(const s of [-1,1]){g.fillStyle='#0d4a62';g.beginPath();g.moveTo(s*X,-7.6);for(let z=-7.6;z<=10.2;z+=.3)g.lineTo(s*(edgeAt(L,z)+1.1),z);g.lineTo(s*X,10.2);g.fill();for(const [o,c,w] of [[1.1,'#dcecee',.09],[1.35,'#ffb24a',.05]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let z=-7.6;z<=10.2;z+=.3)g[z===-7.6?'moveTo':'lineTo'](s*(edgeAt(L,z)+o),z);g.stroke()}}
    // The way in: a stream.
    for(let i=0;i<9;i++){g.strokeStyle=i%4?'rgba(150,215,225,.5)':'#dcecee';g.lineWidth=i%4?.05:.1;g.beginPath();for(let z=Z;z>=6.3;z-=.25){const x=(-1+i/4)*1.9*(1-.1*Math.sin(z*.9))+.16*Math.sin(z*1.1+i*.4);g[z===Z?'moveTo':'lineTo'](x,z)}g.stroke()}
  },
  face(k,r,h,o){ // the bar's front: a wave of pearl over a glowing depth
    k.g.lathe(0,0,0,0,[[r+.02,.12],[r+.02,.45],[r+.02,h-.08]],96,{...o,ks:i=>[rgb(0x1fb6c6,.9),rgb(0x0e6a88,.8),rgb(0x0a3a5c,.7)][i]})
    const n=100;for(let j=0;j<4;j++)for(let i=0;i<n;i++){const t=q=>o.from+(o.to-o.from)*q/n,w=a=>.22+j*.24+.075*Math.sin(a*14+j*1.3),f=.1+j*.012,p=(a,y,e)=>[Math.sin(a)*(r+e),y,Math.cos(a)*(r+e)],a=t(i),b=t(i+1);k.s.quad(p(a,w(a)-.045,f),p(b,w(b)-.045,f),p(b,w(b)+.045,f+.03),p(a,w(a)+.045,f+.03),mix(pearl,0x6fb4c8,j*.18));k.s.quad(p(a,w(a)+.045,f+.03),p(b,w(b)+.045,f+.03),p(b,w(b)+.05,.02),p(a,w(a)+.05,.02),silver)}
    k.s.lathe(silver,0,0,0,[[r+.12,.0],[r+.12,.1],[r+.02,.12]],96,o);k.s.lathe(silver,0,0,0,[[r+.02,h-.1],[r+.15,h-.07],[r+.15,h-.02]],96,o)
  },
  shell(k,L){
    const {X,Z,H,deck,under,back,stage,columns,door}=L,m=k.m,s=k.s,rd=dice(5)
    for(const d of [-1,1]){
      const flip=(a,b,c,e)=>d<0?[a,b,c,e]:[b,a,e,c]
      // ---- The side walls: standing waves, dark above and glowing low behind the machines, blue light rising upstairs.
      const wave=(z,y)=>X-.05-.16*(.5+.5*Math.sin(z*2.1+.55*Math.sin(y*1.1+z*.4))),q=(z,y)=>[d*wave(z,y),y,z],dz=.25
      for(const [y0,y1,n] of [[0,deck,5],[deck,H+2,6]])for(let z=-Z;z<Z-.01;z+=dz)for(let i=0;i<n;i++){const u=y0+(y1-y0)*i/n,v=y0+(y1-y0)*(i+1)/n,c=(zz,y)=>{const r=.5+.5*Math.sin(zz*2.1+.55*Math.sin(y*1.1+zz*.4)),h=(y-y0)/(y1-y0);return y0?mix(mix(0x1c86a4,0x14456c,Math.min(1,h*1.5)),0x0a2442,r*.6):mix(mix(0x9a4a22,0x14446a,Math.min(1,Math.abs(h-.42)*2.1)),0x081d36,r*.55)};m.quad(...flip(q(z+dz,u),q(z,u),q(z,v),q(z+dz,v)),0,{ks:flip(c(z+dz,u),c(z,u),c(z,v),c(z+dz,v)),step:9})}
      // Drops of amber on the wall between the machines; upstairs round windows into the sea.
      for(const z of columns){for(const [y,g] of [[2.85,1],[deck+2.4,.8]]){s.lathe(silver,d*(X-.28),y,z,[[.0,-.3],[.17,-.26],[.2,-.2]],12);drop(k,d*(X-.28),y,z,.15*g+.04,.52,1);k.flare(0xff9a30,d*(X-.3),y,z,1.15,-d*R,.5)}}
      for(const z of [-4.6,0,4.6,9.2])put(k,d*(X-.27),deck+2.1,z,-d*R,()=>{
        const r=1.35,ks=[rgb(0x5fe0ea,.75),rgb(0x1579a0,.6)];for(let i=0;i<40;i++){const a=i/40*TAU,b=(i+1)/40*TAU,c=t=>mix(0x0f5f88,0x7fe9ee,Math.max(0,Math.sin(t))**.8);k.g.tri([0,0,0],[Math.cos(a)*r,Math.sin(a)*r,0],[Math.cos(b)*r,Math.sin(b)*r,0],0,{ks:[rgb(0x2aa4c0,.7),rgb(c(a),.75),rgb(c(b),.75)]})}
        s.tube(silver,Array.from({length:41},(_,i)=>[Math.cos(i/40*TAU)*r,Math.sin(i/40*TAU)*r,.06]),.11,8);for(let i=0;i<12;i++)s.ball(silver,Math.cos(i/12*TAU)*r,Math.sin(i/12*TAU)*r,.17,.04,6)
        for(let i=0;i<4;i++){s.at(-.6+i*.42,-.35+.33*((i*2)%3),.06,0,()=>fish(s,.5,0x9fd4e0))}for(let i=0;i<3;i++)m.at(0,0,0,0,()=>{const u=-.8+i*.5;for(let j=0;j<6;j++)m.quad([u+.09*Math.sin(j*.9+i),-1.05+j*.2,.03],[u+.09+.09*Math.sin(j*.9+i),-1.05+j*.2,.03],[u+.09+.09*Math.sin(j*.9+.9+i),-.85+j*.2,.03],[u+.09*Math.sin(j*.9+.9+i),-.85+j*.2,.03],0x1c6a50)})
      })
      // ---- The gallery: three layers of pearl set back one under the other, a line of light in each step, glass above.
      const E=(z,o=0)=>d*(edgeAt(L,z)+o),n=52,zs=along(back,Z,n,z=>z)
      for(let i=0;i<n;i++){const a=zs[i],b=zs[i+1]
        m.quad(...flip([d*X,deck,b],[E(b),deck,b],[E(a),deck,a],[d*X,deck,a]).reverse(),0x8a4630,{step:1.6})
        m.quad(...flip([d*X,under,a],[E(a,.5),under,a],[E(b,.5),under,b],[d*X,under,b]).reverse(),0x123a58,{step:1.6})
        ;[[deck+.03,deck-.14,0],[deck-.17,deck-.31,.22],[deck-.34,under,.44]].forEach(([y1,y0,o],j)=>{
          const f=[[E(a,o),y0,a],[E(b,o),y0,b],[E(b,o),y1,b],[E(a,o),y1,a]];s.quad(...(d>0?f:[f[1],f[0],f[3],f[2]]).map(p=>p),j?mix(pearl,0x7fb8cc,j*.35):pearl,{step:3})
          const u=[[E(a,o),y0,a],[E(b,o),y0,b],[E(b,o+.24),y0,b],[E(a,o+.24),y0,a]];k.g.quad(...(d>0?[u[1],u[0],u[3],u[2]]:u),rgb(j===2?honey:foam,j===2?.9:.75),{step:3})
        })
      }
      const line=zs.filter(z=>z>back+1.9).map(z=>[E(z,.12),z]);for(let i=0;i+1<line.length;i++){const [a,b]=line[i],[c,e]=line[i+1];k.v.quad([a,deck+.05,b],[c,deck+.05,e],[c,deck+.98,e],[a,deck+.98,b],rgb(0xa8ecf4),{step:9})}
      railing(k,P,line,deck,{every:1.05,top:.05,post:(q,x,y,z,h)=>q.s.cyl(silver,x,y+h/2,z,.02,h,6,{top:false})})
      for(let z=back+1.4;z<Z;z+=1.7)k.g.cyl(rgb(honey,.95),d*(edgeAt(L,z)+2.5),under-.02,z,.16,.03,14,{top:false,bottom:true}),s.ring(silver,d*(edgeAt(L,z)+2.5),under-.02,z,.18,.02,16,5)
      // ---- Columns of water: light in glass with bubbles rising, held by silver.
      for(const z of columns){const x=E(z,.75);m.cyl(0x0a2036,x,.17,z,.56,.34,28);s.ring(silver,x,.34,z,.52,.05,28,6);k.g.lathe(0,x,.36,z,[[.36,0],[.36,1.2],[.36,2.6],[.36,under-.6]],20,{ks:i=>[rgb(0x8ff6f2,.95),rgb(0x34c2d2,.8),rgb(0x1580a4,.68),rgb(0x0e4c78,.6)][i]});k.v.lathe(rgb(0xc8fafa),x,.36,z,[[.42,0],[.42,under-.6]],20);bubbles(k,x,z,.37,.5,under-.5,46,rd,.04,true)
        s.lathe(silver,x,under-.26,z,[[.42,0],[.5,.06],[.46,.12],[.6,.26]],28);k.g.lathe(0,x,deck,z,[[.3,0],[.27,1.6],[.24,3.2],[.3,H-deck]],18,{ks:i=>[rgb(0x57dce4,.85),rgb(0x1f93b4,.7),rgb(0x12608c,.6),rgb(0x3ab4cc,.7)][i]});k.v.lathe(rgb(0xc8fafa),x,deck,z,[[.35,0],[.31,1.6],[.28,3.2],[.35,H-deck]],18);bubbles(k,x,z,.285,deck+.2,H-.4,30,rd,.034,true);s.ring(silver,x,deck+.05,z,.36,.045,24,6);s.lathe(silver,x,H-.5,z,[[.3,0],[.42,.25],[.8,.75],[.95,.9]],24);k.pool(0x3fd6e0,x,.014,z,1.5,.4)}
      // ---- The back beside the stage, the stairs of pearl.
      const h=stage.half,x=d*(h+X)/2,w=X-h;for(let i=0;i<22;i++){const u=x-w/2+w*i/22,v=x-w/2+w*(i+1)/22,c=t=>mix(0x14456c,0x0a2442,.5+.5*Math.sin(t*2.6)),e=t=>back+.1*Math.sin(t*2.6);m.quad([u,0,e(u)],[v,0,e(v)],[v,under,e(v)],[u,under,e(u)],0,{ks:[c(u),c(v),c(v),c(u)]});const f=t=>-Z+.1+.1*Math.sin(t*2.6);m.quad([u,deck,f(u)],[v,deck,f(v)],[v,H+2,f(v)],[u,H+2,f(u)],0,{ks:[c(u),c(v),c(v),c(u)].map((q,j)=>j<2?mix(q,0x1c86a4,.6):q)})}
      m.quad([x-w/2,deck,back],[x+w/2,deck,back],[x+w/2,deck,-Z],[x-w/2,deck,-Z],0x0d4a62);s.box(pearl,x,deck-.05,back+.06,w,.17,.16);m.box(0x123a58,x,(deck+under)/2-.07,back-.02,w,deck-under-.1,.16);k.g.box(rgb(foam,.75),x,deck-.15,back+.1,w,.02,.05)
      {const l=[[d*(h+.5),back+.05],[d*(X-4.2),back+.05]];for(let i=0;i<1;i++)k.v.quad([l[0][0],deck+.05,l[0][1]],[l[1][0],deck+.05,l[1][1]],[l[1][0],deck+.98,l[1][1]],[l[0][0],deck+.98,l[0][1]],rgb(0xa8ecf4),{step:9});railing(k,P,l,deck,{every:1.05,top:.05,post:(q,x,y,z,e)=>q.s.cyl(silver,x,y+e/2,z,.02,e,6,{top:false})})}
      put(k,d*14,0,back+.12,0,()=>{for(let i=0;i<10;i++){const a=Math.PI*i/10,b=Math.PI*(i+1)/10,q=t=>[Math.cos(t)*1.15,1.75+Math.sin(t)*1.15,.05];k.g.tri([0,1.4,.05],q(a),q(b),0,{ks:[rgb(0xffcf7a,.75),rgb(0xd97a1e,.6),rgb(0xd97a1e,.6)]})}k.g.quad([-1.15,0,.05],[1.15,0,.05],[1.15,1.75,.05],[-1.15,1.75,.05],0,{ks:[0xb8621a,0xb8621a,0xe09030,0xe09030].map(c=>rgb(c,.6))});s.tube(silver,[[1.15,0,.07],...Array.from({length:13},(_,i)=>[Math.cos(Math.PI*i/12)*1.15,1.75+Math.sin(Math.PI*i/12)*1.15,.07]),[-1.15,0,.07]],.08,8);s.box(silver,0,1.4,.08,.05,2.8,.05);for(const u of [-.12,.12])s.box(silver,u,1.25,.12,.04,.8,.05)})
      for(const u of [7.6,11.6])put(k,d*u,deck+2.2,-Z+.32,0,()=>{const r=1.25,c=t=>mix(0x0f5f88,0x7fe9ee,Math.max(0,Math.sin(t))**.8);for(let i=0;i<40;i++){const a=i/40*TAU,b=(i+1)/40*TAU;k.g.tri([0,0,0],[Math.cos(a)*r,Math.sin(a)*r,0],[Math.cos(b)*r,Math.sin(b)*r,0],0,{ks:[rgb(0x2aa4c0,.7),rgb(c(a),.75),rgb(c(b),.75)]})}s.tube(silver,Array.from({length:41},(_,i)=>[Math.cos(i/40*TAU)*r,Math.sin(i/40*TAU)*r,.06]),.11,8);for(let i=0;i<4;i++)k.g.at(-.6+i*.4,-.3+.3*((i*2)%3),.05,0,()=>fish(k.g,.5,0xbfe8f0))})
      {const f=t=>[d*(6.4+t*4.4),1.0+t*1.9+.35*Math.sin(t*7),back+.2];for(let i=0;i<26;i++){const t=i/25,p=f(t);s.at(p[0]+(rd()-.5)*.6,p[1]+(rd()-.5)*.9,p[2],d>0?.1:Math.PI-.1,()=>fish(s,.55+rd()*.3,rgb(0xf4fcff,1.4)))}}
      const {x0,steps,run,z0,z1}=L.stairs,up=deck/steps,zm=(z0+z1)/2,dw=z1-z0
      for(let i=0;i<steps;i++){const u=d*(x0+run*(i+.5)),y=up*(i+1);s.box(pearl,u,y-.04,zm,run+.03,.08,dw+.1);k.g.box(rgb(foam,.95),u-d*(run/2+.005),y-.1,zm,.02,.035,dw-.1);m.box(0x15506e,u-d*run/2,y-up/2,zm,.015,up,dw)}
      const e=d*(x0+run*steps),v=z1+.02;{const a=[d*x0,0,v],b=[e,0,v],c=[e,deck-.1,v],f=[d*x0,.02,v];const ks=[0x0a2442,0x0a2442,0x1c86a4,0x0f3a5c];d>0?m.quad(a,b,c,f,0,{ks}):m.quad(b,a,f,c,0,{ks:[ks[1],ks[0],ks[3],ks[2]]})}
      for(let j=0;j<4;j++){const f=.24+j*.2;s.tube(mix(silver,0x3f9ab8,j*.2),Array.from({length:22},(_,i)=>{const t=i/21,u=d*(x0+.5+(run*steps-.5)*t);return [u,deck*t*f+.06*Math.sin(t*16+j)+.05,v+.03]}),.03,5)}
      s.tube(silver,[[d*x0,up,v+.02],[e,deck,v+.02]],.05,6);k.v.quad([d*x0,up+.02,v-.1],[e,deck,v-.1],[e,deck+.95,v-.1],[d*x0,.98,v-.1],rgb(0xa8ecf4),{step:9});s.tube(silver,[[d*(x0-.25),.98,v-.1],[d*x0,1.02,v-.1],[e,deck+1,v-.1]],.05,8);s.cyl(silver,d*(x0-.25),.5,v-.1,.05,1,10);drop(k,d*(x0-.25),1.32,v-.1,.15,.55)
    }
    // ---- The stage in a great shell of pearl.
    const h=stage.half,S=stage;m.box(0x0c2238,0,S.y/2,(back-Z)/2+.45,h*2,S.y,Z+back+.9,{skip:'bk'});s.quad([-h,S.y+.01,back+.9],[h,S.y+.01,back+.9],[h,S.y+.01,-Z],[-h,S.y+.01,-Z],0x1f5a78);s.box(silver,0,S.y,back+.92,h*2,.07,.06);k.g.box(rgb(foam,.95),0,S.y-.07,back+.93,h*2,.03,.03)
    m.quad([-h,0,-Z],[h,0,-Z],[h,H+2,-Z],[-h,H+2,-Z],0x081a30);for(const d of [-1,1])m.quad(...(d<0?[[-h,0,back],[-h,0,-Z],[-h,H+2,-Z],[-h,H+2,back]]:[[h,0,-Z],[h,0,back],[h,H+2,back],[h,H+2,-Z]]),0x0a2442)
    {const n=17,rib=(i,t)=>{const a=Math.PI*(.02+.96*i/n),r=t*5.5*(1+.035*Math.cos((i%1)*TAU)),b=.75*Math.sin(t*R);return [Math.cos(a)*r*.86,S.y+Math.sin(a)*r+.05,-Z+3.3-3*Math.cos(t*1.3)*1+.3-b*.2]}
      for(let i=0;i<n;i++)for(let j=0;j<8;j++){const t=j/8,u=(j+1)/8,f=i+.5,c=(q,v)=>mix(mix(0xff9a86,0xfff2ea,Math.min(1,v*1.15)),0x5fa8c0,q?.55:0),pull=(p,k2)=>[p[0],p[1],p[2]-.26*k2];const A=rib(i,t),B=rib(i,u),C=pull(rib(f,u),u),D=pull(rib(f,t),t),E2=rib(i+1,u),F2=rib(i+1,t);m.quad(D,A,B,C,0,{ks:[c(1,t),c(0,t),c(0,u),c(1,u)].map(e=>rgb(e,1.15)),step:2});m.quad(F2,D,C,E2,0,{ks:[c(0,t),c(1,t),c(1,u),c(0,u)].map(e=>rgb(e,1.15)),step:2})}
      const rim=[];for(let i=0;i<=n*8;i++){const p=rib(i/8,1),q=.3*Math.abs(Math.sin(i/8*Math.PI));const a=Math.PI*(.02+.96*i/8/n);rim.push([p[0]+Math.cos(a)*q,p[1]+Math.sin(a)*q,p[2]+.04])}s.tube(silver,rim,.09,7);k.g.tube(rgb(honey,1),rim.map(p=>[p[0]*1.02,p[1]*1.01,p[2]-.12]),.05,5)}
    curtain(k,-h,-h+1.1,S.y,H+.5,back-.4,0x1a8aa0,.16);curtain(k,h-1.1,h,S.y,H+.5,back-.4,0x1a8aa0,.16)
    // A wave of silver over the stage with the name.
    for(let j=0;j<3;j++)s.tube(mix(silver,0x4fb0c8,j*.3),Array.from({length:60},(_,i)=>{const x=-h-.7+(h*2+1.4)*i/59;return [x,S.top+.25+j*.3+.2*Math.sin(x*1.15+j*.7),back+.15-j*.05]}),.07,6)
    m.box(0x0a2340,0,S.top+1.62,back+.1,6.6,1.5,.12);k.q.card(0xffffff,0,S.top+1.62,back+.17,5.4,1.35,at('plate'));s.tube(silver,[[-3.3,S.top+.87,back+.17],[3.3,S.top+.87,back+.17],[3.3,S.top+2.37,back+.17],[-3.3,S.top+2.37,back+.17],[-3.3,S.top+.87,back+.17]],.05,6)
    // ---- The front wall.
    for(let i=0;i<64;i++){const u=X-2*X*i/64,v=X-2*X*(i+1)/64,c=t=>mix(0x14456c,0x0a2442,.5+.5*Math.sin(t*2.6));if(Math.abs((u+v)/2)<door.half)continue;m.quad([u,0,Z-.1],[v,0,Z-.1],[v,H+2,Z-.1],[u,H+2,Z-.1],0,{ks:[c(u),c(v),c(v),c(u)]})}m.quad([door.half,door.top,Z-.1],[-door.half,door.top,Z-.1],[-door.half,H+.6,Z-.1],[door.half,H+.6,Z-.1],night);k.g.quad([door.half,0,Z-.05],[-door.half,0,Z-.05],[-door.half,door.top,Z-.05],[door.half,door.top,Z-.05],rgb(honey,.6))
    // ---- The ceiling: the sea's surface from below, light where the waves turn to the middle, a net of sun upon it.
    {const n=52,q=2*X/n,e=(x,z)=>[x,top(L,x,z),z],c=(x,z)=>{const d=.2,sx=(top(L,x+d,z)-top(L,x-d,z))/(2*d),sz=(top(L,x,z+d)-top(L,x,z-d))/(2*d),r=Math.hypot(x,z)+.01,f=Math.max(0,(sx*x+sz*z)/r*-1.1+.35+.45*swell(x,z)),near=Math.exp(-r*r/90);return rgb(mix(mix(0x062a50,0x1290b4,Math.min(1,f*.75+near*.45)),0xa8f6f4,Math.min(1,Math.max(0,f-.5)*1.2*(.12+near)+Math.exp(-r*r/16)*.5)),1)}
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=-X+i*q,z=-Z+j*2*Z/n,x2=x+q,z2=z+2*Z/n;const a=[x,z],b=[x2,z],d=[x2,z2],f=[x,z2];k.g.tri(e(...a),e(...b),e(...d),0,{ks:[c(...a),c(...b),c(...d)]});k.g.tri(e(...a),e(...d),e(...f),0,{ks:[c(...a),c(...d),c(...f)]})}}
    // ---- Amber over the tables: a cluster of drops on silver lines.
    for(const [x,z,a] of [...L.roulette,...L.jack]){put(k,x,0,z,a,()=>{const n=7;s.lathe(silver,0,3.75,0,[[.0,-.03],[.8,0],[.8,.05],[0,.08]],28,{sx:1.5,sz:.55});s.cyl(silver,0,6.2,0,.02,4.8,6,{top:false});for(let i=0;i<n;i++){const u=(i-3)*.32,v=.16*Math.sin(i*2.3),y=2.95+.24*Math.sin(i*1.7);drop(k,u,y,v,.13+.035*(i%3),.42+.07*((i*2)%3));s.cyl(silver,u,(y+.2+3.75)/2,v,.008,3.55-y,4,{top:false})}});k.pool(0xffb050,x,.94,z,1.5,.16)}
  },
  centre(k,L){
    const m=k.m,s=k.s,g=k.g,r=dice(41)
    // The bar's island and the foot of the tower.
    for(const [q,y,h] of [[2.75,0,1.0],[2.45,1.0,.36]]){m.lathe(P.woodDark,0,y,0,[[q,0],[q,h-.04]],56);s.lathe(silver,0,y+h-.04,0,[[q,0],[q+.03,.01],[q+.03,.035],[q,.045],[q-.5,.046]],56);g.lathe(rgb(foam,.95),0,y+h-.07,0,[[q+.004,-.03],[q+.006,0]],56)}
    for(let i=0;i<72;i++){const a=i/72*TAU;bottle(k,Math.sin(a)*2.6,1.0,Math.cos(a)*2.6,i*5)}
    s.lathe(silver,0,1.36,0,[[2.44,0],[2.44,.05],[2.3,.12],[2.22,.3],[2.14,.34]],64)
    // The water: its far side bright towards the top, the bed of sand, stones, amber and bladderwrack.
    const y0=1.6,h=6.4,rr=t=>2.02+.0*t,ring=[0,.12,.3,.5,.7,.88,1].map(t=>[rr(t),h*t]),tone=[0x0a3f5e,0x0d5878,0x1277a0,0x1e9cbc,0x46c8d8,0x9cf0ee,0xe6fffa]
    g.lathe(0,0,y0,0,ring,64,{inside:true,ks:(i,t)=>rgb(mix(tone[i],0x04202e,.18+.18*Math.sin(t*TAU*9+i)),.92)})
    g.disc(0,0,y0+.12,0,2.02,40,{ks:[rgb(0xcfa868,.6),rgb(0x5a6a58,.5)]});for(let i=0;i<46;i++){const a=r()*TAU,q=1.8*Math.sqrt(r()),u=Math.sin(a)*q,v=Math.cos(a)*q;i%3?g.ball(rgb([0x6f8a90,0x3f5a66,0x8a8270][i%3],.6),u,y0+.16,v,.1+r()*.2,7,{sy:.6,flat:true}):g.ball(rgb(i%2?amber:honey,.95),u,y0+.18,v,.07+r()*.1,7,{sy:.75,flat:true})}
    for(let i=0;i<22;i++){const a=r()*TAU,q=.5+1.3*r(),hh=.8+r()*2.1,u=Math.sin(a)*q,v=Math.cos(a)*q,c=mix(0x1a7a50,0x7a8a2c,r());for(let j=0;j<8;j++){const w=t=>[u+.16*Math.sin(t*.9+i),y0+.15+hh*t/8,v+.16*Math.cos(t*.7+i*2)],A=w(j),B=w(j+1),e=.06*(1-j/9);for(const f of [0,R])for(const d of [-1,1]){const x=Math.cos(a+f)*e*d,z=-Math.sin(a+f)*e*d;g.quad([A[0]-x,A[1],A[2]-z],[A[0]+x,A[1],A[2]+z],[B[0]+x,B[1],B[2]+z],[B[0]-x,B[1],B[2]-z],rgb(c,.75),{step:9})}}}
    bubbles(k,0,0,1.7,y0+.3,y0+h,90,r,.05)
    // Glass, its bright edges, the silver collar from which the shoal bursts out.
    k.v.lathe(rgb(0xd8ffff),0,y0,0,[[2.12,0],[2.12,h]],64);for(let i=0;i<8;i++){const a=i/8*TAU+.2;k.v.at(0,0,0,a,()=>k.v.quad([-.09,y0,2.14],[.09,y0,2.14],[.09,y0+h,2.14],[-.09,y0+h,2.14],rgb(0xffffff),{step:9}))}
    s.lathe(silver,0,y0+h,0,[[2.1,-.1],[2.24,-.05],[2.24,.08],[2.1,.12]],64)
    for(let i=0;i<20;i++){const a=i/20*TAU,q=[];for(let j=0;j<=9;j++){const t=j/9;q.push([Math.sin(a+t*.9)*(2.2+t*t*2.7),y0+h+.05+t*1.55+.22*Math.sin(t*5),Math.cos(a+t*.9)*(2.2+t*t*2.7)])}s.tube(mix(pearl,0x55c4d6,(i%2)*.5),q,q.map((_,j)=>.13*(1-j/9)+.015),6)}
    // Foam and light where it meets the ceiling.
    for(let i=0;i<60;i++){const a=r()*TAU,q=2+r()*2.6;g.ball(rgb(foam,.8+.2*r()),Math.sin(a)*q,y0+h+.3+r()*1.3,Math.cos(a)*q,.03+r()*.09,6)}
    // ---- The shoal that has left the water: silver sprats on threads, a whirl that widens over the whole hall.
    const N=k.lite?400:1150;for(let i=0;i<N;i++){
      const t=i/N,a=t*TAU*3.4+(r()-.5)*.5,q=3.1+7.4*t**.85+(r()-.5)*1.7,y=8.15-1.15*Math.sin(t*5.2+.4)*(.4+.6*t)+(r()-.5)*1.15*(.7+.5*t),x=Math.sin(a)*q,z=Math.cos(a)*q;if(y<5.4||Math.abs(x)>11||z<-7.6)continue
      g.at(x,y,z,a+(r()-.5)*.35,()=>fish(g,.44+r()*.26,mix(mix(0xe6f6fa,0x8fc4d4,r()*.6),0xffb04a,r()<.14?.85:0)),1,(r()-.5)*.5)
    }
  },
  // The living shoal inside the tower: three layers that turn at different speeds.
  live(root,L,mats){
    const r=dice(9),turn=[];for(let j=0;j<4;j++){const m=new Mold();for(let i=0;i<120;i++){const a=r()*TAU,q=.55+j*.36+(r()-.5)*.26,y=2.5+5.1*r()+.4*Math.sin(a*2);m.at(Math.sin(a)*q,y,Math.cos(a)*q,a+(j%2?Math.PI:0),()=>fish(m,.34+r()*.12,rgb(0xd8f4fa,1)),1,(r()-.5)*.4)}const g=group(root);g.add(m.mesh(mats.bright,null,'Parv'));turn.push([g,(j%2?-1:1)*(.34-.05*j)])}
    return dt=>{for(const [g,v] of turn)g.rotation.y+=v*dt}
  }
}
