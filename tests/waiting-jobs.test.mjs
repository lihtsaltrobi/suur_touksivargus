// B1982: a job that waits for a picture with room may take its first step some pictures after it was begun (picture-share.js). What
// it is for has to be known at once, and what goes meanwhile must not end it for good.
import test from 'node:test'
import assert from 'node:assert/strict'
const none=()=>new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>'':k==='children'?[]:k==='length'?0:k==='dataset'||k==='style'?{}:k===Symbol.iterator?[][Symbol.iterator]:none(),apply:()=>none(),construct:()=>none(),set:()=>true})
const kept={document:globalThis.document,localStorage:globalThis.localStorage,sessionStorage:globalThis.sessionStorage,fetch:globalThis.fetch}
let arrive // the country's map, when the test wants it
const country={towns:[],places:[],atms:[],land:[],roads:[],ferries:[],shapes:[]}
globalThis.fetch=async url=>url==='/country'?new Promise(go=>{arrive=()=>go({ok:true,text:async()=>JSON.stringify(country)})}):new Promise(()=>{}) // the streets round there are slow to come
const {trips}=await import('../public/trip.js'),{taxis}=await import('../public/taxi.js'),share=await import('../public/picture-share.js')
const put=o=>{for(const [k,v] of Object.entries(o))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})}
const page=()=>put({document:none(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},Path2D:class{moveTo(){}lineTo(){}}})
test.after(()=>put(kept))

const street=(a,b)=>({line:[a,b],width:7})
function world(){
  page()
  const tile={x:0,z:0,ways:[street([0,0],[400,0]),street([400,0],[400,400]),street([0,0],[0,400])]}
  const p={x:2,z:2,a:0,ride:'',speed:0,room:'city'},town={tiles:new Map([['0,0',tile]]),current:()=>tile,height:()=>0}
  const w={p,game:null},root={add(){},remove(){}}
  w.taxi=taxis({p,stats:{money:500},town,floor:()=>0,root,toast(){},ready:()=>''})
  w.trip=trips({w,town,plugins:[],toast(){},center:()=>p})
  w.taxi.router={way:w.trip.way,loaded:()=>true,show(){}}
  const picture=()=>{share.begin();w.trip.knit();w.trip.update(.016)}
  return {w,p,picture,until:f=>{for(let i=0;i<400&&!f();i++)picture();return f()}}
}
test('the taxi has the new destination at once, and its price once the way is found',()=>{
  const {w,until}=world(),known=()=>w.taxi.quote>0
  w.trip.choose({kind:'place',name:'Siin',x:390,z:3});assert.deepEqual([w.taxi.pin?.x,w.taxi.pin?.z],[390,3],'the phone looks at the pin right after')
  assert.match(w.taxi.why,/^Looking up/);assert.ok(until(known));assert.equal(w.taxi.why,'')
  w.trip.choose({kind:'place',name:'Seal',x:3,z:390});assert.deepEqual([w.taxi.pin.x,w.taxi.pin.z],[3,390],'not the one before')
  assert.equal(w.taxi.quote,0);assert.ok(until(known));assert.equal(w.taxi.why,'')
  w.trip.clear();assert.equal(w.taxi.pin,null)
})
test('the search in steps ended by another one: the taxi gets its way all the same',async()=>{
  const {w,until}=world()
  const loading=w.trip.load();w.trip.choose({kind:'place',name:'Siin',x:390,z:3})
  // The streets are joined, the search is begun and waits for its turn.
  share.begin();w.trip.knit();w.trip.update(.016);assert.equal(w.taxi.quote,0)
  assert.ok(arrive,'the country is asked for');arrive();await loading
  assert.ok(until(()=>w.taxi.quote>0));assert.equal(w.taxi.why,'')
})
