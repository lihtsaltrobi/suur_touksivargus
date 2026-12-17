// B1379: just enough of a browser for the feature modules (public/features.js and what it
// imports) to load in node, so tests check the hooks and storage they really register
// instead of reading their source. Call browser() before the first dynamic import of a
// client module. Nothing renders: document, navigator and the rest are permissive stubs
// (any property is another stub, any call returns one), fetch never answers, and
// localStorage is an in-memory store the test can swap. A module that needs more at
// import time fails here first; extend the stub rather than reading its source.
const stub=()=>new Proxy(function(){},{
  get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:k===Symbol.iterator?function*(){}:stub(),
  apply:()=>stub(),construct:()=>stub(),set:()=>true})
const put=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})

// A Storage stand-in; calls lists every [method,key] so a test can see which keys were used.
export function memoryStorage(data={}){
  const calls=[]
  return {data,calls,
    getItem(k){calls.push(['get',k]);return Object.hasOwn(data,k)?data[k]:null},
    setItem(k,v){calls.push(['set',k]);data[k]=String(v)},
    removeItem(k){calls.push(['remove',k]);delete data[k]}}
}

export function browser(){
  put('window',globalThis)
  for(const k of ['document','navigator','location','addEventListener','removeEventListener','matchMedia',
    'requestAnimationFrame','Image','AudioContext','HTMLCanvasElement'])put(k,stub())
  put('localStorage',memoryStorage());put('sessionStorage',memoryStorage())
  put('fetch',()=>new Promise(()=>{}))
  put('innerWidth',1280);put('innerHeight',720);put('devicePixelRatio',1)
}
