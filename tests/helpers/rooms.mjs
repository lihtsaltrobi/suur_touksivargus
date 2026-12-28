// The rooms one goes into, built without a page: a world that writes down what a room asks of it (doors, walls, where one
// is put down, who is hired) and every piece of furniture with its place in the room (w.kit).
import {fakeCanvas} from './canvas.mjs'
const {T,box}=await import('../../public/art.js'),{solid}=await import('../../public/city.js')
await import('../../public/furniture-model.js')
const {kit}=await import('../../public/prims-art.js')

let kits=null
const gather=kit.gather
kit.gather=function*(g,inv,list,more){
  if(kits)for(const o of list){
    o.updateWorldMatrix(true,false)
    for(const q of o.userData.kit)kits.push({name:q.name,e:new T.Matrix4().multiplyMatrices(o.matrixWorld,new T.Matrix4().fromArray(q.e)).elements})
  }
  return yield* gather(g,inv,list,more)||[]
}
export const world=()=>({root:new T.Group(),solids:[],ways:[],hired:[],at:null,outside:new T.Group(),state:{},members:[1],others:[],back:{x:0,y:0,z:0,a:0},stats:{money:900,health:100},keys:new Set(),
  p:{name:'x',x:0,y:0,z:0,a:0},net:{id:1,send(){},update(){}},now:()=>1e12,prompt(){},toast(){},change(){},emit(){},warp(x,z,a=0){this.at={x,z,a};Object.assign(this.p,{x,z,a})},
  hire(w,who){w.hired.push(who);return {tick(){return ''},exit(){}}},
  wall(x,z,a,b,h,c){if(c!==null)box(this.root,c,x,h/2,z,a,h,b);this.solids.push(solid(x,z,a,b,h))}})
export async function built(fn){
  const w=world();globalThis.document=fakeCanvas();kits=[]
  try{await fn(w)}catch(e){w.error=e}finally{delete globalThis.document;w.kit=kits;kits=null}
  return w
}
