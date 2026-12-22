// B1822: the kick scooters, the bicycles, the motorbike and the quad bike made in Blender (tools/blender/cycles.py, public/models/cycles.glb).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,person,thin,cycleParts,plainFrom} from '../public/art.js'
import '../public/cycle-art.js'
import '../public/quad-art.js'
import {blender} from '../public/sport-model.js'
import {split} from '../public/pieces.js'
import {grips,steering,onBar,spot} from '../public/hand-place-rules.js'
import {spots} from '../public/lamp-rules.js'
import {crank,rear,pedal,seat,pose as poseOf} from '../public/cycle-rules.js'
import {settle} from '../public/cycle-pose.js'

const types=Object.keys(cycleParts),mesh=o=>{let m=null;o.traverse(q=>{if(q.isMesh&&!m)m=q});return m}
const make=(type,...rest)=>vehicle(new T.Group(),type,0xd8352a,...rest)
const close=(a,b,by,note)=>assert.ok(Math.abs(a-b)<by,`${note} ${a} ${b}`)
// The corners of a geometry with the kind of lamp in their red (car-shine.js).
const corners=geo=>{const {position:p,color:c}=geo.attributes;return Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i),kind:Math.floor(c.getX(i)/2)}))}

test('B1822 every one is one mesh, detailed near and plain from afar, of the same size',()=>{
  assert.ok(blender.Cycle,'cycles.glb loads')
  for(const type of types){
    const o=make(type),m=mesh(o),full=m.geometry,lite=full.userData.lite,n=g=>g.attributes.position.count/3
    let draws=0;o.traverse(q=>{if(q.isMesh)draws++});assert.equal(draws,1,type)
    const heavy=['Moto','Quad'].includes(type);assert.ok(n(full)<(heavy?6600:4200)&&n(lite)<(heavy?740:600)&&n(lite)<n(full)/4,`${type} ${n(full)} ${n(lite)}`)
    const a=new T.Box3().setFromBufferAttribute(full.attributes.position),b=new T.Box3().setFromBufferAttribute(lite.attributes.position)
    for(const k of ['x','y','z']){close(a.min[k],b.min[k],.09,type+k);close(a.max[k],b.max[k],.09,type+k)}
    assert.ok(a.min.y>-.012&&a.min.y<.012,type+' stands on the ground '+a.min.y)
    thin(o,plainFrom+1);assert.equal(m.geometry,lite);thin(o,plainFrom-1);assert.equal(m.geometry,lite,'no flicker at the edge');thin(o,5);assert.equal(m.geometry,full)
    // The lamps glow where their halos are.
    const at=spots[type];for(const [kind,z] of [[2,at.front],[3,at.rear]]){const q=corners(full).filter(c=>c.kind===kind);assert.ok(q.length,type);close(q.reduce((s,c)=>s+c.y,0)/q.length,z[1],.05,type+' lamp');close(q.reduce((s,c)=>s+c.z,0)/q.length,z[2],.09,type+' lamp z')}
  }
})
test('B1822 the wheels, the cranks and the bar move on their own, and the stand is away',()=>{
  for(const type of types){
    const full=mesh(make(type)).geometry,cut=split(full,true),kinds=cut.pieces.map(q=>q.kind).sort()
    assert.deepEqual(kinds,['steer',...cycleParts[type].wheels.map(()=>'wheel'),...'crank' in cycleParts[type]?['wheel']:[]].sort(),type)
    const n=g=>g.attributes.position.count,shown=n(cut.rest)+cut.pieces.reduce((s,q)=>s+n(q.geometry),0);assert.ok(type==='Quad'?shown===n(full):shown<n(full),'the stand is left out')
    // Every wheel turns round its own middle and the front one is as far from it all round.
    for(const q of cut.pieces.filter(q=>q.kind==='wheel'&&!q.tell)){const r=corners(q.geometry).reduce((s,c)=>Math.max(s,Math.hypot(c.y,c.z)),0);close(r,q.radius,.004,type)}
    const pedals=cut.pieces.find(q=>q.tell);if(pedals){close(pedals.matrix.elements[14],crank.z+(type==='Cargo'?rear:0),1e-6,type);const down=corners(pedals.geometry).filter(c=>c.x>.09);close(down.reduce((s,c)=>s+c.y,0)/down.length,-crank.arm,.01,'the right pedal is down')}
  }
})
test('B1822 the grips are where the palms go, also with the bar turned',()=>{
  for(const type of types){
    const bar=split(mesh(make(type)).geometry,true).pieces.find(q=>q.kind==='steer'),v=new T.Vector3()
    for(const a of [0,.4,-.4])for(const side of [-1,1]){
      const g=onBar(type,spot(type,side),a),near=corners(bar.geometry).filter(c=>v.set(c.x,c.y,c.z).applyMatrix4(new T.Matrix4().makeRotationY(a)).applyMatrix4(bar.matrix).distanceTo(new T.Vector3(...g))<.095)
      assert.ok(near.length>=16,`${type} ${a} ${side}: ${near.length} corners of a grip round the palm`)
    }
    assert.deepEqual(onBar(type,spot(type,1),0),spot(type,1));assert.ok(onBar(type,spot(type,1),.4)[2]<-Math.abs(grips[type][2])*(type==='Cargo'?-1:1)-.03,'turned to the left the right grip goes forwards')
    close(Math.hypot(...steering[type].up),1,1e-9,type)
  }
})
test('B1822 a knocked one crumples at its own front wheel, not a car length ahead',()=>{
  for(const type of ['Bolt','Bike','Cargo','Moto','Quad'])for(const wear of [1,2,3]){
    const size=new T.Box3().setFromObject(make(type,wear)),whole=new T.Box3().setFromObject(make(type))
    assert.ok(size.min.z>whole.min.z-.12&&size.max.y<whole.max.y+.1&&size.max.x-size.min.x<({Quad:1.45,Moto:1.2}[type]||1),type+wear)
  }
})
test('B1822 the feet go round with the cranks as they are drawn, not against them',()=>{
  for(let turn=-6;turn<6;turn+=.3)for(const i of [0,1]){
    // The left pedal is drawn on top; parts.js turns the cranks by `turn` about x.
    const at=new T.Vector3(0,i?-crank.arm:crank.arm,0).applyAxisAngle(new T.Vector3(1,0,0),turn),[ahead,below]=pedal(i,turn)
    close(seat.back-ahead,crank.z+at.z,1e-9,'ahead');close(.91+seat.up-below-.015,crank.y+at.y,1e-9,'height')
  }
})
test('B1822 the soles are on the pegs of the motorbike and on the boards of the quad bike, the hips on the seat',()=>{
  for(const [type,pose] of [['Moto','Moto'],['Quad','Quad']]){
    const g=new T.Group(),o=person(g,0,{}),j=o.userData.joints,q=corners(split(mesh(make(type)).geometry,true).rest)
    o.userData.animate(0,false,pose);if(type==='Moto')o.position.y=-.016;else settle(j,poseOf(type));g.updateMatrixWorld(true)
    for(const i of [0,1]){
      const sole=new T.Vector3(0,-.52,0).applyMatrix4(j.shins[i].matrixWorld),near=q.filter(c=>c.x*sole.x>0&&Math.abs(c.y-sole.y)<.045&&Math.abs(c.x-sole.x)<.16&&Math.abs(c.z-sole.z)<(type==='Moto'?.05:.25))
      assert.ok(near.length>=6,`${type} ${i}: nothing under the sole at ${sole.toArray().map(v=>v.toFixed(3))}`)
    }
    const hip=j.legs[1].getWorldPosition(new T.Vector3()),seat=q.filter(c=>Math.abs(c.z-hip.z)<.36&&Math.abs(c.x)<.16&&c.y>.74&&c.y<.92).reduce((s,c)=>Math.max(s,c.y),0)
    assert.ok(hip.y-seat<.06&&hip.y-seat>-.12,`${type} hip ${hip.y} seat ${seat}`)
  }
})
