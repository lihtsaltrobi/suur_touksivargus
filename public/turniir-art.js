// B2034: the tournament ground before the Viru Gate: sand on the cobbles, a rope on short posts with an opening in both short
// sides, four pennons, a rack of arms and the board, all laid by the tile that holds them; and what the fighters hold: a
// sword and a shield on the joints turniir-pose.js moves, for whoever hangs them there to bake to one mesh each. The knights' and the herald's clothes too.
import {T,group,box,cyl,orb,spire,piece,sign,batch,bake} from './art.js'
import {now} from './season.js'
import {floors} from './clearings.js'
import {post,slab} from './props-rules.js'
import {looks} from './vargamae-people.js'
import {ring,world,knights,hours} from './turniir-rules.js'

const steel=0xaeb6bf,dark=0x6d757e,leather=0x5a3b24,gold=0xd9a93a,hemp=0xc9b07a,red=0xb3262b,blue=0x2b57a5,cream=0xf3ead2,wood=0x7a5a3a
export const owns=t=>Math.round(ring.x/300)*300===t.x&&Math.round(ring.z/300)*300===t.z
// The posts of the rope, u along the ring: five along each long side, the short sides' two beside their opening.
export const posts=[]
for(const v of [-ring.v,ring.v])for(let i=0;i<5;i++)posts.push([-ring.u+i*ring.u/2,v])
for(const u of [-ring.u,ring.u])for(const v of [-ring.gate,ring.gate])posts.push([u,v])
// The pieces of rope between them: [u,v] to [u,v].
export const ropes=[]
for(const v of [-ring.v,ring.v])for(let i=0;i<4;i++)ropes.push([[-ring.u+i*ring.u/2,v],[-ring.u+(i+1)*ring.u/2,v]])
for(const u of [-ring.u,ring.u])for(const e of [-1,1])ropes.push([[u,e*ring.gate],[u,e*ring.v]])
export const gates=[-1,1].map(e=>[[e*ring.u,-ring.gate],[e*ring.u,ring.gate]])
export const board={u:3.1,v:-3.25},rack={u:4.95,v:-2.35}
const HIGH=1.02
const along=(g,color,[a,b],y,thick)=>{const u=b[0]-a[0],v=b[1]-a[1],o=box(g,color,(a[0]+b[0])/2,y,(a[1]+b[1])/2,thick,thick,Math.hypot(u,v));o.rotation.y=Math.atan2(u,v);return o}
export const rope=(g,line,y)=>{for(const h of [.5,.92])along(g,hemp,line,y+h,.045)}
export function ropeSolid([a,b],base){const p=world(...a),q=world(...b),r={u:(a[0]+b[0])/2,v:(a[1]+b[1])/2},m=world(r.u,r.v);return slab(m.x,m.z,.12,Math.hypot(q.x-p.x,q.z-p.z),base+HIGH-.05,Math.atan2(q.x-p.x,q.z-p.z))}

floors.push(t=>{
  if(!owns(t))return
  t.keep.push([ring.x,ring.z,5.6]);for(const u of [-6,6]){const q=world(u,0);t.keep.push([q.x,q.z,2.4])}
  const base=t.height(ring.x,ring.z),g=group(t.g,ring.x,base,ring.z,ring.a),y=(u,v)=>{const q=world(u,v);return t.height(q.x,q.z)-base}
  const stands=(u,v,r,h)=>{const q=world(u,v);t.props.push(post(q.x,q.z,r,base+y(u,v)+h))}
  sand(g,y)
  posts.forEach(([u,v],i)=>{
    const b=y(u,v),corner=Math.abs(u)===ring.u&&Math.abs(v)===ring.v
    if(corner)return
    cyl(g,i%2?cream:red,u,b+HIGH/2-.1,v,.1,HIGH+.2,.1);orb(g,gold,u,b+HIGH+.05,v,.13,.13,.13);stands(u,v,.07,HIGH)
  })
  for(const [i,[u,v]] of [[-ring.u,-ring.v],[ring.u,-ring.v],[ring.u,ring.v],[-ring.u,ring.v]].entries()){
    const b=y(u,v),c=i%2?blue:red
    cyl(g,wood,u,b+1.65,v,.09,3.5,.09);orb(g,gold,u,b+3.44,v,.14,.14,.14);stands(u,v,.07,3.4)
    // A pennon: a flat cone lying on its side, a stripe of the other colour along it.
    spire(g,c,u+.52,b+3.08,v,.56,1,.03).rotation.z=-Math.PI/2
    spire(g,cream,u+.4,b+3.08,v,.22,.76,.045).rotation.z=-Math.PI/2
  }
  for(const line of ropes){const m=y((line[0][0]+line[1][0])/2,(line[0][1]+line[1][1])/2);rope(g,line,m);t.props.push(ropeSolid(line,base+m))}
  // The rack: two swords, a spare shield, a helmet nobody has fetched.
  {
    const {u,v}=rack,b=y(u,v)
    for(const e of [-1,1]){cyl(g,wood,u+e*.6,b+.55,v,.07,1.1,.07);box(g,wood,u+e*.6,b+.04,v,.08,.08,.5)}
    box(g,wood,u,b+.98,v,1.3,.07,.07);box(g,wood,u,b+.4,v,1.3,.06,.06)
    for(const e of [-1,1]){box(g,steel,u+e*.36,b+.56,v-.09,.055,.86,.018);box(g,gold,u+e*.36,b+1.02,v-.09,.24,.04,.04);cyl(g,leather,u+e*.36,b+1.12,v-.09,.04,.17,.04)}
    box(g,red,u,b+.72,v-.09,.36,.34,.04);spire(g,red,u,b+.45,v-.09,.36,.24,.05).rotation.x=Math.PI;box(g,cream,u,b+.68,v-.115,.07,.36,.02);box(g,cream,u,b+.74,v-.115,.32,.07,.02)
    const q=world(u,v);t.props.push(slab(q.x,q.z,1.4,.32,base+b+1.1,ring.a))
  }
  {
    const {u,v}=board,b=y(u,v)
    for(const e of [-1,1]){cyl(g,wood,u+e*.85,b+1.02,v,.08,2.04,.08);stands(u+e*.85,v,.07,2)}
    box(g,wood,u,b+1.62,v,1.62,.74,.05)
    // Between its legs one could creep under the board.
    const q=world(u,v);t.props.push({...slab(q.x,q.z,1.7,.1,base+b+2,ring.a),base:base+b+1.2})
    for(const [z,a] of [[-.031,Math.PI],[.031,0]]){
      const o=group(g,u,b,v+z,a);sign(o,'TURNIIR',0,1.76,0,1.4,.34,'#8e1f1a','#fff4d6');sign(o,'iga päev kell '+hours.join(', '),0,1.44,0,1.4,.22,'#f3ead2','#2a1c12')
    }
  }
  batch(g)
})
// Sand over the stones on a half-metre grid that follows the ground, thinner to the ropes.
const tone=new T.Color(0xc9ab74),snow=new T.Color(.86,.88,.92),stone=new T.Color(0x8b7c6c)
const hash=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5;return s-Math.floor(s)}
function sand(g,y){
  const nu=17,nv=11,pos=[],col=[],idx=[],c=new T.Color(),winter=now.season==='winter'
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=-ring.u+2*ring.u*i/nu,v=-ring.v+2*ring.v*j/nv,edge=Math.min(i,nu-i,j,nv-j)
    pos.push(u,y(u,v)+(edge?.028:.006),v);c.copy(tone).multiplyScalar(.9+.16*hash(i,j));if(!edge)c.lerp(stone,.45);if(winter)c.lerp(snow,.3+.3*hash(j,i));col.push(c.r,c.g,c.b)
  }
  const at=(i,j)=>j*(nu+1)+i
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)idx.push(at(i,j),at(i,j+1),at(i+1,j),at(i,j+1),at(i+1,j+1),at(i+1,j))
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.name='turniiri liiv';m.receiveShadow=true;m.userData.own=true;g.add(m)
}

// ---- What they hold. The palm is where guns.js has it; the blade points to -z, the shield's face to +z, its top to -y.
export function sword(forearm){
  const o=group(forearm,0,-.345,-.055)
  box(o,steel,0,0,-.56,.022,.062,.84);box(o,dark,0,0,-.52,.026,.018,.7);spire(o,steel,0,0,-1.03,.07,.12,.025).rotation.set(-Math.PI/2,0,Math.PI/2)
  box(o,gold,0,0,-.115,.035,.27,.04);for(const e of [-1,1])orb(o,gold,0,e*.135,-.115,.05,.05,.05)
  box(o,leather,0,0,-.01,.036,.042,.18);orb(o,gold,0,0,.1,.065,.065,.065)
  o.name='mõõk';return o
}
const heater=(w,h)=>{const s=new T.Shape();s.moveTo(-w/2,-h*.42);s.lineTo(w/2,-h*.42);s.lineTo(w/2,0);s.quadraticCurveTo(w*.46,h*.36,0,h*.58);s.quadraticCurveTo(-w*.46,h*.36,-w/2,0);s.closePath();return new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:4})}
// The signs on the shields: Raud-Rein's cross, Plekk-Peeter's three tins, the borrowed one's kick scooter.
const arms={
  raudrein(o){box(o,cream,0,-.02,.075,.09,.56,.012);box(o,cream,0,-.1,.075,.44,.09,.012)},
  plekkpeeter(o){for(const [x,y] of [[-.12,-.14],[.12,-.14],[0,.1]]){box(o,0xd6dde3,x,y,.075,.13,.15,.014);box(o,gold,x,y,.083,.132,.05,.006)}},
  laen(o){for(const e of [-1,1])cyl(o,0x1d2430,e*.14,.02,.078,.11,.02,.11).rotation.x=Math.PI/2;box(o,0x1d2430,0,0,.078,.28,.035,.016);box(o,0x1d2430,.15,-.13,.078,.03,.28,.016);box(o,0x1d2430,.15,-.27,.078,.14,.03,.016)}
}
const fields={raudrein:red,plekkpeeter:blue,laen:0xffbc18}
export function shield(forearm,id='laen'){
  const o=group(forearm,-.02,-.2,.05)
  piece(o,heater(.56,.7),steel).position.z=.012;piece(o,heater(.49,.62),fields[id]).position.z=.036
  box(o,leather,0,.02,0,.07,.3,.02);arms[id](o)
  o.name='kilp';return o
}
const knight=(id,color)=>({look:2,name:knights.find(k=>k.id===id).name,at:{model:0,hair:0,hairColor:1,skin:0,gear:0,bag:3,tall:7,mass:11,fit:[4,5,1,2,2,10]},
  dress({head,body,forearms}){
    // A closed helmet with a slit and a plume, mail at the neck, the tabard before and behind, a belt; mail to the wrists.
    // The figure is one mesh with its hair, which would stand out of the steel: the head is made smaller inside it.
    if(head.parent!==body.parent){const k=.72,y=1.7*(1-k);head.parent.scale.setScalar(k);head.parent.position.y=y;head.scale.setScalar(1/k);head.position.y=-y/k}
    cyl(head,steel,0,1.745,.005,.485,.44,.51);orb(head,steel,0,1.955,.005,.485,.3,.51);cyl(head,gold,0,1.955,.005,.495,.03,.52)
    box(head,0x14171c,0,1.75,-.243,.31,.034,.03);box(head,gold,0,1.73,-.257,.035,.4,.02)
    for(const e of [-1,1])for(let i=0;i<3;i++)box(head,0x14171c,e*(.055+.045*i),1.62,-.252+.014*i,.014,.06,.02)
    for(let i=0;i<4;i++)orb(head,color,0,2.13-.045*i*i*.5,.02+.1*i,.1,.17-.02*i,.16)
    cyl(body,dark,0,1.46,0,.36,.12,.34)
    for(const z of [-.185,.185]){box(body,color,0,1.17,z,.42,.52,.05);box(body,color,0,.79,z*1.12,.44,.3,.035).rotation.x=z<0?.1:-.1}
    if(id==='raudrein'){box(body,cream,0,1.2,-.215,.07,.36,.012);box(body,cream,0,1.26,-.215,.26,.07,.012)}else for(const e of [-1,1])box(body,0xd6dde3,e*.09,1.24,-.215,.1,.12,.012)
    for(const e of [-1,1])orb(body,steel,e*.25,1.42,0,.2,.16,.24)
    cyl(body,leather,0,.96,0,.47,.06,.42);box(body,gold,0,.96,-.215,.08,.07,.03)
    const mail=i=>{const m=group(forearms[i]);cyl(m,dark,0,-.13,0,.14,.26,.14);cyl(m,steel,0,-.27,0,.15,.08,.15);return m}
    return {mailL:mail(0),mailR:mail(1),sword:sword(forearms[1]),shield:shield(forearms[0],id)}
  }})
looks.raudrein=knight('raudrein',red);looks.plekkpeeter=knight('plekkpeeter',blue)
looks.heerold={look:1,name:'Heerold Eevald',at:{model:0,hair:1,hairColor:4,skin:0,gear:0,bag:3,tall:6,mass:14,fit:[4,5,1,5,2,10]},
  dress({head,body,forearms}){
    cyl(head,red,0,1.93,.01,.44,.1,.46);cyl(head,red,.05,1.98,.02,.36,.08,.36);spire(head,cream,-.2,2.08,.08,.07,.42,.05).rotation.set(.5,0,.5)
    orb(head,0x8a6a45,0,1.57,-.14,.2,.13,.12)
    for(const z of [-.18,.18])for(const [x,y] of [[-1,0],[1,1]])for(const k of [0,1])box(body,(k+(x>0))%2?gold:red,x*.105,1.29-.28*k,z,.21,.28,.045)
    cyl(body,leather,0,.96,0,.46,.055,.41);cyl(body,cream,0,1.47,0,.37,.07,.35)
    const s=group(forearms[1],0,-.36,-.06);box(s,cream,0,0,-.12,.24,.012,.34);cyl(s,wood,0,0,.05,.03,.28,.03).rotation.z=Math.PI/2;cyl(s,wood,0,0,-.29,.03,.28,.03).rotation.z=Math.PI/2
    return {scroll:s}
  }}
const crowd=[{look:0,at:{model:1,hair:2,hairColor:3,skin:0,gear:0,bag:1,fit:[3,2,2,1,1,4]}},{look:3,at:{model:0,hair:1,hairColor:1,skin:1,gear:3,bag:0,tall:3,fit:[1,3,0,2,1,3]}},
  {look:2,at:{model:1,hair:4,hairColor:0,skin:0,gear:2,bag:2,fit:[6,1,1,2,0,6]}},{look:1,at:{model:0,hair:0,hairColor:4,skin:0,gear:0,bag:3,tall:2,mass:12,fit:[2,8,1,2,2,5]}}]
crowd.forEach((q,i)=>{looks['turniirivaataja'+i]={...q,name:'Pealtvaataja',dress:()=>({})}})
// What a player of a bout holds, put on the figure sync.js has for them and taken off again.
export const armed=body=>{const j=body.userData.joints;return {body,sword:bake(sword(j.forearms[1]),'turniir-mook'),shield:bake(shield(j.forearms[0]),'turniir-kilp')}}
