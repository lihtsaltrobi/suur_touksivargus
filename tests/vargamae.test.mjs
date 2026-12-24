import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as V from '../public/vargamae-place.js'
import {herdAt,kinds} from '../public/herd-rules.js'

const road=[[49378,35907],[49379,35836],[49383,35742],[49390,35657],[49386,35613],[49391,35582],[49397,35559],[49410,35526],[49411,35492],[49409,35463],[49406,35453],[49402,35421],[49402,35400],[49406,35387],[49429,35359],[49491,35316],[49552,35270]]
const off=(line,x,z)=>{let b=Infinity;for(let i=1;i<line.length;i++){const [a,c]=line[i-1],[d,e]=line[i],k=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2)));b=Math.min(b,Math.hypot(x-a-(d-a)*k,z-c-(e-c)*k))}return b}
const corners=h=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([e,f])=>{const o=h.roof==='board'?.35:.7,u=e*(h.l/2+o),v=f*(h.d/2+o),c=Math.cos(h.a),s=Math.sin(h.a);return [h.x+u*c+v*s,h.z-u*s+v*c]})
const inside=(h,x,z,r=0)=>{const c=Math.cos(h.a),s=Math.sin(h.a),dx=x-h.x,dz=z-h.z;return Math.abs(dx*c-dz*s)<h.l/2+r&&Math.abs(dx*s+dz*c)<h.d/2+r}
test('B1801: the farms stand where the real museum has its houses and those give way',()=>{
  assert.ok(V.replaced([[49383,35492],[49380.6,35501.6],[49366.5,35498.1],[49368.9,35488.5],[49383,35492]]));assert.ok(!V.replaced([[49401.5,35372.3],[49389.4,35372.6],[49389.8,35364.8],[49401.3,35364.5]]),'the visitors\' house stays');assert.ok(!V.replaced([[0,0],[5,0],[5,5]]))
  assert.equal(new Set(V.houses.map(h=>h.id)).size,V.houses.length)
})
test('B1801: nothing stands on the road, in the ditch or in another house',()=>{
  for(const h of V.houses){
    for(const [x,z] of corners(h)){assert.ok(off(road,x,z)>3.6,h.id+' '+off(road,x,z));assert.ok(off(V.ditch,x,z)>4,h.id)}
    for(const o of V.houses)if(o!==h&&!(h.id==='koda'&&o.id==='eespere')&&!(h.id==='eespere'&&o.id==='koda'))for(const [x,z] of corners(o))assert.ok(!inside(h,x,z),h.id+' '+o.id)
  }
  const things=[...V.wells,...V.carts,...V.woods,...V.troughs,...V.ploughs,V.court,V.pin,V.planks].map(q=>[q.x,q.z]).concat(V.piles,V.stacks,V.birches,V.stones,V.pools)
  for(const [x,z] of things){for(const h of V.houses)assert.ok(!inside(h,x,z,.3),x+','+z+' in '+h.id);assert.ok(off(road,x,z)>4,x+','+z+' on the road');assert.ok(off(V.ditch,x,z)>2.4,x+','+z+' in the ditch')}
  for(const l of [...V.stoneWalls,...V.poleFences])for(const [x,z] of V.stretch(l,0,V.length(l),0,1))assert.ok(off(road,x,z)>5.5,'a fence on the road at '+x+','+z+': '+off(road,x,z))
  for(const q of V.signs)assert.ok(off(road,q.x,q.z)>4.3&&off(road,q.x,q.z)<7,q.text)
})
test('B1801: the fence keeps to its side, the moved panels go over the ditch and there is a way across',()=>{
  const side=(i,m)=>{const q=V.panel(i,m);return q.z-V.at(V.ditch,V.panels.from+V.panels.each*(i+.5)).z}
  for(let i=0;i<V.panels.n;i++){assert.ok(side(i,false)>2.5);assert.ok(side(i,true)<-2.5)}
  for(const [a,b] of V.fences)assert.ok(b>a&&b<V.long);assert.ok(V.gap[1]-V.gap[0]>1.8)
  assert.ok(V.quarrel.andres.z<V.quarrel.pearu.z&&Math.hypot(V.quarrel.andres.x-V.quarrel.pearu.x,V.quarrel.andres.z-V.quarrel.pearu.z)<8)
  assert.ok(Math.abs(V.sluice.x-49198)<1.5,'the sluice stands in the bank')
  for(const [x,z] of V.stones)assert.ok(x>V.potatoes[0]&&x<V.potatoes[2]&&z>V.potatoes[1]&&z<V.potatoes[3])
})
test('B1801: the herds are ones herds.js can draw',()=>{
  for(const h of V.herds){assert.ok(kinds[h.kind]);assert.ok(Math.round(h.x/300)===h.i&&Math.round(h.z/300)===h.j,h.id);for(const o of V.houses)assert.ok(Math.hypot(o.x-h.x,o.z-h.z)>h.r+3);assert.ok(off(V.ditch,h.x,h.z)>h.r+3)}
  assert.equal(typeof herdAt,'function')
})
