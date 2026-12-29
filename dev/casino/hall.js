// B2083: the sample hall of the casino: the same ground plan, things, people and camera places in every style, so that the
// styles can be compared. A DEBUG page enters it with test.enter(sample(style)). x runs across the hall, the foyer is at +z.
import {T,pedestrian,group} from './art.js'
import {frame} from './venues.js'
import {Mold,daylight,rgb,dice} from './plugins/kasiino/mold.js'
import {sheet,glow} from './plugins/kasiino/sheet.js'
import * as F from './plugins/kasiino/pieces.js'

const R=Math.PI/2,TAU=Math.PI*2
// Half the hall's width and depth, the heights, the gallery's edge, the stage, the bar about the middle.
export const L={X:16,Z:15,H:9.4,edge:11.4,deck:4.7,under:4.25,back:-10.2,stage:{half:4.9,y:.7,top:7},bar:{r0:3.15,r1:3.95},door:{half:2.1,top:3.6},
  columns:[-6.9,-2.3,2.3,6.9,11.5],
  roulette:[[-7.6,4.2,.12],[7.6,4.2,Math.PI-.12]],jack:[[-7.7,-1.9,.5],[7.7,-1.9,-.5],[-5.3,9.9,.25],[5.3,9.9,-.25]],
  stairs:{x0:5.75,steps:24,run:.262,z0:-10.2,z1:-8.2}}
export const eyes={
  wide:[0,2.7,14.3,0,3.85,-6,60],gallery:[-13,6.5,10.8,2.5,1.9,-3.5,58],table:[-5.5,2.15,7.5,-8.1,.98,3.7,50],ceiling:[1.3,1.4,11.2,-.3,7.4,-1.5,64],
  bar:[3.9,1.85,7.4,-.7,1.95,0,54],machines:[11.9,1.75,5.2,15.6,1.35,-1.2,56],stage:[-5.6,2.1,-1.6,.6,2.5,-13,56],in:[7.2,1.7,7.9,-3,3.2,-3,64]
}
const add=(root,mesh,order=0)=>{mesh.renderOrder=order;mesh.castShadow=mesh.receiveShadow=false;root.add(mesh);return mesh}

// ---- People.
const EVENING=[[5,2,1,2,1,2],[4,4,1,2,1,2],[8,6,3,2,3,2],[5,3,1,3,1,2],[8,2,3,2,3,2],[4,2,1,5,1,10],[8,8,3,2,3,2],[5,7,1,10,1,10],[8,3,3,2,3,4],[2,2,4,2,3,2]]
function guest(root,seed,at,pose){
  const woman=[8,2].includes(EVENING[seed%10][0]),o=pedestrian(root,seed%4,{model:woman?1:0,fit:EVENING[seed%10],hair:woman?[1,3,4,5][seed%4]:[0,0,2,0][seed%4],hairColor:[0,1,4,3,2,6][seed%6],skin:seed%4,gear:seed%5===3?4:0,bag:3,jewel:woman?3:0},true)
  o.position.set(at[0],at[1],at[2]);o.rotation.y=at[3]+Math.PI;pose(o.userData.joints,seed);return o
}
const pose={
  sit(j,s){j.legs.forEach((l,i)=>{l.rotation.x=1.45;l.rotation.z=(i?-1:1)*.08});j.shins.forEach(l=>l.rotation.x=-1.4);j.arms.forEach((a,i)=>{a.rotation.x=[.85,.6][(s+i)%2];a.rotation.z=(i?1:-1)*.12});j.forearms.forEach((a,i)=>a.rotation.x=[.7,1.05][(s+i)%2]);j.body.rotation.x=-.1},
  stand(j,s){j.arms.forEach((a,i)=>{a.rotation.x=(s+i)%2?.12:.5;a.rotation.z=(i?1:-1)*.1});j.forearms.forEach((a,i)=>a.rotation.x=(s+i)%2?.25:1.5);j.legs.forEach((l,i)=>{l.rotation.z=(i?1:-1)*.05})},
  lean(j,s){j.body.rotation.x=-.24;j.legs.forEach(l=>l.rotation.x=.18);j.arms.forEach((a,i)=>{a.rotation.x=(s+i)%2?.9:1.15});j.forearms.forEach(a=>a.rotation.x=.35)},
  deal(j,s){j.body.rotation.x=-.08;j.arms.forEach((a,i)=>{a.rotation.x=i?.85:.45;a.rotation.z=(i?1:-1)*.12});j.forearms.forEach((a,i)=>a.rotation.x=i?.5:.9)},
  sing(j){j.arms[0].rotation.set(1.2,0,-.5);j.forearms[0].rotation.x=.4;j.arms[1].rotation.set(.9,0,.2);j.forearms[1].rotation.x=1.7},
  play(j){j.legs.forEach(l=>l.rotation.x=1.45);j.shins.forEach(l=>l.rotation.x=-1.4);j.arms.forEach((a,i)=>{a.rotation.x=.7;a.rotation.z=(i?1:-1)*.2});j.forearms.forEach(a=>a.rotation.x=.75)}
}
const VEST=[[.215,1.0],[.225,1.12],[.245,1.3],[.235,1.42],[.17,1.52]]
const seatY=-.12 // the seat of a stool against that of a chair of the game (the walkers' hips are at .9)

// A dealer's waistcoat and bow over the white shirt: a shell round the chest, open in front.
function vest(o,c,tie){
  const m=new Mold(),k=rgb(c);m.lathe(k,0,0,0,VEST,14,{from:.24,to:TAU-.24,sx:1.04,sz:.8});m.box(tie,.05,1.5,.17,.07,.05,.03,{a:.2});m.box(tie,-.05,1.5,.17,.07,.05,.03,{a:-.2})
  const q=m.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));q.userData.own=true;q.rotation.y=Math.PI;o.userData.joints.body.add(q)
}
export function sample(S,{people=true,mirror=true,few=false}={}){
  let root,tickers=[],own=[],glowMap,skin
  const P=S.P,stats={}
  const make=w=>{
    root=w.root;const t0=performance.now(),k={m:new Mold(),s:new Mold(),g:new Mold(),p:new Mold(),q:new Mold(),f:new Mold(),h:new Mold(),v:new Mold(),l:new Mold()}
    k.lite=few;const lamps=S.lamps(L)
    const light=daylight({...S.air,lamps,dark:S.dark})
    skin=sheet(S.print);glowMap=glow();own.push(skin,glowMap)
    // A soft additive picture: on the floor (flat) or upright facing a.
    k.pool=(c,x,y,z,r,s=1)=>k.h.quad([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],rgb(c,s),{t:[[0,0],[1,0],[1,1],[0,1]],step:99})
    k.flare=(c,x,y,z,r,a=0,s=1,sy=1)=>k.h.card(rgb(c,s),x,y,z,r*2,r*2*sy,[0,0,1,1],{a,step:99})
    S.shell(k,L)
    // ---- Gaming tables with their chairs.
    const spots=[],place=(x,z,a,u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]
    L.roulette.forEach(([x,z,a],i)=>{F.put(k,x,0,z,a,q=>F.roulette(q,P))
      // The dealer behind the wheel's side, six places in front and at the end.
      for(const [u,v,t] of [[-.45,1.5,0],[.35,1.55,0],[1.15,1.5,0],[1.95,1.32,.35],[2.95,.42,1.35],[2.95,-.45,1.75]]){const [X,Z]=place(x,z,a,u,v);F.put(k,X,0,Z,a+t+Math.PI,q=>F.stool(q,P));spots.push({x:X,z:Z,a:a+t+Math.PI,n:'r'+i})}
      const [X,Z]=place(x,z,a,.35,-1.25);spots.push({x:X,z:Z,a,dealer:true})
    })
    L.jack.forEach(([x,z,a],i)=>{F.put(k,x,0,z,a,q=>F.blackjack(q,P))
      for(let j=0;j<5;j++){const q=Math.PI*(.86-.18*j),[X,Z]=place(x,z,a,Math.cos(q)*1.98,Math.sin(q)*1.88-.42),t=a+R-q+Math.PI;F.put(k,X,0,Z,t,e=>F.stool(e,P));spots.push({x:X,z:Z,a:t,n:'j'+i})}
      const [X,Z]=place(x,z,a,0,-1.05);spots.push({x:X,z:Z,a,dealer:true})
    })
    // ---- Machines along both side walls under the gallery and an island on each side.
    for(const s of [-1,1])for(let i=0;i<12;i++){const z=-6.4+i*1.12+(i>=4?.55:0)+(i>=8?.55:0),x=s*(L.X-.55);F.put(k,x,0,z,-s*R,q=>F.slot(q,P,i>>2|0));F.put(k,x-s*1.02,0,z,s*R,q=>F.stool(q,P,.56,.3));if((i*5+(s>0?2:0))%3!==1)spots.push({x:x-s*1.02,z,a:s*R,low:true,n:'s'})
      k.pool([0x1dffa0,0x36c8ff,0xffb52e,0xe26bff][(i>>2)%4],x-s*.7,.012,z,1.1,.16)}
    // ---- The bar and its guests.
    F.ringBar(k,P,L.bar.r0,L.bar.r1,S);const n=14;for(let i=0;i<n;i++){const a=(i-6.5)*.36,x=Math.sin(a)*(L.bar.r1+.5),z=Math.cos(a)*(L.bar.r1+.5);F.put(k,x,0,z,a+Math.PI,q=>F.stool(q,P,.78,.24));if((i*3)%4!==0)spots.push({x,z,a:a+Math.PI,n:'b'});F.glass(k,Math.sin(a)*(L.bar.r1-.3),1.172,Math.cos(a)*(L.bar.r1-.3),i)}
    S.centre(k,L)
    // ---- The stage: a piano, a singer.
    F.put(k,2,L.stage.y,-12.9,.5,q=>F.piano(q,P,P.piano));F.put(k,-1.3,L.stage.y,-11.2,0,q=>F.mic(q,P))
    // Lounges by the front wall and up on the gallery.
    for(const s of [-1,1])for(const [x,z,y] of [[s*9.7,13,0],[s*13.7,2.3,L.deck],[s*13.7,-2.3,L.deck],[s*13.7,6.9,L.deck]]){F.put(k,x,y,z,0,q=>{F.table(q,P);F.glass(q,.12,.52,.1,1);F.glass(q,-.14,.52,-.05,2)});for(let i=0;i<3;i++){const a=i*2.09+(s>0?.6:-.6);F.put(k,x+Math.sin(a)*1.08,y,z+Math.cos(a)*1.08,a+Math.PI,q=>F.armchair(q,P))}}
    // ---- To meshes.
    const matte=new T.MeshBasicMaterial({vertexColors:true,fog:false}),shine=new T.MeshMatcapMaterial({vertexColors:true,fog:false,matcap:S.matcap()}),bright=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}),
      printed=new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin}),screens=new T.MeshBasicMaterial({vertexColors:true,fog:false,map:skin,toneMapped:false}),
      halo=new T.MeshBasicMaterial({vertexColors:true,fog:false,map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),glassy=new T.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:S.veil??.2,depthWrite:false,side:T.DoubleSide})
    own.push(shine.matcap);stats.triangles={};for(const q of 'msgpqhvl')stats.triangles[q]=k[q].triangles
    const solid=[k.m.mesh(matte,light,'Kasiino'),k.s.mesh(shine,light,'Poleeritud'),k.g.mesh(bright,null,'Lambid'),k.p.mesh(printed,light,'Lauad'),k.q.mesh(screens,null,'Ekraanid')]
    if(k.l.n)solid.push(k.l.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide}),null,'Lehed'))
    for(const m of solid)add(root,m)
    if(k.v.n)add(root,k.v.mesh(glassy,null,'Klaas'),5)
    add(root,k.h.mesh(halo,null,'Kuma'),4)
    // The floor: its pattern with the soft shadows of all that stands on it; through it shines the hall upside down.
    const c=document.createElement('canvas');c.width=2048;c.height=Math.round(2048*L.Z/L.X);const g=c.getContext('2d'),s=2048/(2*L.X);g.save();g.scale(s,s);g.translate(L.X,L.Z);S.floor(g,L)
    const shade=(x,z,r,o,sx=1,a=0)=>{g.save();g.translate(x,z);g.rotate(-a);g.scale(sx,1);const q=g.createRadialGradient(0,0,r*.25,0,0,r);q.addColorStop(0,`rgba(0,0,0,${o})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}
    for(const [x,z,a] of L.roulette)shade(x,z,1.5,.75,1.9,a);for(const [x,z,a] of L.jack)shade(x,z,1.7,.72,1.1,a);for(const q of spots)shade(q.x,q.z,.5,.55);for(const s of [-1,1]){for(const z of L.columns)shade(s*L.edge,z,1,.6);const q=g.createLinearGradient(s*L.X,0,s*(L.X-1.9),0);q.addColorStop(0,'rgba(0,0,0,.85)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(s>0?L.X-1.9:-L.X,-7,1.9,14.5)}
    {const q=g.createRadialGradient(0,0,L.bar.r1-.7,0,0,L.bar.r1+.9);q.addColorStop(0,'rgba(0,0,0,.8)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,L.bar.r1+.9,0,7);g.fill()}
    g.restore();const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;own.push(map)
    k.f.quad([-L.X,0,L.Z],[L.X,0,L.Z],[L.X,0,-L.Z],[-L.X,0,-L.Z],0xffffff,{t:[[0,0],[1,0],[1,1],[0,1]],step:.8})
    const clear=mirror?S.clear??.2:0
    add(root,k.f.mesh(new T.MeshBasicMaterial({vertexColors:true,fog:false,map,transparent:clear>0,opacity:1-clear}),light,'Põrand'),1)
    if(clear){const u=group(root);u.scale.y=-1;u.position.y=-.01;u.name='Peegeldus';for(const m of solid){if(m.name==='Lauad')continue;const q=new T.Mesh(m.geometry,m.material);q.userData.own=true;u.add(q)}}
    stats.build=Math.round(performance.now()-t0)
    if(people){
      const r=dice(5);let i=0 // few: a phone's hall, every fifth chair taken
      for(const q of spots){i++;if(q.dealer){const o=pedestrian(root,i%4,{model:i%2,...S.dealer(i),skin:i%3,hair:i%2?[3,1][i%4>>1]:0,hairColor:[1,0,4,2][i%4],gear:0,bag:3,jewel:0},true);o.position.set(q.x,0,q.z);o.rotation.y=q.a+Math.PI;pose.deal(o.userData.joints,i);if(S.vest)vest(o,S.vest,S.tie);continue}
        if(few&&i%5)continue;if(!few&&r()<(q.n==='s'?.35:q.n[0]==='j'?.35:.22))continue;guest(root,i*7+3,[q.x,q.low?seatY-.19:seatY+(q.n==='b'?.04:0),q.z,q.a],pose.sit)}
      for(const [x,y,z,a,s,p] of [[-1.3,L.stage.y,-11.5,0,8,'sing'],[-2.2,0,12.6,2.9,4,'stand'],[-1.5,0,12.2,-1.9,5,'stand'],[2.6,0,8.3,2.6,0,'stand'],[9.6,0,6.9,-2.6,13,'stand'],[-10.6,0,1.4,.9,2,'stand'],[12.1,L.deck,4.4,-R,9,'lean'],[12.1,L.deck,3.6,-R,14,'lean'],[-12.1,L.deck,-.6,R,3,'lean'],[-12.1,L.deck,.4,R,6,'lean'],[8.8,0,-5.6,2.4,1,'stand']])guest(root,s,[x,y,z,a],pose[p])
      // Two at the bar, the pianist, the guard by the door.
      for(const [x,y,z,a,p] of [[-1.9,0,2,-.76+Math.PI*0,'deal'],[1.6,0,2.2,.65,'deal'],[2-1.45*Math.cos(.5),L.stage.y-.45,-12.9+1.45*Math.sin(.5),R+.5,'play'],[3.2,0,14.1,Math.PI,'stand']]){i++;const o=pedestrian(root,i%4,{model:p==='deal'?i%2:0,...S.dealer(i),hair:0,hairColor:i%3,skin:i%3,gear:0,bag:3,jewel:0},true);o.position.set(x,y,z);o.rotation.y=a+Math.PI;pose[p](o.userData.joints,i);if(S.vest&&p==='deal')vest(o,S.vest,S.tie)}
    }
    const live=S.live?.(root,L,{matte,shine,bright,glassy});if(live)tickers.push(live)
    stats.all=Math.round(performance.now()-t0)
  }
  return {id:'kasiino',manifest:{name:S.name,at:[0,0],icon:'♠',color:0xe8c878,peaceful:true},stats,
    enter(w){w.lid={y:L.H,back:-L.Z};w.shell={f:frame(0,0,0),place:{kind:S.mood||'kodu'},h:6,size:{half:L.X,back:-L.Z}};make(w);w.wall(0,-L.Z,L.X*2,.3,9,null);w.wall(0,L.Z,L.X*2,.3,9,null);for(const s of [-1,1])w.wall(s*L.X,0,.3,L.Z*2,9,null);w.warp(0,12,0)},
    tick(dt){for(const f of tickers)f(dt);return S.name},exit(){for(const q of own)q.dispose();own=[];tickers=[]}}
}
