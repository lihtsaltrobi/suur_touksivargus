// B1982: a tile's streets laid as a job of plain data (street-job-rules.js): the same arrays after the copy to a tile
// worker as on the page, all it imports free of three.js, and the mesh put up from what a worker or the page laid.
import {read} from '../public/tape.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pondSteps} from '../public/sea.js'
import {readFileSync} from 'node:fs'
import {posted} from './posted.mjs'
import {T} from '../public/art.js'
import {shade,clamp,smoothstep} from '../public/plain-math.js'
import {joinStreets} from '../public/tile-prep-rules.js'
import {prepare,followStreets,carrier} from '../public/grades.js'
import {streetData,layStreets,buffersOf} from '../public/street-job-rules.js'
import {laying,laid} from '../public/road-mesh.js'
import {streets} from '../public/tile-pool.js'
import {finish} from '../public/build-steps.js'
import {now} from '../public/season.js'
import {rowsOf,layPads} from '../public/contact-pads-rules.js'
import {floorAt} from '../public/linnahall-rules.js'
import {footing} from '../public/streets.js'

const way=(line,width,more={})=>({line,width,name:'Proovi',surface:'asphalt',...more})
function tile(){
  const ways=[way([[-150,0],[-20,4],[150,0]],9),way([[0,-150],[0,150]],7),way([[-150,40],[-60,44],[40,60]],2.4),way([[60,-150],[80,-20],[150,60]],5,{oneway:true}),
    way([[-150,-60],[150,-60]],9,{bridge:true})]
  const t={x:0,z:0,...joinStreets([...ways,way([[150,0],[300,-20]],9)],ways.length,[],[0,0]),grid:Array.from({length:289},(_,i)=>16+Math.sin(i/9)*2)}
  t.grades=prepare([{kind:'deck',line:[[-150,-60,24],[0,-60,25],[150,-60,24]],width:12}],14.8)
  for(const k of ['areas','crossings'])t[k]=[]
  t.ponds=[[[-140,60,-110,58,-104,90,-138,88]]]
  Object.assign(t,{rails:[[[-150,100],[150,110]]],trams:[[[-150,1],[-20,5],[150,1]]],stops:[[30,8]],decks:[],lie:null,props:[],g:new T.Group()})
  t.solids=[{line:[[20,9],[40,9],[40,25],[20,25],[20,9]],minX:20,maxX:40,minZ:9,maxZ:25,kind:'woodhouse',h:9,roofAt:()=>9},{x:1,z:2,w:1,d:1,h:3,a:0,c:1,s:0}]
  t.lots=[{ring:[[-100,70],[-60,70],[-60,95],[-100,95]]},{row:{x:-95,z:75,a:0,n:4,pitch:2.5,tail:false,along:[1,0],nose:[0,-1]}},{blocks:[[-80,72,1,.14,.2,4,0,0xa8a7a2,.8]]},{fields:[{ring:[[70,80],[70,95],[73,95],[73,80]],kind:'gravel'},{ring:[[90,80],[90,95],[97,95],[97,80]],kind:'dirt'}]}] // B2262: a yard's
  return t
}
let asked=null // what the worker listens with: it is loaded once
const triangulate=ring=>T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])
const data=(t,season='summer')=>finish(streetData(t,{free:x=>x<50,triangulate,snow:season==='winter',season}))
const arrays=s=>[...s.attributes.map(a=>a[2]),s.index,s.normals]

test('B1982 the streets come out the same after the copy to a worker, in summer and in winter',()=>{
  const seasons=[]
  for(const season of ['summer','winter']){
    const job=data(tile(),season),here=finish(layStreets(job)),there=finish(layStreets(posted(job)))
    assert.ok(here.surface.attributes[0][2].length>9000)
    assert.deepEqual(there,here)
    assert.equal(here.water.length,1)
    assert.equal(new Set(buffersOf(here)).size,12)
    seasons.push(here.surface.attributes[0][2].length)
  }
  assert.notEqual(seasons[0],seasons[1],'the plough\'s banks')
  now.season='summer'
})
test('B2302 the shadows under the things from the worker that laid the streets, as the page lays them',async()=>{
  const t=tile(),sent=[],pads=[]
  for(let i=0;i<120;i++)pads.push({x:-140+i*37%280,z:-140+i*53%280,w:.2+i%7*.3,d:i%3?.2+i%7*.3:1.4,a:i*.7,round:i%3>0,dark:.3+i%4*.1})
  const rows=rowsOf(pads,[[10,5,20],[-60,5,40]]),height=(x,z)=>floorAt(x,z,undefined,undefined,footing(t,x,z),true),here=finish(layPads(rows,height))
  assert.ok(new Set(Array.from({length:here.pos.length/3},(_,i)=>here.pos[i*3+1])).size>900,'on uneven ground')
  globalThis.self={onmessage:asked,postMessage:(m,over)=>sent.push([m.tape?{...m,tape:undefined,data:finish(read(m.tape))}:m,over])}
  try{
    await import('../public/tile-worker.js');asked=self.onmessage
    const job=padded=>posted(finish(streetData(t,{free:()=>true,triangulate,snow:false,season:'summer',padded})))
    await self.onmessage({data:{id:41,streets:job(true)}})
    await self.onmessage({data:{id:42,rounds:{of:41,asks:[]}}}) // the rounds of its cars come first and leave it there
    for(const id of [43,44])await self.onmessage({data:structuredClone({id,pads:{of:41,rows}})})
    await self.onmessage({data:{id:45,streets:job(false)}})
    await self.onmessage({data:structuredClone({id:46,pads:{of:45,rows}})})
  }finally{delete globalThis.self}
  const got=id=>sent.find(m=>m[0].id===id)
  assert.deepEqual(got(43)[0].data,here)
  for(const l of Object.values(got(43)[0].data))assert.ok(got(43)[1].includes(l.buffer),'handed over, not copied')
  assert.ok(got(44)[0].error,'no longer kept');assert.ok(got(46)[0].error,'not kept where nobody wants the pads')
})
test('B1982 the worker answers a streets message with the arrays, handed over and not copied',async()=>{
  const sent=[]
  globalThis.self={onmessage:asked,postMessage:(m,transfer)=>sent.push([m.tape?{...m,tape:undefined,data:finish(read(m.tape))}:m,m.tape?transfer.slice(0,-4):transfer])}
  try{
    await import('../public/tile-worker.js');asked=self.onmessage
    const job=data(tile())
    const {solids,lots,trams,...rest}=job
    await self.onmessage({data:structuredClone({id:7,part:{solids,lots}})})
    await self.onmessage({data:structuredClone({id:7,part:{trams}})})
    assert.equal(sent.length,0)
    await self.onmessage({data:structuredClone({id:7,streets:rest})})
    const [[m,transfer]]=sent
    assert.equal(m.id,7);assert.equal(m.error,undefined)
    assert.deepEqual(arrays(m.data.surface),arrays(finish(layStreets(job)).surface))
    assert.deepEqual(new Set(transfer),new Set([...arrays(m.data.surface),...m.data.water.flatMap(w=>[w.position,w.normals])].map(a=>a.buffer)))
    await self.onmessage({data:{id:8,streets:{}}})
    assert.equal(sent[1][0].id,8);assert.ok(sent[1][0].error);assert.equal(sent[1][0].data,undefined)
  }finally{delete globalThis.self}
})
test('B1982 without a worker, or when it failed, the page lays the streets itself and puts the meshes up',()=>{
  const t=tile(),work=finish(laying(t,t.rails,()=>true))
  assert.ok(work.done);assert.equal(work.data,null) // Node has no Worker
  const job=work.job
  finish(pondSteps(t,finish(laid(t,work))))
  assert.equal(work.job,null)
  assert.deepEqual(t.g.children.map(o=>o.name),['','Tiigid'])
  const geo=t.g.children[0].geometry,want=finish(layStreets(job))
  for(const [name,size,array] of want.surface.attributes){assert.deepEqual(geo.attributes[name].array,array);assert.equal(geo.attributes[name].itemSize,size)}
  assert.deepEqual(geo.index.array,want.surface.index)
  assert.deepEqual(t.props,want.props)
  assert.deepEqual(t.g.children[1].geometry.attributes.position.array,want.water[0].position)
  // What a worker brought is put up as it is.
  const u=tile();finish(laid(u,{done:true,data:want}))
  assert.equal(u.g.children[0].geometry.attributes.position.array,want.surface.attributes[0][2])
  assert.ok(finish(streets({})).done)
})
test('B1982 the pool sends the streets in two parts to the worker with the least to do, and leaves what cannot be copied to the page',async()=>{
  const made=[]
  globalThis.Worker=class{constructor(){this.sent=[];made.push(this)}postMessage(m){this.sent.push(structuredClone(m))}}
  try{
    const pool=await import('../public/tile-pool.js?workers')
    const send=job=>{const steps=pool.streets(job);let n=0,r;while(!(r=steps.next()).done)n++;return [r.value,n]}
    const [a,yields]=send({x:1,solids:[1],lots:[]})
    assert.equal(yields,1);assert.equal(a.done,false)
    const w=made.find(w=>w.sent.length),[first,second]=w.sent
    assert.deepEqual(first.part.solids,[1]);assert.equal(first.id,second.id);assert.deepEqual(second.streets,{x:1})
    const given=pool.streets({x:2});given.next() // given up between the parts
    const [b]=send({x:3,solids:[]})
    if(made.length>1)assert.ok(!w.sent.some(m=>m.streets?.x===3),'the other worker')
    w.onmessage({data:{id:first.id,data:{surface:null}}})
    assert.ok(a.done);assert.deepEqual(a.data,{surface:null});assert.equal(b.done,false)
    const [c]=send({x:4,bad:()=>1})
    assert.ok(c.done);assert.equal(c.data,null)
    made.forEach(w=>w.onerror({message:'gone'}))
    assert.ok(b.done);assert.equal(b.data,null)
  }finally{delete globalThis.Worker}
})
test('B1982 the page waits for a worker at work, and no longer than its time',()=>{
  const t=tile(),job=data(t),work={done:false,data:null,job,late:performance.now()+1e6},steps=laid(t,work)
  assert.equal(steps.next().value,'wait');assert.equal(steps.next().value,'wait')
  work.late=0
  assert.equal(finish(steps).length,1)
  assert.equal(t.g.children.length,1)
})
test('B1982 a ramp that followed its street is still made for it where nobody asked before the copy',()=>{
  const street=way([[0,0],[40,0],[80,0]],7),grades=prepare([{kind:'deck',ramp:true,line:[[0,0,20],[40,0,18],[80,0,16]],width:9}],14.8)
  const moved={...street,line:[[0,3],[40,3],[80,3]],mapped:street.line}
  followStreets(grades,[moved])
  assert.ok(Math.abs(grades[0].line[0][1]-3)<1e-9)
  assert.ok(carrier(grades,moved))
  const copy=structuredClone({grades,moved})
  assert.equal(carrier(copy.grades,copy.moved),copy.grades[0])
})
test('B1982 colours and clamps are three.js\'s own to the bit',()=>{
  for(let k=0;k<3000;k++){const hex=k*5591&0xffffff,{r,g,b}=new T.Color(hex);assert.deepEqual(shade(hex),{r,g,b})}
  for(const x of [-3,0,.2,.5,.99,1,4]){assert.equal(clamp(x,0,1),T.MathUtils.clamp(x,0,1));assert.equal(smoothstep(x,.1,.9),T.MathUtils.smoothstep(x,.1,.9))}
})
test('B1982 the tile worker loads the sums of our own classes and nothing that needs the page',()=>{
  const seen=new Set(),queue=[new URL('../public/tile-worker.js',import.meta.url).href]
  while(queue.length){
    const f=queue.pop();if(seen.has(f))continue;seen.add(f)
    if(f.includes('/kit/'))continue // vectors, colours and triangles of the houses' walls (facade-walls.js)
    assert.doesNotMatch(f,/vendor|\/art\.js|\/game\.js/)
    for(const m of readFileSync(new URL(f),'utf8').matchAll(/^(?:import|export)[^\n]*?from\s*'([^']+)'|^import\s*'([^']+)'/gm))queue.push(new URL(m[1]||m[2],f).href)
  }
  assert.ok(seen.size>40)
})
test('B1982 whatever breaks while the streets are filled, their surface is still laid, once',async()=>{
  const {roads}=await import('../public/road-art.js')
  const t=tile();Object.defineProperty(t,'signs',{get(){throw Error('broken')}})
  assert.throws(()=>finish(roads(t,()=>0,new Set(),new Map(),null,{})),/broken/) // city.js tells it (tile-guard.js)
  assert.equal(t.g.children.filter(o=>o.geometry.attributes.slush).length,1)
})
test('B1982 a job whose first part got lost is answered as failed, so that the page lays it',async()=>{
  const sent=[];globalThis.self={onmessage:asked,postMessage:m=>sent.push(m.tape?{...m,tape:undefined,data:finish(read(m.tape))}:m)}
  try{
    await import('../public/tile-worker.js?lost')
    const {solids,lots,...rest}=data(tile())
    await self.onmessage({data:structuredClone({id:1,part:{solids,lots}})})
    for(const id of [13,12,11,10,9,8,7,6,5,4,3,2])await self.onmessage({data:structuredClone({id,part:{solids,lots}})}) // twelve other builds begun: the first one's part goes, and all theirs stay (B2423)
    await self.onmessage({data:structuredClone({id:1,streets:rest})})
    assert.ok(sent[0].error);assert.equal(sent[0].data,undefined)
    await self.onmessage({data:structuredClone({id:2,streets:rest})})
    assert.ok(sent[1].data.surface)
  }finally{delete globalThis.self}
})
