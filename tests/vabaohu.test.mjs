import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as V from '../public/vabaohu-place.js'
import {kinds} from '../public/herd-rules.js'
import {ways} from './fixtures/vabaohu-ways.mjs'

const lines=ways.map(([w,...line])=>({w,line})),off=(line,x,z)=>{let b=Infinity;for(let i=1;i<line.length;i++){const [a,c]=line[i-1],[d,e]=line[i],k=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2||1)));b=Math.min(b,Math.hypot(x-a-(d-a)*k,z-c-(e-c)*k))}return b}
const inside=(h,x,z,r=0)=>{const c=Math.cos(h.a),s=Math.sin(h.a),dx=x-h.x,dz=z-h.z;return Math.abs(dx*c-dz*s)<h.l/2+r&&Math.abs(dx*s+dz*c)<h.d/2+r}
const points=h=>{const q=[];for(let u=-1;u<=1;u+=.125)for(let v=-1;v<=1;v+=.25)q.push(V.by(h.id,u*h.l/2,v*h.d/2));return q}
const steps=line=>{const q=[];for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],n=Math.ceil(Math.hypot(c-a,d-b)/.5);for(let k=0;k<=n;k++)q.push([a+(c-a)*k/n,b+(d-b)*k/n])}return q}

test('B1802: every object of the museum is there',()=>{
  const want='aarte harjapea kahala pulga kostriaseme natsi nuki sassi kalma peipsivene ritsu rusi sepa setu randpuugi jaagu juri kolga roosta tuulikud palvemaja vorgumajad kabel kolu kool lau kolhoos pritsikuur suurkaev tehas kiik'.split(' '),ids=V.sights.map(s=>s.id)
  assert.equal(new Set(ids).size,ids.length);for(const id of want)assert.ok(ids.includes(id),id)
  for(const s of V.sights){assert.ok(V.parts[s.part],s.id);assert.ok(V.inside(s.x,s.z)||s.id==='tehas',s.id);assert.ok(s.say.length<110,s.id+' '+s.say.length)}
  assert.equal(new Set(V.houses.map(h=>h.id)).size,V.houses.length)
  const text=readFileSync(new URL('../docs/open-air-museum.md',import.meta.url),'utf8');for(const s of V.sights)assert.ok(text.includes('### '+s.name),s.name);for(const h of V.houses)assert.ok(text.includes(`${h.x}, ${h.z} | ${h.l} × ${h.d}`),h.id+': docs/open-air-museum.md is behind')
})
test('B1802: no house stands on a way, in another house or in a pond',()=>{
  for(const h of V.houses){
    for(const q of points(h)){
      for(const w of lines)assert.ok(off(w.line,q.x,q.z)>w.w/2-.05,h.id+' on a way at '+q.x.toFixed(1)+','+q.z.toFixed(1))
      for(const o of V.houses)if(o!==h)assert.ok(!inside(o,q.x,q.z),h.id+' in '+o.id)
      for(const p of V.ponds)assert.ok(!V.within(p,q.x,q.z),h.id+' in a pond')
    }
    for(const m of V.mills)assert.ok(!inside(h,m.x,m.z,(m.r0||m.w/2)+.8),h.id+' '+m.id)
  }
})
test('B1802: small things and fences keep off the ways and out of the houses',()=>{
  const small=[...V.wells,...V.carts,...V.woods,...V.mills,...V.boats,...V.boardsAt,...V.plots,V.cone,V.swing,V.bigWell].map(q=>[q.x,q.z]).concat(V.stacks,V.tables,V.outhouses,V.hives,V.birches,V.oaks)
  for(const [x,z] of small){for(const h of V.houses)assert.ok(!inside(h,x,z,.3),x+','+z+' in '+h.id);for(const w of lines)assert.ok(off(w.line,x,z)>w.w/2+.15,x+','+z+' on a way');for(const p of V.ponds)assert.ok(!V.within(p,x,z),x+','+z)}
  for(const l of [...V.stoneWalls,...V.poleFences,...V.lathFences,...V.highFences,...V.nets])for(const [x,z] of steps(l))for(const h of V.houses)assert.ok(!inside(h,x,z,-.4),'a fence through '+h.id+' at '+x.toFixed(1)+','+z.toFixed(1))
  // One can stand before each thing, and its board does not stand on a way either.
  const map=lines.map(w=>({line:w.line,width:w.w}))
  for(const s of V.sights){for(const h of V.houses)assert.ok(!inside(h,s.x,s.z,.4),s.id+' in '+h.id);const [x,z,a]=V.plate(s,map,(x,z)=>Math.atan2(x,z));assert.ok(Number.isFinite(a));for(const w of lines)assert.ok(off(w.line,x,z)>w.w/2+.4,s.id+"'s board");for(const h of V.houses)assert.ok(!inside(h,x,z,.2),s.id+"'s board in "+h.id)}
})
test('B1802: the mapped houses give way, the neighbours stay',()=>{
  const box=(x,z)=>[[x-4,z-4],[x+4,z-4],[x+4,z+4],[x-4,z+4]]
  for(const h of V.houses)if(h.farm!=='gate'||h.id==='hoidla')assert.ok(V.replaced(box(h.x,h.z)),h.id);assert.ok(V.replaced(box(-5438,836.7)),'the ticket house')
  assert.ok(!V.replaced(box(-5560,860)),'a house over the road');assert.ok(!V.replaced(box(-5990,300)),'the working yard');assert.ok(!V.replaced([[0,0],[5,0],[5,5]]))
  assert.ok(V.near({x:-5400,z:600}));assert.ok(!V.near({x:-4500,z:600}));assert.ok(!V.near({x:0,z:0}))
  for(const p of V.herds){assert.ok(kinds[p.kind]);assert.ok(Math.round(p.x/300)===p.i&&Math.round(p.z/300)===p.j);for(const w of lines)assert.ok(off(w.line,p.x,p.z)>p.r+w.w/2,p.id)}
})
