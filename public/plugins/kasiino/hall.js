// B2084: the great hall of the casino Kuldne Tamm: walls, galleries, stairs, the stage, the ceiling, the oak in the middle, and all that stands on
// its floor. A generator: a few milliseconds a step (room.js). First what is large (k.big(): the mirror under the floor shows only that far), then
// the small things.
import {rgb,mix,dice} from './mold.js'
import {at} from './sheet.js'
import * as F from './pieces.js'
import {tamm,P,brass,walnut,dark,green,moss,warm,stone,board,leaf,gilded,plainLeaf,acorn,shade,panel,sconce,tiles,plate,shutDoors} from './tamm.js'
import {L,stairs,put as spot,rouletteSeats,jackSeats,machines,stools,chairs} from './plan.js'
import {late} from '../../build-steps.js'

const R=Math.PI/2,TAU=Math.PI*2,{put}=F
const {X,Z,H,edge,deck,under,back,stage,columns,door}=L
// A wall in the plane of x (upright, its face to +x when d is -1), from z0 to z1 with holes [z, half, y0, y1].
function sideWall(m,x,d,z0,z1,y1,holes,c){
  const q=(a,b,y,Y)=>{if(b-a>.01&&Y-y>.01)m.quad(...d<0?[[x,y,b],[x,y,a],[x,Y,a],[x,Y,b]]:[[x,y,a],[x,y,b],[x,Y,b],[x,Y,a]],c,{step:1.6})}
  if(!holes.length)return q(z0,z1,0,y1)
  const [z,h]=holes[0];q(z0,z-h,0,y1);q(z+h,z1,0,y1);let y=0;for(const [,,a,b] of holes){q(z-h,z+h,y,a);y=b}q(z-h,z+h,y,y1)
}
function backWall(m,z,x0,x1,y0,y1,c,hole=null,front=1){ // its face to +z (front 1) or to -z
  const q=(a,b,y,Y)=>{if(b-a>.01&&Y-y>.01)m.quad(...front>0?[[a,y,z],[b,y,z],[b,Y,z],[a,Y,z]]:[[b,y,z],[a,y,z],[a,Y,z],[b,Y,z]],c,{step:1.6})}
  if(!hole)return q(x0,x1,y0,y1)
  const [x,h,top,sill=y0]=hole;q(x0,x-h,y0,y1);q(x+h,x1,y0,y1);q(x-h,x+h,top,y1);q(x-h,x+h,y0,sill)
}
// The inner side of the hall's wall as one sees it from the lift, with the two openings.
const backInner=(m,x,a,b,t,c)=>{const z=L.lift.z;for(const [z0,z1,y0,y1] of [[a,z-.75,0,t],[z+.75,b,0,t],[z-.75,z+.75,2.3,deck],[z-.75,z+.75,deck+2.3,t]])m.quad([x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1],c)}
export {backWall,sideWall}
// The balustrade's posts: a brass stem with a leaf.
const stem=a=>(q,x,y,z,h)=>{q.s.lathe(brass,x,y+.09,z,[[.012,0],[.03,.14],[.012,.3],[.012,h-.12]],4);leaf(q.s,x,y+.58,z,.36,a,0,0,brass)}

export function* hall(k){
  const {m,s,g}=k,lift=L.lift
  // ---- Walls: walnut below the gallery, green silk above, an arch with a lit mirror in every bay.
  for(const d of [-1,1]){
    const a=-d*R;sideWall(m,d*X,d,-Z,Z,H,d<0?[[lift.z,.75,0,2.3],[lift.z,.75,deck,deck+2.3]]:[],dark)
    const bays=[-9.2,...columns.map((z,i)=>i?(z+columns[i-1])/2:null).filter(z=>z!==null),13.2]
    for(const [i,z] of bays.entries()){
      const w=i===0?4.2:i===bays.length-1?3.2:4.3,liftBay=d<0&&i===bays.length-1
      if(!liftBay)panel(k,d*X,2.95,z,a,w,2.3),panel(k,d*X,.85,z,a,w,1.6)
      else{panel(k,-X,3.72,lift.z,a,2.6,.8);panel(k,-X,1.9,14.3,a,1.1,3.5)}
      const silk=(u0,u1,y0=deck)=>m.at(d*(X-.02),0,z,a,()=>{m.quad([u0,y0,.03],[u1,y0,.03],[u1,H,.03],[u0,H,.03],moss,{step:1.6});for(let u=u0+.2;u<u1;u+=.6)m.quad([u-.03,y0,.05],[u+.03,y0,.05],[u+.03,H,.05],[u-.03,H,.05],0x174d37,{step:2.4})})
      if(liftBay){const o=z-lift.z;silk(-1.6,o-1);silk(o+1,1.6);silk(o-1,o+1,deck+2.9)}else{silk(-w/2,w/2)
        put(k,d*(X-.06),deck,z,a,()=>{const r=1.05,y=2.35,n=12,line=[[-r,.35],[r,.35],...Array.from({length:n+1},(_,j)=>{const t=Math.PI*j/n;return [Math.cos(t)*r,y+Math.sin(t)*r]})],kk=e=>rgb(mix(0xf0b868,0x5a3416,Math.min(1,Math.abs(e[1]-1.9)/1.9)),.5)
          g.fan([0,1.7,.04],line.map(p=>[...p,.04]),0,{ks:[rgb(0xffd090,.6),...line.map(kk)]});s.tube(brass,[...line,line[0]].map(([u,v])=>[u,v,.08]),.05,5);for(const u of [-.35,.35])s.box(brass,u,1.75,.06,.03,2.8,.03,{skip:'ktb',step:3});s.box(brass,0,y,.06,2*r,.03,.03,{skip:'klr',step:3})})}
      if(late())yield
    }
    if(d>0)s.box(brass,d*(X-.05),1.72,0,.06,.06,2*Z,{step:4});else for(const [a,b] of [[-Z,lift.z-.95],[lift.z+.95,Z]])s.box(brass,d*(X-.05),1.72,(a+b)/2,.06,.06,b-a,{step:4})
    s.box(brass,d*(X-.05),4.14,0,.1,.08,2*Z,{step:4})
    // ---- The gallery: coffers beneath, a moulded edge with a line of light, open over the stairs.
    const x0=d*(edge-.35),mid=d*(edge+X-.35)/2,wide=X-edge+.35,z1=stairs.z1+.1,cut=stairs.x1,part=X-cut,pm=d*(cut+X)/2
    m.box(board,mid,(deck+under)/2,(Z+z1)/2,wide,deck-under,Z-z1,{skip:'tb'});m.box(board,pm,(deck+under)/2,(z1+back)/2,part,deck-under,z1-back,{skip:'tbf'})
    for(const [a0,b0,u,w] of [[z1,Z,mid,wide],[back,z1,pm,part]]){m.quad([u-w/2,under,a0],[u+w/2,under,a0],[u+w/2,under,b0],[u-w/2,under,b0],0x6d3a1e);tiles(k,'carpet',u-w/2,a0,u+w/2,b0,deck,2.1)}
    for(let z=back+.6;z<Z;z+=1.15){const o=z<z1;m.box(walnut,o?pm:mid,under-.06,z,o?part:wide,.14,.13,{skip:'tlr',step:2.4})}for(const u of [.35,1.7,3.05,4.4]){const o=edge+u-.1<cut;m.box(walnut,d*(edge+u-.1),under-.06,o?(Z+z1)/2:(Z+back)/2,.13,.14,Z-(o?z1:back),{skip:'tfk',step:2.4})}
    if(late())yield
    for(let z=back+1.17;z<Z;z+=2.3)g.box(rgb(warm,.95),d*(edge+2.6),under-.03,z,.5,.03,.5,{skip:'t'})
    for(const [y,h,o] of [[deck+.02,.1,.1],[under+.06,.08,.06]])s.box(brass,x0-d*o/2,y,(Z+z1)/2,o,h,Z-z1,{step:4});g.box(rgb(warm,.95),x0-d*.03,under,(Z+z1)/2,.05,.035,Z-z1,{step:9})
    // ---- Columns two storeys high of green marble.
    for(const z of columns){const x=d*edge,f=.42;m.box(stone,x,.2,z,1.1,.4,1.1,{skip:'b'});s.lathe(brass,x,.4,z,[[.53,0],[.55,.05],[.5,.1],[.46,.16]],20)
      s.lathe(0x2f7d5c,x,.5,z,[[f,0],[f*.97,3],[f*.93,6.2],[f*.88,H-1.6]],24,{ks:(i,t)=>mix(0x2f7d5c,0x7fc09a,.5+.5*Math.sin(t*17+i*2.1))})
      s.lathe(brass,x,deck-.7,z,[[.45,0],[.5,.04],[.5,.1],[.45,.14]],20);s.lathe(brass,x,deck+.02,z,[[.5,0],[.5,.06],[.43,.12]],20);s.lathe(brass,x,H-1.15,z,[[.4,0],[.46,.05],[.42,.1],[.46,.5],[.72,.82],[.76,.9]],20)
      for(let i=0;i<8;i++){const t=i/8*TAU;leaf(m,x+Math.sin(t)*.56,H-.68,z+Math.cos(t)*.56,.68,t,.42,0,i%2?brass:0xe8b85a,false)}
      m.box(stone,x,H-.15,z,1.6,.3,1.6,{skip:'t'});if(late())yield}
  }
  // ---- The back: walls beside the stage, the gallery behind them, two stairs that rise outwards.
  const S=stage,h=S.half
  for(const d of [-1,1]){const x=d*(h+X)/2,w=X-h,lo=Math.min(d*h,d*X),hi=Math.max(d*h,d*X),way=L.poker.door
    backWall(m,back,lo,hi,0,under,dark,d<0?[way.x,way.half,way.top]:null);m.box(board,x,(deck+under)/2,back-.05,w,deck-under,.4,{skip:'t'})
    tiles(k,'carpet',lo,-Z,hi,back,deck,2.1);backWall(m,-Z,lo,hi,deck,H,moss)
    for(const [u,o] of [[h+1.9,2.2],[h+4.3,2.2],[h+6.45,1.7]])panel(k,d*u,deck+2,-Z,0,o,3.4)
    panel(k,d*8.6,2.1,back,0,4.4,3.7);panel(k,d*14,3.55,back,0,3.6,1.1);if(late())yield
    s.box(brass,d*(h+stairs.x1)/2,deck+.03,back+.14,stairs.x1-h,.1,.1,{step:4})
    const {x0,steps,run}=L.stairs,{z0,z1,up}=stairs,zm=(z0+z1)/2,dz=z1-z0
    for(let i=0;i<steps;i++){const u=d*(x0+run*(i+.5)),y=up*(i+1);m.box(0xe9dcc0,u,y-.03,zm,run+.03,.06,dz+.1,{skip:'kb'});m.quad([u-run/2-.018,y+.012,z1-.25],[u+run/2+.018,y+.012,z1-.25],[u+run/2+.018,y+.012,z0+.25],[u-run/2-.018,y+.012,z0+.25],0x7a1f26);const e=u-d*run/2;m.quad(...d>0?[[e,y-up,z0],[e,y-up,z1],[e,y,z1],[e,y,z0]]:[[e,y-up,z1],[e,y-up,z0],[e,y,z0],[e,y,z1]],stone);g.box(rgb(warm,.8),e-d*.012,y-.075,zm,.012,.014,dz-.3,{skip:'tkf',step:9})}
    const e=d*(x0+run*steps),v=z1+.02,q=[[d*x0,0,v],[e,0,v],[e,deck-.1,v],[d*x0,.02,v]];d>0?m.quad(...q,walnut):m.quad(q[1],q[0],q[3],q[2],walnut);s.tube(brass,[[d*x0,up,v+.02],[e,deck,v+.02]],.04,5)
    m.quad(...d>0?[[e,0,v],[e,0,z0],[e,under,z0],[e,under,v]]:[[e,0,z0],[e,0,v],[e,under,v],[e,under,z0]],walnut)
    for(let i=0;i<5;i++){const f=(i+.75)/5.2,u=d*(x0+run*steps*f),t=deck*f-.35;if(t>.7)leaf(m,u,t/2+.05,v+.04,Math.min(1.5,t*.75),0,0,0,brass,false)}
    s.tube(brass,[[d*(x0-.25),.95,v-.12],[d*x0,1.05,v-.12],[e,deck+1,v-.12]],.05,6);s.lathe(brass,d*(x0-.25),0,v-.12,[[.13,0],[.13,.08],[.06,.14],[.05,.85],[.11,.93],[.13,1.03],[.09,1.13],[0,1.17]],10);acorn(k,d*(x0-.25),1.34,v-.12,1.8)
    if(late())yield
  }
  // ---- The stage: floor, walls, curtains, its arch with the name.
  m.box(0x3a1c10,0,S.y/2,(back-Z)/2+.45,h*2,S.y,Z+back+.9,{skip:'bkt'});m.quad([-h,S.y+.01,back+.9],[h,S.y+.01,back+.9],[h,S.y+.01,-Z],[-h,S.y+.01,-Z],0x9a5a2c);s.box(brass,0,S.y,back+.92,h*2,.07,.06,{step:4})
  for(let i=0;i<13;i++){const x=-h+.35+i*(h*2-.7)/12;g.ball(rgb(0xffdf9a,1),x,S.y+.06,back+.8,.06,6)}
  for(const d of [-1,1])m.quad(...d<0?[[-h,0,back],[-h,0,-Z],[-h,H,-Z],[-h,H,back]]:[[h,0,-Z],[h,0,back],[h,H,back],[h,H,-Z]],0x4a1016)
  m.quad([-h,S.top+.6,-Z],[h,S.top+.6,-Z],[h,S.top+.6,back],[-h,S.top+.6,back],0x2a0c0c);backWall(m,-Z,-h,h,0,H,0x3a0c10)
  const cloth=(...a)=>F.curtain(k,...a,.14,6.5);cloth(-h,h,S.y,S.top+.55,-Z+.6,0x9a1f2a);cloth(-h+.02,-h+1.5,S.y,S.top,back-.8,0xa8222c);cloth(h-1.5,h-.02,S.y,S.top,back-.8,0xa8222c);yield
  for(let i=0;i<6;i++){const x=-h+.8+i*(h*2-1.6)/5,r=.82;m.lathe(0xa8222c,x,S.top+.1,back-.55,[[.05,-1.05],[.5,-.85],[.8,-.4],[r,0]],14,{from:-R,to:R,sz:.35,ks:(_,t)=>mix(0xa8222c,0x4a0c12,.5+.5*Math.cos(t*44))});s.tube(brass,Array.from({length:9},(_,j)=>{const t=-1+j/4;return [x+t*r,S.top-.95+.85*t*t,back-.24]}),.03,4)}
  m.box(walnut,0,(S.top+H)/2,back-.15,h*2,H-S.top,.5,{skip:'kt'});for(const d of [-1,1]){m.box(walnut,d*(h+.28),H/2,back,.6,H,.7,{skip:'tb'});s.box(brass,d*(h+.02),S.top/2,back+.38,.07,S.top,.06,{step:4});s.box(brass,d*(h+.54),H/2,back+.38,.05,H,.05,{step:4});for(let i=0;i<5;i++)leaf(m,d*(h+.28),1.6+i*1.25,back+.4,.85,0,0,0,brass,false)}
  s.box(brass,0,S.top,back+.13,h*2,.09,.1,{step:4});{const y=(S.top+H)/2;k.p.card(0xffffff,0,y,back+.13,6,1.5,at('plate'),{step:.8});for(const d of [-1,1]){s.box(brass,0,y+d*.78,back+.14,6.1,.06,.06,{step:4});leaf(m,d*3.5,y,back+.18,1.5,0,0,d*R,brass,false)}}
  yield
  // ---- The front wall with the way to the foyer and the cashier's window.
  const till=L.cash;backWall(m,Z,-X,till.x-till.half,0,H,dark,[0,door.half,door.top],-1);backWall(m,Z,till.x-till.half,X,0,H,dark,[till.x,till.half,2.45,1.1],-1)
  for(const [d,u] of [[-1,3.6],[-1,6.3],[-1,9],[-1,11.7],[1,3.6],[1,6.3],[1,13.6]])panel(k,d*u,2.1,Z,Math.PI,2.4,3.6);for(const d of [-1,1]){m.quad([d*7.3+4.8,deck,Z-.05],[d*7.3-4.8,deck,Z-.05],[d*7.3-4.8,H,Z-.05],[d*7.3+4.8,H,Z-.05],moss)}
  plate(k,'plate3',0,deck+2.3,Z-.06,Math.PI,8.6,1.43);for(const d of [-1,1])for(const u of [6,8.6,11.2])panel(k,d*u,deck+2.3,Z-.03,Math.PI,2.2,3.2)
  s.box(brass,0,door.top+.08,Z-.1,door.half*2+.46,.16,.2);for(const d of [-1,1]){s.box(brass,d*(door.half+.08),door.top/2,Z-.1,.16,door.top,.2);leaf(m,d*(door.half+.08),door.top-.5,Z-.24,.6,Math.PI,0,0,brass,false)}
  s.box(brass,till.x,2.5,Z-.06,till.half*2+.2,.1,.16);for(const d of [-1,1])s.box(brass,till.x+d*(till.half+.05),1.8,Z-.06,.1,1.45,.16);s.box(P.top,till.x,1.1,Z-.06,till.half*2+.2,.07,.5);for(let i=0;i<=20;i++){const x=till.x-till.half+i*till.half*.1;if(Math.abs(i-10)>2)s.cyl(brass,x,1.79,Z+.1,.011,1.32,4,{top:false})}
  // behind the window: the back of the cashier's room.
  {const z=Z+1.7,x0=till.x-till.half-.6,x1=till.x+till.half+.6;m.quad([x1,0,z],[x0,0,z],[x0,2.8,z],[x1,2.8,z],0x174d37);m.quad([x0,0,z],[x0,0,Z],[x0,2.8,Z],[x0,2.8,z],0x123f2d);m.quad([x1,0,Z],[x1,0,z],[x1,2.8,z],[x1,2.8,Z],0x123f2d);m.quad([x0,2.8,Z],[x1,2.8,Z],[x1,2.8,z],[x0,2.8,z],0x6d3a1e);m.quad([x0,0,z],[x1,0,z],[x1,0,Z],[x0,0,Z],0x3a1c10);g.box(rgb(warm,1),till.x,2.77,Z+.9,1.6,.03,.3,{skip:'t'});for(let i=0;i<3;i++)for(let j=0;j<6;j++)s.box(j%2?0x8a6a3a:0x6a4a26,x0+.35+j*.6,.5+i*.62,z-.06,.52,.54,.08,{skip:'k'})}
  plate(k,'plate2',till.x,2.95,Z-.05,Math.PI,2.4,.6);if(late())yield
  // ---- The ceiling: walnut coffers round a green dome of eight golden ribs.
  const Rd=8.9,n=48,dome=[[Rd,0],[Rd-.25,.5],[Rd-1.3,1.15],[Rd-3.4,1.8],[3,2.25],[.02,2.4]];for(let i=0;i<n;i++){ // the flat part, cut round
    const a=i/n*TAU,b=(i+1)/n*TAU,out=t=>{const c=Math.sin(t),e=Math.cos(t),q=Math.min(X/Math.abs(c||1e-6),Z/Math.abs(e||1e-6));return [c*q,H,e*q]},ins=t=>[Math.sin(t)*Rd,H,Math.cos(t)*Rd],p=out(a),q=out(b);m.quad(ins(a),ins(b),q,p,0x5c3018,{step:2.4});if(Math.abs(p[0]-q[0])>.01&&Math.abs(p[2]-q[2])>.01)m.tri(p,q,[Math.sign(p[0]+q[0])*X,H,Math.sign(p[2]+q[2])*Z],0x5c3018)}
  m.lathe(green,0,H,0,dome,48,{inside:true,ks:i=>mix(0x17523b,0x0a2c20,i/5)})
  s.ring(brass,0,H,0,Rd,.14,56,6);s.ring(brass,0,H+.5,0,Rd-.24,.05,48,4);g.lathe(rgb(warm,1),0,H+.12,0,[[Rd-.14,0],[Rd-.2,.09]],56,{inside:true});yield
  for(let i=0;i<16;i++){const a=i/16*TAU;s.tube(brass,dome.map(([r,y])=>[Math.sin(a)*(r-.03),H+y-.04,Math.cos(a)*(r-.03)]),i%2?.035:.075,4)}for(const j of [2,3,4])s.ring(brass,0,H+dome[j][1]-.03,0,dome[j][0],.03,40,3)
  for(let x=-14.4;x<=14.5;x+=2.4)for(let z=-13.2;z<=13.3;z+=2.4){if(Math.hypot(x,z)<Rd+1.5||Math.abs(x)<h&&z<back)continue
    m.quad([x-1,H-.06,z-1],[x+1,H-.06,z-1],[x+1,H-.06,z+1],[x-1,H-.06,z+1],0x3f1f10,{step:2.4});for(const q of [-1,1]){m.box(board,x+q*1.1,H-.12,z,.2,.24,2.4,{skip:'tfk',step:2.6});m.box(board,x,H-.12,z+q*1.1,2,.24,.2,{skip:'tlr',step:2.6})}
    if(late())yield}
  for(const d of [-1,1]){s.box(brass,d*(X-.12),H-.14,0,.22,.26,2*Z,{step:4});m.box(board,d*(X-.2),H-.4,0,.4,.3,2*Z,{step:2.4})}s.box(brass,0,H-.14,Z-.12,2*X,.26,.22,{step:4});yield
  // ---- The bar and the oak that grows out of it.
  F.ringBar(k,P,L.bar.r0,L.bar.r1,tamm);yield
  for(const [q,y,h] of [[2.05,.0,1.15],[1.72,1.15,.42],[1.4,1.57,.42]]){s.lathe(P.woodDark,0,y,0,[[q,0],[q,h-.04]],36);s.lathe(brass,0,y+h-.04,0,[[q,0],[q+.03,.01],[q+.03,.035],[q,.045],[q-.4,.046]],36);g.lathe(rgb(warm,1),0,y+h-.06,0,[[q+.004,-.03],[q+.006,0]],36)}
  // Trunk: nine strands that twist round one another and open into boughs.
  const r=dice(77),tips=[],bark=t=>mix(0xb0752a,0xffc45c,t)
  for(let i=0;i<9;i++){
    const a0=i/9*TAU,pts=[],rad=[],reach=5.2+r()*2.6,twist=.9+r()*.5;for(let j=0;j<=16;j++){const t=j/16,spread=t<.45?1.05-.95*Math.sin(t/.45*R)*.62:.46+(reach-.46)*((t-.45)/.55)**1.5,y=1.95+(t<.45?t/.45*2.9:2.9+2.55*Math.sin((t-.45)/.55*R*.92)),a=a0+twist*Math.min(t/.5,1);pts.push([Math.sin(a)*spread,y,Math.cos(a)*spread]);rad.push(.3*(1-t)**.8+.035)}
    s.tube(brass,pts,rad,8,{ks:rad.map((_,j)=>bark(Math.min(1,j/9)))});tips.push(...[9,11,13,15,16].map(j=>[pts[j],a0+twist]))
    for(const [j,da,len] of [[9,.55,2.7],[10,-.6,2.9],[12,.5,2.2],[13,-.45,1.9]]){const o=pts[j],b=a0+twist+da,q=[],w=[];for(let e=0;e<=6;e++){const t=e/6;q.push([o[0]+Math.sin(b+da*t*.5)*len*t,o[1]+len*(.34*t+.12*Math.sin(t*5+i)),o[2]+Math.cos(b+da*t*.5)*len*t]);w.push(rad[j]*.62*(1-t)+.014)}s.tube(brass,q,w,5);tips.push([q[3],b],[q[5],b],[q[6],b])}
    if(late())yield
  }
  // The crown: some two thousand leaves of gold and a few hundred lights. Every fourth leaf first: these the mirror shows.
  const crown=[];let count=0;for(const [p,a] of tips)for(let i=0;i<(k.lite?8:17);i++){const d=1.02*Math.cbrt(r()),t=r()*TAU,u=Math.acos(2*r()-1),x=p[0]+Math.sin(u)*Math.cos(t)*d*1.15,y=p[1]+Math.cos(u)*d*.62+.12,z=p[2]+Math.sin(u)*Math.sin(t)*d*1.15,c=mix(0x8a4a0c,[0xffc040,0xffd768,0xf5a52c,0xffb638,0xd8b83c][Math.min(4,r()*5.2|0)],.38+.62*r()),e=[x,y,z,(.36+r()*.2)*(k.lite?1.3:1),r()*TAU,-1.1+r()*1.4,r()*TAU,c,1.15+r()*.5];if(Math.hypot(x,z)<=8.3&&y<=10.9)crown.push([...e,count++])}
  const grow=function*(which){for(const q of crown)if(which(q[9])){const [x,y,z,z1,a,b,c,col,big,i]=q;gilded(k.l,x,y,z,z1,a,b,c,col,plainLeaf);if(i%8===0)acorn(k,x,y-.28,z,big,1);if(late())yield}}
  yield* grow(i=>i%4===0);k.big();yield* grow(i=>i%4!==0)
  // ---- What the mirror leaves out: lamps of the walls, railings, bottles, small brass.
  for(const d of [-1,1]){const a=-d*R,x0=d*(edge-.35),z1=stairs.z1+.1
    for(const z of columns){sconce(k,d*(X-.1),3.05,z,a);sconce(k,d*(X-.1),deck+2.3,z,a,.9);if(late())yield}
    for(let z=z1+.4;z<Z;z+=.72)leaf(m,x0-d*.03,(deck+under)/2+.02,z,.36,a,0,0,brass,false)
    F.railing(k,P,[[x0+d*.1,z1],[x0+d*.1,Z]],deck,{every:.42,post:stem(a)});if(late())yield
    F.railing(k,P,[[x0+d*.1,z1],[d*(stairs.x1+.06),z1]],deck,{every:.42,post:stem(0)});F.railing(k,P,[[d*(h+.5),back+.05],[d*(stairs.x1+.06),back+.05]],deck,{every:.42,post:stem(0)});if(late())yield
    const {x0:from,steps,run}=L.stairs,v=stairs.z1-.1;for(let i=0;i<steps;i++){const u=from+(i+.5)*run,y=stairs.up*(i+1);s.cyl(brass,d*u,y+.5,v,.013,1,4,{top:false})}
    for(const u of [12.6,15.4])sconce(k,d*u,2.5,back+.02,0,.9);sconce(k,d*3.05,2.7,Z-.06,Math.PI);if(late())yield
  }
  for(let x=-14.4;x<=14.5;x+=2.4)for(let z=-13.2;z<=13.3;z+=2.4){if(Math.hypot(x,z)<Rd+1.5||Math.abs(x)<h&&z<back)continue;leaf(m,x,H-.1,z,1.2,0,R,x+z,brass,false);for(const q of [-.62,.62])g.ball(rgb(warm,.9),x+q,H-.09,z+q,.07,4);if(late())yield}
  for(const [q,y,c,o] of [[1.9,1.16,k.lite?30:46,0],[1.57,1.58,k.lite?26:38,3]])for(let i=0;i<c;i++){const a=i/c*TAU;F.bottle(k,Math.sin(a)*q,y,Math.cos(a)*q,i*5+o);if(late())yield}
  for(let i=0;i<24;i++){const a=i/24*TAU;m.box(0x6a3819,Math.sin(a)*2.06,.55,Math.cos(a)*2.06,.2,.95,.05,{a,skip:'kb'})}
  // ---- Doors: the staff's shut one, the poker room's frame, upstairs the ways to the VIP floor behind velvet ropes.
  shutDoors(k,L.staff.x,back,0,1.9,L.staff.top);plate(k,'TÖÖTAJATELE',L.staff.x,3.1,back+.1,0,1.7,.32)
  {const q=L.poker.door;for(const u of [-1,1])s.box(brass,q.x+u*(q.half+.07),q.top/2,back+.04,.14,q.top,.2);s.box(brass,q.x,q.top+.07,back+.04,q.half*2+.28,.14,.2);plate(k,'POKKER',q.x,3.12,back+.1,0,1.7,.32)}
  shutDoors(k,L.salon.x,-Z,0,L.salon.half*2,L.salon.top,deck);plate(k,'PRIVAATSAAL',L.salon.x,deck+3.35,-Z+.1,0,2.2,.41)
  put(k,L.vip.x,deck,-Z,0,()=>{const q=L.vip,w=q.half; // the golden lift to the VIP floor
    m.box(0x123f2d,0,1.75,.03,w*2+1.1,3.5,.06,{skip:'kb'});for(const u of [-1,1]){s.box(0xe8b85a,u*w/2,q.top/2,.09,w-.03,q.top,.06,{skip:'kb'});s.box(brass,u*(w+.09),q.top/2,.1,.18,q.top,.2,{skip:'kb'});leaf(m,u*w/2,q.top*.5,.15,1.05,0,0,0,brass,false);for(const e of [.3,.7])s.box(brass,u*w/2,q.top*e+.0,.125,w-.22,.03,.02,{skip:'k'})}
    s.box(brass,0,q.top+.09,.1,w*2+.36,.18,.2);g.box(rgb(0xffb52e,1),0,q.top+.2,.12,w*2,.025,.03);s.box(brass,w+.42,1.2,.08,.16,.3,.04);g.ball(rgb(0xff5a30,.9),w+.42,1.2,.1,.035,6)})
  plate(k,'VIP',L.vip.x,deck+3.15,-Z+.1,0,1.9,.36);k.pool(0xffb040,L.vip.x,deck+.02,-Z+.9,1.5,.25)
  for(const q of [L.vip,L.salon])put(k,q.x,deck,-Z+1.45,0,()=>F.rope(k,P,-1.4,1.4));put(k,L.vip.x-1.75,deck,-Z+.95,.25,()=>{s.cyl(brass,0,.6,0,.022,1.2,6);s.lathe(brass,0,0,0,[[.2,0],[.2,.02],[.04,.05]],10);k.p.card(0xffffff,0,1.32,.02,1.1,.26,at('soon'));s.box(brass,0,1.32,-.005,1.16,.32,.03)});yield
  // The lift's shaft behind its glass car: dark green, a line of light in every corner; and its frame on both floors.
  {const x0=lift.x-lift.w/2-.08,a=lift.z-lift.d/2-.08,b=lift.z+lift.d/2+.08,t=deck+3.1,c=0x174d37;m.quad([x0,-.3,b],[x0,-.3,a],[x0,t,a],[x0,t,b],c);m.quad([x0,-.3,a],[-X,-.3,a],[-X,t,a],[x0,t,a],c);m.quad([-X,-.3,b],[x0,-.3,b],[x0,t,b],[-X,t,b],c);m.quad([x0,t,a],[-X,t,a],[-X,t,b],[x0,t,b],c);m.quad([x0,-.3,b],[-X,-.3,b],[-X,-.3,a],[x0,-.3,a],0x0a1c14)
    backInner(m,-X-.02,a,b,t,c);for(const z of [a+.05,b-.05])g.box(rgb(warm,.9),x0+.05,t/2,z,.04,t,.04,{skip:'tb',step:9});for(let y=1;y<t;y+=1.4)s.box(brass,x0+.03,y,lift.z,.04,.06,b-a,{skip:'l',step:3})}
  for(const y of [0,deck])put(k,-X,y,lift.z,R,()=>{for(const u of [-1,1])s.box(brass,u*.85,1.17,.0,.2,2.34,.1,{skip:'kb'});s.box(brass,0,2.4,.0,1.9,.13,.1,{skip:'k'})}),plate(k,'LIFT',-X+.02,y+3,lift.z,R,1.5,.28)
  // ---- Lamps with shades over the gaming tables; the things of the hall.
  for(const [x,z,a] of [...L.roulette,...L.jack]){put(k,x,2.75,z,a,()=>{for(const u of [-.75,0,.75]){shade(k,u,0,0,.24,.22);s.cyl(brass,u,.33,0,.02,.24,4,{top:false})}s.box(brass,0,.46,0,1.8,.045,.045,{skip:'lr'});for(const u of [-.8,.8])s.cyl(brass,u,3.4,0,.011,5.9,3,{top:false})});k.pool(0xffc070,x,.94,z,1.5,.12)}
  for(const t of L.roulette){put(k,t[0],0,t[1],t[2],()=>F.roulette(k,P,{live:true}));k.dark(t[0],t[1],1.7,.75,{sx:1.8,a:t[2]});yield;for(const q of rouletteSeats(t))stool(k,q)}
  for(const t of L.jack){put(k,t[0],0,t[1],t[2],()=>F.blackjack(k,P,{live:true}));k.dark(t[0],t[1],1.8,.72,{sx:1.1,a:t[2]});if(late())yield;for(const q of jackSeats(t))stool(k,q)}
  yield
  for(const [i,q] of machines.entries()){
    put(k,q.x,0,q.z,-q.s*R,()=>F.slot(k,P,q.theme));put(k,q.seat.x,0,q.seat.z,q.seat.a+Math.PI,()=>F.stool(k,P,.56,.3));k.dark(q.seat.x,q.seat.z,.45,.5)
    k.pool([0x1dffa0,0x36c8ff,0xffb52e,0xe26bff][q.theme],q.x-q.s*.7,.016,q.z,1.1,.16);if(i%7===3)k.dark(q.x,q.z,1.2,.85,{sx:3.6,a:R});if(late())yield
  }
  for(const [i,q] of stools.entries()){put(k,q.x,0,q.z,q.a+Math.PI,()=>F.stool(k,P,.78,.24));k.dark(q.x,q.z,.4,.45);if(i%3)F.glass(k,Math.sin(q.a)*(L.bar.r1-.3),1.172,Math.cos(q.a)*(L.bar.r1-.3),i);if(late())yield}
  for(let i=0;i<20;i++){const a=i/20*TAU;k.dark(Math.sin(a)*(L.bar.r1-.1),Math.cos(a)*(L.bar.r1-.1),1,.32)}
  put(k,2,stage.y,-12.9,.5,()=>F.piano(k,P,P.piano));k.dark(2,-12.9,1.4,.6,{y:stage.y+.02});put(k,-1.3,stage.y,-11.2,0,()=>F.mic(k,P));yield
  for(const [x,z,up] of L.lounges){put(k,x,up?deck:0,z,0,()=>{F.table(k,P);F.glass(k,.12,.52,.1,1);F.glass(k,-.14,.52,-.05,2)});k.dark(x,z,1.7,.5,{y:up?deck+.012:.012});if(late())yield}
  for(const q of chairs){put(k,q.x,q.up?deck:0,q.z,q.a+Math.PI,()=>F.armchair(k,P));if(late())yield}
  for(const [x,z] of L.plants){put(k,x,0,z,x,()=>F.plant(k,P,2.1));k.dark(x,z,.6,.6);if(late())yield}
  for(const s of [-1,1])for(const z of columns)k.dark(s*edge,z,1,.6)
}
const stool=(k,q)=>{put(k,q.x,0,q.z,q.a+Math.PI,()=>F.stool(k,P));k.dark(q.x,q.z,.45,.5)}
// The mold f gets the floor: one picture of the left half, mirrored on the right.
export function hallFloor(f){
  for(const s of [-1,1])f.quad([s<0?-X:0,0,Z],[s<0?0:X,0,Z],[s<0?0:X,0,-Z],[s<0?-X:0,0,-Z],0xffffff,{t:s<0?[[0,0],[1,0],[1,1],[0,1]]:[[1,0],[0,0],[0,1],[1,1]],step:.8})
}
export {spot}
