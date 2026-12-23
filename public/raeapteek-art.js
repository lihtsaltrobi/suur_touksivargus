// B1473: Raeapteek's door on the old-town house at Raekoja plats 11 and its small vaulted shop: dark oak
// shelves of apothecary jars, the counter, a dried crocodile in a glass case and one under the vault.
import {T,group,box,orb,cyl,sign,batch} from './art.js'
import {door} from './raeapteek-rules.js'
import {place} from './furniture-model.js'
import {counter,shelves as rack} from './furniture-set.js'

const oak=0x3a2516,darkOak=0x2a1a10,stone=0xd2c7ab,brass=0xc9a45a,plaster=0xe9dfc6,hide=0x6b6436,belly=0x9a9058
const glass=()=>new T.MeshStandardMaterial({color:0xd8eef2,transparent:true,opacity:.2,roughness:.08,metalness:.1,depthWrite:false})
// A dried crocodile, nose to local +z, about 1.8 m long at s=1: knobbly back, splayed legs, a tapering tail.
export function crocodile(g,x,y,z,a,s=1){
  const c=group(g,x,y,z,a);c.scale.setScalar(s)
  orb(c,hide,0,.13,.05,.42,.22,.8)
  orb(c,belly,0,.07,.05,.36,.1,.7)
  box(c,hide,0,.12,.55,.24,.14,.36);box(c,hide,0,.1,.82,.15,.09,.3)
  for(const d of [-1,1]){orb(c,0xd8c070,d*.07,.21,.5,.05,.05,.05);box(c,0xe8e0c0,d*.07,.07,.82,.01,.03,.26)}
  for(let i=0;i<7;i++)orb(c,0x4f4a28,0,.24-i*.012,.35-i*.14,.12-i*.008,.06,.1)
  for(let i=0;i<6;i++)cyl(c,hide,0,.11-i*.008,-.38-i*.14,.22-i*.032,.12-i*.012,.16).rotation.x=Math.PI/2
  for(const d of [-1,1])for(const v of [.3,-.25]){
    const leg=box(c,hide,d*.24,.06,v,.22,.05,.07);leg.rotation.y=d*(v>0?-.5:.5)
    box(c,hide,d*.36,.03,v+(v>0?.06:-.06),.09,.03,.1)
  }
  return c
}
// One jar: white faience with a blue band and a gold label, or brown glass with a cork.
function jar(g,x,y,z,k){
  if(k%3===2){cyl(g,0x5a3214,x,y+.13,z,.13,.26,.13);cyl(g,0x8a6a48,x,y+.29,z,.06,.06,.06);return}
  cyl(g,0xf2ede0,x,y+.14,z,.19,.28,.19);cyl(g,k%3?0x2f5a8a:0x3d6b4a,x,y+.17,z,.2,.06,.2)
  orb(g,0xf2ede0,x,y+.3,z,.14,.06,.14);box(g,brass,x,y+.11,z+.095,.08,.05,.01)
}
// The front on the plaza wall; local +z points to the plaza, the wall is at z=-1.1.
export function raeapteekFront(t){
  const y=t.height(door.x,door.z),g=group(t.g,door.x,y,door.z,door.a);g.name='Raeapteek'
  t.keep.push([door.x,door.z,4])
  // A limestone portal with a round arch, the oak double door and two steps up from the cobbles.
  box(g,stone,0,1.55,-1.07,2.5,3.1,.1)
  const arch=cyl(g,stone,0,2.55,-1.04,2.3,.1,2.3);arch.rotation.x=Math.PI/2
  const fan=cyl(g,0x24303a,0,2.55,-1.0,1.6,.06,1.6);fan.rotation.x=Math.PI/2
  for(const d of [-.3,0,.3]){const r=box(g,stone,d,2.8,-.97,.05,.6,.02);r.rotation.z=-d*1.6}
  box(g,darkOak,0,1.27,-.99,1.6,2.54,.06)
  for(const d of [-1,1]){
    box(g,oak,d*.4,1.27,-.955,.72,2.4,.03)
    for(const v of [.75,1.75])box(g,darkOak,d*.4,v,-.935,.56,.7,.02)
    orb(g,brass,d*.12,1.15,-.92,.08,.08,.08)
  }
  box(g,stone,0,.08,-.7,2.6,.16,.8);box(g,stone,0,.2,-.85,2.2,.12,.5)
  // The name board above the arch and a hanging plaque on an iron arm.
  box(g,brass,0,3.68,-1.03,3.7,.74,.06)
  sign(g,'RAEAPTEEK',0,3.68,-.99,3.56,.62,'#1f2a1c','#e8c66a')
  const arm=group(g,2.05,3.05,-1.05);box(arm,0x1c1c1c,0,0,.5,.05,.05,1);box(arm,0x1c1c1c,0,-.22,.25,.04,.04,.6).rotation.x=-.75
  box(arm,0x1f2a1c,0,-.45,.75,.04,.62,.62)
  for(const d of [-1,1])sign(arm,'1422',d*.025,-.45,.75,.56,.36,'#1f2a1c','#e8c66a').rotation.y=d*Math.PI/2
  // Small display windows with jars, and a lantern each side of the portal.
  for(const d of [-1,1]){
    const x=d*2.25
    box(g,oak,x,1.55,-1.04,1.1,1.5,.08);box(g,0x2d3b40,x,1.55,-1,.92,1.32,.02);box(g,oak,x,.85,-.95,1.2,.08,.22)
    for(let i=0;i<3;i++)jar(g,x-.3+i*.3,.89,-1.02,i+(d>0?1:0))
    box(g,oak,x,1.55,-.985,.04,1.32,.02)
    box(g,0x1c1c1c,d*1.45,2.35,-.85,.05,.05,.4);box(g,0x1c1c1c,d*1.45,2.2,-.68,.2,.3,.2);orb(g,0xffd58a,d*1.45,2.2,-.68,.14,.22,.14)
  }
  return {x:door.x,y,z:door.z,a:door.a,building:true}
}
// The shop: 11 × 11 m like the other shops (shops.js visit), the counter at -z and the plaza door at +z.
export function raeapteekRoom(w,s,solid){
  const g=w.root
  box(g,0x4a3626,0,-.12,0,11,.24,11)
  for(let i=0;i<11;i++)box(g,i%2?0x3f2c1e:0x4d3828,-5+i,.005,0,.96,.01,10.6)
  for(const d of [-1,1]){w.wall(5.3*d,0,.4,11,4,plaster);w.wall(0,5.3*d,11,.4,4,plaster)}
  // A whitewashed vault on dark ribs, and oak panelling up to the dado.
  box(g,plaster,0,4.05,0,11,.1,11)
  for(const z of [-4,-1.3,1.3,4]){box(g,0x8c7a60,0,3.9,z,10.6,.2,.22);for(const d of [-1,1]){const r=box(g,0x8c7a60,d*4.6,3.55,z,1.6,.2,.22);r.rotation.z=d*.5}}
  for(const d of [-1,1]){box(g,oak,d*5.08,.6,0,.05,1.2,10.6);box(g,oak,0,.6,d*5.08,10.6,1.2,.05);box(g,brass,d*5.05,1.22,0,.03,.04,10.6)}
  // Tall shelves behind the counter and along both side walls, rows of jars on every board.
  const shelves=(x,z,a,wide)=>{
    const sh=group(g,x,0,z,a)
    // The run of shelves is the shared one (furniture-set.js); cupboard doors below, a cornice on top, a jar every 34 cm.
    const n=Math.round(wide/1.1);rack(sh,0,.21,wide,3.2,.46,{levels:[.77,1.39,2.01,2.63],frame:oak,back:darkOak,board:oak,rail:brass,from:.21,goods:(o,u,y,z,r)=>{
      const k=Math.round((u+wide/2)/.34)+r
      if(k%3===2)place(o,'bottle',{x:u,y,z:z-.03,scale:[1.6,.95,1.6],colours:{glass:0x6b3f1c,cap:0x8a6a48,label:0xf2ede0}})
      else place(o,'jar',{x:u,y,z:z-.03,scale:1.08,colours:{band:k%3?0x2f5a8a:0x3d6b4a}})
      return .34
    }})
    for(let i=0;i<n;i++)place(sh,'unit',{x:(i+.5)*wide/n-wide/2,z:.2,scale:[wide/n-.02,.72,.5],colours:{plinth:0x2a1c12,body:darkOak,top:oak,trim:brass,panel:oak}})
    box(sh,oak,0,3.25,.22,wide+.2,.12,.5)
  }
  shelves(0,-5.08,0,8)
  for(const d of [-1,1]){shelves(d*5.08,-1.2,-d*Math.PI/2,3.2);w.solids.push(solid(d*4.85,-1.2,.5,3.2,3.2))}
  w.solids.push(solid(0,-4.85,8,.5,3.2))
  sign(g,'RAEAPTEEK',0,3.6,-4.8,3.6,.5,'#1f2a1c','#e8c66a')
  sign(g,'PLATSILE · X',0,2.6,5.05,2.6,.46,'#1f2a1c','#e8c66a').rotation.y=Math.PI
  box(g,darkOak,0,1.2,5.08,1.6,2.4,.06);for(const d of [-1,1])box(g,oak,d*.4,1.2,5.04,.7,2.3,.03);orb(g,brass,.12,1.1,5.0,.08,.08,.08)
  // The counter: oak with a brass rail, a balance, a mortar and the prescription book; the apothecary behind it.
  w.wall(0,-3.6,4.4,1,1.05,null);counter(g,0,-3.6,4.5,1.06,1.13,{body:oak,top:0x5a3a22,trim:brass,n:6})
  const scale=group(g,-1.3,1.13,-3.7);cyl(scale,brass,0,.02,0,.24,.04,.24);cyl(scale,brass,0,.3,0,.03,.56,.03);box(scale,brass,0,.58,0,.6,.03,.03)
  for(const d of [-1,1]){cyl(scale,brass,d*.28,.42,0,.18,.03,.18);box(scale,brass,d*.28,.5,0,.005,.16,.005)}
  cyl(g,0xb8b0a0,.4,1.21,-3.5,.22,.16,.22);cyl(g,0x8a8070,.48,1.33,-3.5,.04,.26,.04).rotation.z=-.4
  box(g,0x5a1f1a,1.3,1.16,-3.55,.5,.06,.36);box(g,0xf3ead2,1.3,1.195,-3.55,.44,.02,.32)
  // B1524: the pharmacist behind the counter is staff.js's (staff-rules.js clerkOf).
  sign(g,'ANNO 1422',0,.6,-3.05,1.8,.3,'#1f2a1c','#e8c66a')
  // The old cures in labelled jars on the counter's end: bees, hooves, hedgehogs, worm oil, the white droppings.
  ;['MESILASED','KABJAD','SIILID','USSIÕLI','FEKAALID'].forEach((l,i)=>{const x=-2.05+i*.2;jar(g,x,1.13,-3.35,i);sign(g,l,x,1.62,-3.27,.19,.07,'#f2ede0','#3a2516').rotation.z=Math.PI/2})
  // The crocodile for sale, lying in a glass case on an oak table by the left wall.
  const cx=-3.3,cz=1.6
  w.wall(cx,cz,1.1,2.4,.85,null);counter(g,cx,cz,2.44,1.14,.905,{a:Math.PI/2,body:oak,top:0x5a3a22,trim:brass})
  for(const [dx,dz] of [[-.52,-1.17],[.52,-1.17],[-.52,1.17],[.52,1.17]])box(g,brass,cx+dx,1.28,cz+dz,.04,.8,.04)
  box(g,brass,cx,1.68,cz,1.08,.04,2.38)
  crocodile(g,cx,.91,cz,0,.95)
  sign(g,'KUIVATATUD KROKODILL · €120',cx+.6,.55,cz,2,.26,'#1f2a1c','#e8c66a').rotation.y=Math.PI/2
  // And the old one under the vault, on two chains, as pharmacies hung them to show their learning.
  const hung=crocodile(g,1.6,3.05,.6,Math.PI*.55,1.1);hung.rotation.z=.08
  for(const z of [-.6,.6])cyl(g,0x2a2a2a,1.6+Math.sin(Math.PI*.55)*z*1.1,3.55,.6+Math.cos(Math.PI*.55)*z*1.1,.02,.9,.02)
  // Warm lamps under the vault.
  for(const [x,z] of [[-2.6,-2],[2.6,-2],[-2.6,2.4],[2.6,2.4]]){cyl(g,0x1c1c1c,x,3.65,z,.02,.7,.02);orb(g,0xffd58a,x,3.25,z,.26,.32,.26)}
  batch(g)
  // The case's glass goes in after batching, so it stays see-through.
  const pane=new T.Mesh(new T.BoxGeometry(1.06,.78,2.36),glass());pane.position.set(cx,1.28,cz);pane.renderOrder=2;g.add(pane)
}
