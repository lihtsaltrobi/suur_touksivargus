// B1069: food in the hand. f is the share that is left: it gets shorter, emptier or fewer.
// One unit is a metre, the origin is the palm and the food stands upright.
import {group,box,orb,cyl,spire} from './art.js'
import {plate} from './dish.js'
import {hold} from './market.js'

const few=(n,f)=>Math.max(1,Math.ceil(n*f))
// Bitten from the left: the rest stays at the right end, with crumbs at the bite.
function bitten(g,f,wide,crumb,build){
  const b=group(g,wide/2*(1-f),0,0);b.scale.x=f;build(b)
  if(f<1)for(const [y,z] of [[.02,-.05],[-.01,.01],[.025,.06]])orb(g,crumb,wide*(.5-f),y,z,.05,.05,.05)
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
export const looks={
  burger:(g,f)=>burger(g,f,1),
  double:(g,f)=>burger(g,f,2),
  fries(g,f){
    box(g,0xd0392b,0,-.03,0,.17,.16,.09)
    for(let i=0;i<few(14,f);i++)box(g,i%2?0xffd65a:0xf2bd3f,-.065+(i%7)*.022,.08+(i*7%5)*.012,i<7?-.02:.02,.018,.14,.018)
  },
  cup:(g,f)=>{cup(g,f,0xe9dcc6,0x4a2a18);cyl(g,0x8a5a34,0,-.01,0,.148,.07,.148)},
  soda(g,f){cup(g,f,0xe5647d,0xf5a3b5,.23);box(g,0xffffff,.03,.18,0,.014,.16,.014).rotation.z=-.2},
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
  // Built-in shapes of other modules: the market's goods and the legendary plate.
  market(g,f,i){const h=hold(g,i);h.position.set(0,0,0);if(i)h.scale.setScalar(.55+.45*f)},
  plate(g,f){const p=plate(g,.42),n=2+Math.ceil((p.children.length-2)*f);p.children.forEach((c,i)=>{c.visible=i<n})},
}
