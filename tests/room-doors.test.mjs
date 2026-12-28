// B2063: every room one goes into has a door one can walk out of, on a wall, and nobody is put down in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {fakeCanvas} from './helpers/canvas.mjs'
import * as D from '../public/room-door-rules.js'
const {T,box}=await import('../public/art.js'),{solid,inside}=await import('../public/city.js')
const {furnish}=await import('../public/places.js'),{room}=await import('../public/shop-art.js')
const {shops}=await import('../public/shop-rules.js'),{types}=await import('../public/shop-room-rules.js')
const {listings}=await import('../public/plugins/maakler/rules.js')

const world=()=>({root:new T.Group(),solids:[],ways:[],at:null,outside:new T.Group(),state:{},members:[1],others:[],back:{x:0,y:0,z:0,a:0},stats:{money:900,health:100},keys:new Set(),
  p:{name:'x',x:0,y:0,z:0,a:0},net:{id:1,send(){},update(){}},now:()=>1e12,prompt(){},toast(){},change(){},emit(){},warp(x,z,a=0){this.at={x,z,a};Object.assign(this.p,{x,z,a})},
  wall(x,z,a,b,h,c){if(c!==null)box(this.root,c,x,h/2,z,a,h,b);this.solids.push(solid(x,z,a,b,h))}})
async function built(fn){
  const w=world();globalThis.document=fakeCanvas()
  try{await fn(w)}catch(e){w.error=e}finally{delete globalThis.document}
  return w
}
// Whether one can walk from where one is put down to the door, round what stands in the room.
function reachable(w,d){
  const S=.15,key=(i,j)=>i*1e4+j,free=(x,z)=>!w.solids.some(b=>b.h>.41&&inside(b,x,z,.32)),seen=new Set([key(0,0)]),list=[[0,0]]
  for(let n=0;n<list.length&&n<60000;n++){
    const [i,j]=list[n],x=w.at.x+i*S,z=w.at.z+j*S
    if(Math.abs(D.along(d,x,z))<d.half&&D.off(d,x,z)<D.reach)return true
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=key(i+a,j+b);if(!seen.has(k)&&free(w.at.x+(i+a)*S,w.at.z+(j+b)*S)){seen.add(k);list.push([i+a,j+b])}}
  }
  return false
}
// A wall right behind the door, open floor before it, and free of the spot one is put down at.
function good(name,w){
  assert.ok(w.ways.length,name+' has no door '+(w.error?.stack?.split('\n').slice(0,3).join(' ')||''))
  for(const d of w.ways){
    const at=(u,v)=>[d.x+u*Math.cos(d.a)+v*Math.sin(d.a),d.z-u*Math.sin(d.a)+v*Math.cos(d.a)],hit=(x,z,r)=>w.solids.some(b=>b.h>.41&&inside(b,x,z,r))
    if(w.solids.length){
      assert.ok(hit(...at(0,-.25),.1),name+': a wall behind the door')
      assert.ok(!hit(...at(0,.6),.3),name+': room to stand before the door')
    }
    if(w.at&&w.solids.length&&!w.error)assert.ok(reachable(w,d),name+': the way to the door is blocked')
    if(w.at){
      const off=D.off(d,w.at.x,w.at.z),gx=-Math.sin(w.at.a),gz=-Math.cos(w.at.a)
      assert.ok(off>D.reach+.3||Math.abs(D.along(d,w.at.x,w.at.z))>d.half+.5,name+': put down '+off.toFixed(2)+' m from the door')
      assert.ok(off>4||!D.toward(d,gx,gz)||Math.abs(D.along(d,w.at.x,w.at.z))>3,name+': put down facing the door')
    }
  }
}
test('every game has a door or is listed as one without',async()=>{
  const all=readdirSync(new URL('../public/plugins/',import.meta.url));for(const id of Object.keys(D.open))assert.ok(all.includes(id),id)
  for(const id of all){
    const m=await import('../public/plugins/'+id+'/index.js'),w=await built(w=>{try{m.enter(w)}finally{try{m.exit()}catch{/* half built without a page */}}})
    if(D.open[id])assert.equal(w.ways.length,0,id+' has a door after all');else good(id,w)
  }
})
test('every shop, every kind of place and every home for sale has a door',async()=>{
  for(const s of shops)if(s.room)good(s.id,await built(w=>room(w,s,solid)))
  const place=(kind,shop)=>built(w=>furnish(w,{id:5,name:'X',kind,shop,type:'X'},null))
  await import('../public/crew-hideout.js').catch(()=>{});const {hideoutKind}=await import('../public/crew-rules.js')
  for(const kind of ['kohvik','ooklubi','kino','teater','muuseum','raamatukogu','majutus','apteek','pank','kool','kirik','tootukassa','vald',hideoutKind])good(kind,await place(kind))
  for(const shop of Object.keys(types))good(shop,await place('pood',shop))
  const m=await import('../public/plugins/maakler/index.js')
  for(const l of listings){m.pick(l.id);const w=await built(w=>m.enter(w));good(l.id,w)}
})
test('one goes out by pushing for a moment, not by the key still held, and in a round only by leaning',()=>{
  const d={x:0,z:5,a:Math.PI,half:.6},f=1/60
  assert.ok(D.pushing(d,.2,4.6,0,1));assert.ok(!D.pushing(d,.2,4.6,0,-1),'walking away');assert.ok(!D.pushing(d,1.2,4.6,0,1),'the wall beside it');assert.ok(!D.pushing(d,0,3.8,0,1),'from afar');assert.ok(!D.pushing(d,0,4.6,0,0),'standing there')
  assert.ok(!D.pushing(d,0,4.6,1,.2),'along the wall')
  const go=(s,secs,push,busy=false)=>{let did='';for(let t=0;t<secs;t+=f){const r=D.step(s,f,push,busy);if(r)did+=r+' '}return did}
  let s=D.fresh();assert.equal(go(s,5,true),'','the key held since walking in');go(s,.1,false);assert.equal(go(s,.3,true),'out ')
  s=D.fresh();go(s,.1,false);assert.equal(go(s,2,true),'','against it within the first half second');s=D.fresh();go(s,1,false);assert.equal(go(s,.3,true),'out ','walked up to it with the key held all the way')
  s=D.fresh();go(s,1,false);assert.equal(go(s,.1,true),'','a brush');go(s,.1,false);assert.equal(go(s,1,true,true),'hint ','a round: a word first');assert.equal(go(s,.5,true,true),'out ')
  s=D.fresh();go(s,1,false);go(s,1,true,true);go(s,.1,false);assert.equal(go(s,1,true,true),'hint ','letting go begins anew')
})
test('outside one faces away from the house',()=>{
  const wall=(x,z)=>z<-1 // the house to the north of the spot
  const a=D.outward(0,0,wall);assert.ok(Math.abs(-Math.sin(a))<.05&&-Math.cos(a)>.9,'south '+a)
  assert.equal(D.outward(0,0,()=>false),null)
})
