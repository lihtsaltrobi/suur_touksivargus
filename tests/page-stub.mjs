// B2426: enough of a page for node to load a feature module of the game and run its hooks: every element is a thing that answers to everything.
// Import it before the modules of public/.
const some=()=>{
  const store={},p=new Proxy(function(){},{get(t,k){if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return undefined;if(k==='length')return 0;return k in store?store[k]:p},
    set(t,k,v){store[k]=v;return true},apply:()=>p,construct:()=>p,has:()=>true})
  return p
}
const put=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true}),nothing=()=>{}
put('document',some());put('window',globalThis);put('localStorage',{getItem:()=>null,setItem:nothing,removeItem:nothing})
put('location',{search:'',href:'http://127.0.0.1/',host:'127.0.0.1',protocol:'http:',hash:'',pathname:'/'});put('history',{replaceState:nothing})
for(const k of ['addEventListener','removeEventListener'])put(k,nothing)
put('matchMedia',()=>({matches:false,addEventListener:nothing}));put('requestAnimationFrame',()=>0);put('innerWidth',800);put('innerHeight',600);put('devicePixelRatio',1)
put('navigator',{userAgent:'node',maxTouchPoints:0,getGamepads:()=>[],language:'et'});put('screen',{width:800,height:600});put('CSS',{supports:()=>false})
put('customElements',{define:nothing,get:nothing})
for(const k of ['Image','HTMLElement','ResizeObserver','Worker'])put(k,class{observe(){}postMessage(){}addEventListener(){}})
put('fetch',async()=>({ok:false,json:async()=>({}),text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(0)}))
