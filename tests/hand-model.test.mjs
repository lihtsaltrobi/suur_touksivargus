// B1826: what a hand holds, made in Blender (tools/blender/hand.py): how much each thing may cost, that the barrels end where
// the shots start, that the left hand reaches a long gun, that every bite and sip shows, and that all works without the file.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,person,dispose,painted} from '../public/art.js'
import {names,shape,thing,modelled,without,gather,eaten,bitten,deep} from '../public/hand-model.js'
import {holdGun,muzzles,raiseArms} from '../public/guns.js'
import {looks,serve,lies} from '../public/food-art.js'
import {bottles} from '../public/piro-rules.js'

const triangles=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3});return n}
const draws=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n++});return n}
const boxOf=geo=>new T.Box3().setFromBufferAttribute(geo.attributes.position)
const budget={pistol:260,automatic:420,shotgun:380,sniper:480,grenade:160,bomb:160,drone:380,rotor:80,remote:180,burger:320,double:420,fries:200,cup:140,soda:140,icetea:180,beer:170,
  glass:180,pasty:220,sandwich:240,sweets:220,icecream:240,ring:240,donut:300,roll:260,fish:260,bowl:220,pizza:160,sushi:420}

test('every thing keeps to its triangles, whole and bitten, and the file is small',()=>{
  assert.ok(modelled());assert.deepEqual(names().sort(),Object.keys(budget).sort())
  for(const [name,most] of Object.entries(budget)){
    assert.ok(shape(name).attributes.position.count/3<=most,name+' '+shape(name).attributes.position.count/3)
    // The bites that foods.js can give: 2 to 6 of them. A bite cuts some triangles in two.
    for(let of=2;of<=6;of++)for(let left=1;left<of;left++){const n=shape(name,left/of).attributes.position.count/3;assert.ok(n<=most,name+' '+left+'/'+of+': '+n)}
  }
  assert.ok(budget.drone+4*budget.rotor<=700)
  assert.ok(statSync(new URL('../public/models/hand.glb',import.meta.url)).size<130*1024)
})
test('a gun is one mesh of a shared shape in the paint of the cars, and ends where its shot starts',()=>{
  for(const [i,[x,y,z]] of muzzles.entries()){
    const a=person(new T.Group()),b=person(new T.Group()),g=holdGun(a,i),h=holdGun(b,i)
    assert.equal(draws(g),1);assert.equal(g.children[0].geometry,h.children[0].geometry);assert.equal(g.children[0].material,painted)
    const p=g.children[0].geometry.attributes.position,end=new T.Box3(),v=new T.Vector3()
    for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k);if(v.y<y+.002)end.expandByPoint(v)}
    assert.ok(Math.abs(end.min.y-y)<1e-3,'the end of '+i)
    const c=end.getCenter(v);assert.ok(Math.abs(c.x-x)<.002&&Math.abs(c.z-z)<.002,'the middle of its barrel: '+c.toArray())
    dispose(a);dispose(b)
  }
})
test('a long gun points as a pistol does, and the left hand is at it, ahead of the right one',()=>{
  const way=long=>{const a=person(new T.Group()),g=holdGun(a,1);raiseArms(a,long);a.updateMatrixWorld(true);return [a,g,new T.Vector3(0,-1,0).transformDirection(g.matrixWorld)]}
  const [,,one]=way(false),[a,g,two]=way(true);assert.ok(one.angleTo(two)<.02,'by '+one.angleTo(two))
  const left=g.worldToLocal(a.userData.joints.forearms[0].localToWorld(new T.Vector3(0,-.342,-.065)))
  // -y is ahead, z below: beside or under the gun, no further than the hand is wide.
  assert.ok(left.y<-.04&&Math.abs(left.x)<.12&&left.z>0&&left.z<.17,left.toArray().join())
  // The walk puts it all back.
  a.userData.animate(0,false);const j=a.userData.joints
  assert.equal(j.body.rotation.y,0);assert.equal(j.forearms[1].rotation.x,0)
})
test('without the file the plain shapes stand in',()=>without(()=>{
  assert.ok(!modelled());assert.equal(thing(new T.Group(),'pistol'),null)
  const a=person(new T.Group()),g=holdGun(a,2);assert.equal(draws(g),1);assert.equal(triangles(g),288)
}))
// B883: the sausage on a stick is drawn from plain shapes, as the market's goods, the plate and the slice of cake (B2088) are.
// B2421: so are the ferries' wrap, curd bar and crisps, which food-art.js joins itself.
// How much of the food is there: the volume its corners span, or for a cup how high its drink stands.
const foods=Object.keys(looks).filter(k=>!['market','plate','vorst','cake','wrap','kohuke','chips'].includes(k))
const spread=(k,f)=>{const g=new T.Group();looks[k](g,f,0);return [...g.children[0].geometry.attributes.position.array].map(v=>v.toFixed(4)).join()+[...g.children[0].geometry.attributes.color.array].map(v=>v.toFixed(2)).join()}
test('each food is one mesh, and every bite and sip changes it',()=>{
  for(const k of foods){
    const drink=['cup','soda','icetea','beer','glass'].includes(k),most={fries:4,fish:4,sweets:2,icecream:3,sushi:6}[k]??6
    for(let of=2;of<=(drink?3:most);of++){
      const seen=new Set();for(let left=of;left>0;left--){const g=new T.Group();looks[k](g,left/of,0);assert.equal(draws(g),1,k);assert.equal(g.children[0].material,painted);seen.add(spread(k,left/of))}
      assert.equal(seen.size,of,k+' in '+of+' bites')
    }
  }
  for(const k of Object.keys(bitten))assert.ok(foods.includes(k));for(const k of [...Object.keys(eaten),...Object.keys(deep)])assert.ok(foods.includes(k))
})
test('a bitten end is eaten from the left and closed by a cut face',()=>{
  for(const k of ['burger','double','pasty','sandwich','roll','pizza']){
    const whole=boxOf(shape(k)),half=boxOf(shape(k,.5))
    assert.ok(half.min.x>whole.min.x+(whole.max.x-whole.min.x)*.15,k);assert.ok(Math.abs(half.max.x-whole.max.x)<1e-6,k+' keeps its right end');assert.ok(half.max.y<=whole.max.y+1e-6)
  }
  // The faces of the cut look into the bite: towards the left.
  const n=shape('burger',.5).attributes.normal,p=shape('burger',.5).attributes.position,c=shape('burger',.5).attributes.color,crumb=new T.Color(0xf3d9a0);let cut=0
  for(let i=0;i<p.count;i++)if(Math.abs(c.getX(i)-crumb.r)+Math.abs(c.getZ(i)-crumb.b)<.01){cut++;assert.ok(n.getX(i)<-.5&&Math.abs(n.getY(i))<1e-3)}
  assert.ok(cut>=12)
  // A ring loses an arc: nothing is left on its left side.
  const ring=boxOf(shape('ring',.5));assert.ok(ring.min.x>-.02)
})
test('a bottle keeps the glass and label of its brew, and a food in the hand touches it',()=>{
  const g=new T.Group();looks.beer(g,1,1);const has=hex=>{const c=g.children[0].geometry.attributes.color,q=new T.Color(hex);for(let i=0;i<c.count;i++)if(Math.abs(c.getX(i)-q.r)+Math.abs(c.getY(i)-q.g)+Math.abs(c.getZ(i)-q.b)<1e-4)return true;return false}
  assert.ok(has(bottles[1].glass)&&has(bottles[1].label))
  const palm=new T.Vector3(0,-.342,-.065),fore=new T.Group()
  for(const k of foods){const s=serve({forearms:[null,fore]},k,1,0,1.55);s.updateMatrixWorld(true);const b=new T.Box3().setFromObject(s);assert.ok(b.distanceToPoint(palm)<.1,k+' '+b.distanceToPoint(palm));dispose(s)}
  assert.ok(lies('donut')&&!lies('cup'))
})
test('the dishes of a counter become one mesh in the same places',()=>{
  const g=new T.Group();['burger','soda','donut'].forEach((k,i)=>{const s=new T.Group();s.position.x=i*2;s.scale.setScalar(1.5);g.add(s);looks[k](s,1)})
  const before=triangles(g),was=new T.Box3().setFromObject(g),mesh=gather(g);assert.equal(draws(g),1);assert.equal(triangles(g),before);assert.ok(mesh.userData.tileGeometry)
  const now=new T.Box3().setFromObject(g);assert.ok(now.min.distanceTo(was.min)<1e-4&&now.max.distanceTo(was.max)<1e-4)
})
test('without the file every food is drawn as before',()=>without(()=>{for(const k of foods){const g=new T.Group();looks[k](g,.5,0);assert.ok(draws(g)>1,k)}}))
