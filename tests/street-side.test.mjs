// B1982: the side of a tile's streets as a job for a tile worker (street-side.js, street-side-job.js): the same signs, lamps, trees,
// boards, shadows and leaves whether a worker made them from its copy of the tile or the page did, and each thing in the street
// linked to its own parts of the meshes. The worker here is one in name: its messages are copied and transferred as real ones are.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {thick} from '../public/quick-lists.js'

// The words and pictures are painted on the page either way: a canvas that takes anything.
const ink=()=>new Proxy({canvas:{width:0,height:0},measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
const canvas=(w=8,h=8)=>{const c={width:w,height:h,style:{},addEventListener(){}},x=ink();x.canvas=c;c.getContext=()=>x;return c}
let jobs=0,broken=false,last=null,cored=false
// B2302: the core a tile worker asks for itself (tile-worker.js joinsHere()), here from the file.
const joins=async()=>{
  const {joining,usable}=await import('../public/tuum-join.js'),{fromWasm}=await import('../public/tuum.js')
  return {core:usable(await fromWasm(readFileSync(new URL('../public/tuum/tuum.wasm',import.meta.url)))),joining}
}
const posted=[]
globalThis.Worker=class{
  parts={}
  postMessage(m){
    m=structuredClone(m);if(m.lines)thick(m.lines)
    if(m.part){Object.assign(this.parts,m.part);return}
    const {core,...job}={...this.parts,...m.sides};this.parts={};jobs++;last=job;cored=!!core
    posted.push((async()=>{
      const {laySides,buffersOf}=await import('../public/street-side-job.js')
      let answer
      try{if(broken){delete job.stops;job.unsent=['stops']}const data=laySides(job,core?await joins():null);answer={id:m.id,data:structuredClone(data,{transfer:buffersOf(data)})}}catch(e){answer={id:m.id,error:e.message}}
      this.onmessage({data:answer})
    })())
  }
  terminate(){}
}
const {T,group,box}=await import('../public/art.js')
const {streetSide,sides,looseOf,ROW}=await import('../public/street-side.js')
const {sideJobs}=await import('../public/tile-pool.js')
const {batching,sign}=await import('../public/prims-art.js')
const {kits}=await import('../public/facade-kit-parts.js')
const {dress}=await import('../public/house-job-rules.js')
const {netOf}=await import('../public/round-job-rules.js')
const {crossingsAt,terrain,footing}=await import('../public/streets.js')
const {floorAt}=await import('../public/linnahall-rules.js')
const {thing,stand}=await import('../public/thing-rules.js')
const {lightPosts}=await import('../public/road-posts.js')
const {slab:propSlab}=await import('../public/props-rules.js')
const {finish}=await import('../public/build-steps.js')

globalThis.document??={createElement:()=>canvas(),createElementNS:()=>canvas(),fonts:{ready:Promise.resolve()},addEventListener(){}} // after the modules: they ask whether there is a page
const way=(line,width,more={})=>({line,width,name:'Proovi',surface:'asphalt',highway:'residential',...more})
const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
function tile(){
  const X=600,Z=-900,at=l=>l.map(([x,z])=>[x+X,z+Z]),g=group(new T.Group(),0,0,0)
  const t={x:X,z:Z,g,dynamic:new T.Group(),ways:[way(at([[-150,0],[0,0],[150,0]]),9),way(at([[0,-150],[0,0],[0,150]]),7,{name:'Teine'}),way(at([[-150,90],[150,95]]),6,{name:'Kolmas'})],reach:[],beyond:[],bans:[],forks:[],
    areas:[],grades:[],grid:Array.from({length:289},(_,i)=>16+Math.sin(i/9)*2),lie:null,ponds:[],decks:[],crossings:[],stops:[[X+60,Z+8,'Proovi',1,1],[X-70,Z-8,'Teine',3,0]],rails:[],trams:[],sea:null,seaNear:null,stone:null,cover:null,
    details:[['tree',X-100,Z-70],['tree',X-90,Z-74],['tree',X+90,Z+60],['shrub',X+95,Z+66]],places:[{x:X+20,z:Z-20,kind:'pood',shop:'toit',name:'Pood'}],names:[],addresses:[[X-40,Z-20,'Proovi','1','apartments',''],[X+40,Z-20,'Proovi','3','house',''],[X+40,Z+25,'Proovi','2','house','']],kinds:[],fronts:[],signs:[],cameras:[],
    keep:[],marks:[],lotTrees:[],lots:[],plaza:null,benches:[],lamps:[],plates:[],gates:[],forecourts:[],fuel:[],solids:[],props:[],things:[],lids:[],covers:[],rides:[],standing:[],signals:[],medians:{islands:[]},crossWalks:[],traffic:[],walkers:[],cars:[],animals:[],pumps:[]}
  t.blocks=[rect(-60,-32,40,12),rect(20,-32,40,12),rect(20,18,40,12),rect(-60,20,40,12)].map(l=>({line:at(l),h:22,kind:'apartments'}))
  t.height=(x,z,y,heading)=>floorAt(x,z,y,heading,footing(t,x,z,y,heading),!!t.grid) // as city.js
  t.kits=kits();dress(t.kits,t)
  t.kits.slab(X-30,18,Z-20,[0,-1],1,1,.1,'#aabbcc')
  // The page's own: a thing of boxes, loose boxes, a sign and a lamp the traffic light has.
  const h=group(g,X+100,terrain(t,X+100,Z+20),Z+20,.4);box(h,0x884422,0,.5,0,1,1,1);box(h,0x224488,0,1.2,0,.4,.4,.4)
  stand(t,thing('kiosk',X+100,terrain(t,X+100,Z+20),Z+20),[...h.children],propSlab(X+100,Z+20,1,1,20,.4))
  box(g,0x123456,X-100,17,Z+40,2,1,3);sign(g,'Tere',X-90,18,Z+40,2,.5)
  t.signals=[{arms:[{pole:{x:X+7,z:Z+8,a:0},lamps:{mesh:null,at:0,unlit:[]},plate:null}],walks:[]}]
  g.userData.trunks=[[X-120,Z-60,2,'linden',16,24,0x668844]]
  return t
}
const numbers=(l,what)=>{assert.ok([...l].every(v=>v===v),what+' has a NaN');return l}
// Everything there is to see and to hit, with the meshes by their number.
function told(t){
  const ids=new Map(),meshes=[];t.g.updateMatrixWorld(true)
  t.g.traverse(o=>{
    if(!o.isMesh)return
    ids.set(o,ids.size);const a=o.geometry.attributes
    meshes.push({name:o.name,count:o.count,place:o.matrixWorld.toArray(),shown:o.visible,casts:o.castShadow,takes:o.receiveShadow,order:o.renderOrder,range:[o.geometry.drawRange.start,o.geometry.drawRange.count],
      parts:[...Object.keys(a).sort().map(k=>[k,a[k].array]),['index',o.geometry.index?.array],['im',o.instanceMatrix?.array],['ic',o.instanceColor?.array]].filter(q=>q[1])})
  })
  const link=p=>({...p,mesh:ids.get(p.mesh)}),lists=['props','lamps','benches','covers','keep','lids','utilityPads']
  const things=t.things.map(q=>({kind:q.kind,x:q.x,y:q.y,z:q.z,shaft:!!q.shaft,parts:q.parts.map(p=>({mesh:ids.get(p.mesh),i:p.i,whole:p.whole})),plate:q.plate?link(q.plate):null,plates:q.plates?.map(link),
    lists:q.lists.map(([l,o])=>[lists.find(k=>t[k]===l),l.indexOf(o)]),solids:q.solids.map(b=>[t.props.indexOf(b),b.thing===q])}))
  const rest={};for(const k of ['lamps','benches','covers','keep','utilityPads','platforms','roadSigns','leafCells'])rest[k]=JSON.stringify(t[k],(n,v)=>n==='thing'||n==='pole'&&v?.kind?t.things.indexOf(v):n==='mesh'?undefined:v)
  rest.props=JSON.stringify(t.props,(n,v)=>n==='thing'?t.things.indexOf(v):v);rest.trunks=JSON.stringify(t.g.userData.trunks);rest.kits=t.kits.count
  return {meshes,things,rest}
}
function same(a,b){
  assert.deepEqual(b.things,a.things);for(const k in a.rest)assert.equal(b.rest[k],a.rest[k],k)
  assert.deepEqual(b.meshes.map(m=>[m.name,m.count,m.casts,m.takes,m.order]),a.meshes.map(m=>[m.name,m.count,m.casts,m.takes,m.order]))
  a.meshes.forEach((m,i)=>{
    const o=b.meshes[i];assert.deepEqual(o.place,m.place,m.name);assert.deepEqual(o.range,m.range,m.name);assert.deepEqual(o.parts.map(p=>p[0]),m.parts.map(p=>p[0]),m.name)
    m.parts.forEach(([k,l],j)=>{const r=numbers(o.parts[j][1],m.name+' '+k);assert.equal(r.length,l.length,m.name+' '+k);assert.equal(r.constructor,l.constructor,m.name+' '+k);for(let n=0;n<l.length;n++)if(!Object.is(l[n],r[n])&&!(l instanceof Float32Array&&Math.abs(l[n]-r[n])<=Math.max(Math.abs(l[n]),.25)*2.4e-7))assert.fail(m.name+' '+k+' '+n+': '+l[n]+' '+r[n])})
  })
}
const ask=t=>{const streets=finish(netOf(t)),j=[];return {streets,under:crossingsAt(t).under,sites:[[t.x-30,t.z+7,0],[t.x+30,t.z-7,Math.PI]],junction:j,crossing:[{x:t.x+9,z:t.z+6,a:0}],zebras:null}}
async function built(worker){
  const t=tile(),q=ask(t),before=jobs
  const z=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);z.name='zebras';t.g.add(z);q.zebras=z
  if(!worker){finish(sides(t,{...q,around:[],lights(){lightPosts(t,(x,z)=>terrain(t,x,z))}}))}
  else{
    const job=streetSide(t,q);let r;for(let i=0;i<4000&&!(r=job.next()).done;i++)if(r.value==='wait')await posted.at(-1)
    assert.ok(r.done);assert.equal(jobs,before+1)
  }
  finish(batching(t.g,100,(x,z)=>terrain(t,x,z)))
  return t
}
test('B1982 the switch is off: no worker is asked, and the page makes the same',async()=>{
  assert.equal(sideJobs.on,true,'on in a browser, off on the Xbox')
  sideJobs.on=false
  const before=jobs,t=tile(),q=ask(t);for(const v of streetSide(t,q))assert.notEqual(v,'wait')
  assert.equal(jobs,before);assert.equal(t.sidedBy,'page')
  finish(batching(t.g,100,(x,z)=>terrain(t,x,z)));const a=told(t)
  const o=tile();finish(sides(o,{...ask(o),around:[],lights(){lightPosts(o,(x,z)=>terrain(o,x,z))}}));finish(batching(o.g,100,(x,z)=>terrain(o,x,z)))
  same(told(o),a)
  sideJobs.on=true // for the tests below
})
test('B1982 the side of the streets is the same from a worker as from the page',async()=>{
  const a=await built(false),b=await built(true)
  assert.equal(b.sidedBy,'worker');assert.equal(a.sidedBy,undefined)
  const w=told(a),v=told(b)
  assert.ok(w.things.length>15&&w.meshes.length>8,'something stands there: '+w.things.length+' '+w.meshes.length)
  for(const n of ['street-signs','Kontaktvarjud','Plakatid','Langenud lehed'])assert.ok(w.meshes.some(m=>m.name===n),n)
  assert.ok(w.things.some(q=>q.kind==='lamp')&&w.things.some(q=>q.kind==='kiosk'&&(q.parts.length||q.plates?.length)))
  same(w,v)
})
test('B2302 the same again where the worker joins it with the core, asked for by the setting of the page',async()=>{
  const {tiles}=await import('../public/tuum.js'),{stats}=await import('../public/tuum-join.js')
  const a=await built(false);assert.equal(cored,false);const n=stats.jobs,left=stats.left
  tiles.on=true;let b;try{b=await built(true)}finally{tiles.on=false}
  assert.equal(b.sidedBy,'worker');assert.equal(cored,true);assert.equal(stats.jobs,n+1);assert.equal(stats.left,left);assert.ok(!('core' in last))
  same(told(a),told(b))
})
test('B1982 what a step asks for and the page did not send is an error there, and the page does the job',async()=>{
  broken=true
  const said=[],{warn,error}=console;console.warn=(...a)=>said.push(a.join(' '));console.error=()=>{}
  let t;try{t=await built(true)}finally{broken=false;console.warn=warn;console.error=error}
  assert.equal(t.sidedBy,'page');assert.ok(said.some(s=>/not sent/.test(s)),said.join())
  same(told(await built(false)),told(t))
})
test('B1982 the job is plain data, and big lists of numbers go in one array',async()=>{
  await built(true)
  assert.ok(last.loose instanceof Float64Array&&last.loose.length%ROW===0&&last.loose.length>0)
  assert.equal(typeof last.blocks[0].roofAt,'undefined');assert.ok(last.unsent.includes('traffic')||!('traffic' in last))
})
