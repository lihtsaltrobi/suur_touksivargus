import {homePieces} from '../public/home-pieces.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {catalog,room,limitOf,fresh,snap,rotate,bounds,canPlace,overlaps,validLayout} from '../public/plugins/home/layout.js'
import {apartments,validKey,hashKey,flatId} from '../server/apartment.mjs'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'

test('snap puts edges on the half-metre grid and keeps items inside the walls',()=>{
  assert.deepEqual(snap('sofa',0,.1,.2),{t:'sofa',r:0,x:0,z:0})
  assert.deepEqual(snap('bed',0,.1,.1),{t:'bed',r:0,x:.25,z:0})
  assert.deepEqual(snap('bed',1,.1,.1),{t:'bed',r:1,x:0,z:.25})
  assert.deepEqual(snap('sofa',0,99,-99),{t:'sofa',r:0,x:room.width/2-1,z:-room.depth/2+.5})
  for(const t of Object.keys(catalog).filter(t=>catalog[t].at==='floor'&&!catalog[t].out))for(const r of [0,1,2,3])for(const [x,z] of [[-9,-9],[9,-9],[.3,-1.1],[-2.2,.7]]){
    assert.ok(canPlace(snap(t,r,x,z),[]),t+r+x)
  }
})
test('rotation turns a quarter at a time and swaps the footprint',()=>{
  const bed=snap('bed',0,-2,-2)
  assert.deepEqual(bounds(bed),{w:1.5,d:2})
  const turned=rotate(bed)
  assert.equal(turned.r,1)
  assert.deepEqual(bounds(turned),{w:2,d:1.5})
  assert.ok(canPlace(turned,[]))
  assert.equal(rotate(rotate(rotate(turned))).r,0)
  // An item turned against a wall is pushed back inside.
  const edge=rotate(snap('wardrobe',0,-5.6,0))
  assert.ok(canPlace(edge,[]))
})
test('placement rules: walls, grid, spawn clearance, overlaps and rugs',()=>{
  const sofa={t:'sofa',r:0,x:0,z:0}
  assert.ok(canPlace(sofa,[]))
  assert.ok(canPlace({...sofa,x:.1},[]),'B2068: between the grid lines too, with the finer step')
  assert.ok(!canPlace({...sofa,x:5.5},[]),'through the wall')
  assert.ok(!canPlace({...sofa,z:room.spawn.z},[]),'blocks the door')
  assert.ok(canPlace({t:'rug',r:0,x:0,z:room.spawn.z+.25},[]),'a rug may lie by the door')
  assert.ok(!canPlace({...sofa,x:1},[sofa]))
  assert.ok(canPlace({...sofa,x:2},[sofa]),'touching is fine')
  assert.ok(canPlace({t:'rug',r:0,x:0,z:.25},[sofa]),'furniture stands on rugs')
  assert.ok(overlaps({t:'rug',r:0,x:0,z:0},{t:'rug',r:1,x:.5,z:0}))
})
test('layout validation cleans input and rejects anything unknown or out of range',()=>{
  const good={...fresh(),wall:'#AABBCC',items:[{t:'sofa',x:0,z:0},{t:'lamp',r:3,x:-1.25,z:-.25,extra:'x'}],junk:1}
  assert.deepEqual(validLayout(good),{wall:'#aabbcc',floor:'wood',tint:fresh().tint,items:[{t:'sofa',r:0,x:0,z:0},{t:'lamp',r:3,x:-1.25,z:-.25}]})
  const bad=patch=>assert.equal(validLayout({...fresh(),...patch}),null,JSON.stringify(patch))
  bad({wall:'red'});bad({wall:'#12345'});bad({tint:'#gggggg'});bad({floor:'lava'});bad({floor:'__proto__'})
  bad({items:{}});bad({items:[{t:'pianoforte',x:0,z:0}]});bad({items:[{t:'toString',x:0,z:0}]});bad({items:[null]})
  bad({items:[{t:'sofa',r:4,x:0,z:0}]});bad({items:[{t:'sofa',r:.5,x:0,z:0}]})
  bad({items:[{t:'sofa',x:NaN,z:0}]});bad({items:[{t:'sofa',x:'0',z:0}]});bad({items:[{t:'sofa',x:1e9,z:0}]})
  bad({items:[{t:'sofa',x:0,z:0},{t:'sofa',x:.5,z:0}]})
  assert.equal(validLayout(null),null)
  const many=[],most=limitOf()
  for(let x=-5.75;x<6&&many.length<=most;x+=.5)for(let z=-4.75;z<2&&many.length<=most;z+=.5)many.push({t:'chair',x,z})
  assert.ok(validLayout({...fresh(),items:many.slice(0,most)}))
  bad({items:many})
})
test('keys are hashed, flats are bought once and saved layouts survive reopening',()=>{
  assert.ok(validKey('a'.repeat(32)));assert.ok(!validKey('short'));assert.ok(!validKey('a'.repeat(31)+'/'));assert.ok(!validKey(7))
  const owner=hashKey('k'.repeat(32))
  assert.notEqual(owner,'k'.repeat(32));assert.equal(flatId(owner).length,12)
  const tmp=mkdtempSync(join(tmpdir(),'touks-flat-')),path=join(tmp,'flats.sqlite')
  try{
    let store=apartments(path,2)
    assert.equal(store.get(owner),null)
    assert.equal(store.save(owner,fresh(),1).error,'Buy the flat first')
    assert.deepEqual(store.buy(owner,1).layout,fresh())
    const layout={...fresh(),floor:'tile',items:[{t:'bed',r:1,x:0,z:-3.75}]}
    assert.equal(store.save(owner,{...layout,items:[{t:'bed',x:0,z:99}]},2).error,'Layout rejected')
    assert.equal(store.save(owner,layout,2).error,undefined)
    assert.deepEqual(store.buy(owner,3).layout,layout,'buying again keeps the flat')
    store.buy(hashKey('m'.repeat(32)),4)
    assert.equal(store.buy(hashKey('n'.repeat(32)),5).error,'No flats left for sale')
    store.close()
    store=apartments(path)
    assert.deepEqual(store.get(owner),layout)
    store.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
})
test('server keeps a flat across a restart and only for the same key',{timeout:20000},async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-flat-')),db=join(tmp,'flats.sqlite')
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const servers=new Set()
  t.after(()=>{for(const {socket,server} of servers){socket?.terminate();server.kill('SIGKILL')}})
  async function start(){
    const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,APARTMENT_DB:db,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
    const running={server};servers.add(running)
    const socket=running.socket=new WebSocket('ws://127.0.0.1:'+await serverPort(server)),box=inbox(socket)
    await box.next()
    const ask=async msg=>{socket.send(JSON.stringify(msg));return (await box.next(m=>m.apartment)).apartment}
    return {ask,stop:async()=>{socket.terminate();const exit=once(server,'exit');server.kill();await exit;servers.delete(running)}}
  }
  const key='Z'.repeat(32),pos={room:'home',x:0,y:0,z:3.5,a:0,look:0,name:'Kristiina'}
  const layout={...fresh(),wall:'#3d4a5c',items:[{t:'sofa',r:2,x:0,z:-2}]}
  let s=await start()
  assert.equal((await s.ask({apartment:{open:'nope'}})).error,'No key')
  assert.equal((await s.ask({apartment:{open:key}})).layout,null)
  assert.equal((await s.ask({apartment:{open:key,save:layout}})).error,'Enter your flat first')
  const bought=await s.ask({pos,apartment:{open:key,buy:true}})
  assert.deepEqual(bought.layout,fresh())
  assert.equal(bought.flat,flatId(hashKey(key)))
  assert.equal((await s.ask({pos,apartment:{open:key,save:{...layout,items:[{t:'sofa',x:9,z:0}]}}})).error,'Layout rejected')
  assert.equal((await s.ask({pos,apartment:{open:key,save:layout}})).error,undefined)
  await s.stop()
  s=await start()
  assert.deepEqual((await s.ask({apartment:{open:key}})).layout,layout)
  assert.equal((await s.ask({apartment:{open:'Y'.repeat(32)}})).layout,null)
  await s.stop()
})
test('B859: at least five new tables with distinct names and footprints save and reload',()=>{
  const tables=Object.entries(catalog).filter(([t,c])=>c.kind==='laud'&&c.at==='floor'&&!homePieces[t]&&!c.colours)
  assert.ok(tables.length>=6&&catalog.table.kind==='laud','the old table stays')
  assert.equal(new Set(tables.map(([,c])=>c.name)).size,tables.length)
  assert.ok(new Set(tables.map(([,c])=>c.w+'x'+c.d+'x'+c.h)).size>=5,'different shapes')
  for(const [,c] of tables)assert.ok(Number.isInteger(c.w*2)&&Number.isInteger(c.d*2)&&c.h>.2&&c.h<1&&!c.flat)
  // Placed in a row along the back wall, all at once, with the old layout format.
  let x=-room.width/2
  const items=tables.map(([t,c])=>{const item={t,r:0,x:x+c.w/2,z:-room.depth/2+c.d/2};x+=c.w;return item})
  const layout={...fresh(),items}
  assert.deepEqual(validLayout(JSON.parse(JSON.stringify(layout))),layout)
  assert.deepEqual(validLayout({...fresh(),items:[{t:'table',x:.25,z:0}]}).items,[{t:'table',r:0,x:.25,z:0}],'old saves still load')
  assert.equal(validLayout({...fresh(),items:[{t:'cafe',x:0,z:0},{t:'side',x:.25,z:.25}]}),null,'tables collide like other furniture')
})
