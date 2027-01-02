// B1069: food in the hand. f is the share that is left: it gets shorter, emptier or fewer.
// One unit is a metre, the origin is the palm and the food stands upright.
import {T,painted,group,box,orb,cyl,spire} from './art.js'
import {plate} from './dish.js'
import {hold} from './market.js'
import {bottles} from './piro-rules.js'
import {thing} from './hand-model.js'

const few=(n,f)=>Math.max(1,Math.ceil(n*f))
// Bitten from the left: the rest stays at the right end, with crumbs at the bite.
function bitten(g,f,wide,crumb,build){
  const b=group(g,wide/2*(1-f),0,0);b.scale.x=f;build(b)
  if(f<1)for(const [y,z] of [[.02,-.05],[-.01,.01],[.025,.06]])orb(g,crumb,wide*(.5-f),y,z,.05,.05,.05)
}
function arc(g,f,r,thick,dough,glaze){
  const n=Math.max(4,Math.round(16*f))
  for(let i=0;i<n;i++){const a=i/16*Math.PI*2+2.2,x=Math.cos(a)*r,y=Math.sin(a)*r;orb(g,dough,x,y,0,thick*1.15,thick*1.15,thick);orb(g,glaze,x,y,-thick*.22,thick*.85,thick*.85,thick*.75)}
}
function cup(g,f,paint,drink,tall=.2){
  cyl(g,paint,0,0,0,.14,tall,.14);cyl(g,0xffffff,0,tall/2,0,.155,.015,.155);cyl(g,drink,0,tall/2+.004,0,.12*Math.max(.35,f),.016,.12*Math.max(.35,f))
}
function burger(g,f,s){
  bitten(g,f,.27,0xf6dfae,b=>{
    cyl(b,0xd79a45,0,-.055,0,.26,.05,.26)
    for(let i=0;i<s;i++){cyl(b,0x5d301c,0,-.01+i*.06,0,.27,.04,.27);cyl(b,0xffc83a,0,.015+i*.06,0,.275,.012,.275)}
    cyl(b,0x74bf3f,0,.02+s*.045,0,.29,.02,.29);orb(b,0xe2a44d,0,.04+s*.05,0,.27,.16,.27)
    for(let i=0;i<5;i++)orb(b,0xfff3d0,Math.cos(i*1.9)*.07,.105+s*.05,Math.sin(i*1.9)*.07,.02,.014,.02)
  })
}
// Without the models of Blender (hand-model.js) these stand in; market and plate are always drawn here.
const plain={
  burger:(g,f)=>burger(g,f,1),
  double:(g,f)=>burger(g,f,2),
  fries(g,f){
    box(g,0xd0392b,0,-.03,0,.17,.16,.09)
    for(let i=0;i<few(14,f);i++)box(g,i%2?0xffd65a:0xf2bd3f,-.065+(i%7)*.022,.08+(i*7%5)*.012,i<7?-.02:.02,.018,.14,.018)
  },
  cup:(g,f)=>{cup(g,f,0xe9dcc6,0x4a2a18);cyl(g,0x8a5a34,0,-.01,0,.148,.07,.148)},
  soda(g,f){cup(g,f,0xe5647d,0xf5a3b5,.23);box(g,0xffffff,.03,.18,0,.014,.16,.014).rotation.z=-.2},
  // B1486: a half-litre bottle of lemon iced tea, yellow label with a lemon, a white cap that comes off with the first sip.
  icetea(g,f){
    cyl(g,0xe9e3c8,0,0,0,.13,.3,.13);cyl(g,0xc9892a,0,-.15+.14*f,0,.125,.28*f,.125)
    cyl(g,0xf6d23c,0,.01,0,.137,.13,.137);orb(g,0xffe84a,0,.01,-.07,.07,.06,.02);cyl(g,0xe9e3c8,0,.19,0,.07,.08,.07)
    if(f>=1)cyl(g,0xf7f7f2,0,.24,0,.075,.04,.075)
  },
  // B1580: a student's bottle from Pirogovi plats (piro-rules.js bottles: glass and label colours by i).
  beer(g,f,i=0){
    const b=bottles[i]??bottles[0]
    cyl(g,b.glass,0,0,0,.13,.3,.13);cyl(g,b.glass,0,.2,0,.06,.12,.06);cyl(g,b.label,0,-.01,0,.137,.12,.137)
    if(f>=1)cyl(g,0xc9a227,0,.265,0,.07,.02,.07)
  },
  // B2088: a slice of berry cake: two layers, cream between and berries on top.
  cake:(g,f)=>bitten(g,f,.24,0xf0d9a8,b=>{for(const [y,c,h] of [[-.05,0xe2b36a,.05],[-.015,0xfff6e4,.02],[.02,0xe2b36a,.05],[.055,0xfff6e4,.022]])box(b,c,0,y,0,.24,h,.13);for(let i=0;i<5;i++)orb(b,i%2?0x7a2f6a:0xc9304a,-.09+i*.045,.08,i%2?.03:-.025,.04,.04,.04)}),
  glass(g,f){cyl(g,0xdfeaf0,0,0,0,.13,.18,.13);cyl(g,0xb5601d,0,-.085+.08*f,0,.135,.16*f,.135);cyl(g,0x9aa4ad,0,-.06,0,.15,.05,.15);box(g,0x9aa4ad,.1,-.03,0,.05,.09,.02)},
  pasty:(g,f)=>bitten(g,f,.34,0xf3dca4,b=>{
    for(let i=0;i<5;i++){const h=i*.034+.017;box(b,i%2?0xe2a63f:0xeab252,0,h-.07,0,.68*Math.sqrt(.26-(i*.1+.05)**2),.036,.07-i*.006)}
    for(let i=0;i<9;i++){const a=i/8*Math.PI;orb(b,0xb9741f,Math.cos(a)*.17,Math.sin(a)*.17-.07,0,.045,.045,.055)}
  }),
  sandwich:(g,f)=>bitten(g,f,.28,0xe9d2a0,b=>{
    box(b,0x6b4226,0,-.03,0,.28,.035,.17);box(b,0xfff2c4,0,-.005,0,.27,.014,.16)
    for(const z of [-.04,.04])box(b,0x9fb3c4,0,.012,z,.24,.022,.045)
    for(const x of [-.07,.06])orb(b,0x63a93c,x,.03,0,.03,.02,.05)
  }),
  sweets(g,f){
    box(g,0xf4efe2,0,-.03,0,.15,.16,.09);box(g,0xe5484d,0,-.03,-.046,.15,.05,.005)
    for(let i=0;i<few(6,f);i++)orb(g,[0xe5484d,0x4fc3f7,0xffc83a][i%3],-.045+(i%3)*.045,.06+(i>2?.03:0),0,.05,.05,.05)
  },
  icecream(g,f){
    spire(g,0xd9a155,0,-.05,0,.12,.2,.12).rotation.x=Math.PI
    for(let i=0;i<few(3,f);i++)orb(g,[0xfff3dc,0xf4a6b8,0xa9d9c6][i],0,.07+i*.075,0,.15-i*.02,.12,.15-i*.02)
  },
  // Rings lose an arc with every bite.
  ring:(g,f)=>arc(g,f,.11,.07,0xb9702c,0xe9c27a),
  donut:(g,f)=>arc(g,f,.085,.085,0xe3a95b,0xf49ac1),
  roll:(g,f)=>bitten(g,f,.2,0xf3dca4,b=>{
    // Dough wound round cinnamon, with icing on top.
    cyl(b,0xd79a55,0,0,0,.2,.1,.2)
    for(let i=0;i<16;i++){const a=i*.75,r=.012+i*.0048,m=box(b,0x7a421c,Math.cos(a)*r,.052,Math.sin(a)*r,.04,.012,.014);m.rotation.y=-a+Math.PI/2}
    for(const [x,z] of [[-.05,.02],[.04,-.04],[.02,.05]])orb(b,0xfffaf0,x,.056,z,.07,.02,.045)
  }),
  fish(g,f){
    cyl(g,0xf4efe2,0,-.04,0,.3,.02,.24)
    for(let i=0;i<few(5,f);i++){const b=group(g,-.09+i*.045,0,(i%2)*.03-.01,.15*i);orb(b,0xc98d3e,0,0,0,.045,.04,.17);spire(b,0xa96d28,0,0,.1,.05,.06,.02).rotation.x=-Math.PI/2}
    orb(g,0xffe14a,.1,-.01,.07,.05,.04,.05)
  },
  bowl(g,f){
    cyl(g,0x2f5d7c,0,-.02,0,.25,.1,.25);cyl(g,0xf2e2b6,0,.032,0,.22*Math.max(.4,f),.012,.22*Math.max(.4,f))
    for(let i=0;i<few(5,f);i++)box(g,i%2?0xe88a5a:0xf7f1df,Math.cos(i*2.2)*.05,.042,Math.sin(i*2.2)*.05,.04,.02,.03)
    box(g,0xc9ccd2,.09,.09,.02,.02,.16,.02).rotation.z=-.5
  },
  // B1615: a slice of delivered pizza and a tray of sushi rolls.
  pizza:(g,f)=>bitten(g,f,.3,0xe2b25a,b=>{
    for(let i=0;i<4;i++){const w=.3-i*.065;box(b,0xe9c27a,0,-.02,-.11+i*.07,w,.025,.075);box(b,0xf3d36a,0,.0,-.11+i*.07,w*.9,.012,.07)}
    box(b,0xc98d3e,0,-.005,-.15,.32,.04,.04)
    for(const [x,z] of [[-.07,-.08],[.06,-.06],[0,.02],[-.02,.1]])cyl(b,0xb8352b,x,.012,z,.05,.01,.05)
  }),
  sushi(g,f){
    box(g,0x2b2b2b,0,-.04,0,.32,.02,.14)
    for(let i=0;i<few(6,f);i++){const x=-.125+(i%3)*.125,z=i<3?-.035:.035;cyl(g,0x1f3d2a,x,0,z,.07,.06,.07);cyl(g,0xf7f3ea,x,.032,z,.055,.01,.055);orb(g,0xf08a5d,x,.04,z,.025,.015,.025)}
  },
  // B883: a sausage on a stick, by how long it was over the fire (kevadtuli-rules.js roasts, in their order).
  vorst(g,f,i=1){
    const skin=[0xd98a72,0xb5532c,0x7a3318,0x2b2320][i]??0xb5532c
    cyl(g,0x8a6a45,0,-.02,0,.018,.44,.018);cyl(g,skin,0,.2-.09*(1-f),0,.07,.19*f,.07)
    orb(g,skin,0,.2-.09*(1-f)+.095*f,0,.07,.06,.07);orb(g,f<1?0xf0c7a6:skin,0,.2-.09*(1-f)-.095*f,0,.07,.06,.07)
    if(i===1||i===2)for(const y of [-.04,.03])box(g,0x6b2c14,0,.2-.09*(1-f)+y*f,-.034,.05,.012,.01)
  },
  // B2421: from the ferries' counters. A wrap in paper, bitten from the top; a glazed curd bar in its foil; a bag of crisps.
  wrap(g,f){
    cyl(g,0xf1ead9,0,-.06,0,.085,.13,.085);cyl(g,0x1f7f78,0,-.06,0,.088,.03,.088)
    const h=.05+.11*f;cyl(g,0xe6c48c,0,h/2,0,.076,h,.076);for(let i=0;i<4;i++)orb(g,[0x74bf3f,0xa8622c,0xfff2c4,0xd9432a][i],Math.cos(i*1.57)*.019,h+.004,Math.sin(i*1.57)*.019,.03,.02,.03)
    for(const y of [.03,.075])if(y<h)cyl(g,0xb9823f,0,y,0,.078,.008,.078)
  },
  kohuke(g,f){const h=.13*f;box(g,0xd9dfe6,0,-.05,0,.062,.06,.05);box(g,0x3d8fd0,0,-.045,0,.064,.02,.052);box(g,0x4a2716,0,-.02+h/2,0,.05,h,.038);if(f<1)box(g,0xfbf4e2,0,-.02+h+.002,0,.042,.01,.03)},
  chips(g,f){
    box(g,0x2f7f4a,0,0,0,.17,.2,.05);box(g,0xf2c14e,0,.01,-.001,.172,.07,.054);box(g,0xe8ecef,0,-.1,0,.17,.012,.02);box(g,0xe8ecef,0,.1,0,.17,.012,.03)
    for(let i=0;i<few(5,f);i++)orb(g,0xf0cf78,-.055+i*.027,.115+(i%2)*.012,(i%3-1)*.012,.05,.012,.04)
  },
  // Built-in shapes of other modules: the market's goods and the legendary plate.
  market(g,f,i){const h=hold(g,i);h.position.set(0,0,0);if(i)h.scale.setScalar(.55+.45*f)},
  plate(g,f){const p=plate(g,.42),n=2+Math.ceil((p.children.length-2)*f);p.children.forEach((c,i)=>{c.visible=i<n})},
}
// B2421: the plain shapes of these as one mesh, as a model's would be: the same for everybody who holds one, kept for the page.
const joined=new Map()
function join(g,k,f,draw){
  const id=k+Math.round(f*12);let geo=joined.get(id)
  if(!geo){
    const h=new T.Group(),pos=[],tint=[],v=new T.Vector3();draw(h,Math.round(f*12)/12);h.updateMatrixWorld(true)
    h.traverse(o=>{
      if(!o.isMesh)return
      const p=o.geometry.attributes.position,ix=o.geometry.index,c=o.material.color
      for(let i=0;i<(ix?ix.count:p.count);i++){v.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld);pos.push(v.x,v.y,v.z);tint.push(c.r,c.g,c.b)}
    })
    geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.computeVertexNormals();geo.computeBoundingSphere();joined.set(id,geo)
  }
  const o=new T.Mesh(geo,painted);o.castShadow=o.receiveShadow=true;o.userData.hand=k;g.add(o)
}
for(const k of ['wrap','kohuke','chips']){const draw=plain[k];plain[k]=(g,f)=>join(g,k,f,draw)}
// B1826: one mesh of the model with the bites already taken, or the plain shapes.
const own={beer:i=>{const b=bottles[i]??bottles[0];return {low:b.glass,mid:b.glass,high:b.glass,label:b.label}}}
export const looks=Object.fromEntries(Object.entries(plain).map(([k,draw])=>[k,(g,f,i)=>{thing(g,k,{f,colours:own[k]?.(i)})||draw(g,f,i)}]))
// How far up and ahead of the palm the middle of each lies, metres: the hand holds a cup from behind and has a tray on it.
const flat=[.12,.05],rest={fries:[.03,.09],sweets:[.03,.09],burger:[.03,.10],double:[.04,.10],roll:[.04,.08],ring:[.02,.07],donut:[.02,.07],pasty:[.03,.07],sandwich:flat,pizza:[.10,.08],fish:flat,sushi:flat,bowl:[.13,.05]},grasp=[.03,.115]
// B1826: the food k in the right hand of a figure with these joints. It stays where it touches the hand and turns about its own
// middle: level when the arm and the forearm are bent by `bent` together, which is LEVEL before the chest.
const LEVEL=1.55
// What is bitten from its left end turns that end a little ahead, so that the bite shows to who stands before the eater.
const turned=['burger','double','roll','sandwich']
export function serve(joints,k,f=1,i,bent=0){
  const g=group(joints.forearms[1],0,-.4,-.07)
  g.rotation.x=-bent;looks[k]?.(g,f,i)
  if(g.children[0]?.userData.hand){
    const [up,ahead]=rest[k]??grasp,c=Math.cos(LEVEL),s=Math.sin(LEVEL)
    g.position.y+=up*c-ahead*s;g.position.z-=up*s+ahead*c
    if(turned.includes(k))g.children[0].rotation.y=-.75
  }
  return g
}
// What stands upright in the hand but lies on a plate, its top (-z) up.
export const lies=k=>['ring','donut','pasty'].includes(k)
