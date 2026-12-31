// B2329: cars, vans and lorries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fromWasm} from '../public/phys.js'
import {body,rideForm,settle,yawed,validFell} from '../public/topple-rules.js'
import {hulls} from '../public/thing-rules.js'
import {masses} from '../public/mass-rules.js'
import {enclosed} from '../public/physics.js'
import {inside,solid} from '../public/shapes.js'
import {normalAt} from '../public/crash.js'
const phys=await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url)))
const car=(type,x,z,v,a=0)=>{const form=rideForm(type),b=body({kind:type,kg:masses[type].kg,made:'body',form,at:[x,form.com+.02,z],q:yawed(a),ref:{x,y:form.com+.02,z}});if(v){b.v=[v[0],.1,v[1]];b.w=[0,v[2]||0,0];b.moving=b.woke=true}return b}
const go=(list,env={})=>settle(list,{height:()=>0,walls:[],inside,normalAt,phys,...env}),went=b=>Math.hypot(b.p[0]-b.from[0],b.p[2]-b.from[1]),up=b=>1-2*(b.q[0]**2+b.q[2]**2)
test('a shoved car slides as far as locked tyres let it, on its wheels, whatever its make',()=>{
  for(const type of Object.keys(hulls).filter(t=>enclosed(t)&&hulls[t].size[0]>1.3)){const b=car(type,0,0,[0,-8]);go([b]);assert.ok(Math.abs(went(b)-64/2/9.81/b.rub)<.5,type+' '+went(b));assert.ok(up(b)>.99,type)}
  const slow=car('Car',0,0,[0,-4]),fast=car('Car',0,0,[0,-12]);go([slow]);go([fast]);assert.ok(went(fast)>went(slow)*4)
})
// The ground is built in pieces of 2.4 m: their seams once stopped a sliding car dead.
test('it does not catch on the seams of the ground, wherever and whichever way it goes',()=>{
  for(const type of ['Nutikas','Car','Tractor'])for(let k=0;k<8;k++){
    const a=k*Math.PI/4+.1,b=car(type,k*.31,k*.47,[-Math.sin(a)*8,-Math.cos(a)*8],a);go([b],{height:(x,z)=>.03*x-.02*z})
    assert.ok(went(b)>4&&went(b)<7,`${type} ${k}: ${went(b)}`);assert.ok(!(b.worst>2),`${type} ${k} was hit by nothing with ${b.worst}`)
  }
})
test('it takes a row of parked ones along, the first the farthest, and each is dented on the side it was met from',()=>{
  const row=[car('Car',0,0,[0,-10]),car('Car',0,-5),car('SUV',0,-10.2),car('Van',0,-15.4)];go(row)
  const far=row.map(went);assert.ok(far[0]>far[1]&&far[1]>far[2]&&far[1]>.4&&far[2]>.1,far.join())
  assert.ok(row[1].worst>3&&row[1].side[1]>1.5,'the second from behind: '+row[1].side);for(const b of row)assert.ok(up(b)>.99)
  for(let i=1;i<4;i++)assert.ok(row[i-1].p[2]-row[i].p[2]>4.2,'they do not stand in each other')
})
test('a wall stops it, over the edge of a quay it falls; a lorry hardly gives way to a car',()=>{
  const a=car('Car',0,0,[0,-10]);go([a],{walls:[solid(0,-6,10,.4,4)]});assert.ok(a.p[2]>-3.7&&a.worst>4)
  const b=car('Car',0,0,[0,-12]);go([b],{height:(x,z)=>z<-4?-3:0});assert.ok(b.p[1]<-1.5)
  const t=car('Truck',0,-7);go([car('Car',0,0,[0,-9]),t]);assert.ok(went(t)<.35,'the lorry went '+went(t))
})
test('the way of one is short enough for the wire and the server takes it',()=>{
  const l=[car('Car',0,0,[7,-9,3]),car('Bolt',4,-5)],{moved}=go(l);assert.ok(moved.length>=1)
  for(const b of moved)assert.ok(b.code.length<1200&&validFell({at:1,from:[b.ref.x,b.ref.y,b.ref.z].map(n=>Math.round(n*1000)/1000),way:b.code},{x:b.p[0],z:b.p[2]}),b.kind)
})
