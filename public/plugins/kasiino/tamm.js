// B2083, B2084: the style of the hall "Kuldne Tamm": a grand hotel of the 1930s, walnut, bottle green and brass, under a golden oak. Its
// colours, its light, the pattern of its floor and the parts that all its rooms share (boards, wall lamps, leaves, floors).
import {rgb,mix,dice} from './mold.js'
import {studio,oak,at} from './sheet.js'
import {put} from './pieces.js'
import {late} from '../../build-steps.js'

const R=Math.PI/2,TAU=Math.PI*2
export const brass=0xf0b54a,deep=0xb8822e,walnut=0x55311c,dark=0x482512,green=0x0f3d2c,moss=0x236b4c,warm=0xffc878,stone=0xe9dcc0,board=0x7a4826
export const P={metal:brass,wood:0x7a4220,woodDark:dark,felt:0x0f5a3a,pad:0x3a1c10,seat:0x7a1f26,seatBack:0x641820,cabinet:0x2a1710,lacquer:0x3b1f12,sofa:0x1d5a42,sofaBack:0x17493a,top:0x2a1a12,lamp:warm,pot:brass,piano:0x1a1210}
const leafLine=[[0,-.5],[.07,-.34],[.24,-.27],[.15,-.13],[.31,0],[.17,.09],[.25,.26],[.1,.31],[0,.5],[-.1,.31],[-.25,.26],[-.17,.09],[-.31,0],[-.15,-.13],[-.24,-.27],[-.07,-.34]]
// The same with round lobes, for the crown; one face, drawn from both sides.
const roundLeaf=(()=>{const h=[[0,.5],[.09,.49],[.14,.42],[.09,.31],[.2,.33],[.28,.25],[.25,.15],[.15,.09],[.28,.06],[.33,-.03],[.27,-.12],[.13,-.13],[.2,-.2],[.2,-.29],[.1,-.31],[.03,-.38],[.02,-.56]];return [...h.slice().reverse(),...h.slice(1).map(([u,v])=>[-u,v])]})()
const placed=(x,y,z,s,a,b,c,fold)=>{
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  return ([u,v],h=0)=>{let X=u*s,Y=v*s,Z=(h-Math.abs(u)*fold)*s;[X,Y]=[X*cc-Y*sc,X*sc+Y*cc];[Y,Z]=[Y*cb-Z*sb,Y*sb+Z*cb];[X,Z]=[X*ca+Z*sa,-X*sa+Z*ca];return [x+X,y+Y,z+Z]}
}
// A gilded leaf of the crown, one face (its material shows both sides). Its corners are written straight away: there are thousands.
export function gilded(m,x,y,z,s,a,b,c,k,line=roundLeaf){
  const p=placed(x,y,z,s,a,b,c,.5),lo=mix(k,0x5a2e06,.5),hi=mix(k,0xfff0b0,.25),n=line.length,o=p([0,0],.06),mid=m.put(o[0],o[1],o[2],0,1,0,k)
  const q=line.map((e,i)=>{const v=p(e);return m.put(v[0],v[1],v[2],0,1,0,i<n*.25?hi:i<n*.5?k:i<n*.75?mix(k,lo,.4):lo)})
  for(let i=0;i<n;i++)m.face(mid,q[i],q[(i+1)%n])
}
export const plainLeaf=(()=>{const h=[[0,.5],[.12,.45],[.09,.31],[.27,.29],[.15,.09],[.33,-.02],[.13,-.13],[.21,-.27],[.03,-.38],[.02,-.56]];return [...h.slice().reverse(),...h.slice(1).map(([u,v])=>[-u,v])]})() // the lobes' tips and the bays between them only
// An oak leaf of brass: a fan bent along its middle, seen from both sides; back false: it lies on a wall, flatter, with round lobes, one half in the shade.
const half=[[.02,-.56],[.035,-.38],[.17,-.33],[.2,-.24],[.11,-.14],[.27,-.11],[.31,-.01],[.25,.06],[.12,.09],[.23,.17],[.25,.26],[.18,.33],[.08,.31],[.13,.42],[.07,.49],[0,.5]],lying=[half,half.map(([u,v])=>[-u,v]).reverse()]
export function leaf(m,x,y,z,s,a,b,c,k,back=true){
  if(!back){const p=placed(x,y,z,s,a,b,c,.2),o=p([0,0],.12);if(m.detail<1)return m.fan(o,leafLine.map(e=>p(e,.07)),mix(k,0x6a3408,.3));lying.forEach((l,i)=>m.fan(o,l.map(e=>p(e,.07)),mix(k,0x6a3408,i?.48:.22)));return}
  const p=placed(x,y,z,s,a,b,c,.55),o=p([0,0],.05),q=leafLine.map(e=>p(e));m.fan(o,q,k);m.fan(o,q.reverse(),mix(k,0x6a3408,.3))
}
export const acorn=(k,x,y,z,s=1,lit=1)=>{k.g.lathe(rgb(0xffcf80,lit),x,y,z,[[0,-.13*s],[.045*s,-.1*s],[.062*s,-.04*s],[.06*s,.02*s]],6);k.s.lathe(deep,x,y,z,[[.072*s,.015*s],[.075*s,.04*s],[.045*s,.075*s],[.006*s,.16*s]],5)}
export function shade(k,x,y,z,r=.2,h=.24){k.g.lathe(rgb(0xffd596,1),x,y,z,[[r,0],[r*.62,h]],16);k.s.ring(P.metal,x,y,z,r,.012,14,3);k.s.ring(P.metal,x,y+h,z,r*.62,.012,12,3)}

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
  // The left half of the hall's floor; the right one is its mirror image, as slabs of marble are laid.
  *floor(g,L){
    // Cream marble with green bands, a star of three stones about the bar, carpets of oak leaves under the tables.
    const {X,Z}=L,r=dice(11);g.fillStyle='#efe3c9';g.fillRect(-X,-Z,2*X,2*Z)
    for(let i=0;i<90;i++){g.strokeStyle=`rgba(${r()<.5?'150,116,70':'255,252,240'},${.12+r()*.16})`;g.lineWidth=.015+r()*.05;g.beginPath();let x=-X+r()*2*X,z=-Z+r()*2*Z;g.moveTo(x,z);for(let j=0;j<7;j++){x+=(r()-.35)*2;z+=(r()-.45)*1.6;g.lineTo(x,z)}g.stroke();if(late())yield}
    g.strokeStyle='rgba(120,92,58,.4)';g.lineWidth=.02;for(let x=-X;x<=X;x+=1.6){g.beginPath();g.moveTo(x,-Z);g.lineTo(x,Z);g.stroke()}for(let z=-Z;z<=Z;z+=1.6){g.beginPath();g.moveTo(-X,z);g.lineTo(X,z);g.stroke()}
    const band=(x,z,w,h,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.strokeRect(x-w/2,z-h/2,w,h)}
    // The way from the door to the bar.
    g.fillStyle='#12402f';g.fillRect(-2.1,5,4.2,10);g.strokeStyle='#d9a441';g.lineWidth=.07;for(const s of [-1,1]){g.beginPath();g.moveTo(s*1.9,5);g.lineTo(s*1.9,Z);g.stroke()}
    for(let i=0;i<7;i++)oak(g,0,7.6+i*1.15,.0088,'#c08a34',i%2?Math.PI:0)
    const ringed=(R1,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,R1,0,7);g.fill()};ringed(7,'#d9a441');ringed(6.92,'#12402f');ringed(6.45,'#d9a441');ringed(6.39,'#efe3c9')
    for(let i=0;i<32;i++){const a=i/32*TAU,b=TAU/64,q=i%2?5.6:6.35;g.fillStyle=i%2?'#7a4a24':'#12402f';g.beginPath();g.moveTo(Math.cos(a-b)*3.2,Math.sin(a-b)*3.2);g.lineTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a+b)*3.2,Math.sin(a+b)*3.2);g.fill();g.strokeStyle='#d9a441';g.lineWidth=.03;g.stroke()}
    yield
    const carpet=function*(x,z,w,h,a=0){g.save();g.translate(x,z);g.rotate(-a);g.fillStyle='#5a1420';g.beginPath();g.roundRect(-w/2,-h/2,w,h,.5);g.fill();g.save();g.clip();for(let u=-w/2;u<w/2+1;u+=1.05)for(let v=-h/2;v<h/2+1;v+=1.05)oak(g,u+(Math.round(v)%2?.5:0),v,.0066,Math.round(u*3+v*5)%3?'#7c2430':'#a0642c',u*3+v*2),late()&&(yield);g.restore();g.strokeStyle='#d9a441';g.lineWidth=.07;g.beginPath();g.roundRect(-w/2+.18,-h/2+.18,w-.36,h-.36,.4);g.stroke();g.strokeStyle='#12402f';g.lineWidth=.16;g.beginPath();g.roundRect(-w/2+.36,-h/2+.36,w-.72,h-.72,.3);g.stroke();g.restore()}
    for(const [x,z,a] of L.roulette)if(x<0)yield* carpet(x+.3,z,7.2,4.6,a);for(const [x,z,a] of L.jack)if(x<0)yield* carpet(x,z+.3,5.3,4.8,a)
    for(const s of [-1]){g.fillStyle='#12402f';g.fillRect(s>0?L.edge+.5:-X,-7.4,X-L.edge-.5,17.4);for(let z=-6.8;z<10;z+=1.2)for(let i=0;i<4;i++)oak(g,s*(L.edge+1.1+i*1.15),z+(i%2)*.6,.006,'#1f5a42',z+i),late()&&(yield);g.strokeStyle='#d9a441';g.lineWidth=.06;g.strokeRect(s>0?L.edge+.65:-X+.1,-7.25,X-L.edge-.75,17.1)}
  },
  face(k,r,h,o){ // the bar's front: fluted walnut between brass leaves
    const n=60;for(let i=0;i<n;i++){const a=o.from+(o.to-o.from)*(i+.5)/n,x=Math.sin(a)*(r+.03),z=Math.cos(a)*(r+.03);k.m.at(x,0,z,a,()=>{k.m.lathe(i%2?0x7a4220:0x6a3819,0,.1,0,[[.15,0],[.15,h-.22]],6,{from:-R,to:R,sz:.5})})}
    k.s.lathe(brass,0,0,0,[[r+.1,.02],[r+.12,.1],[r+.02,.12]],96,o);k.s.lathe(brass,0,0,0,[[r+.02,h-.12],[r+.13,h-.09],[r+.13,h-.02]],96,o)
    for(let i=0;i<12;i++){const a=o.from+(o.to-o.from)*(i+.5)/12;k.s.at(Math.sin(a)*(r+.15),.62,Math.cos(a)*(r+.15),a,()=>leaf(k.m,0,0,0,.62,0,0,0,brass,false))}
  },
}
// ---- Parts of the rooms. A framed board on a wall, its face to +z.
export const panel=(k,x,y,z,a,w,h,c=walnut,inner=0x70452a)=>k.m.at(x,y,z,a,()=>k.s.at(x,y,z,a,()=>{
  const {m,s}=k;m.box(c,0,0,.03,w,h,.06,{skip:'k'});const n=Math.max(2,Math.round((w-.3)/.42)),e=(w-.3)/n
  for(let i=0;i<n;i++){const u=-(w-.3)/2+i*e,q=.5+.5*Math.sin(i*2.4+w),c2=mix(inner,0x2e160a,.42*q),c3=mix(inner,0xa0663a,.3*(1-q));m.quad([u,-(h-.3)/2,.085],[u+e,-(h-.3)/2,.085],[u+e,(h-.3)/2,.085],[u,(h-.3)/2,.085],0,{ks:[c2,c3,mix(c3,c2,.5),c2],step:1.2})}
  const b=.035;for(const u of [-1,1]){s.box(brass,u*(w/2-.17),0,.085,b,h-.3,.03,{skip:'ktb',step:3});s.box(brass,0,u*(h/2-.17),.085,w-.34,b,.03,{skip:'klr',step:3})}
}))
// A wall lamp: a leaf of brass with two acorns of light.
export const sconce=(k,x,y,z,a,q=1)=>{put(k,x,y,z,a,()=>{leaf(k.m,0,.05,.08,.75*q,0,-.12,0,brass,false);for(const u of [-1,1])acorn(k,u*.17*q,-.05,.2,1.5*q,1)});k.flare(0xffa850,x+Math.sin(a)*.06,y+.1,z+Math.cos(a)*.06,1.25*q,a,.42)}
// A floor of slabs that repeat a picture, size metres each.
export function tiles(k,name,x0,z0,x1,z1,y,size){
  const [a,b,c,d]=at(name);for(let x=x0;x<x1-.001;x+=size)for(let z=z0;z<z1-.001;z+=size){
    const X=Math.min(x1,x+size),Z=Math.min(z1,z+size),u=a+(c-a)*(X-x)/size,v=d-(d-b)*(Z-z)/size;k.p.quad([x,y,Z],[X,y,Z],[X,y,z],[x,y,z],0xffffff,{t:[[a,v],[u,v],[u,d],[a,d]],step:1.3})}
}
// A sign of the sheet in a brass frame, its face to +z.
export const plate=(k,name,x,y,z,a,w,h)=>put(k,x,y,z,a,()=>{k.p.card(0xffffff,0,0,.03,w,h,at(name));for(const s of [-1,1]){k.s.box(brass,0,s*h/2,.02,w+.06,.035,.05,{skip:'k'});k.s.box(brass,s*w/2,0,.02,.035,h,.05,{skip:'k'})}})
// A pair of shut doors of green leather and brass leaves in a frame, w wide, h high.
export const shutDoors=(k,x,z,a,w,h,y=0)=>put(k,x,y,z,a,()=>{const {m,s}=k
  m.box(0x1c5a40,0,h/2,.04,w,h,.1,{skip:'kb'});for(const u of [-1,1]){s.box(brass,u*(w/2+.07),h/2+.05,.08,.14,h+.1,.16);s.box(brass,u*.07,h*.48,.13,.05,.9,.07);for(const v of [.28,.72])leaf(m,u*w/4,h*v,.12,.8,0,0,0,brass,false)}s.box(brass,0,h+.12,.08,w+.28,.14,.18)})
