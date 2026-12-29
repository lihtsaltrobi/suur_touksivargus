// B1963: whole roofs for the old town's houses, and the same houses far off.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {roofed,shell,steps,clip,inside,areaOf,at,outline,surface,ways} from '../tools/oldtown-roofs.mjs'
import {ARCH,arched,lining} from '../tools/oldtown-arches.mjs'
import {mapped} from '../tools/tidy-oldtown.mjs'
import {packFar,unpackFar,farOrder} from '../public/oldtown-far-rules.js'
import {unpack,covers,fronts,row,slopeOf,stoneTone,frontTone} from '../public/oldtown-rules.js'
import {ownHouse,PITCHED,panes} from '../public/skyline-rules.js'
import {taken} from '../public/town-wall-rules.js'

// B2193: what a tower or the town wall was cut out of is shut by that tower or wall (public/town-wall-rules.js).
const byWall=(x,z)=>[-1.2,-.4,0,.4,1.2].some(u=>[-1.2,-.4,0,.4,1.2].some(v=>taken(x+u,z+v)))
const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
// A gable's roof over a 12 × 8 m plan in crooked scraps, as the survey gives it: the ridge runs along x at z 0; each point is up to 8 cm off.
let n=5;const rnd=()=>((n=n*16807%2147483647)/2147483647-.5)*.16
const scraps=(x0,x1,half,eaves,rise,turned=false)=>{
  const h=(x,z)=>eaves+rise*(1-Math.abs(z)/half),out=[],P=new Map(),p=(x,z)=>{const k=x+','+z;if(!P.has(k))P.set(k,[x,h(x,z)+rnd(),z]);const q=P.get(k);return turned?[q[2],q[1],q[0]]:q}
  for(let x=x0;x<x1;x+=2)for(let z=-half;z<half;z+=2)out.push([p(x,z),p(x+2,z),p(x,z+2)],[p(x+2,z),p(x+2,z+2),p(x,z+2)])
  return out
}
const build=(model,next=()=>undefined)=>{const got={walls:[],gables:[],roofs:[]};shell(model,next,{wall:(a,b,l,h,blind)=>got.walls.push({a,b,l,h,blind}),gable:(...t)=>got.gables.push(t),roof:(flat,...t)=>got.roofs.push(t)});return got}

test('B1963: a gable roof in scraps becomes two whole slopes with the ridge along the house',()=>{
  for(const turned of [false,true]){
    const plan=turned?box(-4,-6,4,6):box(-6,-4,6,4),m=roofed([plan],scraps(-6,6,4,6,4,turned))
    assert.equal(m.parts.length,2);assert.ok(m.error<.08,m.error)
    const [p,q]=m.parts.map(p=>p.plane)
    assert.ok(Math.abs(p.pitch-45)<2&&p.pitch===q.pitch,'one pitch: '+p.pitch)
    for(const s of [p,q])assert.ok(Math.abs(turned?s.b:s.a)<1e-9,'it falls square to the long wall')
    const ridge=m.cuts[0];assert.ok(Math.abs(ridge.n[turned?0:1])>1-1e-9&&Math.abs(ridge.d)<.15,'the ridge over the middle')
    const got=build(m);assert.equal(got.roofs.length,4)
    // The front is one wall to the eaves with its gable over it.
    assert.equal(got.walls.length,4);for(const w of got.walls)assert.ok(w.l===0&&Math.abs(w.h-6)<.15)
  }
})
test('B1963: the parts of a cut plan are the plan: nothing over a neighbour, nothing left out, yards stay open',()=>{
  const yard=[box(0,0,20,16),box(6,6,14,10).reverse()],marks=yard.map(l=>l.map((_,i)=>i))
  for(const [n1,d] of [[[1,0],10],[[.6,.8],12],[[0,1],3],[[.6,.8],1]]){
    const lo=clip(yard,marks,n1,d,-1),hi=clip(yard,marks,[-n1[0],-n1[1]],-d,-1)
    assert.ok(Math.abs(areaOf(lo.loops)+areaOf(hi.loops)-areaOf(yard))<1e-9,n1+' '+d)
    for(let x=.5;x<20;x++)for(let z=.5;z<16;z++)assert.equal(inside(lo.loops,x,z)||inside(hi.loops,x,z),inside(yard,x,z))
  }
})
test('B1963: a lower wing keeps its height, and the wall over it stands from its roof up',()=>{
  const high=scraps(-6,6,4,9,4),low=scraps(6,14,4,3,3),m=roofed([box(-6,-4,14,4)],[...high,...low])
  assert.equal(m.parts.length,4);assert.ok(m.error<.12)
  const got=build(m),step=[...got.walls.filter(w=>w.l>1),...got.gables.filter(t=>t.every(p=>Math.abs(p[0]-6)<.6))];assert.ok(step.length,'a wall between them')
  // A neighbour as high as the wing covers the wall below its roof.
  const beside=build(m,(x,z)=>x>14?4.5:undefined);assert.ok(!beside.walls.some(w=>w.l===0&&w.a[0]>13.9&&w.b[0]>13.9))
})
test('B1963: the two slopes of a gable meet at the ridge, though the house is two gables whose ridges do not run in one line',()=>{
  // Uus street: two halves, the ridge of the second 1.4 m further back; one cut used to serve both, with a band of plaster along it.
  const half=(x0,x1,mid,rise)=>scraps(x0,x1,4,6,rise).map(t=>t.map(p=>[p[0],p[1],p[2]+mid]))
  const m=roofed([[[-12,-4],[0,-4],[0,-2.6],[12,-2.6],[12,5.4],[0,5.4],[0,4],[-12,4]]],[...half(-12,0,0,3),...half(0,12,1.4,3.4)])
  const along=steps(m).filter(s=>Math.abs(s.n[1])>.9&&s.step>.05&&s.len>1);assert.deepEqual(along.map(s=>[s.len.toFixed(1),s.step.toFixed(2)]),[])
  const area=m.parts.reduce((s,p)=>s+areaOf(p.loops),0);assert.ok(Math.abs(area-192)<.05,'the parts are still the plan: '+area);assert.ok(m.error<.15,m.error)
  for(const p of m.parts)assert.ok(Math.abs(p.plane.a)<.05,'the tiles run along the eaves: '+JSON.stringify([p.plane,areaOf(p.loops)]))
})
test('B1963: a low step between two slopes wears the roof, a high one is wall',()=>{
  const sq=(x0,x1,i)=>({loops:[box(x0,0,x1,6)],marks:[i?[4,5,6,-1]:[0,-1,2,3]]}),slope=c=>({a:0,b:.6,c,pitch:31,deg:-90})
  for(const [h,low] of [[.6,true],[2.4,false]]){
    const got={step:0,gable:0},m={cuts:[{n:[1,0],d:5}],parts:[{...sq(0,5,0),plane:slope(5)},{...sq(5,10,1),plane:slope(5+h)}]}
    assert.equal(steps(m)[0].low,low)
    shell(m,()=>undefined,{wall(a,b){if(a[0]===5&&b[0]===5)got.gable++},roof(){},gable:(...t)=>{if(t.every(p=>p[0]===5))got.gable++},step:()=>got.step++})
    assert.deepEqual([got.step>0,got.gable>0],[low,!low])
  }
})
test('B1963: few low steps are left between the slopes of the whole old town, and they are tiles',()=>{
  // Upright triangles among the roofs are the steps: 3149 m of them, 7214 m before the slopes were made to meet.
  let area=0
  for(const h of houses)for(let i=0;i<h[9].length;i+=10){
    const t=h[9].slice(i+1,i+10).map(v=>v/10),u=[0,1,2].map(k=>t[k+3]-t[k]),v=[0,1,2].map(k=>t[k+6]-t[k]),flat=Math.abs(u[0]*v[2]-u[2]*v[0])/2,all=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2
    if(flat<all*.12)area+=all
  }
  assert.ok(area>300&&area<900,area+' m²')
})
test('B1963: a path through a house goes under an arch, a path to its door does not',()=>{
  const plan=[box(0,0,20,12)],through={width:2,line:[[8,-5],[9,6],[8,17]]},door={width:2,line:[[16,-5],[16,3]]}
  const a=arched(plan,[through,door]);assert.ok(a.doors>2.5)
  for(let z=.2;z<12;z+=.4){const x=z<6?8+(z+5)/11:9-(z-6)/11;for(const o of [-.9,0,.9])assert.ok(!a.plans.some(p=>inside(p,x+o,z)),'open at '+x+' '+z)}
  assert.ok(a.plans.some(p=>inside(p,16,2)));assert.ok(Math.abs([...a.plans,...a.open].reduce((s,p)=>s+areaOf(p),0)-240)<.5)
  const {sides,ceiling}=lining(a),L=sides.reduce((s,[p,q])=>s+Math.hypot(p[0]-q[0],p[1]-q[1]),0);assert.ok(L>23&&L<27,L);assert.ok(ceiling.length>=2)
})
test('B1963: the mapped paths run free through the houses whose plan is their roof\'s',()=>{
  const ways=mapped();assert.ok(ways.length>40)
  const free=(x,z)=>!houses.some(h=>Math.hypot(h[2]-x,h[4]-z)<120&&h[5].some((f,i)=>inside([loop(f),...h[6][i].map(loop)],x-h[2],z-h[4])))
  for(const [x,z] of [[206,320],[202,306],[200,298],[649,248],[654,241],[657,234],[661,227],[976,210],[654,384],[488,155],[602,79]])assert.ok(free(x,z),x+' '+z)
})
test('B1963: a house known only by its yard gets its plan back from its roof',()=>{
  const top=surface([[[0,5,0],[20,5,0],[0,5,6]],[[20,5,0],[20,5,6],[0,5,6]],[[0,5,6],[6,5,6],[0,5,16]],[[6,5,6],[6,5,16],[0,5,16]]])
  const [l,...more]=outline(top,[0,20,0,16],box(0,0,20,6).concat([[6,6],[6,16],[0,16]]))
  assert.equal(more.length,0);assert.ok(Math.abs(Math.abs(areaOf([l]))-180)<4,areaOf([l]));assert.equal(l.length,6)
  assert.ok(Math.abs(ways([l])[0]%90)<.5)
})

const town=Object.values(JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url)))).tiles).flat(),houses=town.filter(h=>h[3]!==null)
const loop=f=>Array.from({length:f.length/2},(_,i)=>[f[i*2]/10,f[i*2+1]/10])
test('B1963: in the old town every roof lies over its own plan, in few slopes',()=>{
  let tris=0,out=0,arches=0
  for(const h of houses){
    const plans=h[5].map((f,i)=>[loop(f),...h[6][i].map(loop)]),r=h[9];tris+=r.length/10
    // Over an arch's ceiling the house goes on.
    const low=[];for(let i=0;i<r.length;i+=10)if([2,5,8].every(k=>r[i+k]===ARCH.high*10))low.push([[r[i+1],r[i+3]],[r[i+4],r[i+6]],[r[i+7],r[i+9]]].map(p=>p.map(v=>v/10)))
    for(let i=0;i<r.length;i+=10){
      const [x,z]=[1,3].map(k=>(r[i+k]+r[i+k+3]+r[i+k+6])/30),a=Math.abs((r[i+4]-r[i+1])*(r[i+9]-r[i+3])-(r[i+7]-r[i+1])*(r[i+6]-r[i+3]))/200
      if(a>.5&&!plans.some(p=>inside(p,x,z))){if(low.some(t=>inside([t],x,z)))arches+=a;else out+=a}
    }
  }
  assert.ok(out<150,'over the edge: '+out.toFixed(0)+' m²');assert.ok(tris<28000,tris+' triangles, 43 554 before');assert.ok(arches>200)
})
test('B1963: the rows of tiles run along the eaves: a slope is one plane, and most fall square to a wall of their house',()=>{
  let square=0,all=0
  for(const h of houses.filter(h=>h[0]===0)){
    const w=ways(h[5].map(loop)),r=h[9]
    for(let i=0;i<r.length;i+=10){
      if(r[i]===covers.flat)continue
      const [a,b,c,d,e,f,g,k,l]=r.slice(i+1,i+10),u=[d-a,e-b,f-c],v=[g-a,k-b,l-c],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...m)/200
      if(size<4)continue
      const deg=Math.atan2(m[2],m[0])*180/Math.PI;all+=size;if(w.some(q=>Math.abs((deg-q+405)%90-45)<1.5))square+=size
    }
  }
  assert.ok(square/all>.7,(square/all).toFixed(2))
})
test('B1963: no side of a house without a neighbour is open',()=>{
  const all=houses.map(h=>({h,plans:h[5].map((f,i)=>[loop(f),...h[6][i].map(loop)]),r:Math.max(...h[5].flat().map(Math.abs))/7}))
  let open=0,sides=0
  for(const o of all){
    const {h}=o,near=all.filter(q=>Math.hypot(q.h[2]-h[2],q.h[4]-h[4])<q.r+o.r+3)
    for(const plan of o.plans)for(const l of plan)l.forEach((p,i)=>{
      const q=l[(i+1)%l.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<2)return
      for(const t of [.25,.5,.75]){
        const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,nx=(q[1]-p[1])/L,nz=-(q[0]-p[0])/L
        if([-.1,.1].every(s=>o.plans.some(c=>inside(c,x+nx*s,z+nz*s))))continue // a seam inside the house, by an arch
        if([.3,1.2].some(s=>[s,-s].some(s=>near.some(n=>n!==o&&n.plans.some(c=>inside(c,x+nx*s+h[2]-n.h[2],z+nz*s+h[4]-n.h[4]))))))continue
        if(byWall(x+h[2],z+h[4]))continue
        sides++;let hit=false;const X=x*10,Z=z*10
        for(let k=0;k<h[7].length&&!hit;k+=7){const [a,b,c,d,low]=h[7].slice(k,k+5),u=c-a,v=d-b,s=((X-a)*u+(Z-b)*v)/(u*u+v*v||1);hit=low<5&&s>-.02&&s<1.02&&Math.hypot(X-a-s*u,Z-b-s*v)<3}
        for(let k=0;k<h[8].length&&!hit;k+=9){const g=h[8].slice(k,k+9);hit=Math.min(g[1],g[4],g[7])<5&&X>Math.min(g[0],g[3],g[6])-3&&X<Math.max(g[0],g[3],g[6])+3&&Z>Math.min(g[2],g[5],g[8])-3&&Z<Math.max(g[2],g[5],g[8])+3}
        if(!hit)open++
      }
    })
  }
  assert.ok(sides>5000&&open/sides<.003,open+' of '+sides)
})

test('B1963: the far old town is the same houses: colours, places and roofs, far to near',()=>{
  const wall=[[[0,0,0],[4,0,0],[4,6,0]]],roof=[[[[0,6,0],[0,8,-3],[4,6,0]],false],[[[0,9,0],[0,9,-3],[4,9,0]],true]]
  const {bytes,triangles}=packFar([{x:100,z:20,y:5,wall:0xf1e6c8,roof:0xc4573a,kind:0,walls:wall,roofs:roof},{x:900,z:20,y:0,wall:0xffffff,roof:0,kind:1,walls:wall,roofs:[]}])
  const f=unpackFar(bytes);assert.equal(triangles,4);assert.equal(f.count,12)
  assert.deepEqual([...f.position.slice(0,6)],[100,5,20,104,5,20]);assert.deepEqual([...f.middle.slice(0,3)],[100,5,20])
  assert.deepEqual([2,11,20,29].map(i=>f.wall[i]),[1,-1,-2,0]) // windows, tiles, a flat roof, a church's wall
  assert.ok(f.tint[12]>f.tint[13]*3&&f.tint[0]>200)
  assert.equal(f.normal[2],127) // the front looks out
  const order=new Uint32Array(12);farOrder(f.houses,0,0,order);assert.deepEqual([...order.slice(0,3)],[9,10,11]);farOrder(f.houses,1000,0,order);assert.equal(order[11],11)
})
test('B1963: the packed far town is small, stands where the houses stand and has no more triangles than the boxes it replaces and some',()=>{
  const f=unpackFar(new Uint8Array(gunzipSync(readFileSync(new URL('../public/oldtown-far.bin',import.meta.url)))))
  assert.ok(f.houses.length>600&&f.count/3<25000,f.houses.length+' houses, '+f.count/3);assert.ok(readFileSync(new URL('../public/oldtown-far.bin',import.meta.url)).length<200000)
  const real=houses.map(unpack);for(const h of f.houses)assert.ok(real.some(r=>Math.hypot(r.x-h.x,r.z-h.z)<.2))
  // A wall tower and a spire's shaft stay the skyline's own.
  const b={w:[8,20,9],d:[8,12,9],h:[24,12,40],tone:[PITCHED,PITCHED,0]};assert.deepEqual([0,1,2].map(k=>ownHouse(b,k)),[false,true,false])
  assert.match(panes,/float skyPane\(vec3 face\)/)
})
test('B1998: a house on the edge of Toompea has a rock wall without windows under it, near and far off',()=>{
  const real=houses.map(unpack),edge=real.filter(slopeOf),blank=[row.stone,row.slit]
  assert.equal(edge.length,9) // every one named in the table stands in the town
  const f=unpackFar(new Uint8Array(gunzipSync(readFileSync(new URL('../public/oldtown-far.bin',import.meta.url)))))
  for(const h of edge){
    const {foot}=slopeOf(h),rows=fronts(h,20,0,h.top,0)
    assert.equal(rows[0].low,0);assert.ok(Math.abs(rows.at(-1).high-h.top)<1e-9);rows.slice(1).forEach((r,i)=>assert.ok(Math.abs(r.low-rows[i].high)<1e-9,'no gap'))
    for(const r of rows)assert.equal(blank.includes(r.row),r.high<foot+.01,r.low+' to '+r.high+' of '+foot)
    assert.notEqual(stoneTone(h,row.stone),frontTone(h))
    const far=f.houses.find(o=>slopeOf(o)===slopeOf(h));assert.ok(far)
    let low=Infinity;for(let i=far.first;i<far.first+far.count;i++)if(f.wall[i*3+2]===1)low=Math.min(low,f.wall[i*3+1])
    assert.ok(low<-2,'the far one has the wall too: '+low)
  }
  const other=real.find(h=>!slopeOf(h)&&!h.kind);assert.ok(!blank.includes(fronts(other,20,0,12,0)[0].row))
})
