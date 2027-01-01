// Test the exported triangles, including backface winding and the two moving meshes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/prims-art.js'
import {finish} from '../public/build-steps.js'
import {load,has} from '../public/vessel-model.js'
import {fleet,layout,halfBeam,rise} from '../public/ferry-rules.js'
import {hull,fitting,hinges} from '../public/ferry-art.js'

await load('ships')
await load('ferries')
const tris=g=>g.index.count/3
const ships=fleet(0)
test('every livery fits the three draws outside and two more aboard',()=>{
  for(const s of ships){
    assert.ok(has(s.size+'body')&&has('praam'+s.size))
    const {skin,ramp,visor,inside,lamps}=finish(fitting(s))
    const exterior=tris(skin)+2*(tris(ramp)+tris(visor))
    assert.ok(exterior<14000&&exterior+tris(inside)+tris(lamps)<60000)
    assert.ok(tris(hull(s.size,s.look).skin)<1500)
    for(const geo of [skin,ramp,visor,inside,lamps])assert.equal(geo.groups.length,0)
  }
})

// Slice the mesh at 4 cm intervals. In each vertical section take the union of
// the triangle spans facing the observer. A missing inner face must fail even
// when the outer skin is continuous.
function sections(geo,across,side,face,span,keep,range){
  const p=geo.attributes.position,n=geo.attributes.normal
  const U=across?'getX':'getZ',V=across?'getZ':'getX'
  const columns=Array.from({length:Math.round(span*50)},()=>[])
  for(let i=0;i<p.count;i+=3){
    if(n[V](i)*side*face<.3)continue
    const a=[i,i+1,i+2].map(j=>[p[U](j),p.getY(j),side*p[V](j)])
    const lo=Math.min(...a.map(v=>v[0])),hi=Math.max(...a.map(v=>v[0]))
    for(let j=Math.max(0,Math.floor((lo+span)*25));j<columns.length;j++){
      const u=(j+.5)/25-span
      if(u>hi)break
      const hits=[]
      for(let k=0;k<3;k++){
        const [x,y,z]=a[k],[X,Y,Z]=a[(k+1)%3]
        if((x>u)===(X>u))continue
        const f=(u-x)/(X-x)
        if(keep(u,z+(Z-z)*f))hits.push(y+(Y-y)*f)
      }
      if(hits.length===2)columns[j].push([Math.min(...hits),Math.max(...hits)])
    }
  }
  for(const [j,list] of columns.entries()){
    const u=(j+.5)/25-span,[bottom,top]=range(u)
    let y=bottom
    for(const [a,b] of list.sort((a,b)=>a[0]-b[0])){
      if(a>y+.05)break
      y=Math.max(y,b)
    }
    assert.ok(y>=top-.05,JSON.stringify({across,side,face,u,y,top}))
  }
}

for(const size of ['big','small']){
  const s=ships.find(s=>s.size===size),o=layout(size),{skin,ramp,visor,inside}=finish(fitting(s))
  const D=s.deck,e=o.hinge
  test(size+' the exported treads cover the full slope within five centimetres',()=>{
    for(const q of o.stairs){
      const {position:p,normal:n}=(q.from==='sun'?skin:inside).attributes
      const runs=[]
      for(let i=0;i<p.count;i+=3){
        if(n.getY(i)<.999)continue
        const ids=[i,i+1,i+2],x=ids.map(j=>p.getX(j)),u=ids.map(j=>-p.getZ(j))
        if(Math.abs(Math.max(...x)-q.v-q.w/2)>.003||Math.abs(Math.min(...x)-q.v+q.w/2)>.003)continue
        const y=p.getY(i)-D
        if(y<=q.y||y>=q.y+q.h)continue
        const a=Math.min(...u),b=Math.max(...u)
        if(a<q.u-q.l/2-.003||b>q.u+q.l/2+.003)continue
        for(const t of [a,b])assert.ok(Math.abs(y-rise(q,t))<.05,JSON.stringify({q,t,y}))
        runs.push([a,b])
      }
      let end=q.u-q.l/2
      for(const [a,b] of runs.sort((a,b)=>a[0]-b[0])){
        assert.ok(a<=end+.003)
        end=Math.max(end,b)
      }
      assert.ok(Math.abs(end-q.u-q.l/2)<.003)
    }
  })
  test(size+' both faces of the shell meet from stem to stem',()=>{
    for(const side of [-1,1])for(const face of [-1,1]){
      sections(skin,false,side,face,e,(u,v)=>v>halfBeam(o,u)-.41,u=>{
        const r=Math.max(0,(Math.abs(u)-e+o.taper)/o.taper)
        const high=Math.abs(u)<o.casing.u?o.casing.h:o.wall+r*(o.bow-o.wall)
        return [face===1?D-(D-.4)*Math.min(1,(e-Math.abs(u))/.63):D,D+high]
      })
      if(face===1)sections(skin,true,side,face,o.nose,(u,v)=>v>e-.9,()=>[.4,D])
    }
  })
  test(size+' both gates fill their opening, lift over the lane and meet the ramp hinge',()=>{
    for(const side of [-1,1])for(const down of [0,1]){
      const ship={...s,ramps:[down,down],hoods:[down,down]}
      for(const isHood of [false,true]){
        const m=new T.InstancedMesh(isHood?visor:ramp,null,2)
        hinges(m,ship,isHood,.012)
        const turn=new T.Matrix4()
        m.getMatrixAt(side>0?0:1,turn)
        const geo=m.geometry.clone().applyMatrix4(turn)
        geo.computeBoundingBox()
        const {min,max}=geo.boundingBox
        if(!down){
          if(isHood)assert.ok(Math.abs((side>0?max.z:-min.z)-s.length/2)<.05)
          for(const face of [-1,1])sections(geo,true,side,face,o.open/2,(u,v)=>v>=e-.01,()=>[D,D+o.bow])
        }else if(isHood)assert.ok(min.y>D+o.bow-.01)
        else{
          assert.ok(Math.abs((side>0?min.z:-max.z)-e)<.01)
          assert.ok(Math.abs((side>0?max.z:-min.z)-e-o.ramp)<.02)
          assert.ok(Math.abs(max.x-o.open/2)<.01&&Math.abs(min.x+o.open/2)<.01)
        }
      }
    }
  })
}

