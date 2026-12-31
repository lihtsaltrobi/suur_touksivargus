// B1982: Tallinna bussijaam is built a step a picture and not shown before it is whole: the same house as at once.
import test from 'node:test'
import assert from 'node:assert/strict'
const ink=()=>new Proxy({measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
const element=()=>{const x=ink(),c={width:8,height:8,style:{},classList:{add(){},remove(){},toggle(){}},append(){},addEventListener(){},setAttribute(){},getContext:()=>x};x.canvas=c;return c}
globalThis.document={createElement:element,createElementNS:element,getElementById:()=>null,querySelector:()=>null,fonts:{ready:Promise.resolve(),load:()=>Promise.resolve([])},addEventListener(){},body:element(),documentElement:element()}
globalThis.location??={search:'',href:'http://localhost/',protocol:'http:',host:'localhost'}
globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}};globalThis.sessionStorage??=globalThis.localStorage
globalThis.addEventListener??=()=>{};globalThis.matchMedia??=()=>({matches:false,addEventListener(){}})
const {build}=await import('../public/busstation.js'),{begin,finish}=await import('../public/build-steps.js'),{share}=await import('../public/game.js'),{T}=await import('../public/art.js')
share({outside:new T.Group(),town:{tiles:new Map(),height:()=>12}})

const told=({g,solids,extras,seats,screens})=>{
  const meshes=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)meshes.push([o.name,o.count,o.geometry.attributes.position.count,o.matrixWorld.toArray(),o.instanceMatrix?[...o.instanceMatrix.array]:null])})
  return {meshes,solids:solids.map(b=>[b.minX,b.maxX,b.minZ,b.maxZ,b.h]),extras:extras.length,seats:seats.length,screens:screens.map(s=>s.n)}
}
test('in steps it is the house built at once, and hidden till the last one',()=>{
  const once=finish(build(12)),job=build(12);let n=0,done,value
  // B2185: a clock of its own, by which every question late() is answered yes, as on the slowest machine: so the build stops at every place
  // it can, and a step is measured by the parts it puts up, not by how fast this machine is. All at once would be 1 of 1, a step has at most a fifth.
  const clock=performance.now,add=T.Object3D.prototype.add;let ms=0,parts=0,all=0,most=0
  performance.now=()=>ms+=2;T.Object3D.prototype.add=function(...list){parts+=list.length;return add.apply(this,list)}
  try{for(;;n++){begin();parts=0;({done,value}=job.next());all+=parts;most=Math.max(most,parts);if(done)break}}
  finally{performance.now=clock;T.Object3D.prototype.add=add}
  assert.ok(n>100,n+' pauses');assert.ok(all>400&&most<all/4,most+' of '+all+' parts in one step');assert.equal(value.g.visible,true);assert.deepEqual(told(value),told(once))
  const half=build(12);begin();half.next();half.next();assert.equal(once.g.parent.children.at(-1).visible,false)
})
