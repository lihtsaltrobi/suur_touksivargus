// B1982: values sent to the graphics card again though it has them already (repeats.js), pure for the tests.

// What changes a hair every frame with the hour and the weather, and how much of it nobody sees: these are sent to a
// program again only when they have moved on by that much from what it holds, so the error never grows past it.
// [a share of the value itself, or at least this much].
const way=[0,.001],light=[.002,.0004],share=[.002,0]
export const slack={aerialSun:way,cloudSun:way,direction:way,aerialAir:share,aerialTone:share,heightFog:share,mistColor:light,
  toneMappingExposure:share,color:light,skyColor:light,groundColor:light,
  mistDrift:[0,.2],mistPatch:[.002,[.002,0,0,0]],cloudShade:[0,[.25,.25,.008,0]]} // the metres it drifted (a texel of the clouds is three), how dark, its scale
// The numbers of a uniform's value (a number, or a vector or colour, also as a plain object) into out. How many, or -1.
export function numbers(v,out){
  if(typeof v==='number'){out[0]=v;return 1}
  if(!v)return -1
  if(v.r!==undefined){out[0]=v.r;out[1]=v.g;out[2]=v.b;return 3}
  if(typeof v.x!=='number')return -1
  out[0]=v.x;out[1]=v.y
  if(v.z===undefined)return 2
  out[2]=v.z
  if(v.w===undefined)return 3
  out[3]=v.w;return 4
}
// Of three.js's shared lists of uniforms, those whose value is a plain object: it copies such a one as it is, so every
// material has the very same (mist.js). name -> {id,value,held}.
export function shared(libs){
  const out=new Map()
  for(const lib of libs)for(const [id,u] of Object.entries(lib)){
    const v=u?.value
    if(v&&Object.getPrototypeOf(v)===Object.prototype&&typeof v.x==='number')out.set(id,{id,value:v,held:[NaN,NaN,NaN,NaN],turn:0})
  }
  return out
}
// held: what the program has.
export function near(held,now,n,rel=0,abs=0){
  for(let i=0;i<n;i++)if(!(Math.abs(held[i]-now[i])<=Math.max(abs[i]??abs,rel*Math.abs(held[i]))))return false
  return true
}
// A list of vectors, colours or matrices (or of plain numbers) laid out flat, as three.js sends it; its length or -1.
export function flat(list,size,out){
  const n=list.length
  if(!n)return -1
  if(typeof list[0]==='number'){
    if(n>out.length)return -1
    for(let i=0;i<n;i++)out[i]=list[i]
    return n
  }
  if(!list[0]||n<size)return -1
  let k=0
  for(let i=0;i<size;i++){
    const q=list[i]
    if(!q)return -1
    if(q.elements){const e=q.elements;for(let j=0;j<e.length;j++)out[k++]=e[j]}
    else if(q.isColor){out[k++]=q.r;out[k++]=q.g;out[k++]=q.b}
    else if(q.isVector4){out[k++]=q.x;out[k++]=q.y;out[k++]=q.z;out[k++]=q.w}
    else if(q.isVector3){out[k++]=q.x;out[k++]=q.y;out[k++]=q.z}
    else if(q.isVector2){out[k++]=q.x;out[k++]=q.y}
    else return -1
  }
  return k
}
