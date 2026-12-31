// B1781: what stands and who walks in „Udune foto“ (zurr-place.js says where, zurr.js what they do). Zurr is our own: a beetroot of a
// body on three feet, a tuft of leaves, a wide mouth; his ship passes for a silage bale. The buildings go into the tile they
// stand on (one batch each), so they are there for everybody and cost nothing until that tile is near; the grain, the people and
// the ship are built by zurr.js only while the player is close.
import {T,group,box,cyl,orb,spire,sign,figure,batch,bake,vehicle,dispose} from './art.js'
import {folk} from './folk.js'
import {stand} from './bystanders.js'
import {floors} from './clearings.js'
import {solid} from './shapes.js'
import {brim} from './vargamae-people.js'
import * as P from './zurr-place.js'
import {people} from './zurr-lines.js'
import {G,outside,floor} from './game.js'

// ---- The buildings.
const wood=0x8a6b4a,plank=0x9c4a35,trim=0xe9e2d0,metal=0xaab2b6,dark=0x39414a,tin=0x6d757b
function shelter(g){
  box(g,0x8f959a,0,.06,.2,4.6,.12,2.4)
  for(const x of [-1.95,1.95]){box(g,plank,x,1.25,.75,.1,2.3,1.2);box(g,trim,x,2.42,.1,.12,.12,2.5)}
  box(g,plank,0,1.25,1.32,4,2.3,.1);box(g,dark,0,2.52,.25,4.5,.1,2.5);box(g,wood,0,.52,.95,3.2,.07,.5);for(const x of [-1.3,1.3])box(g,wood,x,.3,.95,.1,.44,.4)
  cyl(g,tin,2.75,1.35,-.7,.07,2.7,.07);box(g,0x2456a6,2.75,2.5,-.7,.5,.5,.05);sign(g,'Buss',2.75,2.5,-.735,.46,.3,'#2456a6','#ffffff').rotation.y=Math.PI
  sign(g,'Põllu',0,2.3,1.26,1.1,.28,'#1d2a3a','#ffffff').rotation.y=Math.PI
  sign(g,'Sõiduplaan: vt eelmine peatus',-1.05,1.55,1.255,1.5,.2,'#f2efe6','#33383d').rotation.y=Math.PI
}
function cabin(g){
  box(g,0xd9c07a,0,1.3,0,6.4,2.6,4.6);box(g,0x7d7468,0,.1,0,6.7,.24,4.9)
  for(const s of [-1,1])box(g,0x55413a,0,3.35,s*1.32,7,.14,3).rotation.x=s*.62
  for(const x of [-3.18,3.18])for(let i=0;i<4;i++)box(g,0xd9c07a,x,2.75+i*.36,0,.06,.38,4.2-i*1.05)
  box(g,trim,1.6,1.05,-2.33,1.05,2.1,.08);box(g,0x3f6b57,1.6,1.02,-2.38,.88,1.96,.06)
  for(const x of [-1.9,-.3]){box(g,trim,x,1.5,-2.33,1.15,1.05,.08);box(g,0x9cc3d4,x,1.5,-2.37,.95,.86,.05);box(g,trim,x,1.5,-2.4,.05,.86,.04)}
  box(g,0x9a5a44,-1.9,4.2,.4,.55,1.3,.55)
  box(g,wood,-.8,.45,-5.8,2.6,.07,.5);for(const x of [-1.8,.2])box(g,wood,x,.22,-5.8,.08,.44,.44) // the bench of P.bench
}
// The dish: on the roof until part 6, then on the ship; a pan does its work afterwards.
export function dish(g,pan=false){
  const o=group(g);cyl(o,tin,0,.35,0,.07,.7,.07)
  const d=group(o,0,.78,-.08);d.rotation.x=-1.05;cyl(d,pan?0x2b2e31:0xe4e7e8,0,0,0,1,.07,1);cyl(d,pan?0x3b3f43:0xcfd4d6,0,.045,0,.82,.05,.82)
  if(pan){box(d,0x2b2e31,0,.02,.8,.1,.06,.7)}else{const a=box(d,tin,0,.3,.22,.04,.62,.04);a.rotation.x=.7;box(d,dark,0,.55,.02,.12,.12,.12)}
  return o
}
function tower(g){
  const {r,h}=P.silo
  cyl(g,0xb9beb9,0,h/2,0,r*2,h,r*2);for(let y=1.2;y<h;y+=1.45)cyl(g,0x949b98,0,y,0,r*2+.08,.1,r*2+.08)
  spire(g,0x7c8488,0,h+1.1,0,r*2.12,2.2,r*2.12);cyl(g,0x7c8488,0,h+2.2,0,.8,.5,.8)
  box(g,dark,0,1.15,-r-.02,1.5,2.3,.24);box(g,0x7a4b33,0,1.1,-r-.13,1.24,2.1,.1);box(g,metal,.42,1.1,-r-.2,.08,.26,.06)
  for(const x of [2.1,2.6])cyl(g,tin,x,h/2,-r+.55,.05,h,.05);for(let y=.5;y<h;y+=.45)box(g,tin,2.35,y,-r+.55,.5,.04,.04)
  sign(g,'KALJU',0,h-1.6,-r-.09,3,.8,'#b9beb9','#4b5458').rotation.y=Math.PI
}
function shed(g){
  box(g,0x7a5a45,0,1.45,0,6,2.9,5);box(g,0x4c555b,0,3.05,0,6.6,.16,5.6).rotation.z=.07
  box(g,0x2c2926,0,1.15,-2.52,2.6,2.3,.06);for(const s of [-1,1])box(g,0x91694d,s*2.05,1.2,-2.62,1.45,2.35,.07)
}
function bath(g){
  for(let i=0;i<8;i++)box(g,i%2?0x7c5a3d:0x8a6748,0,.17+i*.3,0,4.6,.29,3.8)
  for(const s of [-1,1])box(g,0x4b5a45,0,2.95,s*1.05,5.1,.12,2.5).rotation.x=s*.5
  for(const x of [-2.28,2.28])for(let i=0;i<3;i++)box(g,0x7c5a3d,x,2.45+i*.32,0,.06,.34,3.1-i*.98)
  box(g,trim,.9,1,-1.92,.95,1.95,.06);box(g,0x5f452f,.9,.98,-1.96,.8,1.82,.05);box(g,trim,-1,1.4,-1.92,.8,.7,.06);box(g,0xffd98a,-1,1.4,-1.95,.64,.54,.05)
  cyl(g,0x3a3d40,-1.2,3.7,.2,.3,1.3,.3);cyl(g,wood,2.9,.35,-1.4,.7,.7,.7);cyl(g,0x5b7f8f,2.9,.68,-1.4,.6,.04,.6)
  sign(g,'SAUN',.9,2.2,-1.96,.8,.26,'#5f452f','#efe3c4').rotation.y=Math.PI
}
export function bale(g,x=0,z=0,a=0,film=0xe6ebe4){
  const o=group(g,x,.82,z,a),c=cyl(o,film,0,0,0,1.66,1.35,1.66);c.rotation.z=Math.PI/2
  for(const s of [-1,1]){const e=cyl(o,0xcbd3c6,s*.69,0,0,1.38,.03,1.38);e.rotation.z=Math.PI/2}
  for(const k of [-.34,.02,.36]){const b=cyl(o,0xd3dacd,k,0,0,1.68,.05,1.68);b.rotation.z=Math.PI/2}
  return o
}
// A mound of turf with a door: Hilve's cellar by the river.
function mound(g){
  for(const [x,y,z,w,h,d] of [[0,.7,1.6,7.4,3,6],[0,1.05,1.3,5,3,4.6],[-1.6,.5,2.4,4,2.2,4]])orb(g,0x6f8f4d,x,y,z,w,h,d)
  box(g,0x8b8a82,0,1.15,-1.15,2.7,2.3,.5);for(const s of [-1,1])box(g,0x8b8a82,s*1.65,.75,-1.35,.7,1.5,.9)
  box(g,0x5a4332,0,1,-1.44,1.25,1.95,.09);box(g,metal,.42,1,-1.5,.07,.22,.05);sign(g,'HILVE · KURGID',0,2.12,-1.42,1.7,.24,'#5a4332','#f0e6c8').rotation.y=Math.PI
}
function jar(g,x,y,z,s=1,full=true){
  const o=group(g,x,y,z);o.scale.setScalar(s);cyl(o,full?0x7f9a4a:0xa9c2bd,0,.13,0,.18,.25,.18);cyl(o,0xc9a53a,0,.275,0,.19,.04,.19);return o
}
export {jar}
function stall(g){
  box(g,wood,0,.78,0,1.8,.06,.8);for(const x of [-.8,.8])for(const z of [-.32,.32])box(g,wood,x,.39,z,.06,.78,.06)
  box(g,0xd13f3f,0,.62,-.41,1.8,.32,.02);sign(g,'KURGID',0,.62,-.425,1.1,.26,'#d13f3f','#ffffff').rotation.y=Math.PI
  for(let i=0;i<10;i++)jar(g,-.72+i%5*.36,.81,i<5?-.12:.2,1.25)
}
const at=q=>(t=>P.owns(t,q.x,q.z)&&group(t.g,q.x,t.height(q.x,q.z),q.z,q.a||0))
const plots=[
  [P.stop,shelter,4,[[0,1.32,4.1,.2,2.5],[-1.95,.75,.2,1.2,2.5],[1.95,.75,.2,1.2,2.5],[0,.95,3.2,.5,.56]]],[P.house,cabin,6.5,[[0,0,6.4,4.6,4.4],[-.8,-5.8,2.6,.5,.5]]],
  [P.silo,tower,7,[[0,0,7.8,3.4,14],[0,0,3.4,7.8,14],[0,0,6,6,14]]],[P.barn,shed,5.5,[[0,0,6,5,3]]],[P.sauna,bath,5,[[0,0,4.6,3.8,3.2],[2.9,-1.4,.7,.7,.7]]],
  [P.cellar,mound,5,[[0,1.4,6.6,4.8,2.2]]],[P.table,stall,2.4,[[0,0,1.8,.8,.85]]]
]
floors.push(t=>{
  for(const [q,make,clear,walls] of plots){
    const g=at(q)(t);if(!g)continue
    make(g);batch(g);t.keep.push([q.x,q.z,clear])
    const c=Math.cos(q.a),s=Math.sin(q.a),y=t.height(q.x,q.z)
    for(const [x,z,w,d,h] of walls)t.solids.push(solid(q.x+x*c+z*s,q.z-x*s+z*c,w,d,y+h,q.a))
  }
  for(const [x,z,a] of P.bales)if(P.owns(t,x,z)){const g=group(t.g,x,t.height(x,z),z);bale(g,0,0,a);batch(g);t.solids.push(solid(x,z,1.35,1.6,t.height(x,z)+1.6,a));t.keep.push([x,z,2])}
  for(const q of [P.ship,P.grain,P.yard,P.tractor,P.photo,P.grey])if(P.owns(t,q.x,q.z))t.keep.push([q.x,q.z,q.w?q.w/2+6:4])
})

// ---- The corner of grain Kalju left standing, with the ring pressed into it: two draws. season: its colour.
const tones={summer:0xd9b95c,autumn:0xb9975a,winter:0xb7a077,spring:0x8fae55}
// Slivers {x0,x1 along the tuft, m: where the tip is, a: which way the tuft stands}, both ways round, so that either side has the
// ground's light. lying: pressed flat, all to one side.
function slivers(list){
  const pos=[],col=[],nor=[]
  for(const [p,q,r,dark] of list)for(const t of [[p,q,r],[q,p,r]])for(const [k,v] of t.entries()){pos.push(...v);nor.push(0,1,0);const c=k===2?1.1:dark;col.push(c,c,c*.88)}
  const g=new T.BufferGeometry();for(const [name,a] of [['position',pos],['color',col],['normal',nor]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));return g
}
const shapes={}
const tuft=()=>shapes.tuft??=slivers([0,1].flatMap(k=>{
  const a=k*Math.PI/2+.4,c=Math.cos(a)*.62,s=Math.sin(a)*.62
  return [-1,-.62,-.2,.2,.62].map((x,i)=>{const x1=x+.36,m=x+.18+.2*Math.sin(i*4.1+k*2),h=.82+.2*Math.sin(i*2.7+k*3);return [[x*c,0,x*s],[x1*c,0,x1*s],[m*c,h,m*s],.66]})
}))
const lying=()=>shapes.lying??=slivers(Array.from({length:7},(_,i)=>{const x=-.62+i*.2,y=.05+.03*(i%3);return [[x,y,.55],[x+.24,y+.02,.55],[x+.1+.1*Math.sin(i*3),y+.05,-.75],.8]}))
const straw=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
export function grain(season){
  const lists=[[],[]],{x,z,w,d}=P.grain,step=1.15,m=new T.Matrix4(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),v=new T.Vector3(),k=new T.Vector3()
  for(let i=0;i*step<w;i++)for(let j=0;j*step<d;j++){
    const n=Math.sin(i*12.9898+j*78.233)*43758.5453,r=n-Math.floor(n),X=x-w/2+i*step+(r-.5)*.7,Z=z-d/2+j*step+((r*7)%1-.5)*.7,u=Math.hypot(X-P.ring.x,Z-P.ring.z)
    if(Math.abs(u-P.ring.r)>=P.ring.wide&&u>=1.3)lists[0].push([X,Z,r])
  }
  // Pressed down along the ring, all one way round, and a round spot in its middle.
  for(let u=P.ring.r-P.ring.wide+.3;u<P.ring.r+P.ring.wide;u+=.62)for(let a=0,n=Math.round(u*6.3/.85);a<n;a++)lists[1].push([P.ring.x+Math.sin(a/n*6.2832+u)*u,P.ring.z+Math.cos(a/n*6.2832+u)*u,(a*.618+u)%1])
  for(let a=0;a<9;a++)lists[1].push([P.ring.x+Math.sin(a*.7)*.7,P.ring.z+Math.cos(a*.7)*.7,a/9])
  const g=group(outside),paint=new T.Color(tones[season]||tones.summer),c=new T.Color();g.name='Vili'
  for(const [f,list] of lists.entries()){
    const o=new T.InstancedMesh(f?lying():tuft(),straw,list.length)
    for(const [i,[X,Z,r]] of list.entries()){
      q.setFromAxisAngle(up,f?Math.atan2(X-P.ring.x,Z-P.ring.z)+Math.PI/2+(r-.5)*.3:r*6.3)
      m.compose(v.set(X,floor(X,Z)-.02,Z),q,k.set(f?1:1.12,f?1:.88+.3*r,f?1:1.12));o.setMatrixAt(i,m);o.setColorAt(i,c.copy(paint).multiplyScalar(f?.72+.12*r:.86+.24*r))
    }
    o.receiveShadow=true;o.castShadow=false;o.computeBoundingSphere();g.add(o)
  }
  return g
}

// ---- The people. Ordinary clothes of the game with a few pieces of our own on the joints.
const looks={
  ulo:{look:2,at:{model:0,hair:0,hairColor:6,skin:0,gear:0,bag:3,tall:4,mass:5,fit:[7,8,1,10,2,10]},dress({head,body}){
    brim(head,0x5b6b4a,.1,.1,.42);box(body,0x20262e,.02,1.18,-.23,.15,.1,.08);box(body,0x15181c,0,1.4,-.17,.03,.3,.02).rotation.z=.4}},
  hilve:{look:1,at:{model:1,hair:3,hairColor:6,skin:0,gear:0,bag:3,jewel:0,mass:8,fit:[7,6,1,3,2,8]},dress({head,body}){
    orb(head,0xd8455b,0,1.84,.03,.42,.34,.42);box(body,0x20262e,0,1.2,-.22,.24,.12,.1)}},
  kalju:{look:3,at:{model:0,hair:0,hairColor:0,skin:0,gear:0,bag:3,tall:8,mass:14,fit:[10,3,1,3,2,2]},dress({head}){brim(head,0x2f6db3,0,.12,.4)}},
  aino:{look:0,at:{model:1,hair:1,hairColor:6,skin:0,gear:0,bag:3,jewel:0,mass:11,fit:[8,8,3,8,1,10]},dress({head,body}){orb(head,0xf0e4c4,0,1.85,.03,.42,.32,.42);box(body,0xf2efe6,0,.98,-.24,.42,.6,.03)}},
  kask:{look:2,at:{model:0,hair:0,hairColor:6,skin:0,gear:4,bag:3,tall:7,mass:7,fit:[5,5,1,5,1,2]},dress({forearms,body}){box(body,0x2b3038,0,1.27,-.17,.07,.32,.03);clip(forearms[0])}},
  noor:{look:1,at:{model:0,hair:0,hairColor:0,skin:0,gear:4,bag:3,tall:3,mass:3,fit:[5,5,1,5,1,2]},dress({forearms,body}){box(body,0x2b3038,0,1.27,-.17,.07,.32,.03);clip(forearms[0])}}
}
function clip(arm){const c=group(arm,0,-.36,-.12);c.rotation.x=-.5;box(c,0x7a5a3a,0,0,0,.27,.37,.02);box(c,0xf4f2ea,0,-.01,-.015,.23,.31,.01);box(c,metal,0,.17,-.02,.1,.04,.02)}
export function person(id,q,options={}){
  const l=looks[id],g=stand(group(outside,q.x,floor(q.x,q.z),q.z),true);g.name=people[id].name
  const body=figure(g,l.look,l.at),j=body.userData.joints,own={head:group(j.head||j.body),body:group(j.body)}
  l.dress({...own,forearms:j.forearms},g)
  for(const [k,o] of Object.entries(own))if(o.children.length)bake(o,'zurr-'+id+'-'+k)
  const o={id,g,body,j,own:{},look:0,bubble:null,until:0,gait:null,moving:false,a:q.a||0}
  folk(g,{name:people[id].name,model:body,role:true,talk:false,...options});g.rotation.y=o.a;return o
}

// ---- Zurr. Feet at y 0, face to -z, some 1.35 m with the leaves.
const beet=0x9b3f78,pale=0xc98ab0,leaf=0x4f9a4c
export function zurr(parent=outside){
  const g=stand(group(parent),true),inner=group(g),o={id:'zurr',g,inner,legs:[],arms:[],eyes:[],bubble:null,until:0,a:0,high:1.95,phase:0,blink:0}
  g.name='Zurr'
  const trunk=group(inner);orb(trunk,beet,0,.72,0,.8,.86,.74);orb(trunk,beet,0,.98,0,.62,.6,.58);orb(trunk,pale,0,.6,-.09,.6,.52,.6)
  for(const [x,y,z] of [[.3,.95,-.16],[-.32,.7,-.1],[.18,1.14,-.2]])orb(trunk,0x7d2f60,x,y,z,.07,.07,.05)
  bake(trunk,'zurr-trunk')
  // The mouth, wide and level; the eyes far apart.
  o.mouth=box(inner,0x4a1838,0,.83,-.31,.3,.035,.05)
  for(const s of [-1,1]){const e=group(inner,s*.19,1.04,-.235);orb(e,0xfff9e9,0,0,0,.17,.17,.12);orb(e,0x1c1420,0,0,-.05,.08,.09,.05);o.eyes.push(e)}
  o.leaves=group(inner,0,1.24,0);for(const [a,h] of [[0,.34],[2.1,.3],[4.2,.26],[1,.22]]){const l=orb(o.leaves,leaf,Math.sin(a)*.08,h/2,Math.cos(a)*.08,.12,h,.05);l.rotation.set(Math.cos(a)*.5,a,-Math.sin(a)*.5)};bake(o.leaves,'zurr-leaves')
  for(const [x,z] of [[-.2,-.1],[.2,-.1],[0,.2]]){const l=group(inner,x,.36,z);cyl(l,beet,0,-.14,0,.15,.32,.15);orb(l,0x7d2f60,0,-.31,-.05,.23,.13,.3);bake(l,'zurr-leg');o.legs.push(l)}
  for(const s of [-1,1]){const l=group(inner,s*.36,.86,0);cyl(l,beet,0,-.19,0,.1,.4,.1);orb(l,pale,0,-.41,0,.15,.15,.15);const w=group(l);cyl(w,0x3f6fa8,0,-.16,0,.17,.34,.17);cyl(w,0xf2d36b,0,-.32,0,.18,.06,.18);o.arms.push(l);(o.sleeves??=[]).push(w)}
  o.sweater=group(inner);cyl(o.sweater,0x3f6fa8,0,.66,0,.9,.44,.84);cyl(o.sweater,0x3f6fa8,0,.9,0,.76,.1,.7);for(const y of [.52,.72])cyl(o.sweater,0xf2d36b,0,y,0,.912,.06,.852);bake(o.sweater,'zurr-sweater')
  o.hat=hat(inner);o.hat.position.y=1.2
  wear(o,false);return o
}
export function wear(o,on){o.dressed=on;o.hat.visible=o.sweater.visible=on;o.leaves.visible=!on;for(const s of o.sleeves)s.visible=on}
// The hat grandmother knitted: too wide for anybody, with a hole for leaves nobody asked about. Its brim at y 0.
export function hat(g){
  const h=group(g);cyl(h,0xe8d9a8,0,.05,0,.6,.13,.58);cyl(h,0xd98a2b,0,.17,0,.57,.13,.55);cyl(h,0x3f7a6a,0,.27,0,.47,.1,.45);orb(h,0xd98a2b,0,.33,0,.38,.2,.37);orb(h,0xf6efdc,.03,.47,0,.19,.19,.19)
  for(const s of [-1,1]){orb(h,0xe8d9a8,s*.28,-.06,0,.07,.24,.2);cyl(h,0x3f7a6a,s*.29,-.26,0,.025,.22,.025)}
  bake(h,'zurr-hat');return h
}
export function animate(o,dt,speed=0,{chew=false,talk=false,seated=false}={}){
  const t=G.elapsed;o.phase+=dt*(3+speed*4.2);const k=Math.min(1,speed/1.2)
  for(const [i,l] of o.legs.entries()){l.rotation.x=seated?1.2:Math.sin(o.phase+i*2.1)*.65*k;l.visible=!seated}
  o.arms[0].rotation.set(seated?.7:.1+Math.sin(o.phase)*.4*k,0,-.32);o.arms[1].rotation.set(chew?1.9+.18*Math.sin(t*9):seated?.7:.1-Math.sin(o.phase)*.4*k,0,.32)
  o.inner.rotation.z=Math.sin(o.phase*.5)*.07*k;o.inner.scale.y=1+.012*Math.sin(t*2.2)
  o.mouth.scale.y=.035+(chew||talk?.05*Math.abs(Math.sin(t*(chew?9:7))):0)
  if(t>o.blink)o.blink=t+2.2+(o.phase%3);const shut=o.blink-t<.12;for(const e of o.eyes)e.scale.y=shut?.12:1
}

// ---- The ship: one more bale, until it stands on its legs.
export function ship(parent=outside){
  const g=group(parent),body=group(g);g.name='Zurri laev';const o={g,body,parts:{}}
  bale(body,0,0,0,0xdfe8dc);batch(body)
  o.legs=group(g);for(const [x,z] of [[-.6,-.6],[.6,-.6],[0,.75]]){const l=cyl(o.legs,metal,x,.2,z,.09,.75,.09);l.rotation.set(z*.5,0,-x*.5);cyl(o.legs,tin,x*1.35,-.12,z*1.3,.34,.05,.34)}
  o.hatch=box(g,0x37474a,0,.9,-.83,.62,.7,.05);o.window=orb(g,0xffd98a,0,1.02,-.86,.24,.24,.06)
  const c=group(g,1.15,.1,.1);cooler(c);c.scale.setScalar(.62);const d=group(g,-.25,1.62,.1);dish(d);d.scale.setScalar(.9);const f=group(g,.3,1.45,.35);chimney(f)
  Object.assign(o.parts,{cooler:c,dish:d,stove:f});for(const q of Object.values(o.parts)){batch(q);q.visible=false}
  o.forms=[];for(const [x,y,z,a] of [[-.42,.6,-.84,.12],[.45,1.25,-.72,-.2],[0,.42,-.8,.05]]){const p=box(g,0xf6f3e8,x,y,z,.22,.3,.012);p.rotation.set(y>1?-.5:.12,0,a);p.visible=false;o.forms.push(p)}
  return o
}
export function cooler(g){cyl(g,0xcfd6d8,0,.72,0,1,1.05,1);cyl(g,0xb4bdc0,0,1.27,0,1.03,.07,1.03);cyl(g,0xcfd6d8,0,1.36,0,.42,.12,.42);for(const [x,z] of [[-.34,-.34],[.34,-.34],[0,.42]])cyl(g,tin,x,.1,z,.07,.24,.07);box(g,0x4a5a60,0,.75,-.5,.34,.4,.08);box(g,0xd13f3f,.08,.8,-.55,.06,.06,.02)}
export function stove(g){box(g,0x2c2f33,0,.5,0,.72,.8,.72);box(g,0x44494e,0,.42,-.37,.42,.36,.04);box(g,0xf08a2c,0,.42,-.395,.3,.2,.01);for(let i=0;i<9;i++)orb(g,i%2?0x77787a:0x8d8a84,-.22+i%3*.22,.97,-.22+Math.floor(i/3)*.22,.25,.2,.25);cyl(g,0x2c2f33,0,1.35,.24,.16,.8,.16)}
function chimney(g){cyl(g,0x2c2f33,0,.35,0,.17,.9,.17);cyl(g,0x3a3e42,0,.83,0,.27,.06,.27)}
export function logs(g){for(let i=0;i<14;i++){const l=cyl(g,i%3?0xb48a5a:0xa07446,-.5+(i%5)*.25+(i>9?.12:0),.12+Math.floor(i/5)*.21,0,.2,.6,.2);l.rotation.x=Math.PI/2}batch(g)}
// What Ülo has on his bench; each lies on the bench's own height.
export const tries=[{id:'siev',name:'Sõel',x:-.85},{id:'wok',name:'Vokkpann',x:0},{id:'lid',name:'Potikaas',x:.85}]
export function tried(id,g){
  if(id==='siev'){cyl(g,0xc8ced2,0,.07,0,.44,.12,.44);cyl(g,0x8f989d,0,.135,0,.36,.02,.36);box(g,wood,0,.08,.36,.05,.04,.32)}
  if(id==='wok'){cyl(g,0x2b2e31,0,.06,0,.56,.1,.56);cyl(g,0x46494d,0,.115,0,.48,.02,.48);box(g,wood,0,.08,.44,.06,.05,.36)}
  if(id==='lid'){cyl(g,0xb7503f,0,.03,0,.42,.05,.42);orb(g,0x2b2e31,0,.09,0,.08,.08,.08)}
  batch(g)
}
export function greyCar(){const g=group(outside),v=vehicle(g,'Saloon',0x868b90);g.name='Hall auto';g.body=v;return g}
export function kaljuTractor(){const g=group(outside);vehicle(g,'Tractor',0xb8402f);g.name='Kalju traktor';return g}
// ---- The picture. Painted once: a field, a sky, something. blurred as only Ülo's hand can.
let print=null
export function photo(g,wide=.62){
  if(!print){
    const s=document.createElement('canvas');s.width=48;s.height=36;const c=s.getContext('2d')
    c.fillStyle='#aebfc9';c.fillRect(0,0,48,18);c.fillStyle='#b9a660';c.fillRect(0,17,48,19);c.fillStyle='#8f9693';c.fillRect(36,3,7,16);c.fillStyle='#4d5b3e';c.fillRect(0,14,32,4)
    c.fillStyle='#8d4470';c.beginPath();c.ellipse(20,20,5,7,0,0,7);c.fill();c.fillStyle='#4f8a4c';c.fillRect(18,9,4,5);c.fillStyle='#8d4470';c.fillRect(25,14,5,2)
    const b=document.createElement('canvas');b.width=256;b.height=208;const d=b.getContext('2d');d.fillStyle='#f4f1e8';d.fillRect(0,0,256,208);d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high'
    // Drawn small and pulled large, a few times beside itself: blurred without a filter, which not every phone has.
    for(let i=0;i<9;i++){d.globalAlpha=1/(i+1);d.drawImage(s,0,0,48,36,14+(i%3-1)*5,12+(Math.floor(i/3)-1)*5,228,166)}d.globalAlpha=1
    d.fillStyle='#f4f1e8';d.fillRect(0,0,14,208);d.fillRect(242,0,14,208);d.fillRect(0,0,256,12);d.fillRect(0,178,256,30);d.fillStyle='#3b3f45';d.font='italic 20px DM, Arial';d.fillText('tulnukas (vasakul või keskel)',16,199,224)
    const map=new T.CanvasTexture(b);map.colorSpace=T.SRGBColorSpace;print=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  }
  const m=new T.Mesh(photoGeo,print);m.scale.set(wide,wide*208/256,1);m.name='Udune foto';g.add(m);return m
}
const photoGeo=new T.PlaneGeometry()
export {dispose}
