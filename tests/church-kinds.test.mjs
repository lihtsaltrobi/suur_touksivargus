// B2217: the kinds of churches: what a church is by its faith, name and height, and how its plan and look follow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {churchForm,churchStyle,churchFromFootprint,churchLook} from '../public/church-plan.js'
import {entry,churchPlan} from '../public/landmark-rules.js'
import {churchEntry} from '../server/churches.mjs'
import {T} from '../public/art.js'
import {parse} from '../public/landmark-rules.js'
import {patch} from '../tools/skyline-churches.mjs'

const read=f=>gunzipSync(readFileSync(new URL('../'+f,import.meta.url)))
const {churches}=JSON.parse(read('server/churches.json.gz')),of=id=>churches.find(c=>c.id==='osm:way/'+id)

test('B2217: faith, name and height tell the kind: a prayer house has no tower, an orthodox church an onion',()=>{
  assert.equal(churchForm({name:'Paide baptistikoguduse palvela',denomination:'baptist',h:8}),'hall')
  assert.equal(churchForm({name:'Otepää Maarja koguduse talvekirik'}),'hall')
  assert.equal(churchForm({name:'Kihnu Püha Nikolai kirik',denomination:'orthodox'}),'orthodox')
  assert.equal(churchForm({name:'Türi kirik',denomination:'lutheran'}),'country')
  // A free congregation in a church with a real tower keeps it.
  assert.equal(churchForm({name:'Haapsalu metodisti kirik',denomination:'methodist',h:24}),'country')
  assert.equal(churchForm({name:'Tartu Peetri kirik',denomination:'lutheran',h:56}),'town')
  const hall=entry('osm:way/201164193',churchEntry(of(201164193))).church,church=entry('osm:way/248018791',churchEntry(of(248018791))).church
  assert.equal(hall.form,'hall');assert.equal(churchPlan(hall).towers.length,0)
  assert.equal(church.helm,'onion');assert.equal(churchPlan(church).towers.length,1)
})
test('B2217: every church gets the same look each time, and all of them can be drawn',()=>{
  const seen=new Set()
  let halls=0
  for(const c of churches){
    const e=churchEntry(c);if(!e)continue
    const k=entry(c.id,e).church;seen.add(k.helm+k.skin);halls+=k.form==='hall'
    assert.deepEqual(churchStyle(c.id,k.form,c),churchStyle(c.id,k.form,c))
    assert.ok(k.ridge>k.eaves&&k.towers[1]>k.ridge&&k.towers[2]>k.towers[1]+3,c.name)
    assert.match(e.wall,/^#[0-9a-f]{6}$/)
  }
  assert.ok(seen.size>=8,[...seen].join());assert.ok(halls>80&&halls<140,String(halls))
})
test('B2217: a mapped height far above the roof is the tower, colours of the map win over made-up ones',()=>{
  const box=[[0,0],[25,0],[25,11],[0,11],[0,0]],p=churchFromFootprint(box,{h:19,form:'orthodox'})
  assert.equal(p.towers[2],19);assert.ok(p.nave[2]<=19-7)
  assert.equal(churchLook({id:'osm:way/1',form:'country',colour:'#123456'}).wall,'#123456')
  assert.throws(()=>entry('osm:way/1',{h:10,outline:box,church:{...p,helm:'kuppel'}}),/helm/)
})
test('B2217: the far skyline shows the same towers: tools/skyline-churches.mjs has run',()=>{
  const raw=new Uint8Array(read('public/skyline.bin'));assert.deepEqual(patch(raw).bytes,raw)
})
test('B2217: a church is drawn in four meshes of few triangles, whole numbers all, close to its outline',async()=>{
  const x=new Proxy({},{get:(_,k)=>k==='globalCompositeOperation'?'':()=>{},set:()=>true}),was=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>x})}
  try{
    const {church}=await import('../public/church.js'),counts=[]
    const list=[...churches.map(c=>[c.id,churchEntry(c)]).filter(([,e])=>e).map(([id,e])=>entry(id,e)),
      ...parse(JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))).filter(e=>e.church)]
    for(const e of list){
      const t={g:new T.Group(),solids:[],height:(x,z)=>10+Math.sin(x/9)*.8+z*0}
      for(const _ of church(t,e));
      // Measured along the church and across it: steps, cornices and the roof's edge may stand out of the outline.
      const k=e.church,along=(x,z)=>[(x-k.a[0])*k.axis[0]+(z-k.a[1])*k.axis[1],(x-k.a[0])*k.t[0]+(z-k.a[1])*k.t[1]],line=e.outline.map(p=>along(...p))
      const lo=[0,1].map(i=>Math.min(...line.map(p=>p[i]))),hi=[0,1].map(i=>Math.max(...line.map(p=>p[i])));let n=0,m=0,far=0
      t.g.traverse(o=>{if(!o.isMesh)return;m++;const p=o.geometry.attributes.position;n+=(o.geometry.index?.count||p.count)/3
        for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),e.name);along(p.getX(i)+e.middle[0],p.getZ(i)+e.middle[1]).forEach((v,j)=>{far=Math.max(far,lo[j]-v,v-hi[j])})}})
      assert.ok(m<=(k.ruin?5:4),e.name+' '+m+' meshes');assert.ok(n>150&&n<1500,e.name+' '+n+' triangles');counts.push(n)
      assert.ok(far<5,e.name+' stands '+far+' m out')
      assert.equal(t.solids.length,1+(e.church.form==='hall'?0:e.church.single?1:2),e.name)
    }
    counts.sort((a,b)=>a-b);if(process.env.SHOW)console.log('triangles',counts[0],counts[counts.length>>1],counts.at(-1))
  }finally{globalThis.document=was}
})
