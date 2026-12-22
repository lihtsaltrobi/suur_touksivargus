// B1888: the Blender models of the ski slopes: every piece the game asks for is there, small enough, and in place.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {T} from '../public/prims-art.js'
import {load,has,names,piece,shape,instances,colours,rgb} from '../public/ski-model.js'
import {types} from '../public/ski-lift-rules.js'
import {crowd,hills,onLine,busy} from '../public/ski-park.js'
import {areas} from '../public/ski.js'
import {kickers} from '../public/ski-kickers.js'

const read=n=>readFileSync(new URL('../public/'+n,import.meta.url),'utf8')
const corners=n=>piece(n).flatMap(([,p])=>Array.from({length:p.length/3},(_,i)=>[p[i*3],p[i*3+1],p[i*3+2]]))
const low=(n,k)=>Math.min(...corners(n).map(v=>v[k])),high=(n,k)=>Math.max(...corners(n).map(v=>v[k]))

test('every piece the slopes ask for is in the file, and the file stays small',async()=>{
  await load();assert.ok(has())
  const asked=new Set([...read('ski-hills.js').matchAll(/(?:put|add)\('([a-z]+)'/g),...read('ski-crowd.js').matchAll(/shape\('([a-z]+)'/g)].map(m=>m[1]))
  assert.ok(asked.size>25,'read '+asked.size)
  for(const n of [...asked,'tgear','pgear','ttow','ptow'])assert.ok(names().includes(n),n)
  const all=names().reduce((s,n)=>s+corners(n).length/3,0);assert.ok(all<13000,'triangles '+all)
  assert.ok(statSync(new URL('../public/models/ski.glb',import.meta.url)).size<240e3)
  for(const [n,most] of [['chair',300],['sit',520],['ride',580],['tbar',140],['plate',170]])assert.ok(corners(n).length/3<=most,n+' '+corners(n).length/3)
})
test('a chair hangs from its grip with the seat where the rider sits; the bars start at the hands of one who stands',()=>{
  assert.ok(high('chair',1)>-.3&&high('chair',1)<.4,'the grip on the cable')
  assert.ok(low('chair',1)>-types.chair.seat-1&&low('chair',1)<-types.chair.seat,'the footrest under the seat')
  assert.ok(high('sit',2)<1&&low('sit',2)<-1,'the skis of one who sits point the way they go, -z')
  assert.ok(low('ttow',1)>-.12&&low('ttow',1)<.05&&high('ttow',1)>1.6)
})
test('a figure takes its colours from the instance, the accent of the hill colours the lift',()=>{
  const m=instances(shape('ride',null,true),3,true)
  assert.equal(m.geometry.attributes.topColor.count,3);assert.ok(m.isInstancedMesh)
  const paint=hex=>{const c=shape('chair',{accent:hex}).attributes.color.array,[r,g,b]=rgb(hex);let n=0;for(let i=0;i<c.length;i+=3)if(Math.abs(c[i]-r)+Math.abs(c[i+1]-g)+Math.abs(c[i+2]-b)<1e-4)n++;return n}
  assert.ok(paint(0xc8342b)>50);assert.ok(colours.accent)
  assert.ok(shape(['ttow','tgear'],{accent:1},true).attributes.position.count>corners('ttow').length)
  assert.ok(new T.Box3().setFromBufferAttribute(shape('cwheel').attributes.position).max.x>2)
})
test('the skiers of the crowd keep on their piste and off the bumps, gates and trees, and never jump',()=>{
  for(const area of areas)for(let n=0;n<hills[area.name].skiers;n++){
    let last=null,seen=0
    for(let t=0;t<200;t+=.2){
      const c=crowd(area,n,t,kickers)
      if(!c){last=null;continue}
      seen++
      const q=area.pistes[c.i],room=q.width/2
      assert.ok(Math.abs(c.aside)<room,area.name+n+' off the piste')
      const p=onLine(area,c.i,c.at,c.aside)
      if(last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<3.2,area.name+' '+n+' jumped '+Math.hypot(p.x-last.x,p.z-last.z)+' at '+c.at)
      last=p
      for(const [from,to,free] of busy(area,c.i,kickers))if(c.at>from&&c.at<to)assert.ok(c.at<13||c.aside*free>0,area.name+' '+n+' in the way at '+c.at)
    }
    assert.ok(seen>400,area.name+n+' seen '+seen)
  }
})
