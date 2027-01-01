// B2357: what falls into water floats or sinks by its density, in the compiled physics (public/topple-core.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {body,strike,settle,forms,rideForm,yawed,rise,limits,stuff} from '../public/topple-rules.js'
import {masses,density} from '../public/mass-rules.js'
import {things} from '../public/thing-rules.js'
import {inside} from '../public/shapes.js'
import {normalAt} from '../public/crash.js'
import {fromWasm} from '../public/phys.js'
import {readFileSync} from 'node:fs'

const phys=await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url)))
// A quay: land at 1.5 m for z over 0, and from there on water at 0 that is `deep`.
const quay=(deep=6,more={})=>{const water=(x,z)=>z<0?{level:0,bed:-deep}:null;return {water,height:(x,z)=>water(x,z)?.bed??1.5,walls:[],inside,normalAt,phys,...more}}
const make=(kind,o={})=>{const form=forms[kind]||rideForm(kind);return body({kind,form,at:[0,1.5+form.com,.5],...o})}
const end=b=>b.way.rows.at(-1),low=b=>end(b)[2]-rise(b.points,end(b).slice(4,8))
const into=(kind,i=0,env=quay(),v=5)=>{const b=make(kind,{q:yawed(i)});strike(b,0,v,Math.min(.5,b.half[1]),1.5,(i*.37)%1);return settle([b],env).moved.includes(b)&&b}

test('this build of the core knows water',()=>assert.equal(phys.swims,true))
test('the loose things of the street float, each as deep as its density says, and come to rest in time',()=>{
  for(const kind of ['bin','box','cone','crate','chair'])for(let i=0;i<8;i++){
    const b=into(kind,i),what=kind+' '+i+' '+end(b).slice(0,4).map(n=>n.toFixed(2))
    assert.ok(end(b)[3]<0,what+' is in the water');assert.ok(low(b)<-.01&&low(b)>-1,what+' floats, its lowest at '+low(b).toFixed(2));assert.ok(b.way.end<=limits.long+.02,what)
    // At its rest it hardly moved any more.
    const [p,q]=b.trace.slice(-7).filter((_,i,l)=>i===0||i===l.length-1);assert.ok(Math.hypot(p[1]-q[1],p[2]-q[2],p[3]-q[3])<.06,what+' still moves')
  }
})
test('a bin of tin that fills would sink; the bin of the street has its lid; posts, bicycles and cars go to the bottom',()=>{
  assert.ok(density.bin<1000&&stuff[things.bin.made].dense>1000)
  for(const [kind,o] of [['Bike',{}],['Bolt',{}],['Car',{kg:masses.Car.kg}],['Van',{kg:masses.Van.kg}]])for(const deep of [1.6,6]){
    const form=rideForm(kind),b=body({kind,kg:masses[kind].kg,made:'body',form,at:[0,1.5+form.com,1],moving:true,v:[0,.5,-6],...o});settle([b],quay(deep))
    assert.ok(end(b)[3]<0,kind+' is in');assert.ok(Math.abs(low(b)+deep)<.06,kind+' lies on the bottom: '+low(b).toFixed(2)+' of '+deep)
  }
})
test('what begins in the water goes on as it came',()=>{
  for(const [kind,o] of [['Car',{kg:masses.Car.kg}],['bin',{}]]){
    const form=forms[kind]||rideForm(kind),b=body({kind,...o.kg?{made:'body'}:{},form,at:[0,form.com-.3,-3],moving:true,v:[0,.1,-7.5],...o});settle([b],quay(1.6))
    assert.ok(end(b)[3]<-4.5,kind+' stopped at once: '+end(b)[3]);assert.ok(kind==='bin'?low(b)>-1:Math.abs(low(b)+1.6)<.06,kind+' '+low(b))
  }
})
test('the same blow ends in the same place, and the drift takes it a little along',()=>{
  const a=into('bin',3),b=into('bin',3),c=into('bin',3,quay(6,{drift:[.25,0]}))
  assert.equal(a.code,b.code);const far=end(c)[1]-end(a)[1];assert.ok(far>.1&&far<1.5,String(far))
})
test('one that floats asleep is pushed on by what falls on it, and does not sink for it',()=>{
  const a=into('crate',1),p=end(a),lies=make('crate',{at:p.slice(1,4),q:p.slice(4,8)})
  const b=make('bin',{at:[p[1]+.2,2,p[3]],moving:true});const {moved}=settle([b,lies],quay())
  assert.ok(moved.includes(lies));for(const o of moved)assert.ok(low(o)>-1,o.kind+' '+low(o))
})
test('ice, or a page without this core, keeps things on top',()=>{
  const b=into('bin',2,{...quay(),water:null,height:(x,z)=>z<0?0:1.5});assert.ok(Math.abs(low(b))<.05)
})
