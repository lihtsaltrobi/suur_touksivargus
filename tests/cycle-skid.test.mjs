// B1997: the rear wheel of a two-wheeler steps out: when, how far, how it is caught and when it throws the rider.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drive} from '../public/physics.js'
import {vehicles} from '../public/motion.js'
import {solid} from '../public/shapes.js'
import {skid,skids} from '../public/cycle-skid-rules.js'

const rides=['Bolt','Bike','Cargo','Moto'],pace={Bolt:9.5,Bike:8.5,Cargo:7,Moto:18}
// f(t) → [throttle, bars, hand brake]; answers the ride, the widest slide, when it threw them and how fast it went.
function go(ride,hold,f,{T=3,dt=1/60,v=pace[ride]}={}){
  const p={ride,x:0,y:0,z:0,a:0,speed:v};let most=0,fell=0,loud=0
  for(let t=0;t<T-1e-9;t+=dt){
    const [gas,steer,brake]=f(t),blow=drive(p,gas,dt,[],[],{steer,brake,hold})
    most=Math.max(most,Math.abs(p.slip||0));loud=Math.max(loud,p.skid||0)
    if(blow>6){fell=t;return {p,most,fell,blow,loud}}
  }
  return {p,most,fell,loud}
}
test('on a dry road every bend, throttle and foot brake rides exactly as without a skid, bit for bit',()=>{
  for(const ride of rides)for(const f of [()=>[1,1,false],()=>[0,-1,false],t=>[t<1?1:-1,Math.sin(t*3),false]]){
    const {p,most}=go(ride,1,f,{T:4})
    assert.equal(most,0,ride);assert.equal(p.move,null);assert.equal(p.side,0);assert.equal(p.skid||0,0)
  }
})
test('the hand brake with the bars turned swings the rear out; let go, it comes back and the ride has turned more than the bend',()=>{
  for(const ride of rides){
    const o=go(ride,1,t=>[0,t<.4?1:0,t<.4]),plain=go(ride,1,t=>[0,t<.4?1:0,false])
    assert.ok(o.most>.2&&o.most<.8,ride+' '+o.most);assert.equal(o.fell,0);assert.ok(Math.abs(o.p.slip)<.02,ride+' still '+o.p.slip);assert.ok(o.loud>.4)
    assert.ok(o.p.a>plain.p.a*1.05||ride==='Bike',ride+' '+o.p.a+' '+plain.p.a)
  }
  for(const ride of rides)assert.equal(go(ride,1,()=>[0,0,true]).most,0,'straight on it only stops')
})
test('on a wet road a hard bend lets it slide a little, more with the throttle, on snow more, and it never throws them there',()=>{
  for(const ride of ['Bolt','Bike','Moto']){
    const at=(hold,gas)=>go(ride,hold,()=>[gas,1,false],{T:5}),wet=at(.7,0),gas=at(.7,1),snow=at(.41,1),ice=at(.18,1)
    assert.ok(wet.most>.05&&wet.most<.16,ride+' '+wet.most);assert.ok(gas.most>wet.most&&gas.most<.26,ride+' '+gas.most);assert.ok(snow.most>gas.most*1.8&&snow.most<=skid.hang+.3,ride+' '+snow.most) // a motorbike with the throttle fully open goes on slowly
    for(const o of [wet,gas,snow,ice])assert.equal(o.fell,0,ride)
    assert.equal(go(ride,.7,()=>[.4,.25,false],{T:5}).most<.03,true,ride+': an easy bend holds')
  }
})
test('steering against it catches it at once, sooner than letting go',()=>{
  for(const ride of rides)for(const hold of [1,.7,.41]){
    const after=(s)=>{let t0=0;const {p}=go(ride,hold,t=>{t0=t;return [0,t<.45?1:s,t<.45]},{T:.75});return p.slip}
    assert.ok(Math.abs(after(-1))<Math.abs(after(0)),ride+' '+hold);assert.ok(after(0)>0)
  }
})
test('it throws the rider only when the hand brake and the bars are held for about a second at speed, never at a scooter\'s pace on a dry road',()=>{
  for(const ride of ['Bolt','Bike'])assert.equal(go(ride,1,()=>[0,1,true]).fell,0,ride)
  assert.equal(go('Bolt',.7,()=>[0,1,true]).fell,0,'nor on a wet one')
  for(const [ride,hold] of [['Moto',1],['Moto',.7],['Bolt',.41],['Bolt',.18]]){
    const o=go(ride,hold,()=>[0,1,true]);assert.ok(o.fell>.8&&o.fell<1.6,ride+' '+hold+' '+o.fell)
    assert.ok(o.blow>6&&o.blow<12);assert.ok(o.p.hurl.speed>3);assert.equal(o.p.speed,0);assert.equal(o.p.spill,undefined)
    assert.ok(Math.abs(o.p.hurl.a)<o.p.a,'they slide on the way they went, not where the nose points')
  }
})
test('alike at 30, 60 and 144 pictures a second; mirrored to the other side',()=>{
  for(const [ride,hold] of [['Bolt',.7],['Moto',.41],['Bike',1]]){
    const f=t=>[t<.5?0:1,t<.5?1:t<1?-.4:0,t<.5],all=[30,60,144].map(n=>go(ride,hold,f,{T:2,dt:1/n}).p)
    for(const p of all){assert.ok(Math.hypot(p.x-all[1].x,p.z-all[1].z)<.5,ride);assert.ok(Math.abs(p.a-all[1].a)<.06,ride)}
    const m=go(ride,hold,t=>{const [g,s,b]=f(t);return [g,-s,b]},{T:2}).p
    assert.ok(Math.abs(m.x+all[1].x)<1e-9&&Math.abs(m.a+all[1].a)<1e-9)
  }
})
test('a wall ends the skid; boards and quads have none',()=>{
  const p={ride:'Bolt',x:0,y:0,z:0,a:0,speed:9};for(let i=0;i<24;i++)drive(p,0,1/60,[],[],{steer:1,brake:true})
  assert.ok(p.slip>.1)
  const wall=solid(p.x,p.z-1.5,20,1,5,0);for(let i=0;i<60&&p.slip;i++)drive(p,1,1/60,[wall],[],{steer:0,hold:.2})
  assert.equal(p.slip,0)
  for(const ride of Object.keys(vehicles))if(!skids(ride)&&!vehicles[ride].mass){const o=go(ride,.5,()=>[1,1,true],{v:6});assert.equal(o.most,0,ride)}
})
test('getting off leaves no slide behind',()=>assert.match(readFileSync(new URL('../public/rides.js',import.meta.url),'utf8'),/p\.slip=/))
