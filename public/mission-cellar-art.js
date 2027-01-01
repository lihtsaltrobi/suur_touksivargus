// B2394: how the kind `cellar` (mission-cellar.js) looks: a cellar of brick vaults that stands there for those who are in the chase only, its doors, what is kept in each room,
// the runner with his lantern, and the baron's green light where he saw him last, seen through the walls; its words and what E does.
import {T,group,box,cyl,orb,sign,bake,dispose} from './art.js'
import {C,doors,doorAt,across,roomAt,roomOf,place,clear} from './mission-cellar.js'
import {rival,sample} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {fires} from './light-kit.js'
import {halo} from './mission-isle-art.js'
import {solid} from './shapes.js'
import * as sound from './sound.js'
import {G,p,net,outside,distance,floor,onFrame,testApi} from './game.js'
const brick=0x9c6450,mortar=0x7d5142,lime=0xd9d0bd,flag=0x6e6a64,wood=0x7a5636,dark=0x4b3524,iron=0x33363a,L=C.cols*C.w,D=C.rows*C.h
let here=null // the cellar one is in: its walls, its ceiling
// After rides.js has gathered the walls (200): these are there for its guests alone.
onFrame(201.4,()=>{
  const inside=!!here&&roomOf(here.d,p)>=0;G.cellar=inside;if(here)here.g.visible=inside // from above there is only the court (prompts.js: nothing is sprayed on these walls)
  if(!inside)return
  G.quick=G.elapsed
  // The step puts one on the court's ground, and that is lower here and there than the cellar's floor: up onto it, or the floor holds one as a wall does.
  if(p.y<here.y)p.y=here.y
  G.walls.push(...here.walls)
  here.doors.forEach((q,k)=>{
    if(!q.shut)return
    // One who stands in the door as it shuts is moved to the side one is on, or the leaf would hold one fast.
    const to=clear(here.d,k,p);if(to)Object.assign(p,to)
    G.walls.push(q.wall)
  })
  G.lids=(G.lids||[]).concat(here.lid)
})

// ---- What is kept in a room, by its number; u, v: its corner, sx, sz: which way the room lies from there.
const shelf=(g,w,rows,put)=>{for(const x of [-w/2,w/2])box(g,dark,x,.95,0,.07,1.9,.42);for(let r=0;r<rows;r++){const y=.3+r*.52;box(g,wood,0,y,0,w,.05,.42);put(r,y+.025)}}
const jars=(c,lid)=>g=>shelf(g,1.7,3,(r,y)=>{for(let i=0;i<5;i++){cyl(g,c[(i+r)%c.length],-.66+i*.33,y+.13,0,.2,.25,.2);cyl(g,lid,-.66+i*.33,y+.28,0,.21,.04,.21)}})
const crates=(c,r=.1)=>g=>{for(const [x,y,z] of [[-.5,0,0],[.5,0,.05],[0,.56,0]]){box(g,wood,x,y+.26,z,.9,.5,.66);for(let i=0;i<8;i++)orb(g,c[i%c.length],x-.33+(i%4)*.22,y+.53,z-.15+Math.floor(i/4)*.3,r*2,r*2,r*2)}}
const casks=g=>{for(const [x,y] of [[-.5,.42],[.5,.42],[0,1.18]]){const b=group(g,x,y,0);b.rotation.x=Math.PI/2;cyl(b,wood,0,0,0,.84,1,.84);for(const e of [-.34,.34])cyl(b,iron,0,e,0,.87,.06,.87);cyl(b,dark,0,.51,0,.1,.04,.1)}}
const kept=[
  ['ÕUNAD',crates([0xb8332c,0xc9a13b])],['MOOS',jars([0x8c1f3a,0x5a1f4d,0xb5452a],0xe9e2cf)],['VEIN',casks],['PORTREED',g=>{for(let i=0;i<3;i++){const o=group(g,-.7+i*.7,.55,.02*i);o.rotation.x=-.18;box(o,0xb08a3a,0,0,0,.62,.95,.06);box(o,0x2f3b33,0,0,.035,.48,.8,.02);orb(o,0xd9b596,0,.12,.05,.2,.25,.04);box(o,i%2?0x6d2b31:0x33415e,0,-.2,.05,.34,.3,.03)}}],['SUUSAD',g=>{for(let i=0;i<5;i++){const s=box(g,[0xc9a13b,0x8c3b2f,0x40617a][i%3],-.7+i*.33,1.05,0,.1,2.1,.03);s.rotation.z=.05*(i-2)}}],
  ['KAPSAS',g=>{for(const x of [-.55,.55]){cyl(g,wood,x,.45,0,.9,.9,.9);cyl(g,iron,x,.7,0,.93,.06,.93);cyl(g,0xcfd6a4,x,.88,0,.78,.06,.78)}}],['SIBUL',crates([0xc98a3b,0xa8662c],.09)],['KOMPOTT',jars([0xd9a53b,0xc9603b,0xe0c070],0x8a8f94)],['PUUD',g=>{for(let r=0;r<4;r++)for(let i=0;i<6-r%2;i++){const l=cyl(g,i%2?0x8a6742:0x775636,-.75+i*.3+(r%2)*.15,.16+r*.27,0,.27,.8,.27);l.rotation.x=Math.PI/2}}],['KLAVER',g=>{box(g,0x1d1a1a,0,.6,0,1.6,1.2,.6);box(g,0x1d1a1a,0,.72,.42,1.6,.09,.3);box(g,0xf4f0e6,0,.775,.44,1.4,.02,.2);for(let i=0;i<9;i++)box(g,0x1d1a1a,-.6+i*.15,.79,.4,.05,.02,.11)}],
  ['KARTUL',g=>{for(const x of [-.45,.4]){orb(g,0xa48a5c,x,.38,0,.8,.8,.7);cyl(g,0xa48a5c,x,.78,0,.3,.16,.3)}for(let i=0;i<7;i++)orb(g,0x9a7b4c,-.7+i*.22,.08,.42+.06*(i%3),.17,.14,.15)}],['SEEP',crates([0xe3dcc0,0xcbbf98],.08)],['LATERNAD',g=>shelf(g,1.7,3,(r,y)=>{for(let i=0;i<4;i++){cyl(g,0x8a6a2f,-.6+i*.4,y+.03,0,.2,.05,.2);cyl(g,0xb9c4bd,-.6+i*.4,y+.15,0,.14,.2,.14);cyl(g,0x8a6a2f,-.6+i*.4,y+.28,0,.2,.05,.2)}})],['LUMEKELK',g=>{const k=group(g,0,.2,0);k.rotation.z=.08;for(const z of [-.26,.26])box(k,0xa8432f,0,0,z,1.5,.06,.06);for(let i=0;i<5;i++)box(k,wood,-.55+i*.27,.2,0,.16,.04,.62);box(g,0x40617a,0,1.1,-.1,1.1,.09,.3)}],['MÕISA NÕUD',g=>shelf(g,1.7,3,(r,y)=>{for(let i=0;i<6;i++){const q=cyl(g,i%2?0xf2f2ee:0xb9cbdc,-.68+i*.27,y+.16,.02,.3,.03,.3);q.rotation.x=1.35}})]
]
function built(d){
  // The floor is level, over the highest of the ground there.
  let y=-1e9;for(let i=0;i<=6;i++)for(let j=0;j<=4;j++){const q=place(d,(i/6-.5)*L,(j/4-.5)*D),h=floor(q.x,q.z);if(h>y&&h<p.y+3)y=h}
  y+=.05
  const g=group(outside,d.at.x,y,d.at.z,d.at.a),walls=[],names=[],H=C.high,W=C.wall,ca=d.at.a
  const wall=(u,v,w,t,h=H)=>{const q=place(d,u,v);walls.push(solid(q.x,q.z,w,t,y+h,ca))}
  const face=(u,v,w,t)=>{box(g,brick,u,H/2,v,w,H,t);box(g,lime,u,.45,v,w+(w>t?0:.05),.9,t+(w>t?.05:0));wall(u,v,w,t)}
  box(g,flag,0,-.2,0,L+W,.4,D+W)
  for(let i=0;i<60;i++){const u=((i*37)%100/100-.5)*(L-1),v=((i*61)%100/100-.5)*(D-1);box(g,i%2?0x7a756d:0x625e58,u,.006,v,1+.5*(i%3),.02,.7+.3*(i%2))}
  for(const s of [-1,1]){face(0,s*D/2,L+W,W);face(s*L/2,0,W,D+W)}
  // Between the rooms: the whole wall, or one with a door in it, a lintel over that.
  const open=new Set(doors.map(q=>q.join('-'))),half=(len,gate)=>(len-gate)/2
  for(let r=0;r<C.rows;r++)for(let c=0;c<C.cols;c++){
    const i=c+r*C.cols,[u,v]=roomAt(i)
    if(c<C.cols-1){const x=u+C.w/2;if(open.has(i+'-'+(i+1))){const l=half(C.h,C.gate);for(const s of [-1,1])face(x,v+s*(C.gate+l)/2,W,l);box(g,mortar,x,H-.28,v,W+.04,.56,C.gate+.1)}else face(x,v,W,C.h)}
    if(r<C.rows-1){const z=v+C.h/2;if(open.has(i+'-'+(i+C.cols))){const l=half(C.w,C.gate);for(const s of [-1,1])face(u+s*(C.gate+l)/2,z,l,W);box(g,mortar,u,H-.28,z,C.gate+.1,.56,W+.04)}else face(u,z,C.w,W)}
    // The vault: four slopes up to a keystone, ribs on the corners.
    for(const s of [-1,1]){const a=box(g,lime,u+s*C.w*.34,H-.05,v,C.w*.4,.1,C.h);a.rotation.z=s*-.32;const b=box(g,mortar,u,H-.1,v+s*C.h*.36,C.w*.5,.1,C.h*.3);b.rotation.x=s*.3}
    // What is kept there stands in the corner, where no way goes; its name on the wall above.
    const [name,make]=kept[i],cu=u+(c%2?-1:1)*(C.w/2-1.35),up=r<2?-1:1,cv=v+up*(C.h/2-.6),o=group(g,cu,0,cv,up>0?Math.PI:0);make(o);wall(cu,cv,1.9,.8,1.1)
    names.push([name,cu,cv,up>0?Math.PI:0])
  }
  box(g,0x3a302a,0,H+.3,0,L+W,.3,D+W) // over it all: no sky
  const lid=(()=>{const q=solid(d.at.x,d.at.z,L+W,D+W,y+H+.4,ca);q.base=y+H-.05;const r=Math.hypot(L,D)/2;return Object.assign(q,{minX:q.x-r,maxX:q.x+r,minZ:q.z-r,maxZ:q.z+r})})()
  const ground=solid(d.at.x,d.at.z,L+W,D+W,y,ca);walls.push(ground)
  bake(g,'cellar')
  for(const [name,u,v,a] of names){const o=group(g,u,0,v,a);sign(o,name,0,2.12,-.36,1.5,.34,'#e9e2cf','#3b2c22')} // after it: what is baked has no writing
  // The doors: their hinge at the side of the gate; open they lie along the wall.
  const leaf=doors.map((q,k)=>{
    const [u,v]=doorAt(k),long=across(k),w=C.gate,h=group(g,u+(long?0:-w/2),0,v+(long?-w/2:0),long?-Math.PI/2:0),o=group(h)
    for(let i=0;i<5;i++)box(o,i%2?0x6b4a2f:wood,.17+i*.34,1.08,0,.33,2.14,.07);for(const e of [.5,1.65])box(o,iron,w/2,e,0,w-.1,.09,.1);orb(o,iron,w-.18,1.05,.07,.1,.1,.1);bake(o,'cellar:door')
    const at=place(d,u,v);return {o,k:1,shut:false,at,wall:solid(at.x,at.z,long?.14:w,long?w:.14,y+2.2,ca)}
  })
  return {d,y,g,walls,lid,doors:leaf}
}

export const cellarArts={cellar({d}){
  const lamp=()=>{const q={x:0,y:0,z:0,foot:0,r:1,g:.7,b:.36,power:0,reach:11};fires.add(q);return q},candles=[lamp(),lamp(),lamp()],runs=[];let last=0,own=null,got=-1
  return {
    cast:()=>runs.filter(Boolean).map((c,i)=>({i,x:c.g.position.x,z:c.g.position.z})),from:i=>runs[i]?.g.position,
    draw(s,now,time){
      const dt=Math.min(.1,Math.max(.001,time-last));last=time
      if(!own){if(distance(d.at)>70)return;own=here=built(d)}
      const y=own.y
      s.shut.forEach((on,i)=>{const q=own.doors[i];if(q.shut!==!!on){q.shut=!!on;if(distance(q.at)<30)sound.thud(on?1.6:.8)}q.k+=((on?0:1)-q.k)*Math.min(1,dt*11);q.o.rotation.y=-1.62*q.k})
      // A candle burns in the three rooms nearest to one; the others are dark.
      const near=Array.from({length:C.cols*C.rows},(_,i)=>place(d,...roomAt(i))).sort((a,b)=>distance(a)-distance(b));candles.forEach((q,i)=>Object.assign(q,{x:near[i].x,y:y+2,z:near[i].z,foot:y,power:(i?26:42)*(1+.08*Math.sin(time*9+i*2))}))
      s.r.forEach(([n,room,slip],i)=>{
        const q=sample(i,now,dt);if(!q)return
        const c=runs[i]??=(()=>{const c=rival(d.names[i],i,{dress:'suvi'});c.coat=box(c.actor,0xe8762c,0,1.1,0,.56,.56,.36);c.hat=box(c.actor,0x2b3a55,0,1.78,0,.34,.16,.36);c.light=lamp();c.ghost=halo(0x1fe07c);c.ghost.material.depthTest=false;c.ghost.renderOrder=9;outside.add(c.ghost);return c})()
        c.g.position.set(q.x,y,q.z);c.g.rotation.y=q.a;stepNpc(c.pose,time,i);c.coat.visible=n<1;c.hat.visible=n<2
        const j=c.actor.userData.joints;if(n>=C.grips)for(const k of [0,1]){j.arms[k].rotation.set(2.7,0,k?.25:-.25);j.forearms[k].rotation.set(.2,0,0)}else if(q.st==='work'){j.legs[1].rotation.x=.9+.7*Math.sin(time*9);j.arms[0].rotation.set(.9,0,-.3)}
        Object.assign(c.light,{x:q.x,y:y+1.1,z:q.z,foot:y,power:n>=C.grips?24:48*(1+.1*Math.sin(time*13))})
        // Where the baron saw him last: a green light that no wall hides.
        const seen=room>=0&&n<C.grips;c.ghost.visible=seen;if(seen){const at=place(d,...roomAt(room));c.ghost.position.set(at.x,y+1.5+.12*Math.sin(time*2),at.z);c.ghost.scale.setScalar(3.4+.3*Math.sin(time*3));c.ghost.material.opacity=roomOf(d,p)===room?.15:.7}
      })
      const all=s.r.reduce((a,q)=>a+q[0],0);if(got>=0&&all>got){sound.ping();sound.thud(1)}got=all
    },
    clear(){if(here===own){here=null;G.cellar=false}for(const q of candles)fires.delete(q);for(const c of runs)if(c){fires.delete(c.light);c.ghost.removeFromParent();c.ghost.material.dispose();dispose(c.g)}if(own)dispose(own.g)}
  }
}}

// ---- The words.
export const cellarDoes=(t,ask)=>({cellar:{
  line(s,d){
    const left=Math.max(0,Math.ceil((s.until-net.now())/1000)),r=s.r.filter(q=>q[0]<C.grips),on=r.find(q=>q[1]>=0),shut=s.shut.filter(Boolean).length
    return [s.r.length>1?(s.r.length-r.length)+'/'+s.r.length:'',on?'parun näeb teda '+d.rooms[on[1]]:'',shut?'uksi kinni '+shut:'pane uksi kinni',Math.floor(left/60)+':'+String(left%60).padStart(2,'0')].filter(Boolean).join(' · ')
  },
  prompt(s,d){
    const now=net.now();let k=-1,l=C.grip
    for(let i=0;i<s.r.length;i++){if(s.r[i][0]>=C.grips||now<s.r[i][2])continue;const q=sample(i,now,0),n=q?distance(q):99;if(n<l){l=n;k=i}}
    if(k>=0)return ask('E','Haara kinni',()=>t.act({do:'grab',i:k}))
    const i=t.near(doors.map((_,i)=>place(d,...doorAt(i))),C.reach);return i>=0&&ask('E',s.shut[i]?'Tee uks lahti':'Pane uks kinni',()=>t.act({do:'door',i}))
  },
  goal(s,d){const r=s.r.find(q=>q[0]<C.grips&&q[1]>=0);return r?place(d,...roomAt(r[1])):null}
}})
testApi({cellar:{get on(){return !!here},get y(){return here?.y}}})
