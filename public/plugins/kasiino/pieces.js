// B2083, B2084: the things of a casino, made of the colours of a style. k: the molds {m matte, s polished, g glowing, p printed, q glowing
// pictures}, all: the ones there are, each once. Every thing stands at the mold's own origin, its front to +z.
import {at,wheelOrder} from './sheet.js'
import {rgb,mix} from './mold.js'

const R=Math.PI/2,TAU=Math.PI*2
const molds=k=>k.all||[k.m,k.s,k.g,k.p,k.q]
export function put(k,x,y,z,a,f,s=1){
  // All molds move together; halos are given in the room's own places.
  const M=molds(k),go=i=>i<M.length?M[i].at(x,y,z,a,()=>go(i+1),s):f(k)
  go(0)
}
const chipColours=[0xf2ead8,0xc4242c,0x1f6fc4,0x1f8a4c,0x20242c,0x7a3fb0,0xe2902a]
// A stack: one turned shape, a lighter line between every two of its chips.
export function chips(k,x,y,z,n,c){
  const o=.004*Math.sin(n*7.3+x*9),h=n*.0135,q=rgb(chipColours[c%7]),r=Math.min(n,3)*2,w=mix(q,0xfffaf0,.55)
  k.m.lathe(q,x+o,y+.001,z-o,Array.from({length:r+1},(_,i)=>[.036,h*i/r]),7,{ks:i=>i%2?q:w});k.m.disc(mix(q,0xfffaf0,.7),x+o,y+.0015+h,z-o,.036,7)
}
// Upholstered chair on one leg for the gaming tables; h the seat's height.
export function stool(k,P,h=.74,back=.42){
  k.s.lathe(P.metal,0,0,0,[[.24,0],[.25,.02],[.21,.045],[.05,.07],[.038,.12],[.038,h-.12],[.12,h-.07]],9)
  k.s.ring(P.metal,0,h*.42,0,.17,.014,10,3);k.s.box(P.metal,0,h*.42,0,.34,.016,.016,{skip:'lrb'})
  k.m.lathe(P.seat,0,h-.07,0,[[.12,0],[.235,.012],[.25,.05],[.235,.092],[.16,.112],[0,.118]],11)
  if(!back)return
  // The back goes round behind the sitter (at -z, the sitter looks to +z).
  const n=6,w=1.15;for(let i=0;i<n;i++){const a=Math.PI-w+2*w*i/n,b=Math.PI-w+2*w*(i+1)/n,e=t=>.72+.28*Math.cos((t-Math.PI)/w*1.35),p=(t,r,y)=>[Math.sin(t)*r,y,Math.cos(t)*r],y0=h+.05,ya=h+.05+back*e(a),yb=h+.05+back*e(b)
    k.m.quad(p(b,.21,y0),p(a,.21,y0),p(a,.24,ya),p(b,.24,yb),P.seat);k.m.quad(p(a,.265,y0),p(b,.265,y0),p(b,.295,yb),p(a,.295,ya),P.seatBack??P.seat)
    k.s.quad(p(a,.235,ya),p(a,.3,ya),p(b,.3,yb),p(b,.235,yb),P.metal)
  }
  for(const s of [-1,1]){const a=Math.PI+s*w;k.m.quad([Math.sin(a)*.21,h+.05,Math.cos(a)*.21],[Math.sin(a)*.265,h+.05,Math.cos(a)*.265],[Math.sin(a)*.295,h+.05+back*.74,Math.cos(a)*.295],[Math.sin(a)*.24,h+.05+back*.74,Math.cos(a)*.24],P.seat);k.m.quad([Math.sin(a)*.265,h+.05,Math.cos(a)*.265],[Math.sin(a)*.21,h+.05,Math.cos(a)*.21],[Math.sin(a)*.24,h+.05+back*.74,Math.cos(a)*.24],[Math.sin(a)*.295,h+.05+back*.74,Math.cos(a)*.295],P.seat)}
}
// An outline's rail: a tube round it.
const rail=(m,c,line,y,r,seg=6)=>m.tube(c,[...line,line[0]].map(([u,v])=>[u,y,v]),r,seg)
const skirt=(m,c,line,y0,y1,f=1)=>line.forEach((p,i)=>{const q=line[(i+1)%line.length];m.quad([p[0]*f,y0,p[1]*f],[q[0]*f,y0,q[1]*f],[q[0],y1,q[1]],[p[0],y1,p[1]],c,{step:.8})})
// The roulette table: 4.6 m long, the wheel at -x, the players at +z and the far end, the dealer at -z. live: the wheel turns and the chips are the game's
// (rulett/, B2080): only the bowl with its track is here.
export function roulette(k,P,{live=false}={}){
  const y=.92,line=[];const n=10
  for(let i=0;i<=n;i++){const a=-R+Math.PI*i/n;line.push([1.75+Math.cos(a)*.62,-Math.sin(a)*.86])}
  for(let i=0;i<=n;i++){const a=R+Math.PI*i/n;line.push([-1.72+Math.cos(a)*.86,-Math.sin(a)*.86])}
  // line goes round anticlockwise seen from above (x right, z towards the viewer).
  skirt(k.s,P.wood,line,.7,y,.985);skirt(k.m,P.woodDark,line,.55,.7,.93)
  for(const u of [-1.6,1.45]){
    k.s.lathe(P.wood,u,0,0,[[.52,0],[.54,.05],[.44,.09],[.3,.16],[.24,.3],[.3,.42],[.5,.55],[.62,.62]],14);k.s.ring(P.metal,u,.05,0,.535,.018,18,3);k.s.ring(P.metal,u,.3,0,.25,.022,14,4)
  }
  k.s.box(P.metal,-.08,.3,0,2.6,.05,.09)
  // Cloth, layout, the padded edge and a line of metal under it.
  k.p.quad([-.92,y+.002,.74],[2.12,y+.002,.74],[2.12,y+.002,-.78],[-.92,y+.002,-.78],0xffffff,{t:(([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]])(at('roulette')),step:.5})
  const c=[.1,0];line.forEach((p,i)=>{const q=line[(i+1)%line.length];k.m.tri([c[0],y,c[1]],[p[0],y,p[1]],[q[0],y,q[1]],P.felt)})
  rail(k.s,P.pad,line,y+.035,.062);rail(k.s,P.metal,line.map(([u,v])=>[u*.99,v*.985]),y-.05,.016,3)
  // The wheel: a bowl of polished wood, the numbers, the golden turret, the ball.
  const w=-1.68,rack=()=>{for(let i=0;i<7;i++)for(let j=0;j<3;j++)if(!live||j<2)chips(k,-.72+i*.085,y,live?-.745+j*.088:-.66+j*.082,live?3+(i*5+j*3)%4:9+(i*5+j*3)%9,i)}
  if(live){
    k.s.lathe(P.wood,w,y,0,[[.72,-.02],[.775,.05],[.775,.13],[.755,.158],[.725,.158],[.708,.14]],54);k.s.ring(P.metal,w,y+.158,0,.74,.011,54,4)
    // The slope down to the numbers, the dark track the ball runs on above it, inlaid lines of light wood.
    k.s.lathe(mix(P.wood,0xc07a3c,.25),w,y,0,[[.505,.05],[.53,.053],[.58,.066],[.62,.081],[.655,.097]],54,{inside:true,ks:i=>mix(P.wood,0xb06a30,.1+.12*i)})
    k.s.lathe(P.woodDark,w,y,0,[[.655,.099],[.668,.104],[.692,.108],[.704,.12],[.71,.142]],54,{inside:true});k.s.ring(P.metal,w,y+.1,0,.655,.005,54,3);k.s.ring(P.metal,w,y+.056,0,.535,.004,54,3)
    k.m.disc(P.woodDark,w,y+.016,0,.51,40)
    for(let i=0;i<8;i++){const a=i/8*TAU+.2;k.s.at(w+Math.sin(a)*.612,y+.078,Math.cos(a)*.612,a+(i%2?R:0),()=>k.s.lathe(0xffd27a,0,0,0,[[.036,0],[.03,.013],[.014,.021],[0,.023]],8,{sx:.5}))}
    rack();board(k,P);return
  }
  k.s.lathe(P.wood,w,y,0,[[.72,-.02],[.76,.06],[.74,.12],[.7,.135],[.63,.1],[.53,.05]],30);k.s.ring(P.metal,w,y+.13,0,.715,.012,30,3)
  k.s.lathe(P.woodDark,w,y,0,[[.53,.05],[.5,.045],[.47,.06]],30);const W=at('wheel'),cx=(W[0]+W[2])/2,cy=(W[1]+W[3])/2,h=(W[2]-W[0])/2,v=(W[3]-W[1])/2,s=30
  for(let i=0;i<s;i++){const a=i/s*TAU,b=(i+1)/s*TAU,q=(t,r,yy)=>[w+Math.sin(t)*r,y+yy,Math.cos(t)*r],u=(t,r)=>[cx+Math.sin(t)*r*h*.97,cy-Math.cos(t)*r*v*.97];k.p.tri(q(a,.48,.062),q(b,.48,.062),q(b,.0001,.075),0xffffff,{t:[u(a,1),u(b,1),u(b,0)]});}
  for(let i=0;i<8;i++){const a=i/8*TAU+.2;k.s.ball(P.metal,w+Math.sin(a)*.62,y+.098,Math.cos(a)*.62,.022,4)}
  k.s.lathe(P.metal,w,y+.07,0,[[.12,0],[.1,.02],[.035,.045],[.03,.12],[.055,.14],[.055,.155],[.03,.17],[.022,.21],[.04,.235],[0,.262]],9);for(let i=0;i<4;i++)k.s.box(P.metal,w+Math.sin(i*R+.4)*.1,y+.17,Math.cos(i*R+.4)*.1,.02,.02,.2,{a:i*R+.4})
  k.s.ball(0xffffff,w+.33,y+.092,.2,.018,8)
  // Bets, the dealer's bank, the marker, the board of the last numbers.
  ;[[-.3,.2,3,1],[.02,-.1,2,4],[.1,.22,5,2],[.52,-.35,1,0],[.72,.06,4,3],[1.1,-.1,3,6],[1.28,.24,2,1],[.4,.5,6,2],[1.0,.66,4,1],[-.2,.66,3,5],[.82,-.36,2,3]].forEach(([u,z,m,q])=>chips(k,u,y+.003,z,m,q))
  rack()
  k.s.lathe(P.metal,.34,y,.0,[[.03,0],[.03,.02],[.012,.035],[.012,.08],[.02,.095],[0,.11]],10)
  board(k,P);const N=at('numbers');k.q.card(0xffffff,-2.62+Math.sin(.35)*.036,1.78,-.62+Math.cos(.35)*.036,.46,.92,N,{a:.35})
}
// The board of the last numbers stands by the wheel, seen from the players' side and from the far end.
function board(k,P){
  k.s.lathe(P.metal,-2.62,0,-.62,[[.2,0],[.2,.03],[.03,.06],[.03,1.32]],12);k.s.box(P.metal,-2.62,1.78,-.62,.52,.98,.06,{a:.35})
}
// Blackjack for five: a half-moon, the players on the round side at +z. live: the cards and the bets are the game's (blackjack/, B2081).
export function blackjack(k,P,{live=false}={}){
  const y=.92,n=18,line=[];for(let i=0;i<=n;i++){const a=Math.PI*i/n;line.push([Math.cos(Math.PI-a)*1.42,Math.sin(a)*1.32-.42])}line.push([1.42,-.6],[-1.42,-.6])
  skirt(k.s,P.wood,line,.7,y,.97);skirt(k.m,P.woodDark,line,.56,.7,.9)
  k.s.lathe(P.wood,0,0,.05,[[.5,0],[.52,.05],[.4,.1],[.22,.2],[.2,.36],[.32,.5],[.6,.62]],18);k.s.ring(P.metal,0,.05,.05,.515,.018,18,3);k.s.ring(P.metal,0,.3,.05,.205,.02,14,4)
  const [a,b,c,d]=at('jack'),t=([u,v])=>[a+(u+1.42)/2.84*(c-a),d-(v+.6)/1.775*(d-b)],m=[0,.1]
  line.forEach((p,i)=>{const q=line[(i+1)%line.length];k.p.tri([m[0],y+.002,m[1]],[p[0],y+.002,p[1]],[q[0],y+.002,q[1]],0xffffff,{t:[t(m),t(p),t(q)]})})
  const arc=line.slice(0,n+1);k.s.tube(P.pad,arc.map(([u,v])=>[u,y+.035,v]),.066,6);k.s.box(P.wood,0,y+.01,-.63,2.9,.06,.09);k.s.tube(P.metal,arc.map(([u,v])=>[u*.985,y-.05,v*.985]),.016,3)
  // The bank, the shoe, the cards on the table.
  k.s.box(P.metal,0,y+.014,-.45,.9,.02,.2);for(let i=0;i<9;i++){k.s.box(chipColours[i%7],-.38+i*.095,y+.045,-.45,.075,.055,.17)}
  k.s.box(0x15171c,-.98,y+.08,-.38,.17,.15,.32,{a:.4});k.s.box(0x15171c,1.02,y+.05,-.4,.16,.09,.13,{a:-.3})
  if(live)return
  const C=at('cards'),card=(i,u,z,r)=>{const w=(C[2]-C[0])/4,T=[C[0]+i*w+.0006,C[1],C[0]+(i+1)*w-.0006,C[3]];k.p.at(u,y+.007+i*.0012,z,r,()=>k.p.quad([-.055,0,.08],[.055,0,.08],[.055,0,-.08],[-.055,0,-.08],0xffffff,{t:[[T[0],T[1]],[T[2],T[1]],[T[2],T[3]],[T[0],T[3]]]}))}
  card(1,-.1,-.2,.04);card(2,.04,-.2,-.05)
  for(let i=0;i<5;i++){const q=Math.PI*(.86-.18*i),u=Math.cos(q)*1.02,v=Math.sin(q)*.95-.42;if(i!==3){card(i%4,u*.86,v*.86-.02,q-R+.1);card((i+2)%4,u*.86+.06,v*.86+.03,q-R-.06)}chips(k,u*1.12,y+.003,v*1.12+.03,3+i*2%5,i+1);chips(k,u*1.12+.09,y+.003,v*1.12-.02,2+i%3,i+3)}
}
// A machine of one of the four themes (i): its player sits at +z.
export function slot(k,P,i){
  const names=['scooter','sprat','tram','song'],glow=[0x1dffa0,0x36c8ff,0xffb52e,0xe26bff][i%4],w=.74
  k.m.box(P.cabinet,0,.32,-.08,w,.64,.56,{skip:'b'});k.s.box(P.metal,0,.06,.21,w+.02,.08,.03);k.g.box(rgb(glow,.9),0,.56,.205,w-.1,.018,.012)
  // The deck slopes to the player; the screen leans back; a curved crown over it.
  k.s.quad([-w/2,.66,.42],[w/2,.66,.42],[w/2,.78,.12],[-w/2,.78,.12],P.lacquer);k.m.quad([-w/2,.5,.36],[w/2,.5,.36],[w/2,.66,.42],[-w/2,.66,.42],P.cabinet);k.m.quad([w/2,.5,.36],[w/2,.5,.1],[w/2,.78,.12],[w/2,.66,.42],P.cabinet);k.m.quad([-w/2,.5,.1],[-w/2,.5,.36],[-w/2,.66,.42],[-w/2,.78,.12],P.cabinet)
  k.s.box(P.metal,0,.655,.425,w+.02,.025,.025);for(let b=0;b<5;b++){k.g.cyl(rgb(b===4?0xff3b30:0xffe6a8,b===4?1:.75),-.26+b*.12+(b===4?.05:0),.716,.285,b===4?.05:.034,.03,6)}
  const S=at(names[i%4]);k.m.box(P.cabinet,0,1.28,-.12,w,1.04,.4,{skip:'b'});k.q.card(0xffffff,0,1.18,.137,w-.12,.8,S,{tilt:-.12})
  for(const s of [-1,1]){k.s.box(P.metal,s*(w/2-.02),1.22,.1,.045,.98,.06);k.g.box(rgb(glow),s*(w/2-.055),1.2,.128,.014,.84,.012)}
  const n=8,V=at('top'+i%4),A=.62;for(let j=0;j<n;j++){const p=t=>{const a=-A+2*A*t;return [Math.sin(a)/Math.sin(A)*(w/2),1.98+.12*(Math.cos(a)-Math.cos(A))/(1-Math.cos(A))]},a=p(j/n),b=p((j+1)/n),u=t=>V[0]+(V[2]-V[0])*t
    k.q.quad([a[0],1.68,.13],[b[0],1.68,.13],[b[0],b[1],.13],[a[0],a[1],.13],0xffffff,{t:[[u(j/n),V[1]],[u((j+1)/n),V[1]],[u((j+1)/n),V[3]],[u(j/n),V[3]]]});k.s.quad([a[0],a[1],.15],[b[0],b[1],.15],[b[0],b[1],-.3],[a[0],a[1],-.3],P.metal);k.m.quad([b[0],1.68,-.3],[a[0],1.68,-.3],[a[0],a[1],-.3],[b[0],b[1],-.3],P.cabinet)}
  k.s.box(P.metal,0,1.665,.12,w+.02,.03,.05);k.m.box(P.cabinet,0,1.82,-.09,w-.01,.3,.42,{skip:'tbf'})
  k.g.ball(rgb(glow,1),0,2.14,-.05,.055,6)
}
// A low armchair of the lounges, looking to +z.
export function armchair(k,P){
  k.m.box(P.sofa,0,.3,.02,.62,.2,.62,{skip:'b'});k.m.lathe(P.sofa,0,.4,.02,[[.3,0],[.33,.03],[.31,.09],[0,.11]],10)
  const n=8,w=1.95;for(let i=0;i<n;i++){const a=Math.PI-w+2*w*i/n,b=Math.PI-w+2*w*(i+1)/n,e=t=>.55+.45*Math.max(0,Math.cos((t-Math.PI)*.8)),p=(t,r,y)=>[Math.sin(t)*r,y,Math.cos(t)*r],y=t=>.42+.48*e(t)
    k.m.quad(p(b,.36,.3),p(a,.36,.3),p(a,.38,y(a)),p(b,.38,y(b)),P.sofa);k.m.quad(p(a,.45,.14),p(b,.45,.14),p(b,.48,y(b)),p(a,.48,y(a)),P.sofaBack??P.sofa);k.m.quad(p(a,.38,y(a)),p(a,.48,y(a)),p(b,.48,y(b)),p(b,.38,y(b)),P.sofa)}
  for(const s of [-1,1])for(const t of [-1,1])k.s.cyl(P.metal,s*.27,.08,t*.27,.02,.16,6,{top:false})
}
export function table(k,P,h=.5,r=.4){k.s.lathe(P.metal,0,0,0,[[r*.6,0],[r*.6,.015],[.05,.04],[.03,.08],[.03,h-.05],[r*.5,h-.02]],10);k.s.cyl(P.top,0,h,0,r,.035,18);k.s.ring(P.metal,0,h,0,r,.014,18,3)}
const drinks=[0xc9541e,0xe8b64a,0xb8323c,0xf0e6c0,0x6fb8a0]
export function glass(k,x,y,z,i=0){
  if(i%2){k.s.lathe(0xb9c4cc,x,y,z,[[.034,0],[.034,.004],[.006,.012],[.006,.075],[.02,.09],[.046,.13],[.052,.16]],7);k.g.disc(rgb(drinks[i%5],.75),x,y+.14,z,.044,7)}
  else{k.s.lathe(mix(0xb9c4cc,drinks[i%5],.35),x,y,z,[[.032,0],[.038,.1]],7);k.g.disc(rgb(drinks[i%5],.7),x,y+.075,z,.035,7)}
}
const bottleColours=[0x7a3a12,0x1f5a34,0xc98a2a,0x9ac4cc,0x5a1420,0xd8d2b8,0x22304a,0xb85a1a]
export function bottle(k,x,y,z,i){const c=bottleColours[i%8],h=.2+(i*7%5)*.018,r=.034+(i*3%4)*.004;k.s.lathe(c,x,y,z,[[r,0],[r,h*.62],[r*.86,h*.72],[.013,h*.86],[.013,h*1.12]],6);k.s.cyl([0xe8c878,0x1c1c20,0xc4242c][i%3],x,y+h*1.14,z,.016,.03,4);k.m.lathe(0xf2ead0,x,y+h*.18,z,[[r+.002,0],[r+.002,h*.3]],6)}
// The round bar about the middle of the hall: R0 the counter's inner edge, R1 its outer edge; open for the barmen at the back.
export function ringBar(k,P,R0,R1,{face}){
  const gap=.24,o={from:Math.PI+gap,to:Math.PI*3-gap},y=1.12
  k.s.lathe(P.top,0,0,0,[[R0,y],[R0,y+.05],[R1,y+.05],[R1+.03,y+.025],[R1,y]],72,o);k.s.lathe(P.metal,0,0,0,[[R1+.012,y-.035],[R1+.034,y-.02],[R1+.012,y-.005]],72,o)
  // lathe() draws top faces outwards: ring from inside to outside needs its upper side up.
  const n=72;for(let j=0;j<n;j++){const a=o.from+(o.to-o.from)*j/n,b=o.from+(o.to-o.from)*(j+1)/n,p=(t,r,h)=>[Math.sin(t)*r,h,Math.cos(t)*r];k.s.quad(p(a,R0,y+.052),p(a,R1,y+.052),p(b,R1,y+.052),p(b,R0,y+.052),P.top,{step:.5})}
  k.m.lathe(P.woodDark,0,0,0,[[R1-.3,.0],[R1-.3,y]],72,o);k.m.lathe(P.woodDark,0,0,0,[[R0+.08,0],[R0+.08,y]],64,{...o,inside:true})
  face(k,R1-.3,y,o);k.g.lathe(rgb(P.lamp,.95),0,0,0,[[R1-.075,y-.02],[R1-.06,y-.045],[R1-.09,y-.05]],72,o)
  k.s.lathe(P.metal,0,.2,0,Array.from({length:7},(_,i)=>{const a=-R+i/6*TAU;return [R1-.02+Math.cos(a)*.024,Math.sin(a)*.024]}),72,o)
  for(let i=0;i<15;i++){const a=o.from+(o.to-o.from)*(i+.5)/15;k.s.at(Math.sin(a)*(R1-.17),.2,Math.cos(a)*(R1-.17),a,()=>k.s.box(P.metal,0,0,0,.02,.02,.32))}
  for(const s of [-1,1]){const a=Math.PI+s*gap;k.s.at(Math.sin(a)*(R0+R1)/2,0,Math.cos(a)*(R0+R1)/2,a+R,()=>{k.s.box(P.wood,0,.56,0,.06,1.1,R1-R0+.02)})}
}
// A pot plant with long leaves.
export function plant(k,P,h=1.9,c=0x2f6b3c){
  k.s.lathe(P.pot,0,0,0,[[.2,0],[.26,.05],[.33,.42],[.36,.5],[.33,.52],[.3,.48],[0,.46]],12);const n=12
  for(let i=0;i<n;i++){const a=i*2.4,l=h*(.5+.5*((i*7)%n)/n),out=.32+.5*((i*5)%n)/n,p=t=>[Math.sin(a)*out*t*t*1.15,.46+l*(t-.33*t*t*t),Math.cos(a)*out*t*t*1.15],w=t=>.1*Math.sin(Math.min(1,t+.12)*2.9)+.006,s=[Math.cos(a),0,-Math.sin(a)]
    for(let j=0;j<4;j++){const t=j/4,u=(j+1)/4,A=p(t),B=p(u),e=(q,v,d)=>[q[0]+s[0]*w(v)*d,q[1]+Math.abs(d)*w(v)*.35,q[2]+s[2]*w(v)*d];const q=mix(c,0x8ec46a,t*.45+(i%3)*.08);for(const d of [-1,1]){const P0=A,P1=e(A,t,d),P2=e(B,u,d),P3=B;k.m.quad(...(d>0?[P0,P1,P2,P3]:[P1,P0,P3,P2]),q);k.m.quad(...(d>0?[P1,P0,P3,P2]:[P0,P1,P2,P3]),mix(q,0x0c1c10,.35))}}
  }
}
// A baluster rail along points [x,z] at height y.
export function railing(k,P,line,y,{h=1,post=null,every=.32,top=.045}={}){
  k.s.tube(P.metal,line.map(([x,z])=>[x,y+h,z]),top,6);k.s.tube(P.metal,line.map(([x,z])=>[x,y+.09,z]),.018,4)
  let left=every/2;for(let i=0;i+1<line.length;i++){const [a,b]=line[i],[c,d]=line[i+1],L=Math.hypot(c-a,d-b);let s=left;for(;s<L;s+=every){const t=s/L;post(k,a+(c-a)*t,y,b+(d-b)*t,h,Math.atan2(c-a,d-b))}left=s-L}
}
export function mic(k,P,y=0){k.s.cyl(P.metal,0,y+.015,0,.15,.03,16);k.s.cyl(P.metal,0,y+.7,0,.013,1.36,6);k.s.ball(0x23262d,0,y+1.42,.03,.045,10)}
// A grand piano, the keys at -x.
export function piano(k,P,c){
  const line=[[-.75,-.75],[.0,-.72],[.55,-.6],[.95,-.25],[1.08,.2],[.85,.62],[.3,.75],[-.75,.75]].map(([x,z])=>[x*1.05,-z])
  k.s.at(0,.82,0,0,()=>k.s.slab(c,line,.28),1,-R);k.s.at(.12,1.42,-.42,0,()=>k.s.slab(c,line.map(([x,y])=>[x*.97,y*.8]),.03),1,-R+.95);k.m.at(0,.965,0,0,()=>k.m.slab(0xb98a3c,line.map(([x,y])=>[x*.9,y*.9]),.01),1,-R)
  k.s.box(c,-.92,.74,0,.34,.1,1.52);k.m.box(0xfffaf0,-.95,.8,0,.2,.025,1.36);for(let i=0;i<20;i++)if(![2,6,9,13,16].includes(i%17))k.s.box(0x101014,-.91,.82,-.62+i*.065,.11,.02,.03);for(const [u,z] of [[-.6,-.55],[-.6,.55],[.75,0]])k.s.cyl(c,u,.34,z,.05,.68,8,{top:false});k.s.box(c,-1.45,.46,0,.38,.09,.8);for(const z of [-.32,.32])k.s.cyl(P.metal,-1.45,.21,z,.02,.42,6)
}
// Folds of cloth from x0 to x1 at z, y0 to y1 high.
export function curtain(k,x0,x1,y0,y1,z,c,amp=.14,f=9,dark=.8){const n=Math.ceil(Math.abs(x1-x0)*f),u=t=>x0+(x1-x0)*t/n,w=t=>z+Math.sin(t*1.9)*amp,q=t=>mix(c,0x050308,(.5-.5*Math.sin(t*1.9))*dark);for(let i=0;i<n;i++)k.m.quad([u(i),y0,w(i)],[u(i+1),y0,w(i+1)],[u(i+1),y1,w(i+1)],[u(i),y1,w(i)],c,{ks:[q(i),q(i+1),q(i+1),q(i)]})}

// ---- B2084: the poker table (oval, six round it, the dealer at -z; its cards and chips are the game's, pokker/table.js), the wheel of fortune, ropes, the counters of the foyer, the fireplace.
const oval=(a,b,n=28)=>Array.from({length:n},(_,i)=>{const t=-i/n*TAU,c=Math.cos(t),s=Math.sin(t),e=.72;return [Math.sign(c)*Math.abs(c)**e*a,Math.sign(s)*Math.abs(s)**e*b]})
export function pokerTable(k,P){
  const y=.92,line=oval(1.62,.92),[a,b,c,d]=at('poker'),t=p=>[a+(p[0]+1.62)/3.24*(c-a),d-(p[2]+.92)/1.84*(d-b)]
  skirt(k.s,P.wood,line,.7,y,.97);skirt(k.m,P.woodDark,line,.56,.7,.88);k.p.fan([0,y+.002,0],line.map(([u,v])=>[u,y+.002,v]),0xffffff,{t})
  rail(k.s,P.pad,line,y+.035,.085,7);rail(k.s,P.metal,line.map(([u,v])=>[u*.985,v*.985]),y-.06,.016,3)
  for(const u of [-.8,.8]){k.s.lathe(P.wood,u,0,0,[[.42,0],[.44,.05],[.32,.1],[.18,.2],[.17,.36],[.28,.5],[.45,.6]],12);k.s.ring(P.metal,u,.05,0,.435,.018,16,3)}
  k.s.box(P.metal,-.02,y+.014,-.62,.8,.02,.16);for(let i=0;i<8;i++)k.s.box(chipColours[i%7],-.34+i*.092,y+.045,-.62,.072,.05,.13,{skip:'b'})
}
// The stand of the wheel of fortune; the wheel itself (fortuneWheel) turns in front of it.
export function fortuneStand(k,P,y,r){
  k.s.lathe(P.woodDark,0,0,0,[[1.25,0],[1.27,.06],[1.2,.16],[1.05,.2],[1,.24],[0,.25]],28,{sz:.52});k.s.lathe(P.metal,0,0,0,[[1.28,.03],[1.31,.06],[1.28,.09]],28,{sz:.52})
  for(const s of [-1,1]){k.s.tube(P.metal,[[s*.95,.2,-.12],[s*.62,1,-.16],[s*.2,y-.2,-.18],[0,y,-.18]],[.075,.065,.055,.07],8);k.s.ball(P.metal,s*.95,.27,-.12,.11,8)}
  k.s.box(P.metal,0,.75,-.15,1.3,.05,.05);k.s.at(0,y,-.12,0,()=>{k.s.lathe(P.wood,0,0,0,[[r+.16,-.1],[r+.16,0]],36);k.s.disc(P.wood,0,-.1,0,r+.16,36,{down:true});k.s.disc(P.woodDark,0,0,0,r+.16,36);k.s.ring(P.metal,0,0,0,r+.12,.055,40,6)},1,R)
  for(let i=0;i<24;i++){const a=i/24*TAU;k.g.ball(rgb(0xffe0a0,1),Math.sin(a)*(r+.12),y+Math.cos(a)*(r+.12),-.055,.034,5)}
  // The pointer at the top.
  k.s.at(0,y+r+.13,.06,0,()=>k.s.slab(P.metal,[[0,-.24],[.09,.02],[.07,.12],[-.07,.12],[-.09,.02]],.05))
}
// Turns about z; made round its own origin.
export function fortuneWheel(k,P,r){
  const W=at('fortune'),x=(W[0]+W[2])/2,y=(W[1]+W[3])/2,h=(W[2]-W[0])/2*.985,v=(W[3]-W[1])/2*.985,n=32
  k.p.fan([0,0,.05],Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [Math.cos(a)*r,Math.sin(a)*r,.05]}),0xffffff,{t:p=>[x+p[0]/r*h,y+p[1]/r*v]})
  k.s.at(0,0,.05,0,()=>{k.s.ring(P.metal,0,0,0,r,.035,32,5);k.s.lathe(P.metal,0,0,0,[[.17,0],[.16,.05],[.08,.08],[.07,.13],[0,.16]],14)},1,R)
  for(let i=0;i<16;i++){const a=(i+.5)/16*TAU;k.s.at(Math.cos(a)*(r-.05),Math.sin(a)*(r-.05),.1,0,()=>k.s.cyl(P.metal,0,0,0,.016,.1,5),1,R)}
}
// Two posts and a sagging velvet rope between x0 and x1.
export function rope(k,P,x0,x1,c=0x8a1a24){
  for(const x of [x0,x1])k.s.lathe(P.metal,x,0,0,[[.17,0],[.17,.02],[.05,.05],[.028,.1],[.028,.86],[.05,.88],[.055,.94],[.02,.99],[0,1]],10)
  k.m.tube(c,Array.from({length:11},(_,i)=>{const t=i/10;return [x0+(x1-x0)*t,.88-.26*4*t*(1-t),0]}),.032,6)
}
// A counter w wide, its front to +z; grille: the cashier's brass bars over it.
export function counter(k,P,w,{grille=false,h=1.05,d=.5}={}){
  k.m.box(P.woodDark,0,h/2,-d/2,w,h,d,{skip:'kb'});k.s.box(P.top,0,h+.02,-d/2+.03,w+.06,.05,d+.1);k.s.box(P.metal,0,h-.035,.045,w+.04,.03,.03);k.s.box(P.metal,0,.07,.02,w,.12,.03,{skip:'kb'})
  const n=Math.max(2,Math.round(w/.95));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;k.s.box(P.wood,x,h*.52,.012,w/n-.16,h*.6,.03,{skip:'k'})}
  if(!grille)return
  for(const y of [h+1.3])k.s.box(P.metal,0,y,-.12,w,.07,.07);for(let x=-w/2+.06;x<=w/2;x+=.135)if(Math.abs(Math.abs(x)-w/4)>.24)k.s.cyl(P.metal,x,h+.67,-.12,.011,1.26,5,{top:false})
  for(const s of [-1,1]){k.s.box(P.metal,s*w/4,h+.5,-.12,.56,.03,.04);for(const e of [-.27,.27])k.s.cyl(P.metal,s*w/4+e,h+.27,-.12,.014,.48,5,{top:false})}
}
export function coats(k,P,w){
  k.s.tube(P.metal,[[-w/2,1.72,0],[w/2,1.72,0]],.022,6);for(const s of [-1,1])k.s.cyl(P.metal,s*w/2,.86,0,.025,1.72,6,{top:false})
  const c=[0x2b3a55,0x6a2430,0x3d3a36,0x8a6a3a,0x1f4a3a,0x55504a,0x203040,0x7a4a5a];for(let i=0,n=Math.floor(w/.19);i<n;i++){const x=-w/2+.12+i*(w-.24)/(n-1),q=c[(i*5+i%3)%8],l=.95+.22*((i*3)%4)/3;k.m.lathe(q,x,1.6-l,0,[[.13,0],[.115,l*.5],[.13,l*.82],[.03,l]],6,{sx:.55,sz:1.7})}
}
export function fireplace(k,P){
  const [a,b,c,d]=at('last');k.m.box(0xe9dcc0,0,1.42,.12,2.7,.16,.5);for(const s of [-1,1])k.m.box(0xe9dcc0,s*1.05,.68,.1,.42,1.36,.4,{skip:'b'});k.m.box(0xe9dcc0,0,1.2,.1,1.7,.32,.4);k.m.box(0x120a08,0,.55,-.02,1.7,1.1,.05,{skip:'b'})
  k.q.card(0xffffff,0,.42,.1,1.5,.62,[a,b,c,d]);for(const s of [-1,0,1])k.m.lathe(0x3a2012,s*.32,.1,.16,[[.07,-.06],[.07,.06]],7,{sx:3});k.s.box(P.metal,0,.05,.42,1.9,.06,.05)
}
