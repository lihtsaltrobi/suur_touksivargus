// A page that is not there, for tests of a module that touches the HUD as it loads: every element and every call answers
// with another such nothing. Import this first, then the module with await import(...).
const nothing=()=>new Proxy(function(){},{
  get:(o,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='then'?undefined:k in o?o[k]:nothing(),
  set:(o,k,v)=>{o[k]=v;return true},apply:()=>nothing(),construct:()=>nothing()
})
globalThis.document=nothing()
globalThis.window??=globalThis
globalThis.location??={search:'',href:'http://localhost/',hostname:'localhost',host:'localhost',protocol:'http:',pathname:'/'}
globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}}
globalThis.addEventListener??=()=>{}
globalThis.matchMedia??=()=>({matches:false,addEventListener(){}})
