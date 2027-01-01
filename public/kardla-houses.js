// B2378: the houses of Kärdla (kardla-place.js: where) as plain geometry of town-kit.js, each in its own frame, its floor line at y 0. Pure.
// env: {base: how deep the feet go, snow, g(u,v): the ground there over the floor line, sign(text,u,y,v,w,h,bg,fg,turn), lamp(u,y,v,w,h,d)}.
import * as K from './town-kit.js'
const {white,GLASS,SNOW}=K,green=0x5d957b,tiles=0x97442f,slate=0x6b6f73
const row=(k,us,y,w,h,o={})=>us.map(u=>[k,u,y,w,h,'pane',o])
// A roof that only leans: from the height y1 at the house's wall down to y0, [u0,u1] wide, from v0 (the wall) to v1.
export function lean(s,u0,u1,v0,v1,y1,y0,c,{snow=false,edge=white,under=0x8d8574}={}){
  const C=snow?SNOW:c,n=Math.max(1,Math.round(Math.abs(u1-u0)/.9)),f=v1<v0,Q=(a,b,cc,d,t,k)=>f?s.quad(b,a,d,cc,t,k):s.quad(a,b,cc,d,t,k),up=snow?.1:.04
  for(let i=0;i<n;i++){const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n;Q([a,y0+up,v1],[b,y0+up,v1],[b,y1+up,v0],[a,y1+up,v0],C,i%2&&!snow?.93:1)}
  Q([u1,y0-.08,v1],[u0,y0-.08,v1],[u0,y1-.08,v0],[u1,y1-.08,v0],under,.75);Q([u0,y0-.1,v1],[u1,y0-.1,v1],[u1,y0+up,v1],[u0,y0+up,v1],edge,1)
  for(const [u,m] of [[u0,0],[u1,1]]){const q=[[u,y1-.1,v0],[u,y0-.1,v1],[u,y0+up,v1],[u,y1+up,v0]];if(m!==(f?1:0))q.reverse();s.quad(...q,edge,.92)}
}
const pipe=(s,u,v,y)=>s.pole(0x9aa0a3,[u,.1,v],[u,y,v],.055,5)

// Pikk maja, the "long house" of the mill's directors, sixty metres of it: green boards, tall white windows, a red roof, a glazed porch of white lattice and a little tower
// of two storeys on its southern corner.
export function pikkmaja(s,e){
  const {base,snow}=e,W=K.house(s,{cu:1.9,cv:.35,l:55.8,d:12.3,h:3.2,foot:.4,rise:4.5,paint:green,tone:tiles,out:.3,
    open:[...row('s',K.spread(7,-24.3,-9.2),1.2,1.05,1.95,{rows:4}),...row('s',K.spread(13,-1.3,28.2),1.2,1.05,1.95,{rows:4}),...row('n',[...K.spread(7,-24,-6.4),...K.spread(8,7.4,28)],1.25,1.05,1.75),...row('e',[-3.4,4],1.25,1.05,1.75),['e',.35,4.7,1,1.25]],
    stacks:[[-19.5,.2,.5,{w:1.05}],[-7.5,.2,.5,{w:1.05}],[2.4,.2,.5,{w:.9}],[14.5,.2,.45,{w:.9}],[24,.2,.45,{w:.8}]]},base,snow)
  // The tower.
  const t=K.house(s,{cu:-27.9,cv:3.85,l:3.8,d:5.9,h:6,foot:.4,rise:1.5,paint:green,upper:{from:3.15,lay:'up'},band:0x4f8169,tone:tiles,over:.6,out:.55,
    open:[['s',-27.9,1.2,1.15,1.5],['s',-27.9,4.5,1.4,1.35,'pane',{cols:3}],['w',3.85,1.2,1.75,1.5,'pane',{cols:3}],['w',3.85,4.5,1.75,1.35,'pane',{cols:3}],['n',-27.9,1.2,1.05,1.5]]},base,snow)
  for(let i=0;i<15;i++){const d=.5+i*.35;s.tri(t.w.P(d,6.02,.06),t.w.P(d+.17,5.86,.06),t.w.P(d+.35,6.02,.06),green,.72)} // the scalloped edge of its gable
  for(const u of [-25.85,-10.6,9.2,27.2])pipe(s,u,6.62,3.5)
  // The porch before the front: white lattice over glass, its door to the south.
  const P=K.ring(-7.2,-3.2,6.5,8.7);for(const k of ['w','s','e']){
    const f=P[k];K.flat(s,f,0,f.l,-base,.4,0xa59e8f);K.plate(s,f,0,f.l,.4,1.15,white,.03);K.flat(s,f,0,f.l,1.15,2.75,GLASS,1.5);K.plate(s,f,0,f.l,2.75,3.05,white,.06)
    const n=Math.round(f.l/.72),w=f.l/n;for(let i=0;i<=n;i++)K.flat(s,f,Math.max(0,i*w-.05),Math.min(f.l,i*w+.05),1.15,2.75,white,1,.05)
    for(let i=0;i<n;i++)for(let j=0;j<2;j++)for(const m of [0,1]){const a=i*w+.05,b=(i+1)*w-.05,y=1.15+j*.8,q=m?[[a,y],[b,y+.8]]:[[a,y+.8],[b,y]],h=.05;s.quad(f.P(q[0][0],q[0][1]-h,.035),f.P(q[1][0],q[1][1]-h,.035),f.P(q[1][0],q[1][1]+h,.035),f.P(q[0][0],q[0][1]+h,.035),white,.97)}
    K.flat(s,f,0,f.l,1.92,1.98,white,1,.045)
  }
  K.door(s,P.w,1.1,.4,.95,2.15,{tone:white,kind:'glass',trim:0xd8d5ca});K.steps(s,P.w,1.1,.4,1.5,2)
  lean(s,-7.5,-2.9,6.4,9.05,3.62,3.05,tiles,{snow})
  // The annexe of the yard side.
  K.house(s,{cu:.35,cv:-7.35,l:9.3,d:3.1,h:2.3,foot:.4,paint:green,open:[...row('n',[-3,-1,3.4],1.3,.95,1.2,{rows:2}),['n',1.2,.4,1,2.05,'door',{tone:0x4b7763}]]},base,snow);lean(s,-4.6,5.3,-5.7,-9.25,3.55,2.72,tiles,{snow})
  for(const u of [-13,-1,11,23]){K.lantern(s,u,e.g(u,11),11);e.lamp(u,e.g(u,11)+2.68,11,.2,.34,.2)}
  K.bench(s,3.4,e.g(3.4,10.3),10.3,0,{tone:0xe9e7e0});K.pickets(s,[[30.1,6],[36.5,6],[36.5,-4]],e.g,{h:1.05,snow})
}
// The mill's houses along the square: low, boarded, under high roofs of red tiles that slope to all four sides.
export function vabriku6(s,e){
  const {base,snow}=e,c=0xb5b797;K.house(s,{cv:1.4,l:22.8,d:9.4,h:2.7,rise:4.9,ends:[[4.2,0],[4.2,0]],paint:c,tone:0x93482f,corners:0x8f917a,
    open:[...row('s',[-9.2,-6,1.4,4.2,7,9.6],1.05,.95,1.55),...row('w',[0,3.4],1.05,.95,1.5),...row('e',[0,3.4],1.05,.95,1.5),...row('n',[-9,-6,-3,9.6],1.1,.9,1.3)],stacks:[[-3.4,1.2,.5],[4.6,1.2,.35]]},base,snow)
  K.house(s,{cu:-1.9,cv:6.72,l:2.4,d:1.4,h:2.2,paint:c,corners:0x8f917a,open:[['s',-1.9,.35,1.35,2.05,'door',{kind:'glass',tone:white}]]},base,snow);lean(s,-3.4,-.4,6,7.75,3.05,2.6,0x6d7477,{snow,edge:0x8f917a});K.steps(s,K.face([-3.1,7.42],[-.7,7.42]),1.2,.35,1.8,2)
  K.house(s,{cu:3.65,cv:-4.65,l:7.9,d:2.7,h:2.1,paint:c,open:[['n',5,.35,.95,1.95,'door',{}],...row('n',[2],1.15,.9,1.1,{rows:2})]},base,snow);lean(s,-.55,7.85,-3.2,-6.35,3.05,2.45,0x8b4a36,{snow})
  // The garden behind, its pickets open at the corner.
  K.pickets(s,[[-11.5,-3.4],[-11.5,-11.5],[6,-11.5]],e.g,{snow,step:.21});K.pickets(s,[[8.4,-11.5],[11.5,-11.5],[11.5,-3.4]],e.g,{snow,step:.21})
}
export function vabriku4(s,e){
  const {base,snow}=e,c=0xb5a04a,o=0x9a8a45;K.house(s,{cv:2.1,l:17.3,d:10.2,h:2.7,rise:5.1,ends:[[4.4,0],[4.4,0]],paint:c,tone:0x94493a,corners:o,
    open:[...row('s',[-6.6,-3.6,-.6],1.05,.95,1.5),...row('w',[0,4],1.05,.95,1.5),...row('e',[0,4],1.05,.95,1.5)],stacks:[[-2.4,2,.45],[3.4,2,.3]]},base,snow)
  K.house(s,{cu:5.75,cv:7.85,l:5.5,d:1.35,h:2.15,paint:c,corners:o,open:[['s',4.3,.35,.95,2,'door',{tone:0xdfe3e0}],['s',7.1,1.05,.95,1.3]]},base,snow);lean(s,2.7,8.8,7.1,8.9,3.1,2.52,0x8c4535,{snow,edge:o});K.steps(s,K.face([3,8.53],[8.5,8.53]),1.3,.35,1.4,2)
  K.house(s,{cu:-6.65,cv:-5.1,l:3.9,d:4.2,h:2.2,paint:c,corners:o,rise:1.3,turn:1,tone:0x94493a,ends:[[0,0],[0,0]],open:[['n',-6.65,1.1,.9,1.1,'pane',{rows:2}]]},base,snow)
  K.pickets(s,[[-4.5,-7.4],[3,-7.4]],e.g,{snow,step:.21});K.pickets(s,[[5.4,-7.4],[8.7,-7.4],[8.7,-3.2]],e.g,{snow,step:.21})
}
export function vabriku2(s,e){
  const {base,snow}=e,c=0xbd9a2e;K.house(s,{cv:1.25,l:20.8,d:8.9,h:2.7,rise:4.9,ends:[[4,0],[4,0]],paint:c,tone:0x8a452f,corners:0xa98a2c,
    open:[['s',-8.9,.35,.95,2,'door',{tone:0x8a5a2e}],...row('s',[-6.4,-3.2,.3,3.8,7.4],1,1.05,1.5,{rows:3}),...row('e',[-1.4,1.2],1.5,.5,.6,{cols:1,rows:1}),...row('w',[0,3],1,1,1.45),...row('n',[-8,-5,6,8.6],1.1,.9,1.3)],stacks:[[2.6,1.1,.4,{tone:0x8f8a80}]]},base,snow)
  lean(s,-9.9,-7.9,5.6,7,2.95,2.5,0x8f9aa0,{snow,edge:0x7a5a2e});for(const u of [-9.8,-8])s.pole(0x7a5a2e,[u,1.7,5.75],[u,2.5,6.85],.05,4)
  K.house(s,{cu:1.2,cv:-4.4,l:3.6,d:2.4,h:2,paint:c,open:[['n',1.2,.35,.9,1.9,'door',{tone:0x8a5a2e}]]},base,snow);lean(s,-.8,3.2,-3.1,-5.9,2.95,2.35,0x8a452f,{snow})
  // The gate to the yard: a plastered post under a tile of its own, a fence of slanting boards.
  const y=e.g(11.6,4.6);s.box(0xe3e0d6,11.5,y+.75,4.6,.6,1.9,.6);K.stop(s,11.5,4.6,.6,.6,y+1.7,0);for(const q of [-1,1])s.quad(...(q>0?[[11.1,y+1.66,5],[11.9,y+1.66,5],[11.9,y+2,4.6],[11.1,y+2,4.6]]:[[11.9,y+1.66,4.2],[11.1,y+1.66,4.2],[11.1,y+2,4.6],[11.9,y+2,4.6]]),snow?SNOW:0x93482f)
  slanted(s,[[11.9,4.6],[16.5,4.6]],e.g)
}
// A fence of boards that all lean one way, as round the mill's gardens.
export function slanted(s,line,g,{tone=0x5d4a3a,h=1}={}){for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b),n=Math.round(l/.42);for(const y of [.3,.82])s.pole(tone,[a,g(a,b)+y,b],[c,g(c,d)+y,d],.04,4);for(let j=0;j<n;j++){const t=j/n,q=Math.min(1,t+.5/l),u=a+(c-a)*t,v=b+(d-b)*t,U=a+(c-a)*q,V=b+(d-b)*q,y=g(u,v);s.pole(tone,[u,y+h+.05,v],[U,y+.08,V],.055,4,.85+.3*s.r())}K.stop(s,(a+c)/2,(b+d)/2,l,.16,g((a+c)/2,(b+d)/2)+h,Math.atan2(-(d-b),c-a));for(let j=0;j<=Math.round(l/2.5);j++){const t=j/Math.round(l/2.5),u=a+(c-a)*t,v=b+(d-b)*t;s.box(tone,u,g(u,v)+.5,v,.11,1.1,.11)}}}
export function vabriku2b(s,e){
  const {base,snow}=e,c=0xc39b2c;K.house(s,{cv:-4.67,l:19.4,d:9.35,h:2.65,foot:.65,rise:4.9,ends:[[1.9,.5],[1.9,.5]],paint:c,lay:'up',tone:0x8c4b40,corners:0xb18c28,
    open:[...row('n',[-7.6,-4.4,-.6,2.6],1.35,1.1,1.45),['n',6.3,.65,1,2,'door',{tone:0x8a5230}],...row('n',[8.2],1.35,.9,1.3),...row('w',[-6.6,-3],1.35,1,1.4),...row('e',[-6.6,-3],1.35,1,1.4)],stacks:[[-4.6,-4.8,.5,{tone:0xc9ced2}],[4.4,-4.8,.5,{tone:0xe6e4dc}]]},base,snow)
  K.house(s,{cu:-1.85,cv:4.6,l:10.3,d:9.2,h:2.3,foot:.65,rise:3.2,turn:1,ends:[[1.6,.5],[0,0]],paint:c,lay:'up',tone:0x8c4b40,corners:0xb18c28,open:[...row('s',[-5,-1.8,1.4],1.35,1,1.25,{rows:2}),...row('w',[3,6.4],1.35,1,1.25,{rows:2}),...row('e',[6.4],1.35,1,1.25,{rows:2}),['e',3,.65,.95,2,'door',{tone:0x8a5230}]]},base,snow)
  K.steps(s,K.face([6.9,-9.35],[5.7,-9.35]),.6,.65,1.3,3)
}
// The mill's power station: plain white halls under low tin roofs, windows of many small panes in dark red.
export function elektrijaam(s,e){
  const {base,snow}=e,c=0xe1dfd8,r=0x74303a,o={trim:r,cols:4,rows:4},hall={paint:c,lay:'smooth',corners:0,kind:'tin',tone:0x8c463c,edge:0xcfcabd,trim:r,stone:0x8f8c86}
  K.house(s,{...hall,cu:-10.15,cv:11.6,l:30.3,d:11.8,h:4.1,rise:1.9,open:[...row('n',[-22.6,-18.6,-14.6,-6.6,1.6],1.35,1.9,2.1,o),['n',-10.6,.35,2.1,2.6,'door',{tone:r}],...row('s',K.spread(8,-23,2.4),1.35,1.9,2.1,o)]},base,snow)
  K.house(s,{...hall,cu:18.1,cv:1.2,l:26.8,d:12.6,h:4.7,rise:2.1,open:[...row('s',K.spread(5,16,29.4),1.45,1.9,2.3,o),...row('n',K.spread(5,6.6,20.4),1.45,1.9,2.3,o),...row('w',[-3,1.4],1.45,1.9,2.3,o)],stacks:[[24,1,.2,{tone:0x8d4634}]]},base,snow)
  K.house(s,{...hall,cu:27.1,cv:-12.8,l:9,d:15.4,h:3.8,rise:1.5,turn:1,open:[...row('e',K.spread(4,-18,-7.4),1.35,1.7,1.9,o),...row('w',[-18,-14],1.35,1.7,1.9,o),['w',-9.4,.35,2.4,2.8,'door',{kind:'slant',tone:r}],...row('n',[25,29.2],1.35,1.6,1.9,o)]},base,snow)
  K.house(s,{...hall,cu:9.5,cv:11,l:9,d:7,h:2.9,open:row('s',[7.2,11.6],1.3,1.6,1.5,{...o,rows:3})},base,snow);lean(s,4.9,14.2,7.3,14.9,3.8,3.2,0x9a4539,{snow,edge:0xcfcabd})
  K.house(s,{...hall,cu:-28.6,cv:14,l:6.6,d:8,h:2.7,rise:1.1,turn:1,open:[...row('s',[-28.6],1.2,1.6,1.3,{...o,rows:3}),['n',-28.6,.35,1.1,2.1,'door',{tone:r}]]},base,snow)
}
// Its chimney of red brick, thirty metres of it over the trees: the town's mark from the sea.
export function korsten(s,{base}){
  const brick=[0x8d4433,0x964a37,0x87402f];s.box(0x9a958a,0,.05-base/2,0,4,.5+base,4);s.lathe(0x8d4433,0,0,[[.25,1.9],[3.1,1.85],[3.3,1.5]],8)
  for(let i=0;i<9;i++){const y=q=>3.3+q*2.95,r=q=>1.42-.055*q;s.lathe(brick[i%3],0,0,[[y(i),r(i)],[y(i+.33),r(i+.33)],[y(i+.66),r(i+.66)],[y(i+1),r(i+1)]],12)}
  s.lathe(0x7c3b2c,0,0,[[29.8,.95],[30,1.14],[30.5,1.16],[30.6,1.05],[31.2,.98],[31.6,.7],[31.75,.3]],12);s.pole(0x3a3a3a,[0,31.6,0],[0,33.6,0],.03,4);for(let y=3.6;y<29;y+=.55)s.box(0x4a4542,0,y,1.44-.0187*(y-3.3),.42,.04,.1)
}
// To the workers of the mill: a square of bronze with a loom's white threads drawn through its round opening, on a block of pale stone.
export function kalevimark(s,e){
  const bronze=0x37403c,y0=1.95,R=1.05,n=20,rim=i=>{const a=2*Math.PI*i/n,c=Math.cos(a),q=Math.sin(a),m=Math.max(Math.abs(c),Math.abs(q));return [[c/m*R,q/m*R],[.84*Math.sign(c)*Math.abs(c)**.62,.84*Math.sign(q)*Math.abs(q)**.62]]}
  s.box(0xdedbd2,0,.78-e.base/2,0,1.7,1.56+e.base,1.2);s.box(bronze,0,.85,.61,1.15,1.15,.03);s.box(0xb9b2a0,0,1.72,0,1.5,.3,.9)
  const C=y0+R-.05;for(let i=0;i<n;i++){const [a,b]=rim(i),[c,d]=rim(i+1);for(const z of [.42,-.42]){const q=[[a[0],C+a[1],z],[c[0],C+c[1],z],[d[0],C+d[1],z],[b[0],C+b[1],z]];if(z<0)q.reverse();s.quad(...q,bronze,.9+.2*s.r())}
    s.quad([c[0],C+c[1],.42],[a[0],C+a[1],.42],[a[0],C+a[1],-.42],[c[0],C+c[1],-.42],bronze,1);s.quad([b[0],C+b[1],.42],[d[0],C+d[1],.42],[d[0],C+d[1],-.42],[b[0],C+b[1],-.42],bronze,.7)}
  for(let i=0;i<13;i++){const a=-.9+i*.15,p=Math.PI*(.95+i*.085);s.pole(0xe8e8e4,[Math.cos(p)*.8,C+Math.sin(p)*.8,.3],[Math.cos(p+2.3)*.8,C+Math.sin(p+2.3)*.8,-.3],.018,4);if(a>2)break}
}
// The church of 1863: white rough walls of field limestone on a bare yellow foot, a low red roof between gables that stand over it, a tower of pale green boards
// with a red spire before the west end, a five-sided choir behind.
export function kirik(s,e){
  const {base,snow}=e,lime=0xe6e3da,bare=0xb5a27a,cope=0x8d8a82,tin=0x8a3a34,wood=0xb9c7b2,rim=0xb5a98a,brown=0x8a7c5e,h=5.3,rise=3.1,u0=-16.2,u1=12.5,D=8.1
  const W=K.ring(u0,u1,-D,D),rough=(f,y1,free=()=>true)=>{ // the stones show through the wash
    const n=Math.round(f.l*y1/3.2);for(let i=0;i<n;i++){const low=s.r()<.34,y=low?.1+s.r()*1:1.5+s.r()*(y1-2),d=.2+s.r()*(f.l-1.3),w=.4+s.r()*.7;if(!free(d,w,y))continue;K.flat(s,f,d,d+w,y,y+.1+s.r()*.14,low?[0x9c8a64,0xc6b489,0xa79a78][i%3]:[0xd3cfc3,0xf1efe8,0xdad6ca][i%3],1,.03)}}
  for(const k of 'senw'){const f=W[k];K.flat(s,f,0,f.l,-base,1.45,bare,1,.06);s.quad(f.P(0,1.45,.06),f.P(f.l,1.45,.06),f.P(f.l,1.45,0),f.P(0,1.45,0),bare,1.1);K.flat(s,f,0,f.l,1.45,h,lime)}
  const us=K.spread(5,-12.6,9.2);for(const k of ['s','n']){const f=W[k];rough(f,h,(d,w,y)=>y<1.3||!us.some(u=>Math.abs(f.at(u)-d-w/2)<1.3));for(const u of us){K.arched(s,f,f.at(u),1.85,1.45,2.95,{trim:rim});K.plate(s,f,f.at(u)-.95,f.at(u)+.95,1.6,1.72,brown,.16)}K.plate(s,f,0,f.l,h-.32,h-.04,lime,.16,1.02)}
  K.roof(s,{cu:(u0+u1)/2,l:u1-u0-.9,d:2*D,y:h,rise,over:.45,out:0,kind:'tin',tone:tin,snow,edge:0xcfcabd})
  // The gables: half a metre thick, higher than the roof, shoulders at their feet, a row of small arches under the coping.
  for(const [k,g,u] of [['w',-1,u0],['e',1,u1]]){
    const f=W[k],top=d=>h+.55+(rise+.35)*(1-Math.abs(d/f.l*2-1)),back=K.face(f.P(f.l,0,-.55).filter((_,i)=>i-1),f.P(0,0,-.55).filter((_,i)=>i-1)),n=12
    for(let i=0;i<n;i++){const a=f.l*i/n,b=f.l*(i+1)/n,ya=top(a),yb=top(b);s.quad(f.P(a,h,0),f.P(b,h,0),f.P(b,yb,0),f.P(a,ya,0),lime);s.quad(back.P(f.l-b,h-.6,0),back.P(f.l-a,h-.6,0),back.P(f.l-a,ya,0),back.P(f.l-b,yb,0),lime,.9)
      s.quad(f.P(a,ya+.1,.1),f.P(b,yb+.1,.1),f.P(b,yb+.1,-.6),f.P(a,ya+.1,-.6),snow?SNOW:cope,1);s.quad(f.P(a,ya-.08,.1),f.P(b,yb-.08,.1),f.P(b,yb+.1,.1),f.P(a,ya+.1,.1),cope,.9)
      for(let j=0;j<3;j++){const d=a+(b-a)*(j+.5)/3,y=top(d)-.52;K.flat(s,f,d-.16,d+.16,y,y+.3,0xd2cec2,1,.04)}}
    for(const d of [.35,f.l-.35]){K.plate(s,f,d-.45,d+.45,h-.2,h+1.05,lime,.14);const q=f.P(d,h+1.1,-.2);s.box(snow?SNOW:cope,...q,.9,.14,1.05,f.a)}
    rough(f,h,(d,w)=>k==='e'?d<2:Math.abs(d-f.l/2)>6.5||Math.abs(d-f.l/2)<2.6)
  }
  for(const v of [-5.1,5.1]){const f=W.w;K.arched(s,f,f.at(v),1.85,1.6,3.3,{trim:rim});K.plate(s,f,f.at(v)-1.05,f.at(v)+1.05,1.6,1.72,brown,.16)}
  for(const u of [-8,2])for(const q of [-1,1])s.pole(0x8d9398,[u,0,q*(D+.14)],[u,h-.2,q*(D+.2)],.06,5)
  // The tower.
  const T=10.3,q=K.ring(-19.1,-15,-2,2.1);for(const k of 'senw'){const f=q[k],m=f.l/2;K.flat(s,f,-.08,f.l+.08,-base,.45,0xa39a84,1,.08);s.quad(f.P(-.08,.45,.08),f.P(f.l+.08,.45,.08),f.P(f.l,.45,0),f.P(0,.45,0),0xa39a84);K.boarded(s,f,0,f.l,.45,T,wood);for(const d of [0,f.l])K.plate(s,f,d?d-.12:-.05,d?d+.05:.12,.45,T,brown,.06)
    K.arched(s,f,m,T-2.55,1,1.75,{trim:brown,glass:0x9d8f78,bars:false});for(let i=0;i<5;i++)K.flat(s,f,m-.45,m+.45,T-2.45+i*.27,T-2.3+i*.27,0x857862,1,.095);K.plate(s,f,-.2,f.l+.2,T-.2,T,brown,.2)}
  K.arched(s,q.w,2.05,.25,1.75,2.95,{trim:brown,glass:0x3c4347,bars:false});K.door(s,q.w,2.05,.25,1.6,2.05,{tone:0xb7a582,trim:brown});for(const a of [.6,1.05,1.57,2.09,2.54])s.pole(rim,q.w.P(2.05,2.38,.1),q.w.P(2.05+Math.cos(a)*.8,2.38+Math.sin(a)*.8,.1),.022,3)
  K.arched(s,q.w,2.05,5.5,.9,1.75,{trim:brown});K.steps(s,q.w,2.05,.25,2.4,2,{tone:0x8f8b82})
  {const cu=-17.05,cv=.05,rings=[[2.5,T-.05],[1.95,T+.5],[1.45,T+1.3],[.05,T+4.9]];for(let i=0;i<3;i++)for(let j=0;j<4;j++){const P=([r,y],m)=>{const [a,b]=[[-1,1],[1,1],[1,-1],[-1,-1]][m%4];return [cu+a*r,y,cv+b*r]};s.quad(P(rings[i],j),P(rings[i],j+1),P(rings[i+1],j+1),P(rings[i+1],j),snow&&i<2?SNOW:tin,[1,.92,1.04,.9][j])}
    s.quad([cu-2.5,T-.05,cv-2.5],[cu+2.5,T-.05,cv-2.5],[cu+2.5,T-.05,cv+2.5],[cu-2.5,T-.05,cv+2.5],0x6d6250,.8);const y=T+4.8;s.pole(0x26282a,[cu,y,cv],[cu,y+1.35,cv],.045,5);s.box(0x26282a,cu,y+.95,cv,.07,.07,.7)}
  // The choir, its roof a fan from the gable, and the vestry beside it.
  const A=[[u1,3.6],[16.4,3.6],[19,1.5],[18.6,-2.9],[16.3,-4.6],[u1,-4.6]],c=4.5,ap=[u1,c+2.5,-.5];for(let i=0;i+1<A.length;i++){
    const f=K.face(A[i],A[i+1]),m=f.l/2;K.flat(s,f,0,f.l,-base,1.45,bare,1,.05);K.flat(s,f,0,f.l,1.45,c,lime);if(f.l>2&&i)K.arched(s,f,m,1.85,.95,2.1,{trim:rim});const o=(p,k=.35)=>[p[0]+(p[0]>u1+.1?k*Math.sign(p[0]-14):0),p[1]+k*Math.sign(p[1]+.5)],a=o(A[i]),b=o(A[i+1]);s.tri([a[0],c-.1,a[1]],[b[0],c-.1,b[1]],ap,snow?SNOW:tin,.9+.05*(i%3));s.quad([a[0],c-.3,a[1]],[b[0],c-.3,b[1]],[b[0],c-.1,b[1]],[a[0],c-.1,a[1]],0xcfcabd,.9)}
  K.house(s,{cu:14.45,cv:5.85,l:3.9,d:4.5,h:3,foot:.25,paint:lime,lay:'smooth',corners:0,stone:bare,open:[['e',6.6,.25,.95,2.05,'door',{tone:0xa89a72}],['e',4.6,2.1,.6,.7,'pane',{trim:rim,rows:1}]]},base,snow)
  {const f=K.face([16.4,8.1],[16.4,3.6]);s.tri(f.P(0,3.25),f.P(4.5,3.25),f.P(4.5,4.4),lime)}s.quad([12.3,3.2,8.4],[16.7,3.2,8.4],[16.7,4.5,3.5],[12.3,4.5,3.5],snow?SNOW:tin);K.chimney(s,15.4,4.4,3.6,5.5,{w:.6,d:.6,tone:0x9c5140})
  // Before the door: a white bench and a stand for bicycles.
  K.bench(s,-23.5,e.g(-23.5,5),5,-Math.PI/2,{tone:0x7a3b30,iron:0xe9e7e0,l:2.2});K.stop(s,-18.1,-4.5,.7,2.4,e.g(-18,-4.5)+.5,0);for(let i=0;i<5;i++){const v=-3.4-i*.55,y=e.g(-18,v);s.pole(0x5b6064,[-18.4,y,v],[-18.4,y+.5,v],.025,4);s.pole(0x5b6064,[-18.4,y+.5,v],[-17.8,y+.5,v],.025,4);s.pole(0x5b6064,[-17.8,y+.5,v],[-17.8,y,v],.025,4)}
  e.lamp(-19.3,3.5,.05,.2,.28,.2)
}
// The old fire station on the corner of the square: a house of sand-coloured boards under a dark shingle roof and, on the corner, the tower where the hoses dried,
// with the town's clock on it. Its frame: +v the yard, -u Hiiu street with the gate, +u the square, -v the corner.
export function pritsumaja(s,e){
  const {base,snow}=e,c=0xd9b57e,o=0x5f5230,shingle=0x554d44,t=K.house(s,{cu:-.2,cv:1.3,l:9.4,d:7.8,h:3.05,foot:.35,rise:4.3,ends:[[1.5,.64],[1.5,.64]],paint:c,corners:o,kind:'shingle',tone:shingle,edge:white,trim:white,over:.45,out:.5,gables:{paint:c},
    open:[['w',-.6,1.1,1.7,1.75,'pane',{cols:3,rows:2}],['w',3.35,.2,2.7,2.75,'door',{kind:'slant',tone:0xdcb883}],['e',3.7,.35,.95,2.1,'door',{tone:0xb58a4e}],['s',2.6,1.1,1.15,1.7,'pane',{cols:3,rows:2}],['s',-1.6,1.1,1.15,1.7,'pane',{cols:3,rows:2}]],stacks:[[-.4,1.1,.55,{tone:0x8f8a80}]]},base,snow)
  for(const k of 'senw'){const f=t[k];K.plate(s,f,0,f.l,3.3,3.46,o,.09);if(k!=='w')K.plate(s,f,0,f.l,1,1.09,o,.07)}
  K.pane(s,t.e,t.e.at(1.3),4.1,1.25,1.15,{cols:3,rows:2});for(const v of [-.75,3.35])K.diamond(s,t.e,t.e.at(v),4.35,.34)
  // Two storeys between the tower and the ridge on the side of the gate.
  const B=K.ring(-5.45,-1.2,-2.55,1.45);K.boarded(s,B.w,0,4,3.46,5.75,c,'up');K.boarded(s,B.s,0,4.25,3.4,5.75,c,'up');s.quad([-5.45,3.42,-2.55],[-4.9,3.42,-2.55],[-4.9,3.42,1.45],[-5.45,3.42,1.45],o,.7);K.pane(s,B.w,B.w.at(-1.55),4.1,.6,1.3,{cols:1,rows:1});K.pane(s,B.w,B.w.at(.35),4.1,1.6,1.15,{cols:3,rows:1});K.diamond(s,t.w,t.w.at(2.75),4.35,.36)
  {const C=snow?SNOW:shingle;for(let i=0;i<5;i++){const a=i/5,b=(i+1)/5,P=(k,v)=>[-5.9+k*3.7,5.7+k*1.75+(snow?.1:0),v];s.quad(P(a,-2.5),P(a,1.75),P(b,1.75),P(b,-2.5),C,.86+.2*s.r())}s.quad([-5.9,5.52,-2.5],[-5.9,5.52,1.75],[-5.9,5.74,1.75],[-5.9,5.74,-2.5],white);s.quad([-5.9,5.52,1.75],[-2.2,5.52,1.75],[-2.2,7.45,1.75],[-5.9,5.74,1.75],c,.9);s.quad([-2.2,7.45,1.75],[-2.2,7.45,-2.5],[1,5.2,-2.5],[1,5.2,1.75],C,.9)}
  K.dormer(s,{u:1.5,v:4.05,w:2.6,y0:3.9,y1:5.75,rise:1.25,deep:3.4,c,trim:white,tone:shingle,kind:'shingle',edge:white,snow,windows:[[1.3,4.25,1.25,1.15,{cols:3,rows:1}]]})
  // The low glazed entrance from the square, under a green roof.
  K.house(s,{cu:-.8,cv:-3.85,l:2.9,d:2.6,h:2.3,foot:.3,paint:c,corners:o,open:[['e',-3.3,.3,.95,2.05,'door',{kind:'glass',tone:0xcfd3cf}],['n',-.8,1.05,1.9,1.25,'pane',{cols:3,rows:2}]]},base,snow);{const C=snow?SNOW:0x8aa39a;s.quad([-2.1,2.55,-5.5],[1,2.55,-5.5],[1,3.25,-2.5],[-2.1,3.25,-2.5].map((v,i)=>v),C);s.quad([1,2.43,-5.5],[-2.1,2.43,-5.5],[-2.1,2.55,-5.5],[1,2.55,-5.5],0x6f857d);s.tri([.95,2.5,-5.3],[.95,2.5,-2.6],[.95,3.2,-2.6],c,.9)}
  // The tower.
  const H=13.6,T=K.ring(-4.95,-2.15,-5.2,-2.4);for(const k of 'senw'){const f=T[k];K.flat(s,f,-.05,f.l+.05,-base,.35,0xa59e8f,1,.05);K.boarded(s,f,0,f.l,.35,H,c,'up');for(const d of [0,f.l])K.plate(s,f,d?d-.13:-.05,d?d+.05:.13,.35,H,o,.07);K.plate(s,f,0,f.l,1,1.09,o,.06);K.plate(s,f,-.3,f.l+.3,H-.3,H,o,.3)}
  for(const y of [1.2,3.7,6.2,8.9,11.7]){K.pane(s,T.w,1.4,y,.6,1,{cols:1,rows:1});if(y>3)K.pane(s,T.n,1.4,y,.6,1,{cols:1,rows:1})}K.pane(s,T.s,1.4,11.7,.6,1,{cols:1,rows:1});K.pane(s,T.e,1.4,11.85,.6,1,{cols:1,rows:1})
  s.box(snow?SNOW:0x3f3a30,-3.55,H+.07,-3.8,3.6,.14,3.6);for(const [f] of Object.values(K.ring(-5.1,-2,-5.35,-2.25)).map(f=>[f])){s.pole(white,f.P(0,H+1.3),f.P(f.l,H+1.3),.05,4);s.pole(white,f.P(0,H+.35),f.P(f.l,H+.35),.04,4);for(let i=0;i<=12;i++)s.pole(white,f.P(f.l*i/12,H+.1),f.P(f.l*i/12,H+1.3),.022,3);s.box(white,...f.P(0,H+.72),.13,1.45,.13,f.a)}
  s.pole(0xdcdcd6,[-3.55,H,-3.8],[-3.55,H+3.4,-3.8],.04,5);for(const q of [-.3,.3])s.lathe(0x54585c,-1.95,-3.8+q,[[H-.75,.16],[H-.5,.09]],7)
  // The clock towards the square: its face here, its hands by the town's time (kardla-work.js).
  {const f=T.e,d=1.4,y=10.2,n=24,P=(a,r,z)=>f.P(d+Math.sin(a)*r,y+Math.cos(a)*r,z);for(let i=0;i<n;i++){const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;s.tri(f.P(d,y,.09),P(b,.78,.09),P(a,.78,.09),0xf4f3ee);s.quad(P(a,.78,.1),P(b,.78,.1),P(b,.86,.1),P(a,.86,.1),0x2b2b2b)}
    for(let i=0;i<12;i++){const a=i*Math.PI/6,w=i%3?.025:.045;s.quad(P(a-w/.7,.6,.105),P(a-w/.7,.71,.105),P(a+w/.7,.71,.105),P(a+w/.7,.6,.105),0x22262a)}}
  e.sign('PRITSIMEHE KAUP',4.63,3.02,2.1,1.7,.34,'#f2e7cb','#8f2f26',Math.PI/2)
}
// The shed behind it, where the engine once stood.
export function pritsukuur(s,e){
  const {base,snow}=e,c=0x5d3229;K.house(s,{l:12.1,d:5.8,h:2.5,foot:.2,rise:1.7,paint:c,lay:'up',corners:0x7d5638,kind:'sheet',tone:0x7c6c60,edge:0x6b5138,out:.5,open:[['w',0,.2,2.6,2.35,'door',{kind:'slant',tone:0x9c4a3d}],['s',-2.6,1,1.2,.85,'pane',{cols:2,rows:1}],['s',1.2,1,1.2,.85,'pane',{cols:2,rows:1}],['s',4.7,.6,.7,1.4,'pane',{cols:2,rows:1}],['n',-3,1,1.2,.85,'pane',{cols:2,rows:1}]]},base,snow)
}
// Keskväljak: the orange house with its gable to the square, green boards along the eaves.
export function oranz(s,e){
  const {base,snow}=e,low=0xe2a35a,up=0xd6573c,rim=0x2c6b4e,roof=0x83392e,t=K.house(s,{cu:-1.1,cv:.8,l:22.8,d:10.2,h:3,foot:.3,rise:5.5,paint:low,lay:'up',trim:white,corners:white,tone:roof,edge:rim,out:.75,over:.75,gables:{paint:up,lay:'up'},
    open:[...row('s',[-9.8,-6.6,-2,1.2,4.4,7.2],1.05,1.15,1.5),...row('n',[-9,-5,-1,3,7],1.05,1.15,1.5),...row('w',[-2.9,4.6],1.05,.9,1.5),...row('e',[-1,3],1.05,1.1,1.5),['e',.8,4.5,1.3,1.4]],stacks:[[-3,.8,.6,{tone:0xe3e0d8}],[4.6,.8,.5,{tone:0xe3e0d8}]]},base,snow)
  for(const k of 'senw'){const f=t[k];K.flat(s,f,.2,f.l-.2,.3,.85,up,1,.055);K.plate(s,f,0,f.l,.85,.97,white,.08);K.plate(s,f,0,f.l,2.95,3.1,white,.08);if(k==='s'||k==='n')for(let d=2.9;d<f.l-1;d+=3.25)K.plate(s,f,d-.07,d+.07,.97,2.95,white,.07)}
  K.pane(s,t.w,t.w.at(.8),4.35,1.35,1.5,{cols:2,rows:2});for(const v of [-1.7,3.3])K.diamond(s,t.w,t.w.at(v),4.9,.42)
  K.plate(s,t.w,3.1,7.1,6.45,6.66,white,.35);K.plate(s,t.w,4.98,5.22,6.1,8.1,white,.37)
  // The glazed bay under the gable.
  const b=K.ring(-13.7,-12.45,-1.7,3.3);for(const k of ['w','s','n']){const f=b[k];K.flat(s,f,0,f.l,-base,.95,up);K.flat(s,f,0,f.l,.95,2.6,GLASS,1.3,.01);const n=Math.max(1,Math.round(f.l/.62));for(let i=0;i<=n;i++)K.plate(s,f,Math.max(0,f.l*i/n-.05),Math.min(f.l,f.l*i/n+.05),.95,2.6,white,.05);for(const y of [.95,1.5,2.05,2.55])K.plate(s,f,0,f.l,y-.04,y+.04,white,.045)}
  {const C=snow?SNOW:roof,[a,d,h1,h0]=[-14.1,-12.4,3.55,2.65];s.quad([a,h0,-2.1],[a,h0,3.7],[d,h1,2.9],[d,h1,-1.3],C);s.tri([a,h0,3.7],[d,h0,3.7],[d,h1,2.9],C,.9);s.tri([d,h0,-2.1],[a,h0,-2.1],[d,h1,-1.3],C,.9);s.quad([a,h0-.16,-2.1],[a,h0-.16,3.7],[a,h0,3.7],[a,h0,-2.1],rim);s.quad([a,h0-.16,3.7],[d,h0-.16,3.7],[d,h0,3.7],[a,h0,3.7],rim,.9);s.quad([d,h0-.16,-2.1],[a,h0-.16,-2.1],[a,h0,-2.1],[d,h0,-2.1],rim,.9)}
  K.dormer(s,{u:3.2,v:4.6,w:6.6,y0:4.2,y1:6.3,rise:1.15,deep:4.6,c:low,lay:'flat',tone:roof,edge:rim,snow,hip:1.1,windows:[[1.2,4.7,1,1.3],[3.3,4.7,1,1.3],[5.4,4.7,1,1.3]]})
  K.dormer(s,{u:-4.3,v:4.2,w:1.9,y0:4.5,y1:5.75,rise:1,deep:3,c:up,tone:roof,edge:rim,snow,hip:0,windows:[[.95,4.75,1,.95,{rows:2}]]})
  // The red porch at its far end.
  const p=K.ring(8.9,12.5,2,8);for(const k of ['s','e','w']){const f=p[k];K.flat(s,f,0,f.l,-base,.95,up);K.flat(s,f,0,f.l,.95,2.5,GLASS,1.3,.01);const n=Math.max(1,Math.round(f.l/.75));for(let i=0;i<=n;i++)K.plate(s,f,Math.max(0,f.l*i/n-.06),Math.min(f.l,f.l*i/n+.06),.95,2.5,white,.05);for(const y of [1,1.55,2.1,2.55])K.plate(s,f,0,f.l,y-.045,y+.045,white,.045)}K.door(s,p.w,5,.15,1,2.15,{kind:'glass',tone:0xe2a35a})
  lean(s,8.5,12.9,5.6,8.5,3.5,2.72,roof,{snow,edge:rim});s.quad([12.9,2.72,8.4],[12.9,2.72,2],[12.5,3.4,2],[12.5,3.4,5.6],snow?SNOW:roof,.9)
  e.sign('GAHVEL',5.9,2.55,6.05,2.1,.42,'#96392d','#ffe9c4')
}
// The green house of shops: two storeys of upright boards under a hipped red tin roof, yellow awnings over its two doors, a window like an eye in the roof.
export function roheline(s,e){
  const {base,snow}=e,c=0x79ab5a,tin=0x86443b,t=K.house(s,{l:22.4,d:12.5,h:5.9,foot:.3,rise:3.4,ends:[[5.2,0],[5.2,0]],paint:c,lay:'up',kind:'tin',tone:tin,over:.7,out:.7,corners:0x6a9a4e,
    open:[['s',-6.4,.3,1.35,2.35,'door',{kind:'glass',tone:0xe3e6da}],['s',8.2,.3,1.35,2.35,'door',{kind:'glass',tone:0xe3e6da}],...row('s',[-2.6,1.1,4.8],1,1.85,1.5,{cols:3,rows:2}),...row('s',[-2.6,1.1,4.8],3.9,1.5,1.3,{cols:3,rows:2}),
      ...row('w',[-4,-1,2,4.6],1,1.1,1.5,{rows:2}),...row('w',[-4,0,4],3.9,1.1,1.3,{rows:2}),...row('e',[-3.4,0,3.4],3.9,1.2,1.3,{rows:2}),...row('e',[-2,2.4],1,1.2,1.5,{rows:2}),...row('n',[-1,2.5,6,9],3.9,1.2,1.3,{rows:2}),...row('n',[-1,2.5,6],1,1.2,1.5,{rows:2})],stacks:[[-6,-.4,-.3,{tone:0x8d877c}],[2.4,-.4,.4,{tone:0xbdb6a8}],[7.6,-.4,-.9,{tone:0xbdb6a8}]]},base,snow)
  for(const u of [-6.4,8.2]){K.awning(s,t.s,t.s.at(u),2.78,2.5,{tone:0xe9b92f,r:.95});K.steps(s,t.s,t.s.at(u),.3,2.6,2)}
  e.sign('KRAAM JA KOLA',-6.4,3.06,7.24,2,.2,'#e9b92f','#1f5e8a');e.sign('ARTEESIA',8.2,3.06,7.24,1.7,.2,'#e9b92f','#1f5e8a');e.sign('Kohvik Allikas',8.35,4.55,6.36,3.1,1.5,'#f4f2ea','#4c4035')
  {const u=1.5,v=5.45,y=6.95,R=.95,n=8;for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n,P=(q,r,z)=>[u+Math.cos(q)*r,y+Math.sin(q)*r*.8,z];s.tri([u,y,v],P(a,R*.72,v),P(b,R*.72,v),GLASS,1.1);s.quad(P(a,R*.72,v+.02),P(a,R,v+.02),P(b,R,v+.02),P(b,R*.72,v+.02),white);s.quad(P(a,R,v+.02),P(a,R,v-2.4),P(b,R,v-2.4),P(b,R,v+.02),snow?SNOW:tin,.9)}for(const a of [Math.PI/4,Math.PI/2,Math.PI*.75])s.pole(white,[u,y,v+.04],[u+Math.cos(a)*R*.72,y+Math.sin(a)*R*.58,v+.04],.03,3)}
  for(const u of [-10.9,3,10.9])pipe(s,u,6.4,6)
  K.house(s,{cu:-7.4,cv:-11.45,l:7.6,d:10.4,h:2.8,foot:.3,rise:1.9,turn:1,paint:c,lay:'up',kind:'tin',tone:tin,corners:0x6a9a4e,open:[...row('w',[-14,-10],1,1.1,1.3,{rows:2}),['n',-7.4,.3,1,2.05,'door',{tone:0x5c8a45}]]},base,snow)
  for(let i=0;i<5;i++){const u=[-9.6,-3.9,-.7,2.8,6][i],v=7.5;K.tub(s,u,e.g(u,v),v,{snow,bloom:i%2?[0xffffff,0xf3efe2]:[0x5f3fa0,0x8a5fc4]})}
}
