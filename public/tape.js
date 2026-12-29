// B1982: what a tile worker answers (streets, houses, signs: some ten thousand small things) as one row of numbers. A message is taken
// in by the browser in one go, whatever else the picture has to do: 7 to 10 ms on a console for each new tile, nearly all of it
// for making the objects one by one. So the worker writes them down on a tape (write) and the page makes them again from it (read) in steps, a
// little in each picture (bit-by-bit.js). What two things share (a street and its joined self have the same points) they still share after it.
// The lists of numbers made here are the page's own, with their numbers side by side: those of a browser's copy are three to twenty times slower to read.

const NUMBERS=0,LIST=1,THING=2,MAP=3 // what a node is
const NUMBER=0,NODE=1,WORD=2,TRUE=3,FALSE=4,NULL=5,NONE=6,RAW=7 // what a value is
// The answer as {tape}, or null where it cannot be written down (something in it holds itself). raw: what goes as it is (arrays of a type, buffers).
export function write(data){
  const kinds=[],sizes=[],tags=[],values=[],words=[],raw=[],shapes=[],known=new Map(),word=new Map(),shape=new Map(),rawAt=new Map(),OPEN=-1
  const once=(map,list,v,key=v)=>{let i=map.get(key);if(i===undefined){i=list.length;map.set(key,i);list.push(v)}return i}
  const plain=l=>{for(let i=0;i<l.length;i++)if(typeof l[i]!=='number')return false;return true}
  // The number of a thing's node; the nodes in it come before it.
  const node=v=>{
    const had=known.get(v)
    if(had!==undefined){if(had===OPEN)throw Error('holds itself');return had}
    known.set(v,OPEN)
    let kind,size,own=[]
    if(Array.isArray(v)){
      size=v.length;kind=plain(v)?NUMBERS:LIST
      if(kind===NUMBERS)for(let i=0;i<size;i++)values.push(v[i])
      else for(let i=0;i<size;i++)own.push(value(v[i]))
    }else if(v instanceof Map){kind=MAP;size=v.size;for(const [k,o] of v)own.push(value(k),value(o))}
    else{const keys=Object.keys(v);kind=THING;size=once(shape,shapes,keys,JSON.stringify(keys));for(const k of keys)own.push(value(v[k]))}
    for(const [t,n] of own){tags.push(t);values.push(n)}
    const at=kinds.length;kinds.push(kind);sizes.push(size);known.set(v,at);return at
  }
  const value=v=>{
    if(typeof v==='number')return [NUMBER,v]
    if(typeof v==='string')return [WORD,once(word,words,v)]
    if(v===null)return [NULL,0]
    if(v===undefined)return [NONE,0]
    if(v===true||v===false)return [v?TRUE:FALSE,0]
    if(typeof v==='object'&&(Array.isArray(v)||v instanceof Map||Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null))return [NODE,node(v)]
    return [RAW,once(rawAt,raw,v)]
  }
  let top
  try{top=value(data)}catch(e){if(e.message==='holds itself')return null;throw e}
  return {top,kinds:Uint8Array.from(kinds),sizes:Uint32Array.from(sizes),tags:Uint8Array.from(tags),values:Float64Array.from(values),words,raw,shapes}
}
export const buffers=t=>[t.kinds.buffer,t.sizes.buffer,t.tags.buffer,t.values.buffer]
// The things made again, as steps: pause() is asked now and then, and where it says true the rest is for later.
export function* read({top,kinds,sizes,tags,values,words,raw,shapes},pause=()=>false){
  const made=[];let t=0,n=0
  const value=()=>{
    const tag=tags[t++],v=values[n++]
    return tag===NUMBER?v:tag===NODE?made[v]:tag===WORD?words[v]:tag===NULL?null:tag===TRUE?true:tag===FALSE?false:tag===RAW?raw[v]:undefined
  }
  // One node in a function of its own: in the steps themselves its numbers would be objects.
  const one=i=>{
    const kind=kinds[i],size=sizes[i]
    if(kind===NUMBERS){
      const at=n;n+=size
      if(size===2)return [values[at],values[at+1]]
      if(size===3)return [values[at],values[at+1],values[at+2]]
      const l=[];for(let k=0;k<size;k++)l.push(values[at+k]);return l
    }
    if(kind===THING){const o={},keys=shapes[size];for(let k=0;k<keys.length;k++)o[keys[k]]=value();return o}
    if(kind===MAP){const m=new Map();for(let k=0;k<size;k++){const key=value();m.set(key,value())}return m}
    const l=[];for(let k=0;k<size;k++)l.push(value());return l
  }
  const some=(from,to)=>{for(let i=from;i<to;i++)made.push(one(i))}
  for(let i=0;i<kinds.length;i+=64){some(i,Math.min(kinds.length,i+64));if(pause())yield}
  const [tag,v]=top
  return tag===NODE?made[v]:tag===WORD?words[v]:tag===RAW?raw[v]:tag===NUMBER?v:tag===NULL?null:tag===TRUE?true:tag===FALSE?false:undefined
}
