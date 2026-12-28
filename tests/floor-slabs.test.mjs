import test from 'node:test'
import assert from 'node:assert/strict'
import {floors,floorsOn,under,forecourt} from '../public/floor-slabs.js'
import {streetSurface} from '../public/streets.js'
import {jaam} from '../public/platform-rules.js'
import {finish} from '../public/build-steps.js'
import {spot} from '../public/venues.js'

const tri=(a,b,c,x,z)=>{const s=(p,q)=>(q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]),d=[s(a,b),s(b,c),s(c,a)];return d.every(v=>v>1e-6)||d.every(v=>v<-1e-6)}
function covers(surface,x,z){
  const at=surface.attributes.find(a=>a[0]==='position')[2],i=surface.index
  for(let k=0;k<i.length;k+=3){const p=n=>[at[i[k+n]*3],at[i[k+n]*3+2]];if(tri(p(0),p(1),p(2),x,z))return true}
  return false
}
test('B2049: the floors stand where the office and the station draw them',()=>{
  const c=spot([forecourt.u+forecourt.w/2,forecourt.d/2])
  assert.ok(floors[0].poly.some(([x,z])=>Math.hypot(x-c.x,z-c.z)<1e-9))
  assert.ok(floorsOn({x:0,z:0}).includes(floors[0]))
  assert.ok(floors[1].poly.every(([x,z])=>Math.hypot(x-jaam.x,z-jaam.z)<120))
  assert.equal(floorsOn({x:3000,z:0}).length,0)
  for(const f of floors)for(let i=0;i<4;i++){const [a,b,c]=[0,1,2].map(k=>f.poly[(i+k)%4]);assert.ok(((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))*f.sign>0,'winding')}
})
test('B2049: a footway stops at the edge of the forecourt, a street and a bridge do not',()=>{
  const at=(u,v)=>{const q=spot([u,v]);return [q.x,q.z]}
  const lay=(width,ground)=>{
    const way={line:[at(10,-60),at(10,0)],width,kind:width>3?'residential':'footway',name:''}
    const s=streetSurface({x:0,z:0,ways:[way],floors:floorsOn({x:0,z:0}),height:()=>0,g:null})
    s.add((d,o)=>at(10+o,-60+d),30,60,width,-Infinity,Infinity,way)
    return finish(s.build())
  }
  const path=lay(2.4)
  assert.ok(covers(path,...at(10.3,-30))&&covers(path,...at(10.3,-23.7)),'up to the edge')
  for(const v of [-23.3,-15,-3])assert.ok(!covers(path,...at(10.3,v)),`nothing under the slabs at ${v}`)
  assert.ok(covers(lay(6),...at(10.3,-15)),'a carriageway is not cut')
  assert.ok(under(.056,.057)&&!under(5,.057)&&!under(-4,.057))
})
test('B2049: the floors go to the tile workers with the streets',async()=>{
  const {streetData}=await import('../public/street-job-rules.js')
  const floors=floorsOn({x:0,z:0})
  assert.equal(finish(streetData({x:0,z:0,ways:[],floors},{free:()=>true,triangulate:()=>[]})).floors,floors)
})
