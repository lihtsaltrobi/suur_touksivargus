// B2378: Kärdla by the sea (kardla-place.js: where): the Rannapaargu restaurant and the beach before it, the harbour with its moles of boulders, and what
// is left of the lightship on the shoal before it. Its floating piers and yachts are the game's own (ships-rules.js). Pure geometry of town-kit.js.
// On the water env.g is its surface.
import * as K from './town-kit.js'
const {white,GLASS,SNOW}=K
const wood=0x8a6a4c,grey=0x6d665d,stones=[0x8d857a,0x7a7167,0x9a8b7b,0x86706a,0xa39a8d]
// A wall of round field stones.
function rubble(s,f,y0,y1){K.flat(s,f,0,f.l,y0,y1,0x6f685e,.9);const n=Math.round(f.l*(y1-y0)/.2);for(let i=0;i<n;i++){const d=.12+s.r()*(f.l-.5),y=y0+.08+s.r()*(y1-y0-.4),w=.17+.18*s.r(),h=.13+.13*s.r(),c=stones[i%5],o=.06,P=(a,b,z)=>f.P(d+a,y+b,z);s.quad(P(0,h*.3,o),P(w*.5,0,o),P(w,h*.35,o),P(w*.9,h,o),c,.9+.2*s.r());s.tri(P(0,h*.3,o),P(w*.9,h,o),P(w*.25,h*1.1,o),c,.9+.2*s.r())}}
const glazed=(s,f,y0,y1,n,{post=wood,low=.5,c=0x8a6a4c,open}={})=>{if(open)s.panes?.push([f.P(f.l/2,(y0+low+y1)/2,.03),f.l,y1-y0-low,f.a,true]);K.flat(s,f,0,f.l,y0,y0+low,c);K.flat(s,f,0,f.l,y0+low,y1,GLASS,1.35,.01);for(let i=0;i<=n;i++){const d=f.l*i/n;K.plate(s,f,Math.max(0,d-.09),Math.min(f.l,d+.09),y0,y1,post,.1)}K.plate(s,f,0,f.l,y0+low-.05,y0+low+.05,post,.08)}
const band=(s,R,y0,y1,top)=>{for(const k of 'senw'){const f=R[k];for(let i=0,n=Math.round((y1-y0)/.2);i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n;K.flat(s,f,0,f.l,a,b-.02,grey,.94+.12*s.r(),.02)}}const [a,b,c,d]=['s','e','n','w'].map(k=>R[k].P(0,y1));s.quad(a,b,c,d,top);const [e,f,g,h]=['s','e','n','w'].map(k=>R[k].P(0,y0));s.quad(h,g,f,e,wood,.8)}
// Rannapaargu: a great roof of grey shingles down to the grass, glass under flat wooden bands to both sides, walls of boulders, white beams that lean to the eaves.
export function rannapaargu(s,e){
  const {base,snow}=e,top=snow?SNOW:0x55504a,y=3,rise=6.4,A=K.ring(-13,14.6,-9.9,9.9);K.flat(s,A.s,0,A.s.l,-base,.25,0x8f8a80);for(const k of 'senw')rubble(s,A[k],k==='s'||k==='n'?-base:-base,k==='s'||k==='n'?y:.9)
  K.roof(s,{cu:.4,l:28.6,d:19.8,y,rise,over:.9,out:1.5,kind:'shingle',tone:0x77716a,snow,edge:0x7d6248,under:0xa98058})
  for(const [k,u] of [['w',-13],['e',14.6]]){const f=A[k];K.boarded(s,f,0,f.l,.9,y,0xa8794c);K.gable(s,f,y,rise,{c:0xa8794c});
    // Glass under the ridge behind white bars.
    const m=f.l/2;for(let i=0;i<6;i++){const a=-2.7+i*.9,b=a+.82,h=x=>y+.5+(rise-1)*(1-Math.abs(x)/5.1);s.quad(f.P(m+a,y+.9,.07),f.P(m+b,y+.9,.07),f.P(m+b,h(b),.07),f.P(m+a,h(a),.07),GLASS,1.3)}K.plate(s,f,m-3.3,m+3.3,y+.55,y+.85,white,.3)}
  {const f=A.w;K.door(s,f,f.at(1.6),.25,1.7,2.15,{kind:'glass',tone:0x6b4a30});for(const v of [4.2,6.2,-1.6])K.pane(s,f,f.at(v),1.2,1.1,1.1,{rows:1});e.sign('RANNAPAARGU',-13.42,y+.72,0,5.8,.62,'#a8794c','#fbf6ea',-Math.PI/2)}
  for(const g of [-1,1])for(const u of g<0?[-12.2,-10.6,-9]:[-12.2]){s.pole(white,[u,-base*.4,g*12.9],[u,y-.1,g*10],.14,4);K.stop(s,u,g*11.6,.3,2.6,y-.3,0)}
  // Towards the sea: two bands of glass, the upper one set back into the roof.
  const L=K.ring(-8.3,14.2,-15.8,-9);for(const k of ['n','e','w'])glazed(s,L[k],0,2.95,k==='n'?13:3,{open:true});for(const k of ['n','e','w'])K.flat(s,L[k],0,L[k].l,-base,0,0x8f8a80);band(s,K.ring(-9,14.9,-16.6,-8.2),2.9,3.85,top)
  const U=K.ring(-2.5,14,-11.6,-3.6);for(const k of ['n','e','w'])glazed(s,U[k],3.8,5.75,k==='n'?9:3,{low:.25});band(s,K.ring(-3.2,14.8,-12.4,-3),5.7,6.35,top)
  // Towards the land: the dining room, its wall of glass over white panels.
  const D=K.ring(-3.5,14.6,9,15.9);for(const k of ['s','e','w']){K.flat(s,D[k],0,D[k].l,-base,0,0x8f8a80);glazed(s,D[k],0,2.95,k==='s'?8:3,{c:white,low:.8,open:true})}band(s,K.ring(-4.3,15.4,8,16.7),2.9,3.75,top);K.door(s,D.w,2,.1,1.5,2.2,{kind:'glass',tone:0x6b4a30})
  {const w=K.ring(0,9,4.5,8);K.flat(s,w.s,0,9,4.5,5.8,GLASS,1.3);for(let i=0;i<=6;i++)K.plate(s,w.s,Math.max(0,i*1.5-.07),Math.min(9,i*1.5+.07),4.5,5.8,wood,.06);K.boarded(s,w.e,0,3.5,4.5,5.8,wood);K.boarded(s,w.w,0,3.5,4.5,5.8,wood);band(s,K.ring(-.5,9.5,3.5,8.6),5.75,6.2,top)}
  for(const [u,v] of [[3,-1.6],[11.5,.9]]){s.box(white,u,8.9,v,1.1,2.6,1.1);s.box(0x77716a,u,10.25,v,1.25,.1,1.25)}
  // The terrace between them on its wall of boulders, with a railing of crosses, tables and steps.
  const T=K.ring(-13,-3.5,9.9,15.9);K.stop(s,-8.25,12.9,9.5,6,0,0);for(const k of ['s','w'])rubble(s,T[k],-base-.3,-.02);s.quad([-13,.0,15.9],[-3.5,.0,15.9],[-3.5,.0,9.9],[-13,.0,9.9],snow?SNOW:0x9a8266)
  const rail=(f,a,b)=>{const n=Math.max(1,Math.round((b-a)/1.5)),w=(b-a)/n;for(let i=0;i<=n;i++)s.box(grey,...f.P(a+i*w,.5,-.1),.1,1,.1,f.a);for(let i=0;i<n;i++){const p=a+i*w,q=p+w;s.pole(grey,f.P(p,.98,-.1),f.P(q,.98,-.1),.05,4);s.pole(grey,f.P(p,.08,-.1),f.P(q,.95,-.1),.035,4);s.pole(grey,f.P(p,.95,-.1),f.P(q,.08,-.1),.035,4)}}
  rail(T.s,0,T.s.l);rail(T.w,2.2,T.w.l);K.steps(s,T.w,1.1,0,2,6,{deep:.34,rise:.17})
  for(const [u,v] of [[-10.8,13.6],[-7.9,13.8],[-5.4,13.4],[-8.8,11.2]]){K.stop(s,u,v,2,.7,.74,0);s.lathe(0x4a4540,u,v,[[0,.25],[.04,.05],[.7,.04]],6);s.lathe(snow?SNOW:0xc9b28c,u,v,[[.7,.45],[.74,.45]],8);for(const g of [-1,1]){s.box(0x5a4a3a,u+g*.75,.44,v,.42,.05,.42);s.box(0x5a4a3a,u+g*.95,.7,v,.05,.5,.42);for(const q of [-.17,.17])s.box(0x5a4a3a,u+g*.75,.21,v+q,.38,.42,.04)}}
  for(const u of [-11.5,-5])K.tub(s,u,.75,15.55,{r:.24,snow,tone:0x6b5138});for(const u of [-1,4,9])e.lamp(u,2.75,13,.5,.06,.5);e.lamp(-13.3,2.7,1.6,.3,.16,.3)
}
// The village swing on the meadow: a floor for eight between two stout frames.
export function kiik(s,e){
  const red=0xa9372f,y=e.g(0,0);for(const u of [-1.9,1.9]){for(const g of [-1,1])s.pole(0xe4ddca,[u,e.g(u,g*1.9)-.4,g*1.9],[u,y+4.1,0],.11,6);s.pole(0xe4ddca,[u,y+1.2,-1.35],[u,y+1.2,1.35],.06,5)}
  s.pole(0xe4ddca,[-2.3,y+4.1,0],[2.3,y+4.1,0],.12,6,1,true);for(const u of [-1.35,1.35])for(const g of [-.85,.85])s.pole(0x54585c,[u,y+4.05,0],[u,y+.62,g],.03,4)
  s.box(red,0,y+.5,0,2.9,.1,2);for(const g of [-.98,.98]){s.box(red,0,y+1.35,g,2.9,.1,.1);for(const u of [-1.4,-.5,.5,1.4])s.box(red,u,y+.95,g,.08,.8,.08)}
}
const boulder=(s,u,v,y,r,c,snow)=>{s.lathe(c,u,v,[[y-.8*r,r*.95],[y+.35*r,r],[y+.8*r,r*.62]],5,.35);if(snow)s.lathe(SNOW,u,v,[[y+.8*r,r*.6],[y+.86*r,r*.4]],5)}
export const beachStones=[[-7,-2,1.1],[4,-5,.8],[9,3,.9],[-12,5,.7],[14,-2,.6],[1,4,.5]]
// The beach: benches, two cabins to change in, the board with the rules, the small stage of the summer evenings.
export function rand(s,e){
  const {snow}=e,at=(u,v)=>e.g(u,v);for(const [u,v,a] of [[-7,2,Math.PI],[4,8,Math.PI],[9,-6,Math.PI]])K.bench(s,u,at(u,v),v,a,{l:2.2})
  for(const [u,v] of [[-24,22],[-20,26]]){const y=at(u,v);for(const [x,z,w,d] of [[0,-.9,2,.06],[0,.9,1.2,.06],[-1,0,.06,1.8],[1,0,.06,1.8]])s.box(0xd9b32f,u+x,y+1.15,v+z,w,1.5,d);for(const x of [-1,1])for(const z of [-.9,.9])s.pole(0x6d6a64,[u+x,y-.2,v+z],[u+x,y+2,v+z],.045,5)}
  {const [u,v]=[-21,15],y=at(u,v);K.stop(s,u,v,1.9,.12,y+2.1,0);for(const g of [-.9,.9])s.pole(0xd8d8d2,[u+g,y-.2,v],[u+g,y+2.2,v],.05,5);s.box(0xe9e7df,u,y+1.5,v,1.9,1.2,.06);e.sign('KÄRDLA RAND',u,y+1.85,v+.05,1.7,.36,'#2f5f86','#ffffff');e.sign('Vesi on täpselt nii soe, kui julged.',u,y+1.3,v+.05,1.7,.28,'#e9e7df','#2b3a44')}
  {const [u,v]=[22,18],y=at(u,v);s.box(0x6a5a48,u,y+.2,v,6,.8,4);s.box(0x3f6f9a,u,y+2,v+2,6,2.9,.1);for(const g of [-3,3])s.box(0x3f6f9a,u+g,y+2,v+.9,.1,2.9,2.2);const C=snow?SNOW:0xd9d9d4;s.quad([u-3.3,y+3.3,v+2.4],[u+3.3,y+3.3,v+2.4],[u+3.3,y+3.9,v-2.2],[u-3.3,y+3.9,v-2.2],C);s.quad([u+3.3,y+3.24,v+2.4],[u-3.3,y+3.24,v+2.4],[u-3.3,y+3.84,v-2.2],[u+3.3,y+3.84,v-2.2],0xa98a62,.8);for(const g of [-2.9,2.9])s.pole(0xa98a62,[u+g,y+.5,v-1.9],[u+g,y+3.8,v-1.9],.07,5)}
}
// Titekivi: the great erratic boulder in the water off the beach, where the storks are said to leave the children.
export function titekivi(s,e){
  const y=e.g(0,0);s.lathe(0xa58a72,0,0,[[y-.9,2.3],[y+.5,2.45],[y+1.5,2.1],[y+2.35,1.35],[y+2.85,.5]],9,.22);if(e.snow)s.lathe(SNOW,0,0,[[y+2.35,1.3],[y+2.95,.45]],9,.2)
  for(const [u,v,r] of beachStones){boulder(s,u,v,e.g(u,v)-.1,r,stones[(r*10|0)%5],e.snow)}
}
// ---- The harbour.
// Kuur, the old net shed: red boards under a dark roof, its big door to the quay.
export function kuur(s,e){
  const {base,snow}=e,c=0x8f3328,W=K.house(s,{l:18.8,d:10,h:3,foot:.25,rise:3.7,paint:c,lay:'up',corners:white,kind:'sheet',tone:0x3d4044,over:.5,out:.5,
    open:[['s',-5.6,.25,2.6,2.5,'door',{kind:'slant',tone:0x6e2a22}],...row('s',[-1.6,1.4,7.4]),['s',4.5,.25,1,2.1,'door',{kind:'glass',tone:0xe9e6dc}],...row('n',[-6.5,-2,2.5,7]),...row('w',[-2.4,2.4]),...row('e',[-2.4,2.4]),['e',0,4,1.2,1.1],['w',0,4,1.2,1.1]],stacks:[[3.6,-1.4,.1]]},base,snow)
  K.plate(s,W.s,W.s.at(-7.2),W.s.at(-4),2.85,2.95,white,.14);e.sign('KUUR',0,2.98,5.1,2.4,.5,'#e9e6dc','#8f3328');e.lamp(4.5,2.65,5.15,.2,.2,.2)
  for(const u of [-.1,2.6])for(const v of [7.2]){const y=e.g(u,v);K.stop(s,u,v,1.5,1.5,y+.74,0);s.box(wood,u,y+.74,v,1.5,.06,.8);for(const g of [-.62,.62]){s.box(wood,u,y+.44,v+g,1.5,.05,.28);for(const q of [-.6,.6])s.pole(wood,[u+q,y-.05,v+g],[u+q,y+.72,v+g*.35],.045,4)}}
}
const row=(k,us)=>us.map(u=>[k,u,1.15,1.1,1.1,'pane',{rows:2}])
// The quay by the basin: seven flagpoles, benches that look to the water, lamps, and the beds of stone.
export const poles=Array.from({length:7},(_,i)=>[-21+i*2.5,29+i*1.5]),lamps=[[2,13],[1,-10],[-5,-32],[-9,-54],[11,31]]
export function kaldapark(s,e){
  const flag=[[0x0072ce,0x1b1b1b,0xf2f2ee],[0xf2c12e,0x2f6b4f,0xf2f2ee],[0x2f5f9a,0xf2f2ee,0x2f5f9a]]
  for(const [i,[u,v]] of poles.entries()){const y=e.g(u,v);K.stop(s,u,v,.2,.2,y+8,0);s.lathe(0x9a958a,u,v,[[y-.2,.28],[y+.12,.26],[y+.13,.02]],8);s.pole(white,[u,y,v],[u,y+8,v],.055,6);const c=flag[i%3],l=1.7,w=j=>v+.16*Math.sin(j*1.7+i);for(let j=0;j<3;j++)for(let k=0;k<4;k++){const a=u+.05+l*k/4,b=u+.05+l*(k+1)/4,y1=y+7.85-j*.36-.05*k,q=[[a,y1-.36,w(k)],[b,y1-.41,w(k+1)],[b,y1-.05,w(k+1)],[a,y1,w(k)]];s.quad(...q,c[j]);s.quad(...q.slice().reverse(),c[j],.9)}}
  for(const [u,v,a] of [[3,-5,1.25],[-4,-27,1.25],[-8,-43,1.25],[-14,-68,1.25]])K.bench(s,u,e.g(u,v),v,a,{l:2})
  for(const [u,v] of lamps){const y=e.g(u,v);K.stop(s,u,v,.16,.16,y+4,0);s.pole(0x4a5054,[u,y-.3,v],[u,y+4.2,v],.06,6);s.pole(0x4a5054,[u,y+4.2,v],[u+.9,y+4.4,v],.045,5);s.box(0x4a5054,u+1,y+4.38,v,.5,.08,.2);e.lamp(u+1,y+4.32,v,.42,.05,.16)}
}
// A quay of concrete along the water, [u0,u1] of its own line, with bollards and ladders.
export const kai=(l,w)=>(s,e)=>{const n=Math.round(l/8);for(let i=0;i<n;i++){const a=-l/2+l*i/n,b=a+l/n,y=Math.max(e.g((a+b)/2,0),e.g(a,-w),e.g(b,-w))+.1;K.stop(s,(a+b)/2,0,l/n,w,y,0);if(i%2)K.stop(s,(a+b)/2,w/2-.35,.38,.38,y+.44,0);s.box(0x9b9a95,(a+b)/2,y-1,0,l/n-.03,2,w,0,0,.95+.08*s.r());s.box(0x6a5a48,(a+b)/2,y-.25,w/2+.05,l/n-.03,.22,.12);if(i%2)s.lathe(0x3a3f42,(a+b)/2,w/2-.35,[[y,.13],[y+.3,.11],[y+.36,.19],[y+.44,.17]],7)}}
export const lounakai=kai(57.6,3),pohjakai=kai(77,2.4)
// Orange hut of the fuel pump, and the green crane beside it.
export function kytus(s,e){const {base,snow}=e;K.house(s,{l:4,d:2.5,h:2.4,foot:.2,rise:.5,ends:[[0,0],[0,0]],paint:0xd9742b,lay:'up',kind:'tin',tone:0x54585c,open:[['s',0,1,1.6,1.05,'pane',{rows:1}],['w',0,.2,.85,1.95,'door',{tone:0xe9e6dc}]]},base,snow);e.sign('PAADIKÜTUS',0,2.45,1.34,2.3,.3,'#f2f1ec','#c2561c');for(const u of [3,3.9]){const y=e.g(u,.6);K.stop(s,u,.6,.55,.4,y+1.5,0);s.box(0xc9372f,u,y+.75,.6,.55,1.5,.4);s.box(0x22282c,u,y+1.15,.81,.4,.3,.02);s.box(0xe9e6dc,u,y+.55,.81,.4,.3,.02)}}
export function kraana(s,e){const c=0x3f7a4f;s.box(0x9b9a95,0,-e.base/2+.2,0,2,e.base+.4,2);s.lathe(c,0,0,[[.4,.45],[5.6,.32],[5.7,.5],[6.1,.5]],8);s.pole(c,[0,5.9,0],[0,8.6,-4.6],.16,4,1,true);s.pole(c,[0,5.9,0],[0,6.3,1.8],.14,4,1,true);s.pole(0x3a3f42,[0,8.5,-4.5],[0,3.2,-4.5],.02,3);s.box(0xd9a52e,0,3,-4.5,.22,.4,.22);s.pole(0x3a3f42,[0,6.3,1.8],[0,8.5,-4.5],.02,3)}
// The harbour's two lights on the heads of the moles: a post of steel bands, a ladder, a lamp.
const tuli=(c,on)=>(s,e)=>{s.box(0x9b9a95,0,-e.base/2+.25,0,1.8,e.base+.5,1.8);for(let i=0;i<4;i++)s.lathe(i%2?0xf0eee6:c,0,0,[[.5+i*.95,.42-.02*i],[1.45+i*.95,.4-.02*i]],8);s.lathe(0x54585c,0,0,[[4.3,.62],[4.4,.62],[4.41,.02]],8);s.lathe(c,0,0,[[4.4,.2],[4.85,.2],[5,.05]],7);e.lamp(0,4.95,0,.18,.2,.18,on)}
export const roheline_tuli=tuli(0x2f8f4f,0x63ffa0),punane_tuli=tuli(0xc0322b,0xff5a48)
// A stretch of a mole's boulders along u: the line's two sides, or its sea side only (wide: how far apart).
export const mole=(l,wide)=>(s,e)=>{const n=Math.round(l/1.55);for(const g of wide?[-1,1]:[-1,.25])for(let i=0;i<n;i++)for(const k of [0,1]){const u=-l/2+l*(i+.5+.5*k)/n+.4*(s.r()-.5),v=g*(wide/2+(wide?1.5:1.6)*k)+.5*(s.r()-.5),y=e.g(u,v)-.05-(k?.15:0);boulder(s,u,v,y,.62+.42*s.r(),stones[(i*3+k*2+(g>0?1:0))%5],e.snow)}}
// The lightship that came here to die: a rusted hull broken on the shoal, ribs at its ends, a stump of its tower.
export function tulelaev(s,e){
  const rust=[0x7a4632,0x8a5138,0x653a2c,0x94593c],b=e.g(0,0)-.9,n=16,L=42,at=i=>{const t=i/n,w=4.3*Math.sin(Math.PI*Math.min(1,.06+t*.98))**.55;return {u:-L/2+L*t,w,h:3+1.5*(2*t-1)**2*1.3-.7*Math.sin(t*9)}},lean=.16
  const P=(u,y,v)=>[u,b-.6+y*Math.cos(lean)+v*Math.sin(lean),v*Math.cos(lean)-y*Math.sin(lean)]
  for(let i=0;i<n;i++){const p=at(i),q=at(i+1);for(const g of [-1,1]){if(g>0&&(i===6||i===7)||g<0&&i===11)continue;for(const [y0,y1,f0,f1] of [[0,1.6,.72,.95],[1.6,1,.95,1]]){const top=y0?[p.h,q.h]:[y1,y1],a=[P(p.u,y0,g*p.w*f0),P(q.u,y0,g*q.w*f0),P(q.u,top[1],g*q.w*f1),P(p.u,top[0],g*p.w*f1)];const c=rust[(i*5+(y0?2:0)+(g>0?1:0))%4],k=.85+.3*s.r();s.quad(...(g>0?a:a.slice().reverse()),c,k);s.quad(...(g>0?a.slice().reverse():a),c,k*.6)}}
    if(i>1&&i<n-1&&i!==7&&i!==8)s.quad(P(p.u,2.5,p.w*.97),P(q.u,2.5,q.w*.97),P(q.u,2.5,-q.w*.97),P(p.u,2.5,-p.w*.97),i%3?0x6d5a4a:0x5a4a40,.85+.2*s.r())
    for(const g of [-1,1])s.pole(rust[i%4],P(p.u,0,g*p.w*.7),P(p.u,p.h+.35,g*p.w),.09,4)}
  s.box(rust[1],...P(-7,3.5,0),5,2,3.6,0,lean,.95);s.lathe(rust[3],4,-.5,[[b+1.6,.9],[b+5.4,.7],[b+5.5,.95],[b+5.7,.95]],8,.06);for(let i=0;i<4;i++){const a=i*Math.PI/2+.5;s.pole(0x54403a,[4+Math.cos(a)*.8,b+5.7,-.5+Math.sin(a)*.8],[4+Math.cos(a)*.5,b+7.3-.5*(i%2),-.5+Math.sin(a)*.5],.05,4)}
  for(const [u,v,r] of [[-24,4,.9],[22.5,-4,1],[9,6.6,.8],[-11,-6.4,.7]])boulder(s,u,v,e.g(u,v)-.15,r,stones[(r*10|0)%5],e.snow)
}
