// B2343: the two halls of the car salon in the street (salon-rules.js sites; docs/salon.md): the house with its glass front and the cars behind it, the
// paved yard before it, and the door, which lets in whoever walks against it. One is built when somebody is near; far from both nothing runs.
import {T,box,cyl,group,bake,sign,vehicle,dispose} from './art.js'
import {lift,decal} from './road-layers.js'
import {noiseAt} from './snow-bank-rules.js'
import {slab,setExtras} from './props-rules.js'
import {grounds,floors} from './clearings.js'
import {mapMarks} from './hud.js'
import {enter} from './rooms.js'
import {need} from './sport-model.js'
import {shell,lamps,panes,title,frameColour} from './plugins/salong/hall.js'
import {X,Z,H,table,stages,DECK,TOP} from './plugins/salong/room-rules.js'
import {sites,out,name,room,stands} from './salon-rules.js'
import {now} from './salon-state.js'
import {lightNow} from './light-now.js'
import {fresh,step,toward} from './room-door-rules.js'
import {G,w,p,town,outside,onFrame,onPrompt,ask,plugins,distance,floor,seldom,testApi} from './game.js'

const SEE=300,CARS=130,BACK=Z*2+.6,WIDE=X+.6,yard={u0:-12,u1:15.2,v:15}
const local=(s,q)=>{const x=q.x-s.x,z=q.z-s.z;return {u:x*Math.cos(s.a)-z*Math.sin(s.a),v:x*Math.sin(s.a)+z*Math.cos(s.a)}}
const within=(s,x,z,m)=>{if(Math.abs(x-s.x)>60||Math.abs(z-s.z)>60)return false;const q=local(s,{x,z});return Math.abs(q.u)<WIDE+m&&q.v>-BACK-m&&q.v<=1||q.u>yard.u0-m&&q.u<yard.u1+m&&q.v>0&&q.v<yard.v+m}
grounds.push((x,z)=>sites.some(s=>within(s,x,z,1.5)))
const rounds=sites.flatMap(s=>[-10,0,10].flatMap(u=>[-19,-10,-1,9].map(v=>{const q=out(s,u,v);return [q.x,q.z,8]})))
floors.push(t=>{for(const c of rounds)if(Math.abs(t.x-c[0])<150+c[2]&&Math.abs(t.z-c[1])<150+c[2])t.keep.push(c)})
// The hall in Tallinn has the room's own mark (plugins/salong).
mapMarks.push({x:sites[1].x,z:sites[1].z,color:0xf2a900,icon:'🚗',label:name})

let paint=null
const material=()=>paint??=Object.assign(new T.MeshStandardMaterial({vertexColors:true,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:decal}),{name:'Salongi hoov'})
// The yard: metre and a half squares that follow the ground, and rise to the sill before the door; the bays are painted in it.
function* paving(s,y0){
  const S=1.5,nu=Math.ceil((yard.u1-yard.u0)/S)+1,nv=Math.ceil(yard.v/S)+1,at=[],rgb=[],index=[]
  const put=(u,v,up,c)=>{const q=out(s,u,v),g=floor(q.x,q.z)+lift.surface+up,k=Math.max(0,1-v/1.4);at.push(q.x-s.x,g+(Math.max(g,y0-.02)-g)*k-y0,q.z-s.z);rgb.push(...c);return at.length/3-1}
  for(let j=0;j<nv;j++){
    for(let i=0;i<nu;i++){
      const u=yard.u0+i*S,v=j*S,q=out(s,u,v),t=.8+.25*noiseAt(q.x,q.z,4,5);put(u,v,.012,[.36*t,.35*t,.33*t])
      if(i&&j){const b=j*nu+i;index.push(b,b-1,b-nu,b-1,b-nu-1,b-nu)}
    }
    if(j%4===3)yield
  }
  const line=(u0,v0,u1,v1,wide,c)=>{const l=Math.hypot(u1-u0,v1-v0),n=Math.ceil(l/S),du=(u1-u0)/l,dv=(v1-v0)/l;let was=null
    for(let i=0;i<=n;i++){const k=l*i/n,u=u0+du*k,v=v0+dv*k,a=put(u-dv*wide/2,v+du*wide/2,.026,c),b=put(u+dv*wide/2,v-du*wide/2,.026,c);if(was)index.push(was[0],was[1],a,b,a,was[1]);was=[a,b]}}
  for(const u of [3.8,7.4,11,14.6,-3.8,-7.4])line(u,3.6,u,9.2,.12,[.72,.7,.62])
  line(-1.5,1.6,-1.5,yard.v,.1,[.8,.48,.03]);line(1.5,1.6,1.5,yard.v,.1,[.8,.48,.03])
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
  const P=geo.attributes.position,I=geo.index;for(let k=0;k<I.count;k+=3){const [a,b,c]=[I.getX(k),I.getX(k+1),I.getX(k+2)],up=(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a))-(P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a));if(up<0){I.setX(k+1,c);I.setX(k+2,b)}}
  geo.computeVertexNormals();geo.computeBoundingSphere();const m=new T.Mesh(geo,material());m.receiveShadow=true;m.userData.tileGeometry=true;return m
}
// The house: hall.js as one sees it from the road, on a plinth, with a flat roof and its name.
function* house(s,g){
  const o=group(g,0,0,-Z-.3),{lamp,glass}=shell(o);yield
  box(o,0x8f8b80,0,-.62,0,X*2+.7,1,Z*2+.7);box(o,0x2b2f38,0,H+.35,0,X*2+1,.5,Z*2+1) // the plinth, the roof
  box(o,frameColour,0,H-.2,Z+.7,X*2+1,.24,1.4) // a canopy along the front
  for(const u of [-14.9,14.9])cyl(o,0x3a3f47,u,H/2-.1,Z+1.25,.14,H-.2,.14)
  for(const d of [-1,1]){box(o,0x4a5060,d*.56,1.32,Z+.14,1.06,2.6,.05);box(o,0x9fc4cc,d*.56,1.45,Z+.18,.82,2.1,.02);box(o,0xd9dee2,d*.12,1.2,Z+.24,.04,.7,.05)}
  bake(o,'salong-maja');yield
  sign(g,'NELI RATAST',0,H-.92,.12,9.4,1,'#f2b632','#22262e');sign(g,'AUTOSALONG',10.6,H-.92,.12,4.4,.62,'#22262e','#f2c94c');sign(g,'PROOVISÕIT TASUTA',-10.6,H-.92,.12,5.4,.62,'#22262e','#ffffff')
  title(o);lamps(o,lamp);o.userData.glass=panes(o,glass,0xbfe0ea,.2).material;return o
}
// After dark the lit hall shows through its glass.
const dayGlass=new T.Color(0xbfe0ea),litGlass=new T.Color(0xffc56b)
function glow(m){const k=lightNow.room?1:1-Math.min(1,lightNow.day*1.4);m.color.copy(dayGlass).lerp(litGlass,k);m.opacity=.2+.17*k}
function pylon(s,g){
  const q=group(g,-10.6,0,12.4),y=floor(out(s,-10.6,12.4).x,out(s,-10.6,12.4).z)-s.y;q.position.y=y
  box(q,0x22262e,0,2.6,0,2.2,5.2,.36);box(q,0xf2b632,0,4.3,0,2.24,1.5,.4);bake(q,'salong-post')
  for(const d of [0,1]){const k=group(q,0,0,0,d*Math.PI);sign(k,'NELI RATAST',0,4.3,.22,2,.5,'#f2b632','#22262e');sign(k,'Istu sisse,',0,2.9,.2,1.9,.36,'#22262e','#ffffff');sign(k,'sõida ära',0,2.45,.2,1.9,.36,'#22262e','#ffffff')}
}
const near=new Map() // site's id → {s, step, g, cars, tiles, grids, solids}
let due=false,scan=9
function* raise(n){
  const {s}=n;let y=-Infinity;for(let u=-WIDE;u<=WIDE;u+=4)for(let v=-BACK;v<=.1;v+=4){const q=out(s,u,v);y=Math.max(y,floor(q.x,q.z))}
  s.y=y+.04;const mesh=yield* paving(s,s.y);yield
  const g=n.g=group(outside,s.x,s.y,s.z,s.a);g.name='Autosalong · '+s.town;n.mesh=mesh;mesh.position.set(s.x,s.y,s.z);outside.add(mesh);yield
  n.house=yield* house(s,g);yield;pylon(s,g)
  const h=s.y+H+.6,put=(u,v,wide,d)=>{const q=out(s,u,v);return slab(q.x,q.z,wide,d,h,s.a)},l=n.solids=[]
  for(let u=-14;u<=14;u+=4){l.push(put(u,-2,4.1,3.9));l.push(put(u,-BACK+2,4.1,3.9))}
  for(let v=-6;v>-BACK+4;v-=4)for(const u of [-14,14])l.push(put(u,v,4.1,4.1))
  for(const u of [-14.9,14.9])l.push(put(u,.95,.2,.2))
  l.push(put(-10.6,12.4,2.2,.5));due=true
}
function bare(n){n.mesh?.removeFromParent();n.mesh?.geometry.dispose();if(n.g)dispose(n.g);n.g=n.mesh=n.house=n.cars=n.step=null;n.solids=[];due=true}
// The cars behind the glass, once one is near enough to tell them.
function fill(n){
  const d=distance(n.s),want=d<CARS+(n.cars?20:0);if(want===!!n.cars||!n.house)return
  if(!want){for(const c of n.cars)dispose(c);n.cars=null;return}
  n.cars=[...stages,{type:'Sport',color:0xc8102e,x:table.x,z:table.z,a:.5}].map(q=>{need(q.type);const v=vehicle(n.house,q.type,q.color);v.position.set(q.x,q.x===table.x?TOP:DECK,q.z);v.rotation.y=q.a;return v})
}
function look(){
  if(p.room===room)return // it stays as it was for whoever walks out again
  const on=p.room==='city'&&!w.game
  for(const s of sites){
    let n=near.get(s.id);const d=distance(s)
    if(!on||d>SEE+(n?40:0)){if(n){bare(n);near.delete(s.id)}continue}
    if(!n)near.set(s.id,n={s,solids:[]})
    // Built when the tiles it lies on stand, and again when one of them is another or has got its heights.
    const tiles=[[-WIDE,-BACK],[WIDE,-BACK],[yard.u0,yard.v],[yard.u1,yard.v]].map(([u,v])=>{const q=out(s,u,v);return town.current?.(q.x,q.z)}),ready=tiles.every(t=>t?.built),same=n.tiles&&tiles.every((t,i)=>t===n.tiles[i]&&t?.grid===n.grids[i])
    if(n.tiles&&!same){bare(n);n.tiles=null}
    if(ready&&!n.tiles){n.tiles=tiles;n.grids=tiles.map(t=>t.grid);n.step=raise(n)}
    fill(n)
  }
}
// ---- The door. From there one goes in, and out again to the same hall.
const door=fresh()
export function goIn(s){
  const g=plugins.find(q=>q.id===room);if(!g||w.game||p.ride||p.seat||p.carry)return false
  const q=out(s,0,4.6);Object.assign(p,{x:q.x,z:q.z,y:floor(q.x,q.z),a:s.a});now.site=s.id;enter(g);return true
}
onFrame(343.7,dt=>{
  if((scan+=dt)>.5){scan=0;look();for(const n of near.values())if(n.house?.userData.glass)glow(n.house.userData.glass)}
  if(!near.size&&!due)return seldom
  for(const n of near.values()){
    if(n.step){if(n.step.next().done){n.step=null;fill(n)}break}
    if(!n.house||p.ride||w.game)continue
    const {u,v}=local(n.s,p),push=v<1.25&&v>-1&&Math.abs(u)<1.3&&toward(n.s,G.wishX||0,G.wishZ||0)
    if(Math.abs(u)<9&&v<9&&step(door,dt,push,false)==='out')goIn(n.s)
  }
  if(due){due=false;setExtras('salong',[...near.values()].flatMap(n=>n.solids))}
})
const byDoor=()=>{for(const n of near.values()){const {u,v}=local(n.s,p);if(n.house&&Math.abs(u)<2.2&&v>-1&&v<3)return n.s}return null}
onPrompt(159.5,()=>{const s=!p.ride&&!p.carry&&byDoor();return s&&ask('E','Astu sisse · '+name,()=>goIn(s))})
testApi({salonStreet:{near,goIn,sites,stands,out,get built(){return [...near.values()].filter(n=>n.house&&!n.step).map(n=>n.s.id)}}})
