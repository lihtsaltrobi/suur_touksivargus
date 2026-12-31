// B2298: the one block of 512 x 4 numbers that every program of ours reads (group 0, binding 1): the lamps, the sky's light, the sun's
// maps, the haze, the wet, the season... Pure.
//
// A program's text names the places, and the browser finds the programs it compiled on the last visit only by the same text. So a
// place goes by the number's NAME and never by who came first:
// - the large lists have fixed places at the front (FIXED);
// - the names known today have theirs in seed.js (dev/own-seed.mjs writes it);
// - a new name goes to its hash, or to the next free place after it, and is remembered (kept()).
// One name has one place, for one {value} object. Another object under the same name (each tile's shore, two modules with a `time`) is
// no common number: it goes into the draw's own block (at < 0). Nothing is let go of here, so this holds one object a name at the most.
import {SEED,MANY} from './seed.js'

export const ROOM=512
// Places of the lists: name: [first, room]. lights: LIGHT places for each of the scene's lights (light-text.js).
export const LIGHT=4,LIGHTS=10
export const FIXED={nearLights:[0,120],skyFill:[120,9],csmSet:[129,5],csmMatrix:[134,20],lights:[154,LIGHT*LIGHTS]}
const FIRST=FIXED.lights[0]+FIXED.lights[1]
const PLAIN={float:1,vec2:1,vec3:1,vec4:1,color:1,mat4:4}
// How many places a type takes; 0: it has none here (it goes into the draw's own block).
export function sizeOf(type){
  const m=/^(\w+)\[(\d+)\]$/.exec(type)
  return m?(PLAIN[m[1]]??0)*+m[2]:PLAIN[type]??0
}
export function hash(name){let h=2166136261;for(let i=0;i<name.length;i++)h=Math.imul(h^name.charCodeAt(i),16777619);return h>>>0}

// kept: what kept() gave on an earlier visit.
export function table({kept=null,seed=SEED,many=MANY}={}){
  const held=new Uint8Array(ROOM),own=new Uint8Array(ROOM),known=new Map(),split=new Set(many),entries=[],by=new Map()
  held.fill(1,0,FIRST)
  const claim=(name,at,size)=>{
    if(known.has(name)||!Number.isInteger(at)||at<FIRST||at+size>ROOM)return
    for(let i=at;i<at+size;i++)if(own[i])return
    known.set(name,{at,size});own.fill(1,at,at+size)
  }
  for(const from of [seed,kept?.places])for(const n in from??{})claim(n,from[n][0],from[n][1])
  for(const n of kept?.many??[])split.add(n)
  const free=(at,size,strict)=>{if(at+size>ROOM)return false;for(let i=at;i<at+size;i++)if(held[i]||strict&&own[i])return false;return true}
  function find(name,size){
    const fixed=FIXED[name];if(fixed){if(size>fixed[1])throw new Error(`places: ${name} has ${size}, there is room for ${fixed[1]}`);return fixed[0]}
    const k=known.get(name);if(k&&k.size===size&&free(k.at,size,false))return k.at
    // Places that belong to a name not seen yet are taken only when nothing else is left.
    for(const strict of [true,false])for(let i=0,h=hash(name);i<ROOM-FIRST;i++){const at=FIRST+(h+i)%(ROOM-FIRST);if(free(at,size,strict))return at}
    return -1
  }
  // The place of a number, or -1: it is the draw's own. key: what makes it the same number (the {value} object, or what it holds).
  function place(name,type,wrapper,key=wrapper){
    const had=by.get(name)
    if(had){
      if(had.key===key&&had.type===type)return had.at
      if(!FIXED[name])split.add(name)
      return -1
    }
    const size=sizeOf(type)
    if(!size||split.has(name)&&!FIXED[name])return -1
    const at=find(name,size);if(at<0)return -1
    held.fill(1,at,at+size);if(!FIXED[name])known.set(name,{at,size})
    const e={name,wrapper,key,type,at,size};by.set(name,e);entries.push(e)
    return at
  }
  return {place,entries,names:by,split,
    // To be kept for the next visit: beyond what the seed says.
    kept:()=>({places:Object.fromEntries([...known].filter(([n])=>!seed[n]).map(([n,{at,size}])=>[n,[at,size]])),many:[...split].filter(n=>!many.includes(n))})}
}

// ---- reading and writing ----
// Every number stands as a float; a bool as 0 or 1, a whole number as itself (exact up to 16 million).
const xyzw=(n,k=0)=>'xyzw'.slice(k,k+n)
const vecs={float:1,vec2:2,vec3:3,vec4:4,color:3}
// How WGSL reads what stands `at` floats into the list `text` of vec4.
export function read(text,at,type){
  const i=at>>2,k=at&3
  if(type==='mat4')return `mat4x4<f32>(${[0,1,2,3].map(c=>`${text}[${i+c}]`)})`
  if(type==='mat3')return `mat3x3<f32>(${[0,1,2].map(c=>`${text}[${i+c}].xyz`)})`
  if(type==='mat2')return `mat2x2<f32>(${[0,1].map(c=>`${text}[${i+c}].xy`)})`
  const n=vecs[type];if(n)return n===4?`${text}[${i}]`:`${text}[${i}].${xyzw(n,k)}`
  if(type==='bool')return `(${text}[${i}].${xyzw(1,k)}!=0.)`
  if(type==='int'||type==='uint')return `${type==='int'?'i32':'u32'}(${text}[${i}].${xyzw(1,k)})`
  const m=/^([iu])vec([234])$/.exec(type);if(m)return `vec${m[2]}<${m[1]}32>(${text}[${i}].${xyzw(+m[2],k)})`
  throw new Error('own/places: no reading of '+type)
}
// One of a list's: i is WGSL text, a place more for each (mat4: four). The translation adds .x, .xy or .xyz itself (glsl-wgsl.js).
export const readOne=(text,at,type,i)=>/^mat4\[/.test(type)?`mat4x4<f32>(${[0,1,2,3].map(c=>`${text}[${at/4+c}+4*(${i})]`)})`:`${text}[${at/4}+${i}]`

const lists=new Map() // of a list's type: what one of it is, its numbers, how far apart they lie, how many there are
// Puts v at place `at` (floats) of data. True when a number changed. A missing value leaves what stands there, as three.js does.
export function put(data,at,type,v){
  if(v===undefined||v===null)return false
  if(typeof v==='number'||typeof v==='boolean')return set(data,at,+v)
  if(type.endsWith(']')){
    let list=lists.get(type);if(!list){const one=type.slice(0,type.indexOf('['));lists.set(type,list={one,n:vecs[one]??16,step:one==='mat4'?16:4,room:+/\[(\d+)/.exec(type)[1]})}
    const {one,n,step}=list
    let changed=false
    if(ArrayBuffer.isView(v)||typeof v[0]==='number'){
      const count=Math.min(v.length/n,list.room)
      changed=v instanceof Float32Array?floats(data,at,v,count,n,step):plain(data,at,v,count,n,step)
    }else for(let i=0;i<v.length;i++)if(put(data,at+step*i,one,v[i]))changed=true
    return changed
  }
  if(v.elements){
    const e=v.elements,n=e.length===16?4:e.length===9?3:2
    return grid(data,at,e,n)
  }
  let a=false
  if(v.isColor||v.r!==undefined){a=set(data,at,v.r);a=set(data,at+1,v.g)||a;return set(data,at+2,v.b)||a}
  a=set(data,at,v.x);a=set(data,at+1,v.y)||a
  const n=vecs[type]??+type.at(-1)
  if(n>2)a=set(data,at+2,v.z)||a
  if(n>3)a=set(data,at+3,v.w)||a
  return a
}
// count times n numbers of v, step apart. B2358: one for each sort of list: where a line meets several sorts, every number it reads is a thing of its own,
// and the lot is thrown away each picture.
// B2360: a matrix is read here and nowhere beside other lists. Where one line of code reads both lists of plain numbers and lists of things (what
// came in a message from a worker is always such), V8 turns every list of numbers that comes by into a list of things. The camera's matrix went
// that way, and from it, through copy(), more than half of the city's: each number written into one is then a new object, a matrix takes 80 ns, not 7.
function grid(data,at,e,n){
  let changed=false
  for(let i=0;i<n;i++)for(let k=0;k<n;k++){const q=Math.fround(e[n*i+k]),j=at+4*i+k;if(data[j]!==q&&q===q){data[j]=q;changed=true}}
  return changed
}
function plain(data,at,v,count,n,step){
  let changed=false
  for(let i=0;i<count;i++)for(let k=0;k<n;k++){const q=Math.fround(v[n*i+k]),j=at+step*i+k;if(data[j]!==q&&q===q){data[j]=q;changed=true}}
  return changed
}
function floats(data,at,v,count,n,step){
  let changed=false
  for(let i=0;i<count;i++)for(let k=0;k<n;k++){const q=v[n*i+k],j=at+step*i+k;if(data[j]!==q&&q===q){data[j]=q;changed=true}}
  return changed
}
function set(data,i,n){n=Math.fround(n);if(data[i]===n||n!==n)return false;data[i]=n;return true}
