// B2109: how the places of the waste firm's story look (waste-story-places.js): boxes in plain colours, each place baked into one draw and
// its words. y(u,v): how much higher the ground is there than in the middle. v goes to the front.
import {T,box,cyl,orb,spire,group,bake,sign} from './art.js'
import {plantHall} from './waste-plant-art.js' // B2111
const wood=0x9a6f45,plank=[0xa87c50,0x9c7148,0xb0865a],dark=0x2b3038,steel=0x8e979f,white=0xf4f1e8,black=0x17191d,warm=0xffe2a3
const legs=(g,w,d,h,c=0x5b4630)=>{for(const a of [-1,1])for(const b of [-1,1])box(g,c,a*(w/2-.08),h/2,b*(d/2-.08),.07,h,.07)}
function chair(m,u,y,v,a,c=wood){const g=group(m,u,y,v,a);box(g,c,0,.45,0,.46,.05,.44);legs(g,.46,.44,.45,c);box(g,c,0,.78,.21,.46,.5,.05)} // its back is behind who looks to -z
const plate=(g,x,h,z,c)=>{cyl(g,white,x,h+.012,z,.26,.024,.26);if(c){orb(g,0x8a5230,x-.05,h+.05,z,.12,.06,.09);for(const [a,b] of [[.05,.04],[.07,-.03],[.02,-.07]])orb(g,0xe6c768,x+a,h+.045,z+b,.06,.05,.06);orb(g,0xc9cfa0,x-.03,h+.04,z+.08,.1,.05,.06)}}
const dahlias=(g,x,h,z)=>{cyl(g,0x3f6b8c,x,h+.1,z,.1,.2,.1);[[0,.34,0,0xb5263a],[.09,.29,.05,0xe0567a],[-.09,.3,-.03,0xd8432f],[.02,.28,-.1,0xf0c04a]].forEach(([a,b,c,k])=>{cyl(g,0x3f7a4a,x+a*.6,h+b-.08,z+c*.6,.015,.2,.015);orb(g,k,x+a,h+b,z+c,.13,.1,.13)})}
const ahead=new T.Vector3(0,0,1)
function bulbs(g,a,b,n,sag=.3){
  let was=null
  for(let i=0;i<=n;i++){
    const t=i/n,q=new T.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*sag,a[2]+(b[2]-a[2])*t);orb(g,i%3?warm:0xffb0a0,q.x,q.y-.06,q.z,.09,.11,.09)
    if(was){const d=q.clone().sub(was),l=d.length();box(g,dark,(q.x+was.x)/2,(q.y+was.y)/2,(q.z+was.z)/2,.018,.018,l).quaternion.setFromUnitVectors(ahead,d.divideScalar(l))} // the cord
    was=q
  }
}
// What closes the wall under a pointed roof: wide, from h up to top, so deep.
function gable(g,c,wide,h,top,deep){const s=new T.Shape([new T.Vector2(-wide/2,h),new T.Vector2(wide/2,h),new T.Vector2(0,top)]),e=new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false});e.translate(0,0,-deep/2);box(g,c,0,0,0,1,1,1).geometry=e}

// Worn ground laid over the grass, along its slope.
function patch(m,y,u0,v0,u1,v1,c){
  const i=Math.ceil((u1-u0)/2),j=Math.ceil((v1-v0)/2),g=new T.PlaneGeometry(u1-u0,v1-v0,i,j);g.rotateX(-Math.PI/2);g.translate((u0+u1)/2,0,(v0+v1)/2)
  const q=g.attributes.position;for(let k=0;k<q.count;k++){const u=q.getX(k),v=q.getZ(k),edge=u<=u0||u>=u1||v<=v0||v>=v1;q.setY(k,y(u,v)+(edge?-.12:.055))}
  box(m,c,0,0,0,1,1,1).geometry=g
}
const build={
  jaam(m,y,o,shell,floor){patch(m,y,-20,-10,24,24,0x8d8a82);return plantHall(m,y,o,shell,floor)},
  // The canteen's terrace at the back: three walls, a tin roof, the back table by the warm lamp. shell (B2110): walls and roof are a
  // mesh of their own, so that see-through.js takes only them away before the camera and nobody sits at no table.
  terrass(m,y,o,shell,floor){
    for(let i=0;i<17;i++)box(floor,plank[i%3],0,y(0,-3+i*.38)+.05,-3+i*.38,10,.06,.36)
    box(shell,0xe4d9bd,0,1.35,-3.25,10.2,2.8,.16);box(shell,0x9c3f34,0,.45,-3.15,10,.9,.05)
    for(const e of [-1,1]){box(shell,0xe4d9bd,e*5,1.35,-1.3,.16,2.8,3.9);box(shell,0x9c3f34,e*4.9,.45,-1.3,.05,.9,3.8);box(shell,0x9fc4d4,e*4.9,1.75,-1.1,.05,1,1.7);for(const v of [-1.98,-1.1,-.22])box(shell,white,e*4.88,1.75,v,.07,1.08,.07);box(shell,0x6b4a2f,e*4.9,1.35,3.1,.16,2.8,.16)}
    const r=box(shell,0x5b2f2a,0,2.92,.05,10.9,.1,7.3);r.rotation.x=.05;for(let i=0;i<18;i++){const q=box(shell,0x6d3a33,-5.2+i*.61,2.98,.05,.06,.05,7.3);q.rotation.x=.05}
    box(shell,0x6b4a2f,0,2.62,3.1,9.9,.22,.14)
    // The hatch to the kitchen: pots, bread, a ladle.
    box(shell,0x2b1d14,2.7,1.5,-3.14,2,.95,.06);box(shell,wood,2.7,1,-3,2.2,.08,.5);cyl(shell,steel,2.1,1.22,-3.02,.34,.36,.34);cyl(shell,0xa8452f,2.75,1.18,-3.02,.4,.28,.4);box(shell,0xb7864e,3.35,1.12,-3,.4,.16,.24);box(shell,warm,2.7,1.85,-3.12,1.7,.1,.05)
    // The back table under its lamp, a white cloth, dahlias; lunch for two.
    {const g=group(m,-1.9,y(-1.9,-1.5)+.08,-1.5);box(g,0xfbf8ef,0,.74,0,1.56,.05,.96);for(const b of [-1,1])box(g,0xf1ede1,0,.62,b*.475,1.54,.24,.015);legs(g,1.5,.9,.72);plate(g,0,.77,-.26,1);plate(g,0,.77,.27,1);dahlias(g,.52,.77,-.05);cyl(g,0xe9e2cf,-.5,.83,.12,.08,.12,.08);cyl(g,0xe9e2cf,-.45,.83,-.22,.08,.12,.08)}
    chair(m,-1.9,y(-1.9,-2.35)+.08,-2.35,Math.PI);chair(m,-1.9,y(-1.9,-.6)+.08,-.62,0);cyl(m,black,-1.9,2.5,-1.5,.02,.5,.02);spire(m,0x9c3f34,-1.9,2.26,-1.5,.5,.24,.5);orb(m,warm,-1.9,2.12,-1.5,.16,.14,.16)
    // Another table, with somebody's newspaper, a warm stove and the barrel.
    {const g=group(m,2.3,y(2.3,-.2)+.08,-.2);box(g,0xc9a36c,0,.74,0,.92,.05,.92);legs(g,.9,.9,.72);box(g,0xe8e6de,.1,.77,.05,.4,.015,.3);cyl(g,0x7a5a3a,-.25,.82,-.2,.09,.1,.09)}
    chair(m,2.3,y(2.3,-1)+.08,-1.02,Math.PI,0x7b5a3a);chair(m,2.3,y(2.3,.6)+.08,.66,0,0x7b5a3a)
    {const g=group(m,.4,y(.4,-2.6)+.08,-2.6);cyl(g,0x34302e,0,.5,0,.5,.9,.5);box(g,0xff8a3d,0,.45,.24,.26,.22,.04);cyl(g,0x34302e,0,1.8,0,.14,1.8,.14)}
    {const g=group(m,4.3,y(4.3,-2.5)+.08,-2.5);cyl(g,0x9a6f45,0,.5,0,.78,1,.78);for(const h of [.2,.8])cyl(g,dark,0,h,0,.81,.06,.81);cyl(g,0xb98a52,0,1.02,0,.7,.06,.7)}
    bulbs(m,[-4.8,2.6,3.2],[4.8,2.6,3.2],18,.25)
    return ()=>{sign(o,'SÖÖKLA KOLMAS KOTLET',0,3.35,3.25,6.4,.62,'#5b2f2a','#ffe9c2');sign(o,'Täna: kotlet, kartul, hapukapsas',-3.25,2.2,-3.13,3,.4,'#24312a','#f4f1e8');sign(o,'HAPUKAPSAS',4.3,y(4.3,-2.5)+.62,-2.09,.62,.16,'#f4f1e8','#5b2f2a')}
  },
  // Boxes by the harbour at night: three containers, a mast with a lamp, two pallets.
  sadam(m,y,o){
    patch(m,y,-14,-14,13,13,0x8d8a82)
    const box40=(u,v,a,c)=>{const g=group(m,u,y(u,v),v,a);box(g,c,0,1.3,0,6.1,2.5,2.45);for(let i=0;i<13;i++)for(const e of [-1,1])box(g,c-0x101010,-2.8+i*.467,1.3,e*1.24,.12,2.3,.05);for(const e of [-1,1])box(g,dark,e*3.02,1.3,0,.08,2.6,2.5);for(const e of [-.35,.35])box(g,steel,3.08,1.3,e,.04,2.2,.05)}
    box40(-8,-7,0,0x2f6d8f);box40(-8,-9.7,0,0xa8452f);box40(-1.2,-8.4,Math.PI/2,0x4f7a4a)
    {const g=group(m,8.6,y(8.6,-6.2),-6.2);cyl(g,steel,0,3.5,0,.18,7,.18);box(g,0x9b988f,0,.2,0,.7,.4,.7);box(g,dark,0,7,.3,.9,.2,.7);box(g,0xfff3c9,0,6.88,.3,.76,.05,.56)}
    for(const [u,v] of [[5,-8.6],[6.6,-8.8]]){const g=group(m,u,y(u,v),v);for(let i=0;i<4;i++)box(g,plank[i%3],-.48+i*.32,.1,0,.22,.12,1.2);box(g,0xb98a52,0,.6,0,1.1,.86,1.05);box(g,0x8a6236,0,1.04,0,1.12,.03,.14)}
    for(let i=0;i<5;i++)cyl(m,black,3+i%3*.7,y(3,-10.4)+.14+(i>2?.27:0),-10.4,.66,.25,.66)
    for(const u of [-3,3,9])box(m,0xd9a21b,u,y(u,9.6)+.25,9.6,1.6,.5,.4)
    return ()=>{const s=sign(o,'LADU 7',-1.2,y(-1.2,-5.3)+2.05,-5.3,1.6,.45,'#f4f1e8','#17191d');void s}
  },
  // The summer house: a red house with a veranda, a sauna, a long table under lamps.
  suvila(m,y,o){
    {const g=group(m,-1,y(-1,-8),-8);box(g,0x9a988f,0,.1,0,9.1,.5,6.5);box(g,0xa33b2e,0,1.75,0,9,3,6.4)
      for(let i=0;i<19;i++)box(g,0x8f3226,-4.4+i*.49,1.75,3.215,.04,3,.03)
      for(const e of [-1,1]){const r=box(g,0x3b3f45,e*2.55,4.3,0,5.75,.14,7.4);r.rotation.z=-e*.46}gable(g,0xa33b2e,9,3.22,5.44,6.4)
      box(g,0x7a4a3a,2.2,5.6,-1,.6,1.6,.6);box(g,white,-1.4,1.3,3.24,1.05,2.1,.06);box(g,0x3f6b5a,-1.4,1.25,3.27,.86,1.95,.05)
      for(const u of [-3.3,1.2,3.1]){box(g,white,u,1.8,3.24,1.25,1.25,.05);box(g,warm,u,1.8,3.27,1.05,1.05,.04);box(g,white,u,1.8,3.3,.05,1.1,.03);box(g,white,u,1.8,3.3,1.1,.05,.03);box(g,white,u,1.1,3.36,1.4,.07,.22)}
      // The veranda, a step up.
      for(let i=0;i<4;i++)box(g,plank[i%3],0,.09,3.45+i*.3,9,.14,.28);for(const u of [-4.2,4.2])box(g,white,u,1.35,4.1,.14,2.6,.14);const r=box(g,0x3b3f45,0,2.72,3.9,9.3,.1,1.7);r.rotation.x=.16
      for(const [a,b] of [[-4.2,-2.4],[-.2,4.2]]){box(g,white,(a+b)/2,.92,4.55,b-a,.06,.07);for(let u=a;u<=b;u+=.3)box(g,white,u,.52,4.55,.04,.8,.04)}
      {const t=group(g,2.2,.16,3.75);box(t,wood,0,.72,0,1.1,.05,.6);legs(t,1.1,.6,.7)}}
    // The sauna: dark logs, a door with a lamp, smoke pipe.
    {const g=group(m,8.4,y(8.4,-7.4),-7.4);for(let i=0;i<8;i++)box(g,i%2?0x6b4a2f:0x75532f,0,.2+i*.3,0,3.6,.28,3.2);for(const e of [-1,1]){const r=box(g,0x3f4a3c,e*1.02,3.02,0,2.35,.1,3.9);r.rotation.z=-e*.5}gable(g,0x6b4a2f,3.6,2.5,3.48,3.2)
      box(g,0x3b2a1c,-.5,1,1.62,.85,1.85,.06);box(g,warm,.9,1.45,1.62,.55,.5,.05);cyl(g,dark,.9,3.7,-.6,.2,1.2,.2);box(g,wood,1.1,.42,2.05,1.2,.06,.4);for(const a of [-.45,.45])box(g,wood,1.1+a,.2,2.05,.07,.4,.36);cyl(g,0x9a6f45,-1.5,.22,2,.42,.44,.42)
      for(const u of [-1.5,-1.35])cyl(g,0x55793a,u,1.5,1.68,.22,.5,.14)}
    // The long table: a white cloth, six potato salads, a cake's empty place, benches.
    {const g=group(m,1,y(1,3.4),3.4);box(g,0xfbf8ef,0,.75,0,7.4,.05,.98);for(const b of [-1,1]){box(g,0xf1ede1,0,.62,b*.49,7.38,.26,.015);box(g,wood,0,.45,b*1.15,7,.06,.34);for(const u of [-3.1,0,3.1])box(g,0x5b4630,u,.22,b*1.15,.08,.44,.3)}
      for(let i=0;i<4;i++)box(g,0x5b4630,-3.2+i*2.13,.37,0,.09,.74,.7)
      for(let i=0;i<6;i++){const u=-3.1+i*1.24;cyl(g,[0x4a90c2,0xd8c3a0,0xc0504d][i%3],u,.83,0,.4,.13,.4);orb(g,0xf2e7b4,u,.9,0,.36,.14,.36);for(let k=0;k<3;k++)orb(g,k%2?0x6fa04a:0xe8a24a,u+Math.cos(k*2.1)*.09,.97,Math.sin(k*2.1)*.09,.05,.04,.05)}
      for(let i=0;i<7;i++)for(const b of [-1,1])plate(g,-3+i,.775,b*.33,0);dahlias(g,-1.9,.775,.05);dahlias(g,1.85,.775,-.05)}
    for(const [u,v] of [[-3.6,1],[5.6,1],[-3.6,6],[5.6,6]])cyl(m,0xe8e4da,u,y(u,v)+1.5,v,.09,3,.09)
    bulbs(m,[-3.6,2.95,1],[5.6,2.95,1],16);bulbs(m,[-3.6,2.95,6],[5.6,2.95,6],16);bulbs(m,[-3.6,2.95,1],[-3.6,2.95,6],8,.15);bulbs(m,[5.6,2.95,1],[5.6,2.95,6],8,.15)
    // Firewood, a flagpole, a gate of two posts.
    {const g=group(m,-10,y(-10,-1.2),-1.2);for(let k=0;k<4;k++)for(let i=0;i<9;i++){const c=cyl(g,(i+k)%3?0xb07d4c:0x9a6b3f,0,.15+k*.27,-1.5+i*.37,.28,.95,.3);c.rotation.z=Math.PI/2}box(g,0x3f4a3c,0,1.24,0,1.2,.06,3.6)}
    for(const u of [-3,1])box(m,white,u,y(u,14)+.6,14,.16,1.2,.16)
    return ()=>sign(o,'PALJU ÕNNE, LEIDA! 70',1,y(1,1)+2.62,1.02,4.6,.5,'#f7e9c8','#a33b2e')
  },
  // The clearing: a soup table, a cauldron over a fire, tools, a digger with its nose in the ditch, a bent pine.
  mets(m,y,o){
    {const g=group(m,-12,y(-12,-3),-3);box(g,wood,0,.75,0,2.4,.06,1);legs(g,2.4,1,.74);for(let i=0;i<7;i++){cyl(g,[white,0xc0504d,0x4a90c2][i%3],-.9+i*.24,.83,.1+(i%2)*.22,.13,.1,.13)}box(g,0xb7864e,.8,.86,-.2,.5,.16,.26);box(g,0xb7864e,.2,.86,-.25,.5,.16,.26)}
    {const g=group(m,-9.2,y(-9.2,-3.2),-3.2);for(let i=0;i<3;i++){const c=cyl(g,0x4b3a28,Math.sin(i*2.1)*.32,.95,Math.cos(i*2.1)*.32,.06,2,.06);c.rotation.set(-Math.cos(i*2.1)*.32,0,Math.sin(i*2.1)*.32)}cyl(g,0x24272b,0,.72,0,.72,.5,.72);cyl(g,0xb0862f,0,.98,0,.62,.03,.62);for(let i=0;i<5;i++){const c=cyl(g,0x6d4f31,Math.sin(i*1.26)*.2,.12,Math.cos(i*1.26)*.2,.1,.6,.1);c.rotation.set(1.2,i*1.26,0)}orb(g,0xff8a3d,0,.25,0,.4,.3,.4);orb(g,0xffd34d,.05,.3,.04,.2,.26,.2)}
    {const g=group(m,-7,y(-7,-7),-7);box(g,wood,0,1,0,2.6,.08,.08);for(const a of [-1.2,1.2])box(g,wood,a,.5,0,.08,1,.08);for(let i=0;i<6;i++){const s=group(g,-1+i*.4,.62,.12);s.rotation.x=.16;cyl(s,0xc49a62,0,.25,0,.045,1.3,.045);if(i%2)box(s,steel,0,-.5,0,.24,.32,.03);else{box(s,steel,0,-.42,0,.42,.04,.05);for(let k=0;k<6;k++)box(s,steel,-.18+k*.072,-.5,0,.02,.14,.02)}}}
    // The digger, a little nose down.
    {const g=group(m,13,y(13,-9)-.15,-9,.5);g.rotation.x=.12;for(const e of [-1,1]){box(g,black,e*.95,.35,0,.5,.7,3.4);for(let i=0;i<4;i++)cyl(g,0x3a3f45,e*1.22,.35,-1.2+i*.8,.5,.06,.5).rotation.z=Math.PI/2}box(g,dark,0,.75,0,1.6,.2,2.2);box(g,0xe8a21b,0,1.4,.5,2.1,1.1,2);box(g,0xe8a21b,-.55,1.7,-.7,.95,1.7,1.1);box(g,0x9fc4d4,-.55,2,-1.27,.78,.8,.04);box(g,0x9fc4d4,-1.04,2,-.7,.04,.8,.8)
      const a=box(g,0xe8a21b,.45,2.3,-1.9,.3,.34,3);a.rotation.x=.5;const b=box(g,0xe8a21b,.45,2.1,-3.7,.24,.28,2);b.rotation.x=-1.05;box(g,dark,.45,1,-4,.8,.5,.6)}
    // Sawn stumps to sit on, a heap of twigs.
    for(const [u,v] of [[-13.4,-1],[-11.6,-.6],[-9.8,-.9],[-6.2,-2.4]]){cyl(m,0x6b4a2f,u,y(u,v)+.22,v,.5,.44,.5);cyl(m,0xd9b27a,u,y(u,v)+.45,v,.44,.02,.44)}
    orb(m,0x4d3a26,2,y(2,-13)+.12,-13,2.7,.9,2.5);for(let i=0;i<34;i++){const a=i*2.4,r=Math.sqrt(i/34)*1.35,c=cyl(m,i%4?0x6d4f31:0x4f7a3a,2+Math.cos(a)*r,y(2,-13)+.1+.5*(1-r*r/2),-13+Math.sin(a)*r,.06,1.7,.06);c.rotation.set(1.35,a*1.7,0)}
    // The pine that everybody would know again: it goes to one side and then thinks better of it.
    {const g=group(m,-4,y(-4,-11.5),-11.5);const a=cyl(g,0x8a5a38,.45,1,0,.36,2.3,.36);a.rotation.z=-.45;const b=cyl(g,0x9a6540,.75,2.9,0,.28,2.1,.28);b.rotation.z=.28;for(const [u,h,s] of [[.4,4,1.9],[1.1,3.6,1.3],[-.2,3.5,1.2],[.5,4.7,1.2]])orb(g,0x3c6b3f,u,h,0,s,s*.55,s)}
    for(const u of [-6,6])cyl(m,0xc49a62,u,y(u,14)+1.4,14,.09,2.8,.09)
    return ()=>sign(o,'TALGUD · SUPP ON KELL ÜKS',0,y(0,14)+2.4,14,12,.7,'#f4f1e8','#2f6a3c')
  }
}
export function site(parent,id,y){
  const o=group(parent),m=group(o),own=[group(o),group(o)],words=build[id](m,y,o,...own);bake(m,'waste-story-'+id);own.forEach((g,i)=>g.children.length?bake(g,'waste-story-'+id+'-'+i):o.remove(g));own[1].userData.building=true;words()
  // A sign is read from its front only; from behind it is dark wood, or the cloth of a banner.
  for(const s of [...o.children])if(s!==m&&!own.includes(s)&&s.isMesh){const b=new T.Mesh(s.geometry,backs[id]||backs.puu);b.rotation.y=Math.PI;b.position.z=-.01;s.add(b)}
  return o
}
const of=color=>new T.MeshStandardMaterial({color,roughness:.9}),cloth=of(0xe9dfc6),backs={puu:of(0x6b4a2f),suvila:cloth,mets:cloth}
