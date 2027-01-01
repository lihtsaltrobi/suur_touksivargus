// phys.js: the physics (tuum-phys/, docs/physics-core.md) for the game's scripts: one face whether it is WebAssembly (browser) or machine code
// (globalThis.__phys, put there by the app). Loaded once the game runs; load() answers null where there is none, and the old rules stay.
export const FACE=1
export const STEP=1/60
const ROW=15,HIT=6
export const kinds={box:0,ball:1,capsule:2,cylinder:3,hull:4,many:5}
export const flags={fast:1,asleep:2,led:4,tells:8,centred:16,jointed:32}
const over=(e,buffer)=>{
  // WebAssembly's memory moves when it grows, so nobody keeps a view of it for longer than one call.
  const f64=(at,n)=>new Float64Array(buffer(at,n*8),buffer.whole?at:0,n)
  let swims=null
  return {kind:buffer.whole?'wasm':'native',
    // Whether this build knows water (an app may carry an older one): without it what falls in lies on it as on the ground.
    get swims(){if(swims===null){const w=e.phys_new();swims=e.phys_order(w,18,0)===1;e.phys_drop(w)}return swims},world(){
    const w=e.phys_new()
    // An order: `what` of world.rs with its numbers. Answers a number, below 0 when it could not be done.
    const order=(what,...parts)=>{
      let n=0;for(const p of parts)n+=p.length??1
      const io=f64(e.phys_io(w,n),n);let i=0
      for(const p of parts)if(p.length===undefined)io[i++]=p;else{io.set(p,i);i+=p.length}
      return e.phys_order(w,what,n)
    }
    const spun=[0,0,0,1],still=[0,0,0]
    return {
      // [kind,...its numbers]: box half sizes, ball r, capsule and cylinder half height and r, hull how many and x y z of each.
      shape:s=>order(0,s),
      dropShape:id=>order(1,id),
      // at: [x,y,z] of its middle. holds: N, blows below it are not told of. weight: how far the middle of weight is above the shape's own.
      // jointed: one of a chain, reckoned with more care. centred: its weight lies in `at`, wherever the middle of the shape is. group: 1 to 31, those of one group do not push each other. roll: how much something round resists rolling, 0 for what has corners (a tyre .015, a can or a ball on a street .02-.04, on grass .1).
      body:({shape,kg,at,q=spun,v=still,w:spin=still,rub=.6,bounce=.2,slow=.02,calm=.1,weight=0,fast=false,asleep=false,led=false,tells=false,holds=0,roll=.015,group=0,centred=false,jointed=false})=>
        order(2,shape,kg,at,q,v,spin,rub,bounce,slow,calm,weight,fast|asleep*2|led*4|tells*8|centred*16|jointed*32,holds,roll,group),
      drop:id=>order(3,id),
      reshape:(id,shape)=>order(16,id,shape),
      damp:(id,slow,calm)=>order(14,id,slow,calm),
      push:(id,j,at)=>order(4,id,j,at),
      put:(id,at,q=spun,v=still,spin=still)=>order(5,id,at,q,v,spin),
      // B2357: the water where a body is: how high its surface is (undefined: none there), the m³ the body presses away when it is all under, and how
      // the surface drifts (m/s). Wakes nobody.
      water:(id,level=-1e5,volume=0,dx=0,dz=0)=>order(18,id,level,volume,dx,dz),
      // heights: (nx+1)·(nz+1) of them, row by row of z, from the corner x,z on, d metres apart; below -9000 is a hole.
      ground:(x,z,d,nx,nz,heights,rub=.9,bounce=1)=>order(6,x,z,d,nx,nz,rub,bounce,heights),
      stand:(shape,at,q=spun,rub=.6,bounce=1)=>order(7,at,q,rub,bounce,shape),
      mesh:(at,points,corners,rub=.8,bounce=1)=>order(8,at,rub,bounce,points.length/3,corners.length/3,points,corners),
      dropGround:id=>order(9,id),
      joint:(a,b,onA,onB,bend=4,stiff=0,damp=0)=>order(10,a,b,onA,onB,bend,stiff,damp),
      // A limb on a body: from low to high round x (a knee bends one way), y and z to each side, 0 and 0 for a hinge; to: the angle its muscles draw it to.
      limb:(a,b,onA,onB,low,high,y,z,stiff=0,damp=0,to=0)=>order(15,a,b,onA,onB,low,high,y,z,stiff,damp,to),
      muscles:(id,stiff,damp)=>order(17,id,stiff,damp),
      dropJoint:id=>order(11,id),
      get moving(){return order(12)},
      get bodies(){return order(13)},
      // n steps of 1/60 s; each(id,x,y,z,qx,qy,qz,qw,vx,vy,vz,wx,wy,wz,rests) for what moved, and once for what came to rest.
      step(n,each){
        const rows=e.phys_step(w,n);if(!rows)return 0
        const o=f64(e.phys_out(w,0),rows*ROW)
        for(let i=0;i<rows*ROW;i+=ROW)each(o[i],o[i+1],o[i+2],o[i+3],o[i+4],o[i+5],o[i+6],o[i+7],o[i+8],o[i+9],o[i+10],o[i+11],o[i+12],o[i+13],o[i+14]===1)
        return rows
      },
      // each(a,b,impulse,x,y,z) for the blows of the last step(); b is -1 for the ground and what stands.
      hits(each){
        const n=e.phys_hits(w);if(!n)return
        const o=f64(e.phys_out(w,1),n*HIT)
        for(let i=0;i<n*HIT;i+=HIT)each(o[i],o[i+1],o[i+2],o[i+3],o[i+4],o[i+5])
      },
      free(){e.phys_drop(w)}
    }
  }}
}
export const fromNative=part=>part?.phys_face?.()===FACE?over(part,(at,bytes)=>part.view(at,bytes)):null
export async function fromWasm(bytes){
  const {instance:{exports:e}}=await WebAssembly.instantiate(bytes,{})
  return e.phys_face()===FACE?over(e,Object.assign(()=>e.memory.buffer,{whole:true})):null
}
let asked=null
export const load=()=>asked||=(async()=>{
  try{
    if(globalThis.__phys)return fromNative(globalThis.__phys)
    if(typeof WebAssembly!=='object')return null
    const r=await fetch(new URL('./tuum/phys.wasm',import.meta.url));if(!r.ok)return null
    return await fromWasm(await r.arrayBuffer())
  }catch(e){console.warn('phys:',e.message||e);return null}
})()
