// B1982: a tile's houses as a job of plain data (house-job-rules.js): the same walls, parts, signs and solids whether a tile worker
// built them from its copy or the page did, and the page's own lists go on where the worker's end.
import test from 'node:test'
import assert from 'node:assert/strict'
import {houseData,layHouses,layOld,hangHouses,sendable,sending,dress,buffersOf} from '../public/house-job-rules.js'
import {facades} from '../public/facade-walls.js'
import {kits} from '../public/facade-kit-parts.js'
import {signQuads} from '../public/shop-sign-parts.js'
import {roofFrom} from '../public/facade-walls.js'
import {planOf} from '../public/underpass-rules.js'
import {finish} from '../public/build-steps.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {oldTown} from '../public/oldtown.js'
import {unpack} from '../public/oldtown-rules.js'
import {datum} from '../public/streets.js'
import {posted} from './posted.mjs'
import {archiveBlocks,archiveWays} from '../server/geo.mjs'

const box=(x,z,w,d,a=0)=>{const c=Math.cos(a),s=Math.sin(a);return [[0,0],[w,0],[w,d],[0,d],[0,0]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c])}
const way=(line,width,more={})=>({line,width,name:'Proovi',surface:'asphalt',...more})
const ratios=new Map([['TOIT',3.1]])
function tile(){
  const blocks=[{line:box(-120,-60,40,14),h:15.5},{line:box(-60,-60,11,9,.2),h:7},{line:box(-30,-62,24,12),h:9.5},{line:box(10,-60,50,40),h:10.5},{line:box(80,-60,16,13,-.1),h:10,eaves:7},
    {line:box(-100,30,30,12),h:12,holes:[box(-92,33,8,5)]},{line:box(-40,30,20,12),h:12,step:'a'},{line:box(-20,30,12,12),h:18,step:'a'},{line:box(20,30,44,16),h:24},{line:box(90,30,9,8),h:3},{line:box(110,60,30,14),h:19,style:undefined},
    {line:box(-140,90,12,12),h:9}]
  const t={x:300,z:300,blocks:blocks.map(b=>({...b,line:b.line.map(([x,z])=>[x+300,z+300]),holes:b.holes?.map(l=>l.map(([x,z])=>[x+300,z+300]))})),
    ways:[way([[150,226],[450,229]],9),way([[300,150],[300,450]],7),way([[342,320],[344,360]],6,{passage:true})],reach:[],grid:Array.from({length:289},(_,i)=>16+Math.sin(i/9)*3),
    addresses:[[185,246,'Proovi','1','apartments','concrete'],[283,245,'Proovi','3','retail','brick'],[245,245,'Proovi','5','house','wood'],[333,255,'Proovi','7','retail',''],[270,336,'Proovi','9','church','stone'],[340,338,'Proovi','11','office','glass']],
    places:[{x:283,z:240,kind:'pood',shop:'toit'},{x:NaN,z:1}],gates:[],areas:[],crossings:[],decks:[],kinds:[],housing:[],fronts:[350,-590,1,120,-600,3],ponds:[],grades:[],lie:null,sources:{houses:[]}}
  t.under=planOf(t.blocks,[...t.ways,...t.reach])
  return Object.assign(t,{solids:[],lids:[],lamps:[],numbered:[]})
}
const own=()=>{const k=kits();k.signs=signQuads(()=>ratios);return {kits:k,faces:facades(k)}}
const plain=t=>JSON.parse(JSON.stringify({solids:t.solids,lids:t.lids,lamps:t.lamps,numbered:t.numbered,plinths:t.plinths,bases:t.blocks.map(b=>b.ground)}))
const same=(a,b,what)=>{assert.equal(a.length,b.length,what);assert.equal(a.constructor,b.constructor,what);for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))assert.fail(what+' '+i+': '+a[i]+' '+b[i])}
const listed=k=>[...k.cells].map(([key,l])=>[key,l.map(q=>q.numbers)])

function both(t=tile()){
  const up=b=>b.h!==3,data=finish(houseData(t,{up,ratios}))
  const here=own();dress(here.kits,t)
  const a={...t,solids:[],lids:[],lamps:[],numbered:[]},laidHere=finish(layHouses(data,here));hangHouses(a,data,laidHere)
  const there=finish(layHouses(posted(data))),got=structuredClone(there,{transfer:buffersOf(there)}),page=own()
  const b={...t,solids:[],lids:[],lamps:[],numbered:[]}
  page.faces.adopt(got.walls);page.kits.take(got.kits);page.kits.signs.take(got.signs);hangHouses(b,data,got)
  return {t,data,here,page,a,b,laidHere,got}
}
test('B1982 a worker\'s houses are the page\'s to the last number',()=>{
  const {here,page,a,b,laidHere,got,data}=both()
  assert.ok(sendable(data));assert.deepEqual(got.faults,[]);assert.deepEqual(laidHere.faults,[])
  assert.equal(laidHere.houses.length,data.blocks.length-1,'all but the one that does not stand')
  const w=finish(here.faces.geometry()),v=finish(page.faces.geometry())
  same(w.index,v.index,'index');for(const [i,[name,size,l]] of w.attributes.entries()){assert.equal(v.attributes[i][0],name);assert.equal(v.attributes[i][1],size);same(l,v.attributes[i][2],name)}
  assert.ok(w.index.length>600);assert.deepEqual(w.edges,v.edges)
  assert.equal(page.kits.count,here.kits.count);assert.ok(here.kits.count>200);assert.deepEqual(page.kits.counts,here.kits.counts)
  const p=listed(here.kits),q=listed(page.kits);assert.deepEqual(q.map(c=>c[0]),p.map(c=>c[0]))
  p.forEach(([key,lists],i)=>lists.forEach((l,k)=>same(l,q[i][1][k],'parts '+key)))
  assert.ok(here.kits.signs.count>0);assert.equal(page.kits.signs.count,here.kits.signs.count)
  for(const [k,l] of Object.entries(here.kits.signs.lists))same(l,page.kits.signs.lists[k],k)
  assert.deepEqual(page.kits.entrances,here.kits.entrances);assert.deepEqual(page.kits.wall,here.kits.wall)
  assert.deepEqual(plain(b),plain(a));assert.ok(a.numbered.length>3);assert.ok(a.lids.length>0,'a street runs under one')
  assert.equal(b.numbered[0].address,data.addresses.find(r=>r[3]===b.numbered[0].address[3]),'the row itself, not a copy')
})
test('B1982 the roofs carry the same feet, wherever their heights came from',()=>{
  const {a,b}=both();let some=0
  a.solids.forEach((s,i)=>{
    const o=b.solids[i];assert.equal(!!s.roofAt,!!o.roofAt)
    if(s.roofAt)for(const f of [.05,.3,.5,.8])for(const g of [.1,.5,.7]){const x=s.minX+(s.maxX-s.minX)*f,z=s.minZ+(s.maxZ-s.minZ)*g;assert.equal(o.roofAt(x,z),s.roofAt(x,z));some++}
  })
  assert.ok(some>20);assert.equal(roofFrom(undefined),undefined)
  assert.equal(roofFrom({kind:'back',line:box(0,0,4,4),top:9,roof:6})(2,2),9)
})
test('B1982 the page goes on where the worker ended: its own parts come after, and none is hung twice',()=>{
  const {here,page}=both()
  for(const {kits:k} of [here,page])k.slab(290,18,240,[0,-1],1,1,.1,'#ffffff')
  const p=listed(here.kits),q=listed(page.kits);p.forEach(([key,lists],i)=>lists.forEach((l,n)=>same(l,q[i][1][n],key)))
  assert.equal(page.kits.count,here.kits.count)
  const wall={a:[180,240],tx:1,tz:0,nx:0,nz:-1,len:40},f=k=>k.onWall(wall,16,24,()=>16)
  assert.deepEqual(f(page.kits),f(here.kits))
})
test('B1982 a house that breaks is left out and named, the others stand',()=>{
  const t=tile(),data=finish(houseData(t,{up:()=>true,ratios}))
  data.blocks[2].holes=[null]
  const laid=finish(layHouses(posted(data)))
  assert.deepEqual(laid.faults.map(f=>f.i),[2]);assert.equal(laid.houses.length,t.blocks.length-1)
})
const oldTiles=JSON.parse(gunzipSync(readFileSync(new URL('../server/oldtown.json.gz',import.meta.url)))).tiles
test('B1982 an Old Town house keeps only itself on the page: the tile is the same, to the last number, as when the page does it all',()=>{
  const list=Object.values(oldTiles).sort((a,b)=>b.length-a.length)[0].filter(h=>h[1]>=-1).slice(0,14) // B2193: not the stand-ins of the town wall
  // The packed houses, moved among the tile's own.
  const olds=()=>{const all=list.map(unpack).filter(h=>h.floor!==null),dx=300-all[0].x,dz=300-all[0].z;return all.map(h=>{h.x+=dx;h.z+=dz;h.ground=h.floor-datum
    h.blocks=h.blocks.map(b=>({...b,line:b.line.map(([x,z])=>[x+dx,z+dz]),holes:b.holes?.map(l=>l.map(([x,z])=>[x+dx,z+dz]))}));return h})}
  const make=()=>{const t=tile();for(const h of olds())for(const b of h.blocks)t.blocks.push({...b,h:h.top,old:h});return t}
  const lists=k=>{const q=own();q.old=oldTown(q.kits);dress(q.kits,k);return q},up=b=>b.h!==3
  const t=make(),data=finish(houseData(t,{up,ratios})),here=lists(t),a={...t,solids:[],lids:[],lamps:[],numbered:[]},all=finish(layHouses(data,here));hangHouses(a,data,all)
  const u=make(),given=finish(houseData(u,{up,ratios})),page=lists(u),b={...u,solids:[],lids:[],lamps:[],numbered:[]}
  assert.ok(sendable(given));const got=structuredClone(finish(layHouses(posted(sending(given)))))
  assert.ok(got.houses.every(q=>!given.blocks[q.i].old),'the worker leaves them alone')
  page.faces.adopt(got.walls);page.kits.take(got.kits);page.kits.signs.take(got.signs)
  const old=finish(layOld(given,page));got.houses.push(...old.houses);got.faults.push(...old.faults);hangHouses(b,given,got)
  assert.deepEqual(got.faults,[]);assert.deepEqual(all.faults,[]);assert.ok(old.houses.length>8);assert.deepEqual(got.houses.map(q=>q.i),all.houses.map(q=>q.i))
  const w=finish(here.faces.geometry()),v=finish(page.faces.geometry());same(w.index,v.index,'index');for(const [i,[name,,l]] of w.attributes.entries())same(l,v.attributes[i][2],name)
  const p=listed(here.kits),q=listed(page.kits);assert.deepEqual(q.map(c=>c[0]),p.map(c=>c[0]));p.forEach(([key,l],i)=>l.forEach((n,k)=>same(n,q[i][1][k],'parts '+key)))
  assert.equal(page.kits.count,here.kits.count);assert.deepEqual(page.kits.counts,here.kits.counts);assert.deepEqual(page.kits.entrances,here.kits.entrances);assert.deepEqual(page.kits.wall,here.kits.wall)
  for(const [k,l] of Object.entries(here.kits.signs.lists))same(l,page.kits.signs.lists[k],k)
  assert.deepEqual(plain(b),plain(a))
  assert.ok(!sendable({blocks:given.blocks.filter(b=>b.old)}),'nothing to send of a tile of theirs alone')
})
// The street under the tower of tile 9,4 was lost on the way to the worker: the houses' outlines came there as other lists than those
// the streets under them are found by.
test('B1982 real tiles have the same solids and openings from a worker as from the page',async()=>{
  let under=0,houses=0
  for(const [i,j] of [[9,4],[8,4],[8,3],[9,3],[10,4],[0,0],[-1,0],[2,1]]){
    const blocks=await archiveBlocks(i,j),ways=await archiveWays(i,j);if(!blocks?.length)continue
    const t={...tile(),x:i*300,z:j*300,blocks:blocks.map(b=>({...b,h:b.h||9})),ways,addresses:[],places:[],fronts:[]}
    t.under=planOf(t.blocks,ways)
    const {a,b,got,laidHere}=both(t);assert.deepEqual(got.faults,laidHere.faults)
    assert.deepEqual(plain(b),plain(a),i+','+j)
    assert.deepEqual(b.solids.map(q=>q.gaps?.length||0),a.solids.map(q=>q.gaps?.length||0));under+=a.lids.length;houses+=a.solids.length
  }
  assert.ok(houses>200,houses+' houses');assert.ok(under>1,under+' over a street')
})
