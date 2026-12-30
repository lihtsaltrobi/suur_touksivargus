// B2113: the ten yards of the long-haul drivers (haul-places.js, haul-rules.js yard) as they look: the paving with its bay lines that follows
// the ground, the warehouse with four docks, the fence, the desk with its board, and at Muuga the dispatcher. One yard is built at a time,
// a few rows of its ground a picture, while one is near; far from all of them nothing runs.
import {T,box,cyl,orb,spire,group,bake,sign,dispose} from './art.js'
import {lift,decal} from './road-layers.js'
import {noiseAt,hashAt} from './snow-bank-rules.js'
import {slab,setExtras} from './props-rules.js'
import {grounds,floors} from './clearings.js'
import {mapMarks} from './hud.js'
import {looks,person,drop as gone,live,say} from './vargamae-people.js'
import {isDown} from './folk.js'
import {firm,yard,toWorld,toYard,inYard,headIn} from './haul-rules.js'
import {places,byId} from './haul-places.js'
import {greet} from './haul-lines.js'
import {G,w,p,town,outside,onFrame,distance,floor,seldom,testApi} from './game.js'

const SEE=330,{half,deep,dock,bays}=yard,HIGH=6.4
const middle=q=>toWorld(q,0,deep/2),mids=places.map(q=>({q,...middle(q)}))
// Nothing of the city stands in a yard or before its gate, and no tree.
grounds.push((x,z)=>{for(const m of mids)if(Math.abs(x-m.x)<60&&Math.abs(z-m.z)<60)return inYard(m.q,x,z,2.5);return false})
const rounds=places.flatMap(q=>{const l=[];for(let v=-2;v<=deep+2;v+=11)for(const u of [-14,0,14])l.push([...Object.values(toWorld(q,u,v)),9]);return l})
floors.push(t=>{for(const c of rounds)if(Math.abs(t.x-c[0])<150+c[2]&&Math.abs(t.z-c[1])<150+c[2])t.keep.push(c)})
export const deskAt=q=>toWorld(q,-14.6,21.5),askAt=q=>({...toWorld(q,-14.5,23.4),a:headIn(q)-Math.PI*.6})
for(const q of places)mapMarks.push({...deskAt(q),color:0x1f6f78,icon:'!',label:q.name+' · rekkaveod'})

// ---- The dispatcher: a hi-vis waistcoat over a warm jersey, a grey bun and a telephone on her ear. Made up.
looks.malle={look:3,name:firm.who,at:{model:1,hair:2,hairColor:4,skin:0,gear:0,bag:3,jewel:1,tall:3,mass:8,fit:[5,8,4,2,2,10]},
  dress({head,body,forearms}){
    orb(head,0x9a958c,0,1.93,.1,.2,.18,.2);box(body,0xe9c81f,0,1.16,-.02,.47,.5,.33);for(const y of [1.02,1.24])box(body,0xe8ecef,0,y,-.02,.48,.05,.34)
    const c=group(forearms[1],0,-.33,-.1);box(c,0x6b4a2f,0,0,0,.24,.03,.32);box(c,0xf4f1e6,0,.02,0,.2,.01,.28);return {pad:c}}}

// ---- The ground: 2 m squares in the colours of their corners, the lines on it in the same mesh.
const STEP=2,NU=half*2/STEP+1,NV=deep/STEP+2
let paint=null
const material=()=>paint??=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal}),{name:'Rekkaõu'})
function lanes(){ // the painted lines: [u0, v0, u1, v1, wide]
  const l=[];for(const u of [-16,-8,0,8,16])l.push([u,dock-15,u,dock-.3,.14])
  for(const u of bays)l.push([u-1.45,dock-.5,u+1.45,dock-.5,.12])
  for(let v=2;v<30;v+=4)l.push([half-6,v,half-6,v+2,.12]);return l
}
function* ground(q,mid,y0){
  const at=[],rgb=[],index=[],put=(u,v,up,c)=>{const w=toWorld(q,u,v);at.push(w.x-mid.x,floor(w.x,w.z,y0+1.5)-y0+lift.surface+up,w.z-mid.z);rgb.push(...c);return at.length/3-1}
  for(let j=0;j<NV;j++){
    const v=j*STEP-1
    for(let i=0;i<NU;i++){
      const u=i*STEP-half,w=toWorld(q,u,v),n=noiseAt(w.x,w.z,5,3),oil=v>dock-14&&Math.min(...bays.map(b=>Math.abs(u-b)))<1.2?.72:1
      const t=(.86+.2*n+.06*(hashAt(w.x,w.z,7)-.5))*oil,c=[.118*t,.12*t,.123*t];put(u,v,.012,c)
      if(i&&j){const b=j*NU+i;index.push(b,b-1,b-NU,b-1,b-NU-1,b-NU)}
    }
    if(j%3===2)yield
  }
  for(const [u0,v0,u1,v1,wide] of lanes()){
    const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.ceil(l/STEP)),du=(u1-u0)/l,dv=(v1-v0)/l;let was=null
    for(let i=0;i<=n;i++){const s=l*i/n,u=u0+du*s,v=v0+dv*s,c=[.62,.6,.5],a=put(u-dv*wide/2,v+du*wide/2,.026,c),b=put(u+dv*wide/2,v-du*wide/2,.026,c);if(was)index.push(was[0],was[1],a,b,a,was[1]);was=[a,b]}
    yield
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
  // Which way round a triangle is depends on the yard's own frame: all of them look up.
  const P=geo.attributes.position,I=geo.index;for(let k=0;k<I.count;k+=3){const [a,b,c]=[I.getX(k),I.getX(k+1),I.getX(k+2)],up=(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a))-(P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a));if(up<0){I.setX(k+1,c);I.setX(k+2,b)}}
  geo.computeVertexNormals();geo.computeBoundingSphere();const m=new T.Mesh(geo,material());m.name='Rekkaõu';m.receiveShadow=true;m.userData.tileGeometry=true;m.position.set(mid.x,y0,mid.z);return m
}

// ---- What stands on it, in the yard's frame: +x is u, −z is inward (v).
const wall=0xd9d5c9,dark=0x2b3038,steel=0x8e979f,rubber=0x17191c
const digits=['','bc','abged','abgcd','fgbc'] // 1…4 as seven bars
const bars={a:[0,.5,.5,.12],b:[.25,.25,.12,.5],c:[.25,-.25,.12,.5],d:[0,-.5,.5,.12],e:[-.25,-.25,.12,.5],f:[-.25,.25,.12,.5],g:[0,0,.5,.12]}
function hall(o,q){
  const Z=-dock,back=-(deep-1.4),m=(Z+back)/2,d=Z-back
  box(o,wall,0,HIGH/2+.6,m,half*2-1,HIGH-1.2,d);box(o,0x8f8b80,0,.1,m,half*2-1,2.2,d-.02) // the wall, and the plinth that goes into the ground
  box(o,q.colour,0,HIGH-.25,Z+.03,half*2-.9,.9,.12);box(o,0x5a5f66,0,HIGH+.12,m,half*2-.7,.16,d+.3)
  for(let u=-half+1;u<half;u+=2.6)box(o,0xc9c4b6,u,2.9,Z+.02,.09,4.2,.05)
  bays.forEach((u,i)=>{
    box(o,0x40474f,u,2.55,Z+.03,2.9,2.9,.08);box(o,0xf1f2ee,u,2.6,Z+.06,2.5,2.62,.06);for(let y=1.6;y<3.8;y+=.44)box(o,0xc7ccd0,u,y,Z+.1,2.5,.03,.02)
    // The cushion round the door, the bumpers and the ramp's lip.
    for(const e of [-1,1]){box(o,rubber,u+e*1.42,2.6,Z+.2,.3,3,.4);box(o,rubber,u+e*.95,.78,Z+.07,.28,.62,.14)}box(o,rubber,u,4.1,Z+.22,3.1,.34,.44);box(o,0xe0b020,u,1.13,Z+.05,2.4,.1,.12)
    const n=group(o,u,5.02,Z+.09);n.scale.setScalar(.9);for(const k of digits[i+1])box(n,0xf6f2e6,bars[k][0],bars[k][1],0,bars[k][2],bars[k][3],.05)
    box(o,dark,u+2.1,3.9,Z+.35,.16,.24,.6)
  })
  // The office door and its steps, vents on the roof.
  box(o,q.colour,-17,1.75,Z+.04,1.1,2.2,.08);for(let i=0;i<3;i++)box(o,0x9a978f,-17,.12+i*.2,Z+1-i*.3,1.5,.24+i*.02,.32)
  for(const u of [-10,2,11])box(o,0xa7adb3,u,HIGH+.55,m,1.5,.8,1.3)
}
function booth(o,q,solids){
  const u=-16.6,z=-21.5
  box(o,0xf1eee4,u,1.35,z,2.9,2.3,4.4);box(o,q.colour,u,2.62,z,3.3,.24,4.9);box(o,0x8f8b80,u,.1,z,3,.5,4.5)
  box(o,0x27455c,u+1.47,1.65,z,.05,.95,2.6);box(o,0xf6f2e6,u+1.6,1.13,z,.5,.07,2.9) // the hatch and its ledge
  box(o,dark,u+.9,1.25,z+2.22,.9,1.95,.05)
  // The board with the loads: cards on cork.
  box(o,0x6b4a2f,u+1.55,1.75,z-3.6,.1,1.3,2);box(o,0xc49a63,u+1.61,1.75,z-3.6,.04,1.14,1.84);for(const e of [-1,1])box(o,0x6b4a2f,u+1.5,.7,z-3.6+e*.9,.1,1.5,.1)
  for(let i=0;i<7;i++)box(o,[0xf6f2e6,0xf2d9a0,0xbfe0dd][i%3],u+1.64,1.45+(i%2)*.52,z-4.3+i*.23,.02,.34,.19)
  solids.push([u,z,3,4.5,2.7],[u+1.55,z-3.6,.3,2.1,2.4])
}
function fence(o,q,y,solids){
  for(const e of [-1,1])for(let v=3;v<dock-1;v+=6){
    if(e<0&&v>14&&v<28)continue
    const g=group(o,e*(half-.1),y(e*half,v+3),-v-3);for(const z of [-3,3])box(g,steel,0,.8,z,.09,2.1,.09);for(const h of [.35,1.7])box(g,steel,0,h,0,.05,.05,6);for(let z=-2.6;z<3;z+=.42)box(g,0xa7adb3,0,1,z,.025,1.35,.025)
    solids.push([e*(half-.1),-v-3,.14,6.1,1.9])
  }
}
function clutter(o,q,y,solids){
  // Pallets, a stack of tyres, a drum: beside the lanes, never in them.
  const put=(u,v,w,d,h,f)=>{const g=group(o,u,y(u,v),-v);f(g);solids.push([u,-v,w,d,h])}
  put(-17.4,42,1.5,2.7,1.5,g=>{for(let i=0;i<8;i++)for(const z of [-.7,.7])box(g,i%2?0xc09a63:0xa8834f,0,.09+i*.17,z,1.2,.13,1.2)})
  put(17.7,44.5,1.4,1.4,1.3,g=>{for(let i=0;i<4;i++){cyl(g,rubber,0,.16+i*.3,0,1.15,.27,1.15);cyl(g,0x3a4048,0,.17+i*.3,0,.6,.28,.6)}})
  put(17.7,40.6,.8,2,1,g=>{for(const z of [-.5,.5]){cyl(g,q.colour,0,.48,z,.66,.95,.66);cyl(g,0xf6f2e6,0,.6,z,.68,.12,.68)}})
}

const near=new Map() // place's id → {q, step: what builds it, g, mesh, tile, solids, spot}
let solidsDue=false,scan=9,malle=null,greeted=0
function* raise(s){
  const {q}=s,mid=middle(q),y0=floor(mid.x,mid.z);s.mesh=yield* ground(q,mid,y0);outside.add(s.mesh);yield
  // The hall stands level at the middle of its front; the rest each on its own ground.
  const g=s.g=group(outside,q.x,0,q.z,headIn(q));g.name='Rekkaõu · '+q.name;const h=group(g),front=toWorld(q,0,dock),yHall=floor(front.x,front.z),y=(u,v)=>{const o=toWorld(q,u,v);return floor(o.x,o.z)},list=[]
  h.position.y=yHall;hall(h,q);bake(h,'haul-hall-'+q.id);yield
  const b=group(g);b.position.y=y(-15,21.5);booth(b,q,list);bake(b,'haul-putka-'+q.id);yield
  const f=group(g);fence(f,q,y,list);clutter(f,q,y,list);bake(f,'haul-aed-'+q.id);yield
  sign(g,q.name.toUpperCase(),5,yHall+HIGH-.25,-dock+.12,11,.78,'#'+q.colour.toString(16).padStart(6,'0'),'#ffffff')
  sign(g,'VEOD · '+firm.name.toUpperCase(),-16.6+1.68,y(-15,21.5)+2.62,-21.5,3.6,.22,'#1f6f78','#ffffff').rotation.y=Math.PI/2
  const a=headIn(q);s.solids=list.map(([u,z,wide,d,h])=>{const o=toWorld(q,u,-z);return slab(o.x,o.z,wide,d,floor(o.x,o.z)+h,a)});const m=toWorld(q,0,(dock+deep-1.4)/2);s.solids.push(slab(m.x,m.z,half*2-1,deep-1.4-dock,yHall+HIGH,a));solidsDue=true
}
function bare(s){s.mesh?.removeFromParent();s.mesh?.geometry.dispose();if(s.g)dispose(s.g);s.g=s.mesh=s.step=null;s.solids=[];solidsDue=true}
function look(){
  const on=p.room==='city'&&!w.game
  for(const m of mids){
    let s=near.get(m.q.id);const d=distance(m)
    if(!on||d>SEE+(s?40:0)){if(s){bare(s);near.delete(m.q.id)}continue}
    if(!s)near.set(m.q.id,s={q:m.q,solids:[],tile:null})
    // It lies on up to four tiles: built when all of them stand, and again when one of them is another or has got its heights.
    const tiles=[[-half,0],[half,0],[-half,deep],[half,deep]].map(([u,v])=>{const o=toWorld(m.q,u,v);return town.current?.(o.x,o.z)}),ready=tiles.every(t=>t?.built),same=s.tiles&&tiles.every((t,i)=>t===s.tiles[i]&&t?.grid===s.grids[i])
    if(s.tiles&&!same){bare(s);s.tiles=null}
    if(ready&&!s.tiles){s.tiles=tiles;s.grids=tiles.map(t=>t.grid);s.step=raise(s)}
  }
  const home=near.get(places[0].id),wanted=home?.g&&distance(askAt(places[0]))<75
  if(wanted&&!malle){const o=askAt(places[0]);malle=person('malle',o,{role:true,talk:false});malle.a=o.a}
  if(!wanted&&malle){gone(malle);malle=null}
}
const plan={see:null,pose:'hips',talk:false}
onFrame(343.6,dt=>{
  if((scan+=dt)>.5){scan=0;look()}
  if(!near.size&&!solidsDue)return seldom
  for(const s of near.values())if(s.step){if(s.step.next().done)s.step=null;break}
  if(solidsDue){solidsDue=false;setExtras('haul-yards',[...near.values()].flatMap(s=>s.solids))}
  if(malle&&!isDown(malle.g)){const d=distance(malle.g.position);plan.see=d<16?p:null;plan.talk=d<4&&!!malle.bubble;live(malle,dt,plan);if(d<8&&!greeted&&!p.ride){greeted=1;say(malle,greet[0],5)}}
})
export const dispatcher=()=>malle&&!isDown(malle.g)?malle:null
export const deskNear=()=>{for(const s of near.values())if(s.g&&distance(deskAt(s.q))<3.4)return s.q;return null}
export const yardOf=(x,z,m=0)=>places.find(q=>Math.abs(q.x-x)<90&&Math.abs(q.z-z)<90&&inYard(q,x,z,m))||null
export const built=id=>!!near.get(id)?.g
testApi({haulYards:{near,built,deskAt,askAt,middle,byId,toYard}})
