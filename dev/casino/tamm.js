// B2083, style A "Kuldne tamm": a grand hotel of the 1930s, walnut, bottle green and brass, under a golden oak.
import {Mold,rgb,mix,dice} from './mold.js'
import {studio,oak} from './sheet.js'
import {put,bottle,plant,railing,curtain} from './pieces.js'

const R=Math.PI/2,TAU=Math.PI*2
const brass=0xf0b54a,deep=0xb8822e,walnut=0x55311c,dark=0x482512,green=0x0f3d2c,moss=0x236b4c,cream=0xf3e6c8,warm=0xffc878,stone=0xe9dcc0
const P={metal:brass,wood:0x7a4220,woodDark:dark,felt:0x0f5a3a,pad:0x3a1c10,seat:0x7a1f26,seatBack:0x641820,cabinet:0x2a1710,lacquer:0x3b1f12,sofa:0x1d5a42,sofaBack:0x17493a,top:0x2a1a12,lamp:warm,pot:brass,piano:0x1a1210}
const leafLine=[[0,-.5],[.07,-.34],[.24,-.27],[.15,-.13],[.31,0],[.17,.09],[.25,.26],[.1,.31],[0,.5],[-.1,.31],[-.25,.26],[-.17,.09],[-.31,0],[-.15,-.13],[-.24,-.27],[-.07,-.34]]
// The same with round lobes, for the crown; one face, drawn from both sides.
const roundLeaf=(()=>{const h=[[0,.5],[.09,.49],[.14,.42],[.09,.31],[.2,.33],[.28,.25],[.25,.15],[.15,.09],[.28,.06],[.33,-.03],[.27,-.12],[.13,-.13],[.2,-.2],[.2,-.29],[.1,-.31],[.03,-.38],[.02,-.56]];return [...h.slice().reverse(),...h.slice(1).map(([u,v])=>[-u,v])]})()
export function gilded(m,x,y,z,s,a,b,c,k){
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c),p=([u,v],h=0)=>{let X=u*s,Y=v*s,Z=(h-Math.abs(u)*.5)*s;[X,Y]=[X*cc-Y*sc,X*sc+Y*cc];[Y,Z]=[Y*cb-Z*sb,Y*sb+Z*cb];[X,Z]=[X*ca+Z*sa,-X*sa+Z*ca];return [x+X,y+Y,z+Z]}
  const o=p([0,0],.06),q=roundLeaf.map(e=>p(e)),lo=mix(k,0x5a2e06,.5),hi=mix(k,0xfff0b0,.25);for(let i=0;i<q.length;i++){const j=(i+1)%q.length;m.tri(o,q[i],q[j],k,{ks:i<q.length/2?[hi,k,k]:[mix(k,lo,.4),lo,lo]})}
}
// An oak leaf: a fan bent along its middle, seen from both sides.
export function leaf(m,x,y,z,s,a,b,c,k){
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  const p=([u,v],h=0)=>{let X=u*s,Y=v*s,Z=(h-Math.abs(u)*.55)*s;[X,Y]=[X*cc-Y*sc,X*sc+Y*cc];[Y,Z]=[Y*cb-Z*sb,Y*sb+Z*cb];[X,Z]=[X*ca+Z*sa,-X*sa+Z*ca];return [x+X,y+Y,z+Z]}
  const o=p([0,0],.05),q=leafLine.map(e=>p(e)),d=mix(k,0x6a3408,.3);for(let i=0;i<q.length;i++){const j=(i+1)%q.length;m.tri(o,q[i],q[j],k);m.tri(o,q[j],q[i],d)}
}
const acorn=(k,x,y,z,s=1,lit=1)=>{k.g.lathe(rgb(0xffcf80,lit),x,y,z,[[0,-.13*s],[.045*s,-.1*s],[.062*s,-.04*s],[.06*s,.02*s]],8);k.s.lathe(deep,x,y,z,[[.072*s,.015*s],[.075*s,.04*s],[.045*s,.075*s],[.008*s,.09*s],[.006*s,.17*s]],8)}
function shade(k,x,y,z,r=.2,h=.24){k.g.lathe(rgb(0xffd596,1),x,y,z,[[r,0],[r*.62,h]],16);k.s.ring(P.metal,x,y,z,r,.012,20,5);k.s.ring(P.metal,x,y+h,z,r*.62,.012,16,5)}

export const tamm={
  id:'tamm',name:'Kuldne Tamm',P,mood:'kodu',clear:.17,
  print:{felt:'#0f5a3a',line:'#f0d79a',plate:'#0f3d2c',plateInk:'#f3cf83',name:'KULDNE TAMM',motto:'Iga tõru võib olla õnnetõru'},
  air:{sky:rgb(0xffe2b8,.62),side:rgb(0xffdcb0,.56),floor:rgb(0xf0b078,.5)},
  lamps:L=>[
    ...Array.from({length:10},(_,i)=>{const a=i/10*TAU,r=i%2?6.2:3.4;return {p:[Math.sin(a)*r,i%2?7.4:6.6,Math.cos(a)*r],c:warm,k:9,r:1.6,far:16}}),{p:[0,2.6,0],c:warm,k:2.6,r:.8,far:6},
    ...[-1,1].flatMap(s=>[-4.6,0,4.6,9.2].flatMap(z=>[{p:[s*13.6,4,z],c:warm,k:3.4,r:.9,far:7},{p:[s*13.6,8.6,z],c:warm,k:4.6,r:1.1,far:8}])),
    ...L.roulette.map(([x,z])=>({p:[x,3,z],c:0xffdca0,k:3.2,r:.7,far:5.5,n:[0,-1,0]})),...L.jack.map(([x,z])=>({p:[x,3,z],c:0xffdca0,k:2.8,r:.7,far:5.5,n:[0,-1,0]})),
    ...[-3,0,3].map(x=>({p:[x,6.2,-10.8],c:0xffe2b0,k:4,r:.9,far:8})),...[-1,1].map(s=>({p:[s*8,3.4,12.8],c:warm,k:2.6,r:.9,far:7})),{p:[0,4.2,13.4],c:warm,k:3,r:1,far:8}],
  dark:(p,n)=>1-.45*Math.exp(-p[1]*2.4)*(n[1]<.5?1:0),
  dealer:i=>({fit:[4,4,1,2,1,2]}),vest:0x1c5a40,tie:0xf0b54a,
  matcap:()=>studio(g=>{
    const q=g.createLinearGradient(0,0,0,256);for(const [t,c] of [[0,'#fff6e2'],[.18,'#d8c8ac'],[.36,'#8f8070'],[.5,'#5a4a3c'],[.54,'#2c221a'],[.7,'#5c4938'],[1,'#a08464']])q.addColorStop(t,c);g.fillStyle=q;g.fillRect(0,0,256,256)
    const spot=(x,y,r,c)=>{const e=g.createRadialGradient(x,y,0,x,y,r);e.addColorStop(0,c);e.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=e;g.fillRect(0,0,256,256)}
    spot(84,58,56,'rgba(255,255,250,1)');spot(178,84,26,'rgba(255,250,236,.95)');spot(60,176,60,'rgba(255,214,150,.45)');spot(204,196,40,'rgba(255,226,170,.5)')
  }),
  floor(g,L){
    // Cream marble with green bands, a star of three stones about the bar, carpets of oak leaves under the tables.
    const {X,Z}=L,r=dice(11);g.fillStyle='#efe3c9';g.fillRect(-X,-Z,2*X,2*Z)
    for(let i=0;i<90;i++){g.strokeStyle=`rgba(${r()<.5?'150,116,70':'255,252,240'},${.12+r()*.16})`;g.lineWidth=.015+r()*.05;g.beginPath();let x=-X+r()*2*X,z=-Z+r()*2*Z;g.moveTo(x,z);for(let j=0;j<7;j++){x+=(r()-.35)*2;z+=(r()-.45)*1.6;g.lineTo(x,z)}g.stroke()}
    g.strokeStyle='rgba(120,92,58,.4)';g.lineWidth=.02;for(let x=-X;x<=X;x+=1.6){g.beginPath();g.moveTo(x,-Z);g.lineTo(x,Z);g.stroke()}for(let z=-Z;z<=Z;z+=1.6){g.beginPath();g.moveTo(-X,z);g.lineTo(X,z);g.stroke()}
    const band=(x,z,w,h,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.strokeRect(x-w/2,z-h/2,w,h)}
    // The way from the door to the bar.
    g.fillStyle='#12402f';g.fillRect(-2.1,5,4.2,10);g.strokeStyle='#d9a441';g.lineWidth=.07;for(const s of [-1,1]){g.beginPath();g.moveTo(s*1.9,5);g.lineTo(s*1.9,Z);g.stroke()}
    for(let i=0;i<7;i++)oak(g,0,7.6+i*1.15,.0088,'#c08a34',i%2?.35:-.35)
    const ringed=(R1,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,R1,0,7);g.fill()};ringed(7,'#d9a441');ringed(6.92,'#12402f');ringed(6.45,'#d9a441');ringed(6.39,'#efe3c9')
    for(let i=0;i<32;i++){const a=i/32*TAU,b=TAU/64,q=i%2?5.6:6.35;g.fillStyle=i%2?'#7a4a24':'#12402f';g.beginPath();g.moveTo(Math.cos(a-b)*3.2,Math.sin(a-b)*3.2);g.lineTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a+b)*3.2,Math.sin(a+b)*3.2);g.fill();g.strokeStyle='#d9a441';g.lineWidth=.03;g.stroke()}
    const carpet=(x,z,w,h,a=0)=>{g.save();g.translate(x,z);g.rotate(-a);g.fillStyle='#5a1420';g.beginPath();g.roundRect(-w/2,-h/2,w,h,.5);g.fill();g.save();g.clip();for(let u=-w/2;u<w/2+1;u+=1.05)for(let v=-h/2;v<h/2+1;v+=1.05)oak(g,u+(Math.round(v)%2?.5:0),v,.0066,Math.round(u*3+v*5)%3?'#7c2430':'#a0642c',u*3+v*2);g.restore();g.strokeStyle='#d9a441';g.lineWidth=.07;g.beginPath();g.roundRect(-w/2+.18,-h/2+.18,w-.36,h-.36,.4);g.stroke();g.strokeStyle='#12402f';g.lineWidth=.16;g.beginPath();g.roundRect(-w/2+.36,-h/2+.36,w-.72,h-.72,.3);g.stroke();g.restore()}
    for(const [x,z,a] of L.roulette)carpet(x+(x<0?.3:-.3),z,7.2,4.6,a);for(const [x,z,a] of L.jack)carpet(x,z+.3,5.3,4.8,a)
    for(const s of [-1,1]){g.fillStyle='#12402f';g.fillRect(s>0?L.edge+.5:-X,-7.4,X-L.edge-.5,17.4);for(let z=-6.8;z<10;z+=1.2)for(let i=0;i<4;i++)oak(g,s*(L.edge+1.1+i*1.15),z+(i%2)*.6,.006,'#1f5a42',z+i);g.strokeStyle='#d9a441';g.lineWidth=.06;g.strokeRect(s>0?L.edge+.65:-X+.1,-7.25,X-L.edge-.75,17.1)}
  },
  face(k,r,h,o){ // the bar's front: fluted walnut between brass leaves
    const n=60;for(let i=0;i<n;i++){const a=o.from+(o.to-o.from)*(i+.5)/n,x=Math.sin(a)*(r+.03),z=Math.cos(a)*(r+.03);k.m.at(x,0,z,a,()=>{k.m.lathe(i%2?0x7a4220:0x6a3819,0,.1,0,[[.15,0],[.15,h-.22]],6,{from:-R,to:R,sz:.5})})}
    k.s.lathe(brass,0,0,0,[[r+.1,.02],[r+.12,.1],[r+.02,.12]],96,o);k.s.lathe(brass,0,0,0,[[r+.02,h-.12],[r+.13,h-.09],[r+.13,h-.02]],96,o)
    for(let i=0;i<12;i++){const a=o.from+(o.to-o.from)*(i+.5)/12;k.s.at(Math.sin(a)*(r+.15),.62,Math.cos(a)*(r+.15),a,()=>leaf(k.s,0,0,0,.62,0,0,0,brass))}
  },
  shell(k,L){
    const {X,Z,H,edge,deck,under,back,stage,columns,door}=L,m=k.m,s=k.s
    const panel=(x,y,z,a,w,h,c=walnut,inner=0x70452a)=>m.at(x,y,z,a,()=>s.at(x,y,z,a,()=>{ // a framed board on a wall, its face to +z
      m.box(c,0,0,.03,w,h,.06,{skip:'k'});{const n=Math.max(2,Math.round((w-.3)/.3)),e=(w-.3)/n;for(let i=0;i<n;i++){const u=-(w-.3)/2+i*e,q=.5+.5*Math.sin(i*2.4+w),c2=mix(inner,0x2e160a,.42*q),c3=mix(inner,0xa0663a,.3*(1-q));m.quad([u,-(h-.3)/2,.085],[u+e,-(h-.3)/2,.085],[u+e,(h-.3)/2,.085],[u,(h-.3)/2,.085],0,{ks:[c2,c3,mix(c3,c2,.5),c2],step:1})}}const b=.035;for(const u of [-1,1]){s.box(brass,u*(w/2-.17),0,.085,b,h-.3,.03,{skip:'k'});s.box(brass,0,u*(h/2-.17),.085,w-.34,b,.03,{skip:'k'})}}))
    // A wall lamp: a leaf of brass with two acorns of light.
    const sconce=(x,y,z,a,q=1)=>{put(k,x,y,z,a,()=>{leaf(s,0,.05,.08,.75*q,0,-.12,0,brass);for(const u of [-1,1])acorn(k,u*.17*q,-.05,.2,1.5*q,1)});k.flare(0xffa850,x+Math.sin(a)*.06,y+.1,z+Math.cos(a)*.06,1.25*q,a,.42)}
    // ---- Side walls: walnut below the gallery, green silk above, an arch with a lit mirror in every bay.
    for(const d of [-1,1]){
      const a=-d*R;m.quad(...(d<0?[[-X,0,Z],[-X,0,-Z],[-X,H,-Z],[-X,H,Z]]:[[X,0,-Z],[X,0,Z],[X,H,Z],[X,H,-Z]]),dark)
      const bays=[-9.2,...columns.map((z,i)=>i?(z+columns[i-1])/2:null).filter(z=>z!==null),13.2];bays.forEach((z,i)=>{
        const w=i===0?4.2:i===bays.length-1?3.2:4.3;panel(d*X,2.95,z,a,w,2.3);panel(d*X,.85,z,a,w,1.6)
        m.at(d*(X-.02),0,z,a,()=>{m.quad([-w/2,deck,.03],[w/2,deck,.03],[w/2,H,.03],[-w/2,H,.03],moss);for(let u=-w/2+.2;u<w/2;u+=.4)m.box(0x174d37,u,(deck+H)/2,.04,.05,H-deck,.02,{skip:'ktb'})})
        put(k,d*(X-.06),deck,z,a,()=>{const r=1.05,y=2.35,n=14,arc=Array.from({length:n+1},(_,j)=>{const t=Math.PI*j/n;return [Math.cos(t)*r,y+Math.sin(t)*r]});const line=[[-r,.35],[r,.35],...arc];const c=[0,1.7];line.forEach((p,j)=>{const q=line[(j+1)%line.length],kk=e=>rgb(mix(0xf0b868,0x5a3416,Math.min(1,Math.abs(e[1]-1.9)/1.9)),.5);k.g.tri([...c,.04],[...p,.04],[...q,.04],0,{ks:[rgb(0xffd090,.6),kk(p),kk(q)]})});s.tube(brass,[...line,line[0]].map(([u,v])=>[u,v,.08]),.05,6);for(const u of [-.35,.35])s.box(brass,u,1.75,.06,.03,2.8,.03);s.box(brass,0,y,.06,2*r,.03,.03)})
      })
      for(const z of columns)sconce(d*(X-.1),3.05,z,a);for(const z of columns)sconce(d*(X-.1),deck+2.3,z,a,.9)
      s.box(brass,d*(X-.05),1.72,0,.06,.06,2*Z);s.box(brass,d*(X-.05),4.14,0,.1,.08,2*Z)
      // ---- The gallery: coffers beneath, a moulded edge with a line of light, the balustrade of leaves.
      const x0=d*(edge-.35),mid=d*(edge+X-.35)/2,wide=X-edge+.35;m.box(0x7a4826,mid,(deck+under)/2,.0+(Z+back)/2-0,wide,deck-under,Z-back,{skip:'tb'})
      m.quad([mid-wide/2,under,back],[mid+wide/2,under,back],[mid+wide/2,under,Z],[mid-wide/2,under,Z],0x6d3a1e);m.quad([mid-wide/2,deck,Z],[mid+wide/2,deck,Z],[mid+wide/2,deck,back],[mid-wide/2,deck,back],0x641820)
      for(let z=back+.6;z<Z;z+=1.15)m.box(walnut,mid,under-.06,z,wide,.14,.13);for(const u of [.35,1.7,3.05,4.4])m.box(walnut,d*(edge+u-.1),under-.06,(Z+back)/2,.13,.14,Z-back)
      for(let z=back+1.17;z<Z;z+=2.3)k.g.box(rgb(warm,.95),d*(edge+2.6),under-.03,z,.5,.03,.5)
      for(const [y,h,o] of [[deck+.02,.1,.1],[under+.06,.08,.06]])s.box(brass,x0-d*o/2,y,(Z+back)/2,o,h,Z-back);k.g.box(rgb(warm,.95),x0-d*.03,under+.0,(Z+back)/2,.05,.035,Z-back)
      for(let z=back+.55;z<Z;z+=.62)leaf(s,x0-d*.03,(deck+under)/2+.02,z,.36,a,0,0,brass)
      railing(k,P,[[x0+d*.1,back+2.1],[x0+d*.1,Z]],deck,{every:.36,post:(q,x,y,z,h)=>{q.s.lathe(brass,x,y+.09,z,[[.012,0],[.03,.14],[.012,.3],[.012,h-.12]],6);leaf(q.s,x,y+.58,z,.36,a,0,0,brass)}})
      // ---- Columns two storeys high of green marble.
      for(const z of columns){const x=d*edge,f=.42;m.box(stone,x,.2,z,1.1,.4,1.1,{skip:'b'});s.lathe(brass,x,.4,z,[[.53,0],[.55,.05],[.5,.1],[.46,.16]],24)
        s.lathe(0x2f7d5c,x,.5,z,[[f,0],[f*.97,3],[f*.93,6.2],[f*.88,H-1.6]],32,{wave:t=>1-.045*(.5+.5*Math.cos(t*16)),ks:(i,t)=>mix(0x2f7d5c,0x7fc09a,.5+.5*Math.sin(t*17+i*2.1))})
        s.lathe(brass,x,deck-.7,z,[[.45,0],[.5,.04],[.5,.1],[.45,.14]],24);s.lathe(brass,x,H-1.15,z,[[.4,0],[.46,.05],[.42,.1],[.46,.5],[.72,.82],[.76,.9]],24);for(let i=0;i<10;i++){const t=i/10*TAU;leaf(s,x+Math.sin(t)*.56,H-.68,z+Math.cos(t)*.56,.62,t,.42,0,i%2?brass:0xe8b85a)}
        m.box(stone,x,H-.15,z,1.6,.3,1.6)}
    }
    // ---- The back: walls beside the stage, the stage's arch, curtains, two stairs.
    const S=stage,h=S.half;for(const d of [-1,1]){const x=d*(h+X)/2,w=X-h;m.box(dark,x,under/2,back-.1,w,under,.2,{skip:'k'});m.box(0x7a4826,x,(deck+under)/2,back-.05,w,deck-under,.4);s.box(brass,x,deck+.03,back+.14,w,.1,.1)
      m.quad([x-w/2,deck,back],[x+w/2,deck,back],[x+w/2,deck,-Z],[x-w/2,deck,-Z],0x641820);m.quad([x-w/2,deck,-Z],[x+w/2,deck,-Z],[x+w/2,H,-Z],[x-w/2,H,-Z],moss);for(let u=0;u<4;u++)panel(d*(h+2+u*2.6),deck+2,-Z,0,2.2,3.4)
      railing(k,P,[[d*(h+.5),back+.05],[d*(X-4.2),back+.05]],deck,{every:.36,post:(q,x,y,z,e)=>{q.s.lathe(brass,x,y+.09,z,[[.012,0],[.03,.14],[.012,.3],[.012,e-.12]],6);leaf(q.s,x,y+.58,z,.36,0,0,0,brass)}})
      panel(d*8.2,2.1,back,0,4.4,3.7);put(k,d*14,0,back,0,()=>{m.box(0x1c5a40,0,1.35,.04,1.9,2.7,.1);for(const u of [-1,1]){s.box(brass,u*1.02,1.4,.08,.14,2.8,.16);s.box(brass,u*.07,1.3,.13,.05,.9,.07);for(const v of [.75,1.95])leaf(s,u*.48,v,.12,.8,0,0,0,brass)}s.box(brass,0,2.82,.08,2.18,.14,.18)});for(const u of [12.6,15.4])sconce(d*u,2.5,back+.02,0,.9);panel(d*14,3.55,back,0,3.6,1.1)
      // The stair rises outwards.
      const {x0,steps,run,z0,z1}=L.stairs,up=deck/steps,zm=(z0+z1)/2,dz=z1-z0
      for(let i=0;i<steps;i++){const u=d*(x0+run*(i+.5)),y=up*(i+1);m.box(0xe9dcc0,u,y-.03,zm,run+.03,.06,dz+.1);m.box(0x7a1f26,u,y+.004,zm,run+.035,.012,dz-.5);m.box(stone,u-d*run/2,y-up/2,zm,.02,up,dz);k.g.box(rgb(warm,.8),u-d*(run/2+.012),y-.075,zm,.012,.014,dz-.3)}
      const e=d*(x0+run*steps),v=z1+.02,q=[[d*x0,0,v],[e,0,v],[e,deck-.1,v],[d*x0,.02,v]];d>0?m.quad(...q,walnut):m.quad(q[1],q[0],q[3],q[2],walnut);s.tube(brass,[[d*x0,up,v+.02],[e,deck,v+.02]],.04,6)
      for(let i=0;i<5;i++){const f=(i+.75)/5.2,u=d*(x0+run*steps*f),t=deck*f-.35;if(t>.7){leaf(s,u,t/2+.05,v+.04,Math.min(1.5,t*.75),0,0,0,brass)}}
      railing(k,P,Array.from({length:13},(_,i)=>[d*(x0+run*steps*i/12),v-.12]),0,{every:.27,post:(q,x,y,z,e2)=>{const t=(Math.abs(x)-x0)/(run*steps)*deck;q.s.cyl(brass,x,t+.5,z,.013,.98,5,{top:false})}})
      s.tube(brass,[[d*(x0-.25),.95,v-.12],[d*x0,1,v-.12],[e,deck+1,v-.12]],.05,8);s.lathe(brass,d*(x0-.25),0,v-.12,[[.13,0],[.13,.08],[.06,.14],[.05,.85],[.11,.93],[.13,1.03],[.09,1.13],[0,1.17]],14);acorn(k,d*(x0-.25),1.34,v-.12,1.8)
    }
    m.box(0x3a1c10,0,S.y/2,(back-Z)/2+.45,h*2,S.y,Z+back+.9,{skip:'bk'});m.quad([-h,S.y+.01,back+.9],[h,S.y+.01,back+.9],[h,S.y+.01,-Z],[-h,S.y+.01,-Z],0x9a5a2c);s.box(brass,0,S.y,back+.92,h*2,.07,.06);for(let i=0;i<13;i++){const x=-h+.35+i*(h*2-.7)/12;k.g.ball(rgb(0xffdf9a,1),x,S.y+.06,back+.8,.06,8)}
    // The stage's own walls and lid.
    for(const d of [-1,1])m.quad(...(d<0?[[-h,0,back],[-h,0,-Z],[-h,H,-Z],[-h,H,back]]:[[h,0,-Z],[h,0,back],[h,H,back],[h,H,-Z]]),0x4a1016);m.quad([-h,S.top+.6,-Z],[h,S.top+.6,-Z],[h,S.top+.6,back],[-h,S.top+.6,back],0x2a0c0c);m.quad([-h,0,-Z],[h,0,-Z],[h,H,-Z],[-h,H,-Z],0x3a0c10)
    curtain(k,-h,h,S.y,S.top+.55,-Z+.6,0x9a1f2a);curtain(k,-h+.02,-h+1.5,S.y,S.top,back-.8,0xa8222c,.18);curtain(k,h-1.5,h-.02,S.y,S.top,back-.8,0xa8222c,.18)
    for(let i=0;i<6;i++){const x=-h+.8+i*(h*2-1.6)/5,r=.82;m.lathe(0xa8222c,x,S.top+.1,back-.55,[[.05,-1.05],[.5,-.85],[.8,-.4],[r,0]],14,{from:-R,to:R,sz:.35,ks:(_,t)=>mix(0xa8222c,0x4a0c12,.5+.5*Math.cos(t*44))});s.tube(brass,Array.from({length:9},(_,j)=>{const t=-1+j/4;return [x+t*r,S.top-.95+.85*t*t,back-.24]}),.03,5)}
    m.box(walnut,0,(S.top+H)/2,back-.15,h*2,H-S.top,.5,{skip:'kt'});for(const d of [-1,1]){m.box(walnut,d*(h+.28),H/2,back,.6,H,.7);s.box(brass,d*(h+.02),S.top/2,back+.38,.07,S.top,.06);s.box(brass,d*(h+.54),H/2,back+.38,.05,H,.05);for(let i=0;i<5;i++)leaf(s,d*(h+.28),1.6+i*1.25,back+.4,.85,0,0,0,brass)}
    s.box(brass,0,S.top,back+.13,h*2,.09,.1);
    {const y=(S.top+H)/2,g=k.p;g.card(0xffffff,0,y,back+.13,6,1.5,atPlate(),{step:.6});s.box(brass,0,y+.78,back+.14,6.1,.06,.06);s.box(brass,0,y-.78,back+.14,6.1,.06,.06);for(const d of [-1,1]){leaf(s,d*3.5,y,back+.18,1.5,0,0,d*R,brass)}}
    // ---- The front wall with the way to the foyer.
    m.quad([X,0,Z],[-X,0,Z],[-X,H,Z],[X,H,Z],dark);for(const d of [-1,1]){for(let i=0;i<4;i++)panel(d*(3.6+i*2.7),2.1,Z,Math.PI,2.4,3.6);m.box(moss,d*7.3,(deck+H)/2,Z-.03,9.6,H-deck,.06);sconce(d*3.05,2.7,Z-.06,Math.PI)}
    s.box(brass,0,door.top,Z-.1,door.half*2+.3,.16,.2);for(const d of [-1,1])s.box(brass,d*(door.half+.08),door.top/2,Z-.1,.16,door.top,.2);m.quad([door.half,0,Z-.02],[-door.half,0,Z-.02],[-door.half,door.top,Z-.02],[door.half,door.top,Z-.02],0xe8b070)
    // ---- The ceiling: walnut coffers round a green dome of eight golden ribs.
    const Rd=8.9,n=64,dome=[[Rd,0],[Rd-.25,.5],[Rd-1.3,1.15],[Rd-3.4,1.8],[3,2.25],[.02,2.4]];for(let i=0;i<n;i++){ // the flat part, cut round
      const a=i/n*TAU,b=(i+1)/n*TAU,out=t=>{const c=Math.sin(t),e=Math.cos(t),q=Math.min((X)/Math.abs(c||1e-6),(Z)/Math.abs(e||1e-6));return [c*q,H,e*q]},ins=t=>[Math.sin(t)*Rd,H,Math.cos(t)*Rd];m.quad(ins(a),ins(b),out(b),out(a),0x5c3018)}
    m.lathe(green,0,H,0,dome,64,{inside:true,ks:(i,t)=>mix(0x17523b,0x0a2c20,i/5)})
    s.ring(brass,0,H,0,Rd,.14,80,8);s.ring(brass,0,H+.5,0,Rd-.24,.05,64,6);k.g.lathe(rgb(warm,1),0,H+.12,0,[[Rd-.14,0],[Rd-.2,.09]],80,{inside:true})
    for(let i=0;i<16;i++){const a=i/16*TAU;s.tube(brass,dome.map(([r,y])=>[Math.sin(a)*(r-.03),H+y-.04,Math.cos(a)*(r-.03)]),i%2?.035:.075,6)}for(const j of [2,3,4])s.ring(brass,0,H+dome[j][1]-.03,0,dome[j][0],.03,64,5)
    for(let x=-14.4;x<=14.5;x+=2.4)for(let z=-13.2;z<=13.3;z+=2.4){if(Math.hypot(x,z)<Rd+1.5)continue;m.box(0x3f1f10,x,H-.03,z,2.0,.06,2.0,{skip:'t'});for(const q of [-1,1]){m.box(0x7a4826,x+q*1.1,H-.12,z,.2,.24,2.4,{skip:'t'});m.box(0x7a4826,x,H-.12,z+q*1.1,2.4,.24,.2,{skip:'t'})}leaf(s,x,H-.1,z,1.2,0,R,x+z,brass);k.g.ball(rgb(warm,.9),x+.62,H-.09,z+.62,.07,8);k.g.ball(rgb(warm,.9),x-.62,H-.09,z-.62,.07,8)}
    for(const d of [-1,1]){s.box(brass,d*(X-.12),H-.14,0,.22,.26,2*Z);m.box(0x7a4826,d*(X-.2),H-.4,0,.4,.3,2*Z)}s.box(brass,0,H-.14,Z-.12,2*X,.26,.22)
    // Lamps with shades over the gaming tables; plants by the columns.
    for(const [x,z,a] of [...L.roulette,...L.jack]){put(k,x,2.75,z,a,()=>{for(const u of [-.75,0,.75]){shade(k,u,0,0,.24,.22);s.cyl(brass,u,.33,0,.02,.24,6,{top:false})}s.box(brass,0,.46,0,1.8,.045,.045);for(const u of [-.8,.8])s.cyl(brass,u,3.4,0,.011,5.9,5,{top:false})});k.pool(0xffc070,x,.94,z,1.5,.12)}
    for(const [x,z] of [[-10.1,-7.6],[10.1,-7.6],[-3,13.6],[3.9,13.6],[-11.4,13.7],[11.4,13.7]])put(k,x,0,z,x,()=>plant(k,P,2.1))
  },
  centre(k){
    const m=k.m,s=k.s,r=dice(77)
    // The bar's island: three steps of bottles round the foot of the oak.
    for(const [q,y,h] of [[2.05,.0,1.15],[1.72,1.15,.42],[1.4,1.57,.42]]){s.lathe(P.woodDark,0,y,0,[[q,0],[q,h-.04]],48);s.lathe(brass,0,y+h-.04,0,[[q,0],[q+.03,.01],[q+.03,.035],[q,.045],[q-.4,.046]],48);k.g.lathe(rgb(warm,1),0,y+h-.06,0,[[q+.004,-.03],[q+.006,0]],48)}
    ;[[1.9,1.16],[1.57,1.58]].forEach(([q,y],j)=>{const n=j?44:54;for(let i=0;i<n;i++){const a=i/n*TAU;bottle(k,Math.sin(a)*q,y,Math.cos(a)*q,i*5+j*3)}});for(let i=0;i<24;i++){const a=i/24*TAU;m.box(0x6a3819,Math.sin(a)*2.06,.55,Math.cos(a)*2.06,.2,.95,.05,{a})}
    // Trunk: nine strands that twist round one another and open into boughs.
    const tips=[],bark=t=>mix(0xb0752a,0xffc45c,t)
    for(let i=0;i<9;i++){
      const a0=i/9*TAU,pts=[],rad=[],reach=5.2+r()*2.6,twist=.9+r()*.5;for(let j=0;j<=16;j++){const t=j/16,spread=t<.45?1.05-.95*Math.sin(t/.45*R)*.62:.46+(reach-.46)*((t-.45)/.55)**1.5,y=1.95+(t<.45?t/.45*2.9:2.9+2.55*Math.sin((t-.45)/.55*R*.92)),a=a0+twist*Math.min(t/.5,1);pts.push([Math.sin(a)*spread,y,Math.cos(a)*spread]);rad.push(.3*(1-t)**.8+.035)}
      s.tube(brass,pts,rad,9,{ks:rad.map((_,j)=>bark(Math.min(1,j/9)))});tips.push(...[9,11,13,15,16].map(j=>[pts[j],a0+twist]))
      for(const [j,da,len] of [[9,.55,2.7],[10,-.6,2.9],[12,.5,2.2],[13,-.45,1.9]]){const o=pts[j],b=a0+twist+da,q=[],w=[];for(let e=0;e<=7;e++){const t=e/7;q.push([o[0]+Math.sin(b+da*t*.5)*len*t,o[1]+len*(.34*t+.12*Math.sin(t*5+i)),o[2]+Math.cos(b+da*t*.5)*len*t]);w.push(rad[j]*.62*(1-t)+.014)}s.tube(brass,q,w,6);tips.push([q[3],b],[q[5],b],[q[7],b])}
    }
    // The crown: some two thousand leaves of gold and a few hundred lights.
    let n=0;for(const [p,a] of tips)for(let i=0;i<(k.lite?7:17);i++){const d=1.02*Math.cbrt(r()),t=r()*TAU,u=Math.acos(2*r()-1),x=p[0]+Math.sin(u)*Math.cos(t)*d*1.15,y=p[1]+Math.cos(u)*d*.62+.12,z=p[2]+Math.sin(u)*Math.sin(t)*d*1.15;if(Math.hypot(x,z)>8.3||y>10.9)continue;const c=mix(0x8a4a0c,[0xffc040,0xffd768,0xf5a52c,0xffb638,0xd8b83c][Math.min(4,r()*5.2|0)],.38+.62*r());gilded(k.l,x,y,z,.36+r()*.2,r()*TAU,-1.1+r()*1.4,r()*TAU,c);if(n++%8===0)acorn(k,x,y-.28,z,1.15+r()*.5,1)}
  }
}
import {at} from './sheet.js'
const atPlate=()=>at('plate')
