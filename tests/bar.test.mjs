import test from 'node:test'
import assert from 'node:assert/strict'
import {project,data} from '../server/geo.mjs'
import {spot} from '../public/venues.js'
import {inside,distance} from '../public/city.js'
import {stops} from '../public/rail.js'
import {manifest} from '../public/plugins/bar/index.js'
import {facade,door,normal,marker,beat,dance,moves,wobble,wobbleSeconds,drinks,price} from '../public/plugins/bar/party.js'

test('Triinu baar stands on Rüütli tn pavement in Tartu, in front of its facade door',async()=>{
  const at=spot(manifest.at),[rx,rz]=project([26.7225,58.3803])
  assert.ok(Math.hypot(at.x-marker.x,at.z-marker.z)<.02)
  assert.ok(Math.hypot(at.x-rx,at.z-rz)<150,'near Raekoja plats')
  const tartu=stops.find(s=>s.name==='Tartu')
  assert.ok(Math.hypot(at.x-tartu.x,at.z-tartu.z)<2500,'a walk from Tartu station')
  const t=await data('tile',Math.round(at.x/300),Math.round(at.z/300))
  const box=b=>({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity})
  // The marker's 1.05 m disc and a step around it are clear of every footprint.
  for(const b of t.blocks)assert.ok(!inside(box(b),at.x,at.z,1.6),'marker in a building')
  // The door is on a mapped facade edge, and the building is on the far side of it.
  const owner=t.blocks.find(b=>b.line.some(([x,z])=>x===facade[0][0]&&z===facade[0][1])&&b.line.some(([x,z])=>x===facade[1][0]&&z===facade[1][1]))
  assert.ok(owner,'facade belongs to a footprint')
  assert.ok(inside(box(owner),door.x-normal.x*.5,door.z-normal.z*.5,0)&&!inside(box(owner),door.x+normal.x*.5,door.z+normal.z*.5,0))
  // On the pedestrian street, well clear of streets that carry cars.
  const ruutli=t.ways.find(w=>w.name==='Rüütli')
  assert.ok(ruutli&&distance(ruutli.line,at.x,at.z)<4,'on Rüütli')
  for(const w of t.ways)if(w.width>=4)assert.ok(distance(w.line,at.x,at.z)>w.width/2+3.5,'on '+w.name)
})
test('party music keeps four on the floor and loops every eight bars',()=>{
  for(let bar=0;bar<8;bar++)for(let s=0;s<16;s++){
    const e=beat(bar,s)
    assert.equal(e.some(x=>x.v==='kick'),s%4===0)
    assert.deepEqual(e,beat(bar+8,s))
    for(const x of e)assert.ok(x.g>0&&x.g<=1)
  }
  assert.ok(!beat(0,0).some(x=>x.v==='lead')&&beat(4,0).some(x=>x.v==='lead'))
})
test('dance moves pose the joints and stay within reach',()=>{
  const r=()=>({rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c}},position:{y:0}})
  const j={body:r(),legs:[r(),r()],shins:[r(),r()],arms:[r(),r()]}
  assert.deepEqual(moves.slice(1),['Hüppa','Twist','Disko'])
  for(let m=1;m<=3;m++)for(let b=0;b<8;b+=.25){
    dance(j,m,b)
    for(const a of j.arms)assert.ok(Math.abs(a.rotation.x)<=3.2&&Math.abs(a.rotation.z)<1)
    assert.ok(Math.abs(j.body.position.y)<.1&&Math.abs(j.body.rotation.y)<.5)
  }
  dance(j,1,0);const up=j.arms[0].rotation.x;dance(j,1,1)
  assert.ok(up>2&&j.arms[1].rotation.x>2,'the pumping fist alternates')
})
test('a drink is cheap, soft and sways the camera briefly',()=>{
  assert.ok(price>0&&price<=5&&drinks.length>3)
  assert.deepEqual(wobble(-1),{roll:0,drift:0});assert.deepEqual(wobble(wobbleSeconds),{roll:0,drift:0})
  for(let a=0;a<wobbleSeconds;a+=.1){const {roll,drift}=wobble(a);assert.ok(Math.abs(roll)<.08&&Math.abs(drift)<.2)}
})
