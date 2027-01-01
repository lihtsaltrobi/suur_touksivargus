// B2394: the kind `rist` (mission-rist.js) on the page, the things of the mission on Ristimägi, and a person of a mission's folk seen as a ghost (`ghost: true`).
import {T,box,cyl,orb} from './art.js'
import {heapNear,bedNear} from './mission-rist.js'
import {twigs} from './hiiu-work.js'
import {net,p} from './game.js'

// Pale, and seen through: each part has a skin of its own, since the figure's are shared.
export function ghostly(man,strong=.5){
  man.traverse(c=>{
    if(!c.isMesh)return
    const l=[].concat(c.material).map(w=>{const k=w.clone();k.transparent=true;k.opacity=strong;k.depthWrite=false;k.color?.setHex?.(0xa8f0d0);if(k.emissive)k.emissive.setHex(0x1d5a44);return k})
    c.material=l.length===1?l[0]:l;c.castShadow=false
  });return man
}
const bark=0x8a6a50,pale=0xd9d5c8,grass=0xb3a06a
function twig(g,c,x,y,z,l,w,turn){const m=cyl(g,c,x,y,z,w,l,w);m.rotation.z=turn;return m}
function cross(g,a,b,tie,h=1.15){twig(g,a,0,h/2,0,h,.05,.04);twig(g,b,0,h*.68,.03,h*.56,.042,Math.PI/2+.07);box(g,tie,0,h*.68,.03,.1,.1,.11).rotation.z=.7}
export const ristThings={
  oksapaar(g){const a=cyl(g,bark,0,.06,0,.05,1.1,.05),b=cyl(g,pale,.1,.08,.1,.042,.7,.042);a.rotation.set(0,.4,Math.PI/2);b.rotation.set(0,-.3,Math.PI/2)},
  kand(g){cyl(g,0x7a5c46,0,.24,0,.62,.48,.62);cyl(g,0xcdb088,0,.49,0,.54,.03,.54);for(let i=0;i<4;i++)orb(g,0x6f7f3a,Math.sin(i*1.7)*.33,.08,Math.cos(i*1.7)*.33,.24,.14,.2)},
  oksarist(g){cross(g,bark,pale,grass)},
  laevarist(g){cross(g,0x77624e,0x67533f,0x6f7f3a,1.5);for(const s of [-1,1])orb(g,0x6f7f3a,s*.12,.05,.05,.3,.12,.24)}, // old, in moss
  // His: sawn boards, orange line, a rescuer's knot, and what hangs on it.
  kandirist(g){
    box(g,0x8c8579,0,.72,0,.1,1.5,.06);box(g,0x8c8579,0,1.06,.04,.74,.1,.05);for(let i=0;i<3;i++)cyl(g,0xe8762c,0,1+.06*i,.02,.17,.04,.17)
    const r=cyl(g,0xe8762c,.3,.84,.07,.02,.38,.02);void r;const ringed=new T.Mesh(new T.TorusGeometry(.05,.012,6,14),new T.MeshStandardMaterial({color:0xc9a13b,roughness:.5,metalness:.4}));ringed.position.set(.3,.61,.07);g.add(ringed);box(g,0xc9a13b,.3,.48,.07,.028,.2,.02);box(g,0xc9a13b,.33,.4,.07,.06,.03,.02);box(g,0xc9a13b,.33,.45,.07,.045,.025,.02)
  }
}
// The page's own twigs and cross are the hill's; told once each, and again if the server did not hear it.
export const ristDoes=t=>{
  let told='',at=0,was
  const key=q=>q?q.slice(0,3).join():''
  return {rist:{
    line:(s,d)=>s.set.length?'pandud '+s.set.length:'',
    prompt(s,d){
      const h=twigs(),now=net.now(),k=key(h.mine),run=t.run();if(was?.run!==run||was.d!==d){was={run,d,k:null};told=''}
      if(was.k===null&&h.ready)was.k=k
      const say=h.sticks!==null?'take':was.k!==null&&k&&k!==was.k?'set':'';if(say&&!(say==='take'?s.took:s.set).includes(t.m())&&(say!==told||now-at>3000)){told=say;at=now;t.act({do:say})}
      return false // the hill has its own words
    },
    goal:(s,d)=>s.set.includes(t.m())?null:twigs().sticks===null?heapNear(p):bedNear(p)
  }}
}
