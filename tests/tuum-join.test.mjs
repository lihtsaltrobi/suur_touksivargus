// B2302: the core joins a tile's small things (tuum-join.js, tuum/src/join.rs) into the very meshes the page makes of them (prims-art.js batching(),
// street-model.js, facade-kits.js): the same numbers to the last bit, in the same order, and each thing knows its parts. On made-up things and on real
// tiles of the game (server/cities.bin): their streets with all that stands by them, their houses' wall parts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const ink=()=>new Proxy({canvas:{width:0,height:0},measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
const canvas=(w=8,h=8)=>{const c={width:w,height:h,style:{},addEventListener(){}},x=ink();x.canvas=c;c.getContext=()=>x;return c}
const {T,group,box,orb,cyl,spire}=await import('../public/art.js')
const {batching,lit,sign}=await import('../public/prims-art.js')
const {place,names}=await import('../public/street-model.js')
const {joining,wallLists,usable,stats}=await import('../public/tuum-join.js')
const {fromNative,fromWasm}=await import('../public/tuum.js')
const {sides}=await import('../public/street-side.js')
const {kits}=await import('../public/facade-kit-parts.js')
const {kits:drawnKits}=await import('../public/facade-kits.js')
const {dress,houseData,layHouses}=await import('../public/house-job-rules.js')
const {signQuads}=await import('../public/shop-sign-parts.js')
const {netOf}=await import('../public/round-job-rules.js')
const {crossingsAt,terrain,footing}=await import('../public/streets.js')
const {floorAt}=await import('../public/linnahall-rules.js')
const {joinStreets}=await import('../public/tile-prep-rules.js')
const {planOf}=await import('../public/underpass-rules.js')
const {finish,apart}=await import('../public/build-steps.js')
globalThis.fetch=async()=>{throw Error('no network in the tests')}
const {data}=await import('../server/geo.mjs')
globalThis.document??={createElement:()=>canvas(),createElementNS:()=>canvas(),fonts:{ready:Promise.resolve()},addEventListener(){}}

// The built cores: the browser's from the repository or, before it is built there, from cargo's own folder.
const at=p=>fileURLToPath(new URL('../'+p,import.meta.url)),cores=[]
for(const p of ['tuum/target/wasm32-unknown-unknown/release/tuum.wasm','public/tuum/tuum.wasm'])if(!cores.length&&existsSync(at(p))){const c=usable(await fromWasm(readFileSync(at(p))));if(c)cores.push(['WebAssembly',c])}
if(existsSync(at('tuum/target/tuum-here.node'))){const c=usable(fromNative(createRequire(import.meta.url)(at('tuum/target/tuum-here.node'))));if(c)cores.push(['machine code',c])}
const skip=!cores.length&&'no core with join_new is built here (node tuum/build.mjs)'
// The steps to their end, with a pause where they wait for the core's thread.
async function done(job){for(;;){const {done,value}=job.next();if(done)return value;if(value==='wait')await new Promise(r=>setTimeout(r,1))}}

const same=(a,b,what)=>{
  assert.equal(!!b,!!a,what);if(!a)return
  assert.equal(b.constructor,a.constructor,what);assert.equal(b.length,a.length,what)
  // (Numbers of 24 bits may differ in the last one or two: the engine's own sines round otherwise than the core's. B2459.)
  const loose=a instanceof Float32Array
  for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i])&&!(loose&&Math.abs(a[i]-b[i])<=Math.max(Math.abs(a[i]),.25)*2.4e-7))assert.fail(what+' '+i+': '+a[i]+' '+b[i])
}
// g after its joining: the meshes, what is left of the tree, what the things know.
function told(g,things){
  g.updateMatrixWorld(true)
  const ids=new Map(),meshes=[],tree=[]
  g.traverse(o=>{
    tree.push([o.type,o.name,o.children.length]);if(!o.isMesh)return
    ids.set(o,ids.size);const {attributes,index,drawRange}=o.geometry
    if(o.isInstancedMesh&&!o.boundingSphere)o.computeBoundingSphere()
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
    const s=(o.boundingSphere||o.geometry.boundingSphere)
    meshes.push({o,plain:{name:o.name,count:o.count,casts:o.castShadow,takes:o.receiveShadow,order:o.renderOrder,range:{...drawRange},place:o.matrixWorld.elements.slice(),ball:[...s.center.toArray(),s.radius]},
      lists:[...Object.keys(attributes).sort().map(k=>[k,attributes[k].array,attributes[k].normalized]),['index',index?.array],['matrix',o.instanceMatrix?.array],['colour',o.instanceColor?.array]]})
  })
  const mesh=o=>ids.has(o)?ids.get(o):'out'
  return {tree,meshes,links:things.map(q=>({parts:q.parts?.map(p=>({...p,mesh:mesh(p.mesh)})),plates:q.plates?.map(p=>({...p,mesh:mesh(p.mesh)})),meshes:q.meshes?.map(mesh)}))}
}
function equal(a,b,what){
  assert.deepEqual(b.tree,a.tree,what);assert.deepEqual(b.links,a.links,what);assert.equal(b.meshes.length,a.meshes.length,what)
  a.meshes.forEach((m,i)=>{
    const o=b.meshes[i],name=what+' mesh '+i+' '+m.plain.name
    assert.deepEqual(o.plain,m.plain,name);assert.deepEqual(o.lists.map(l=>[l[0],l[2]]),m.lists.map(l=>[l[0],l[2]]),name)
    m.lists.forEach((l,k)=>same(l[1],o.lists[k][1],name+' '+l[0]))
  })
  let n=0;for(const m of a.meshes)for(const l of m.lists)n+=l[1]?.byteLength||0
  return {meshes:a.meshes.length,bytes:n}
}
let r=7;const chance=()=>(r=Math.imul(r,1103515245)+12345>>>0)/2**32
function madeUp({n=900,models=true,seed=7,x=900,z=-300}={}){
  r=seed
  const root=new T.Group(),g=group(root,x,3,z,.3),things=[],all=models?names():[]
  root.scale.set(1.1,1.1,1.1)
  for(let i=0;i<n;i++){
    const h=group(g,chance()*300-150,chance()*3,chance()*300-150,chance()*7),kind=Math.floor(chance()*9),c=[0xffffff,0x123456,0xc0ffee,0x202838][Math.floor(chance()*4)],own=[]
    h.scale.set(.5+chance(),i%50?1:0,.5+chance()) // now and then flat: a matrix that has no inverse
    if(kind<3)own.push(box(h,c,0,.5,0,1,chance(),1),box(h,0xaa0000,0,1,0,.2,.2,.2))
    if(kind===3)own.push(cyl(h,c,0,1,0,.1,2,.1));if(kind===4)own.push(orb(h,c,0,1,0,.3,.3,-.3));if(kind===5&&i%2)own.push(spire(h,c,0,1,0,.3,.6,.3))
    if(kind===6){const o=lit(h,c,i%3,0,2,0,.3,.3,.3);own.push(o)}
    if(kind===7){const o=box(h,0x88ccff,0,1,0,2,1,.03);if(i%2)o.userData.glass=true;own.push(o)}
    if(kind===8&&all.length)own.push(place(h,all[i%all.length],{x:.2,a:1,scale:i%3?undefined:[1,1.5,1],colours:i%4?null:{seat:0x445566,steel:0x990000},foot:i%2?(px,pz)=>px*.1-pz*.2:null}))
    if(kind===8&&own[0]&&i%5===0){const s=own[0].userData.street;s.foot=null;s.drops=s.m.feet.map((v,k)=>k%3*.1)} // as in a worker
    for(const o of own){o.rotation.x=chance();if(chance()<.3)o.castShadow=false}
    if(i%4===0&&own.length){const q={parts:[],meshes:i%8||models&&i%3?[...own]:undefined};for(const o of own)o.userData.thing=q;things.push(q)}
  }
  return {g,things}
}
const slope=(x,z)=>Math.sin(x/40)*3+z/90
async function compare(make,args,what,core,opts){
  const a=make(),b=make();finish(batching(a.g,...args));const left=stats.left
  await done(joining(core,b.g,args[0],args[1],args[2],opts));assert.equal(stats.left,left,what+': the core did it')
  return equal(told(a.g,a.things),told(b.g,b.things),what)
}
test('B2302 made-up things: the same meshes as from the page',{skip},async()=>{
  for(const [name,core] of cores){
    let i=0
    for(const args of [[100,slope],[100,null],[0,null],[30,slope,0],[100,slope,400]])for(const models of [true,false]){
      const got=await compare(()=>madeUp({models,seed:++i&&7+models}),args,name+' '+args[0]+' '+models+' '+args[2],core)
      assert.ok(got.meshes>2)
    }
    await compare(()=>madeUp({n:0}),[100,slope],name+' nothing',core)
    await compare(()=>madeUp({n:3,x:-30000,z:120000}),[100,slope],name+' far out',core)
    // More than 65535 corners: an index of whole words.
    if(names().length){const got=await compare(()=>madeUp({n:9000}),[100,slope],name+' many',core);assert.ok(got.bytes>3e6)}
    await compare(()=>madeUp({}),[100,slope],name+' in one go',core,{apart:false})
  }
})
test('B2302 what the core does not do is done by the page, and a tile given up half way harms nothing',{skip},async()=>{
  for(const [,core] of cores){
    const make=()=>{const q=madeUp({n:40});q.g.children[3].userData.kit=[];return q},b=make(),left=stats.left
    try{await done(joining(core,b.g,100,slope))}catch{} // (an empty room has nothing for the furniture's own gather)
    assert.equal(stats.left,left+1)
    const job=joining(core,madeUp({}).g,100,slope);for(let i=0;i<5;i++)job.next()
    await compare(()=>madeUp({n:200}),[100,slope],'after it',core)
  }
})
test('B2302 in a tile worker each mesh says what makes it again, as before, and its ball besides',{skip},()=>{
  for(const [name,core] of cores){
    const a=madeUp({n:4000}),b=madeUp({n:4000});apart(true)
    try{finish(batching(a.g,100,slope));finish(joining(core,b.g,100,slope,undefined,{apart:false}))}finally{apart(false)}
    const of=g=>g.children.filter(m=>m.isMesh).map(m=>m.userData);let some=0
    of(b.g).forEach((u,i)=>{
      const w=of(a.g)[i];assert.deepEqual(Object.keys(u).sort(),Object.keys(w).sort(),name);assert.deepEqual(u.furniture,w.furniture)
      if(!w.gathered)return
      const {ball,...q}=u.gathered;assert.equal(ball.length,4);assert.deepEqual(q,w.gathered);some++
    })
    assert.ok(some>4&&of(a.g).some(u=>u.furniture));equal(told(a.g,a.things),told(b.g,b.things),name)
  }
})
// A core whose calls are its own but for those in `more`.
const spoilt=(core,more)=>({...core,calls:{...core.calls,...more}})
async function told2(fn){const {warn}=console,said=[];console.warn=(...a)=>said.push(a.join(' '));try{return [await fn(),said]}finally{console.warn=warn}}
test('B2302 a core that fails leaves the tile to the page, which makes the same of it: told once, and that core is not asked again',{skip},async()=>{
  const said=[]
  for(const [,core] of cores)for(const [call,again] of [['join_job',false],['join_go',false],['join_size',false],['join_ready',true]]){
    let asked=0
    const bad=spoilt(core,{[call]:(...a)=>{asked++;if(call==='join_ready')return 2;if(call==='join_size'&&a[1]<3)return core.calls.join_size(...a);throw Error('gone '+call)}})
    for(const n of [1,2]){
      const a=madeUp({n:200}),b=madeUp({n:200}),left=stats.left,was=asked
      finish(batching(a.g,100,slope));const [,more]=await told2(()=>done(joining(bad,b.g,100,slope)));said.push(...more)
      equal(told(a.g,a.things),told(b.g,b.things),call)
      assert.equal(asked>was,n===1||again,call+' asked '+n);assert.equal(stats.left,left+(n===1||again?1:0))
    }
    const cells=new Map([['0,0',[{length:27,a:new Float64Array(27)}]]]),flat=new T.BoxGeometry()
    const [none,more]=await told2(()=>done(wallLists(spoilt(core,{join_go(){throw Error('gone')}}),cells,[flat,flat])));assert.equal(none,null);said.push(...more)
  }
  assert.equal(said.length,1,said.join('\n'));assert.match(said[0],/left a tile to the page/)
})
// 01.01.2027: in the browser a shape told in the middle of it made WebAssembly's memory grow: the list was gone, and the core was asked no more until the page was loaded again.
test('a new shape that makes the core\'s memory grow harms no list',{skip:skip||!existsSync(at('public/tuum/tuum.wasm'))},async()=>{
  const core=usable(await fromWasm(readFileSync(at('public/tuum/tuum.wasm')))),cells=new Map([['0,0',[{length:27,a:new Float64Array(27)}]]])
  const before=core.calls.join_new&&core.floats(0,1).buffer.byteLength,big=new T.SphereGeometry(1,900,900)
  const [lists,said]=await told2(()=>done(wallLists(core,cells,[big,new T.BoxGeometry()])))
  assert.ok(core.floats(0,1).buffer.byteLength>before,'it did grow');assert.deepEqual(said,[]);assert.equal(lists.length,1);assert.equal(lists[0].count,1)
})
// A real tile as the server sends it (without the network, which only heights and live streets need), with its verge furniture every 25 m of a street.
async function realTile(i,j){
  const X=i*300,Z=j*300,got=structuredClone(await data('tile',i,j)),{ways,reach,beyond}=got,blocks=(got.blocks||[]).map(b=>({...b,h:b.h||9}))
  const g=group(new T.Group(),0,0,0)
  const t={bans:[],areas:[],kinds:[],fronts:[],signs:[],cameras:[],crossings:[],stops:[],rails:[],trams:[],details:[],places:[],labels:[],housing:[],gates:[],plaza:null,...got,x:X,z:Z,g,dynamic:new T.Group(),...joinStreets([...ways,...reach||[]],ways.length,beyond||[],[X,Z]),
    grades:[],grid:Array.from({length:289},(_,k)=>16+Math.sin(k/9)*2),lie:null,ponds:[],decks:[],sea:null,seaNear:null,stone:null,cover:null,sources:{houses:[]},blocks,
    keep:[],marks:[],lotTrees:[],lots:[],floors:[],benches:[],lamps:[],plates:[],forecourts:[],fuel:[],solids:[],props:[],things:[],lids:[],covers:[],rides:[],standing:[],signals:[],crossWalks:[],traffic:[],walkers:[],cars:[],animals:[],pumps:[],decked:[],bays:[],berths:[],utilityPads:[]}
  t.names=t.labels.filter(r=>r.length===4);t.addresses=t.labels.filter(r=>r.length===6)
  t.solids=blocks.map(({line,h})=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return {line,h,kind:'',minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}})
  t.height=(x,z,y,heading)=>floorAt(x,z,y,heading,footing(t,x,z,y,heading),!!t.grid)
  t.kits=kits();dress(t.kits,t)
  return t
}
const sitesOf=t=>t.ways.filter(w=>w.width>=5).flatMap(w=>w.line.slice(1).flatMap(([x,z],k)=>{
  const [a,b]=w.line[k],l=Math.hypot(x-a,z-b),n=Math.floor(l/25);return Array.from({length:n},(_,q)=>{const f=(q+.5)/n,d=w.width/2+1;return [a+(x-a)*f-(z-b)/l*d,b+(z-b)*f+(x-a)/l*d,Math.atan2(x-a,z-b)]})}))
const TILES=[[0,0],[2,1],[9,4]]
test('B2302 real tiles: what stands by their streets is the same',{skip},async()=>{
  const make=async(i,j)=>{
    const t=await realTile(i,j)
    finish(sides(t,{streets:finish(netOf(t)),under:crossingsAt(t).under,sites:sitesOf(t),junction:[],crossing:[],zebras:null,around:[],lights(){}}))
    let parts=0;t.g.traverse(o=>{if(o.isMesh)parts++})
    return {g:t.g,things:t.things,parts,ground:(x,z)=>terrain(t,x,z)}
  }
  for(const [i,j] of TILES)for(const [name,core] of cores){
    const a=await make(i,j),b=await make(i,j),{parts}=a;assert.equal(b.parts,parts)
    finish(batching(a.g,100,a.ground));const left=stats.left;await done(joining(core,b.g,100,b.ground));assert.equal(stats.left,left)
    const got=equal(told(a.g,a.things),told(b.g,b.things),name+' '+i+','+j)
    if(process.env.TELL)console.log('street',i,j,name,'meshes before',parts,'things',a.things.length,'after',got.meshes,'bytes',got.bytes)
    assert.ok(a.things.length>10&&parts>60,'something stands there: '+a.things.length+' '+parts)
  }
})
test('B2302 real tiles: the parts of their houses\' walls are the same',{skip},async()=>{
  for(const [i,j] of TILES){
    const t=await realTile(i,j);t.under=planOf(t.blocks,t.ways)
    const data=finish(houseData(t,{up:()=>true,ratios:new Map()})),lay=k=>{k.signs=signQuads(()=>new Map());dress(k,t);return k}
    const {kits:given}=finish(layHouses(structuredClone(data))),cells=structuredClone(given.cells)
    const page=lay(drawnKits());page.take(structuredClone(given))
    const keep=t.blocks.slice(0,6).map((b,k)=>[...b.line[0],...k%2?[4]:[]]),root=new T.Group();finish(page.meshes(root,keep))
    // The two shapes in their order: a square with parts of both has them side by side.
    const k=root.children.findIndex((m,n)=>n&&m.userData.facadeKit===root.children[n-1].userData.facadeKit),shapes=[k-1,k].map(n=>root.children[n].geometry)
    for(const [name,core] of cores){
      const lists=await done(wallLists(core,cells.map(([key,...two])=>[key,two]),shapes,keep))
      assert.equal(lists.length,root.children.length)
      root.children.forEach((m,k)=>{
        const q=lists[k],a=m.geometry.attributes,what=name+' '+i+','+j+' '+k
        assert.equal(q.key,m.userData.facadeKit);assert.equal(q.count,m.count)
        same(m.instanceMatrix.array,q.matrix,what);same(m.instanceColor.array,q.colour,what);same(a.kitScale.array,q.scale,what);same(a.grime.array,q.dirt,what);same(a.variety.array,q.seeds,what);same(a.kitFar.array,q.far,what)
        assert.deepEqual(q.ball,[...m.boundingSphere.center.toArray(),m.boundingSphere.radius],what)
        const ofs=[0,1,2].map(c=>{let v=0;for(let n=c;n<a.kitOfs.array.length;n+=3)v=Math.max(v,Math.abs(a.kitOfs.array[n]));return v})
        assert.equal(Math.sqrt(q.most.reduce((s,v,c)=>s+ofs[c]*ofs[c]*v*v,0)),m.userData.reach,what)
      })
      // And the meshes made of them (facade-kits.js), as the page hangs them.
      const other=lay(drawnKits()),there=new T.Group();other.take(structuredClone(given));await done(other.meshes(there,keep,{core,wallLists}))
      equal(told(root,[]),told(there,[]),name+' meshes '+i+','+j);assert.deepEqual(there.children.map(m=>m.userData),root.children.map(m=>m.userData))
      if(process.env.TELL)console.log('walls',i,j,name,'houses',t.blocks.length,'parts',given.count,'kept',lists.reduce((s,q)=>s+q.count,0),'meshes',lists.length,'bytes',lists.reduce((s,q)=>s+q.count*104,0))
    }
  }
})
