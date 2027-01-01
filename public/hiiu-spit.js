// B2378: Sääretirp, the spit of Kassari: junipers thick by the road and thinner towards its end, granite boulders along the water, yellow lyme grass on the lee side, loose
// shingle, and the cairn before the last point. Where each thing stands goes by the trail (hike-saaretirp.js) and the place alone. Pure: hiiu-art.js lays it into the tiles.
import {trailOf} from './hike-rules.js'
import {colours} from './old-farm-kit.js'

export const trail=trailOf('saaretirp'),length=trail.length
const noise=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}
const fade=(a,b,d)=>Math.max(0,Math.min(1,(b-d)/(b-a)))
// A point o metres to the right of the trail at d along it.
export const beside=(d,o)=>{const q=trail.place(d);return [q.x-q.dz*o,q.z+q.dx*o]}
// From here on there is no soil: the ground is painted as shingle, first a band, then all of it.
export const bare=[{kind:'shingle',half:7,soft:7,line:cut(1180,1760)},{kind:'shingle',half:26,soft:9,line:cut(1700,2160)},{kind:'shingle',half:75,soft:12,line:cut(2120,length)}]
function cut(a,b){const o=[];for(let d=a;d<b;d+=40)o.push(beside(d,0));o.push(beside(b,0));return o}
// [x, z, height, wide]
export const junipers=(()=>{
  const o=[];for(let i=0;i<4200;i++){
    const d=40+2240*noise(i,1),side=i%2?1:-1,off=side*(2.4+50*noise(i,2)**1.35),clump=.5+.5*Math.sin(d/23+side*1.7)*Math.cos(off/11+d/61)
    if(noise(i,3)>(.28+.5*clump)*fade(1450,2250,d)*(d>1500&&Math.abs(off)>26?.3:1))continue
    const [x,z]=beside(d,off);if(trail.near(x,z).d<2.1)continue
    const h=(.7+2.5*noise(i,4)**1.5)*(1-.45*(d>1700));o.push([+x.toFixed(2),+z.toFixed(2),+h.toFixed(2),+(h*(.3+.3*noise(i,5))).toFixed(2)])
  }
  return o
})()
// Boulders: [x, z, across].
export const rocks=(()=>{
  const o=[];for(let i=0;i<420;i++){const d=250+(length-262)*noise(i,31),off=(i%2?1:-1)*(3.2+46*noise(i,32)),[x,z]=beside(d,off);if(trail.near(x,z).d<2.6)continue;o.push([+x.toFixed(2),+z.toFixed(2),+(.35+1.5*noise(i,33)**2.2).toFixed(2)])}
  // Thicker on the bare end, where the waves have washed everything smaller away from among them.
  for(let i=0;i<620;i++){const d=1680+(length-1690)*noise(i,34),off=(i%2?1:-1)*(3+27*noise(i,35)),[x,z]=beside(d,off);if(trail.near(x,z).d<2.4)continue;o.push([+x.toFixed(2),+z.toFixed(2),+(.3+1.25*noise(i,36)**2.6).toFixed(2)])}
  return o
})()
// No tree grows on the bare end: [x, z, r].
export const treeless=(()=>{const o=[];for(let d=1640;d<length+20;d+=18)for(const e of [-26,0,26]){const [x,z]=beside(Math.min(d,length),e);o.push([x,z,17])}return o})()
// B2394: an old pasture of Kassari: open grass with junipers round its edge and a few in the middle, [x, z, r] kept clear of trees. Nothing tall where the mission's sheep go.
export const pasture=[[-109846,72886,72],[-109802,72815,30],[-109778,72780,20]]
// The rounds of those who keep watch there in the mission (missions/lambad.js): nothing grows on them.
export const rounds=[[[-109846,72866],[-109886,72872],[-109898,72896]],[[-109868,72926],[-109892,72948],[-109904,72918],[-109880,72904]],[[-109822,72912],[-109846,72950],[-109822,72946]]]
export const pastured=(()=>{
  const walk=[[-109768,72768],[-109802,72812],[-109830,72848],[-109864,72880],[-109850,72906],[-109843,72926],[-109864,72922],[-109879,72929],[-109864,72902],[-109864,72880]],o=[]
  const gap=(x,z,[a,b],[u,v])=>{const l=Math.hypot(u-a,v-b)||1,k=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/l/l));return Math.hypot(x-a-(u-a)*k,z-b-(v-b)*k)}
  const clear=(x,z)=>walk.some((q,i)=>gap(x,z,walk[Math.max(0,i-1)],q)<8.5)||rounds.some(l=>l.some((q,i)=>gap(x,z,q,l[(i+1)%l.length])<2.6))
  for(let i=0;i<420;i++){const a=i*2.39996,r=71*Math.sqrt(noise(i,61)),x=-109846+Math.cos(a)*r,z=72886+Math.sin(a)*r;if(noise(i,62)>.12+.75*(r/71)**2.2||clear(x,z))continue;const h=.8+2.3*noise(i,63)**1.4;o.push([+x.toFixed(2),+z.toFixed(2),+h.toFixed(2),+(h*(.32+.3*noise(i,64))).toFixed(2)])}
  return o
})()
// Loose stones by the path where it is bare.
export const pebbles=(()=>{const o=[];for(let i=0;i<2600;i++){const d=1500+(length-1500)*Math.sqrt(noise(i,41)),off=(i%2?1:-1)*(.3+11*noise(i,42)**1.4),[x,z]=beside(d,off);o.push([+x.toFixed(2),+z.toFixed(2),+(.09+.24*noise(i,43)**2).toFixed(3)])}return o})()
// Tufts of lyme grass: [x, z, height].
export const grass=(()=>{const o=[];for(let i=0;i<2400;i++){const d=900+(length-960)*noise(i,51),off=2+24*noise(i,52)**1.2;if(noise(i,53)>.35+.65*Math.max(0,Math.sin(d/31)*Math.cos(off/7+d/90)))continue;const [x,z]=beside(d,-off);if(trail.near(x,z).d<1.4)continue;o.push([+x.toFixed(2),+z.toFixed(2),+(.5+.5*noise(i,54)).toFixed(2)])}return o})()
export const cairn=(()=>{const [x,z]=beside(length-46,-3.4);return {x,z,r:1.15,h:1.75}})()

const GREEN=[0x4c5f3e,0x5b6d48,0x425639,0x66754f],GRANITE=[0x8d8b86,0x7c7d80,0x9a968e,0x937a70],STRAW=[0xb8a566,0xc4b57a,0xa3935a]
// A juniper: several pointed tufts of its dark grey-green leaning out of one foot.
export function juniper(s,x,y,z,h,w,snow=false){
  s.frame(x,y,z,0);const r=s.r,m=h>1.3?5:3
  for(let i=0;i<m;i++){
    const a=i*2.4+r(),q=i?w*(.35+.4*r()):0,H=h*(i?.5+.35*r():1),R=w*(i?.5+.2*r():.62),u=Math.cos(a)*q,v=Math.sin(a)*q,lean=(r()-.5)*.25*H,c=GREEN[Math.floor(r()*4)],n=5
    const ring=(k,yy,g)=>Array.from({length:n},(_,j)=>{const b=j*2*Math.PI/n+a,o=R*k*(.8+.4*r());return [u+lean*g+Math.cos(b)*o,yy,v+Math.sin(b)*o]}),A=ring(.75,-.05,0),B=ring(1,H*.34,.3),top=[u+lean,H,v]
    for(let j=0;j<n;j++){const e=(j+1)%n,k=.8+.35*r();s.quad(A[j],B[j],B[e],A[e],c,k*.72);s.tri(B[j],top,B[e],snow&&j%2?colours.snow:c,k)}
  }
}
// A boulder worn round, half sunk.
export function rock(s,x,y,z,w,snow=false){
  s.frame(x,y,z,w*7);const r=s.r,c=GRANITE[Math.floor(r()*4)],n=w>.9?8:6,h=w*(.42+.2*r()),l=.75+.4*r()
  const rings=[[-.12,.95],[h*.45,1],[h*.85,.66]].map(([yy,k])=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,o=w/2*k*(.86+.28*r());return [Math.cos(a)*o*l,yy,Math.sin(a)*o]})),top=[0,h,0]
  for(let j=1;j<3;j++)for(let i=0;i<n;i++){const e=(i+1)%n;s.quad(rings[j-1][i],rings[j][i],rings[j][e],rings[j-1][e],snow&&j>1?colours.snow:c,.78+.3*r())}
  for(let i=0;i<n;i++)s.tri(rings[2][i],top,rings[2][(i+1)%n],snow?colours.snow:c,1+.15*r())
}
export function pebble(s,x,y,z,w){s.frame(x,y,z,w*90);const r=s.r,c=[0xe9e5da,0xb3aea2,0x86817a,0x9d8a7f][Math.floor(r()*4)],n=5,A=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,o=w*(.75+.5*r());return [Math.cos(a)*o,0,Math.sin(a)*o*.8]}),top=[w*.1,w*.55,0];for(let i=0;i<n;i++)s.tri(A[i],top,A[(i+1)%n],c,.8+.35*r())}
export function tuft(s,x,y,z,h){s.frame(x,y,z,h*9);const r=s.r;for(let i=0;i<7;i++){const a=i*2.4+r(),u=Math.cos(a),v=Math.sin(a),o=.04+.1*r(),l=.1+.22*r(),H=h*(.65+.4*r()),w=.018,A=[u*o-v*w,0,v*o+u*w],B=[u*o+v*w,0,v*o-u*w],t=[u*(o+l)+.1,H,v*(o+l)],c=STRAW[i%3],k=.8+.35*r();s.tri(A,B,t,c,k);s.tri(B,A,t,c,k*.85)}}
// The cairn: field stones laid into a cone, a pole with a vane in it.
export function pile(s,x,y,z,{r:R,h},snow=false){
  s.frame(x,y,z,.3);const r=s.r,rows=7
  s.lathe(0x77746c,0,0,[[-.2,R*.92],[h*.5,R*.5],[h*.97,R*.1]],8)
  for(let j=0;j<rows;j++){const yy=h*(j+.35)/rows,o=R*(1-.88*j/rows),n=Math.max(3,Math.round(o*2*Math.PI/.36));for(let i=0;i<n;i++){const a=(i+.5*(j%2))*2*Math.PI/n+.2*r(),q=.2+.13*r();s.box(snow&&r()<.4?colours.snow:GRANITE[Math.floor(r()*4)],Math.cos(a)*o*.93,yy+.04*r(),Math.sin(a)*o*.93,q*1.35,q*.95,q,-a+.5*Math.PI,.2*(r()-.5),.8+.35*r(),.35)}}
  s.pole(0x8d8a80,[0,h*.8,0],[.04,3.6,0],.045,6);s.quad([.06,3.12,0],[.85,3.2,0],[.85,3.42,0],[.06,3.52,0],0xa4402f);s.quad([.06,3.52,0],[.85,3.42,0],[.85,3.2,0],[.06,3.12,0],0xa4402f,.85)
}
