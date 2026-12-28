// B1982: the text of a program on the card (GPUShaderModule) lives only as long as pipelines are being made of it. While the page holds
// one, the browser keeps the whole of its text taken apart, some 1.7 MB each, and three.js holds every one for ever: 340 of them were
// 580 MB on an Xbox. A pipeline that is there needs its modules no more. So each is made when a pipeline asks for it, which is
// when three.js made it too, and let go a while after the last pipeline of it is there; whoever asks again (the same program for another
// kind of picture, the depth of a square, webgpu-depth.js) has it made again from the program's text.
// It goes with the page's next full collection, as nothing else can end one; so nobody else may keep a module, or a descriptor with one.
// The few of three.js's own (mipmaps, turning a picture over) stay with it. Loaded by webgpu-patch.js only.
export const AFTER=20000 // ms after the last pipeline of it: a new kind of thing is asked for in the picture, the maps and the depth one after another

export function modules(backend,{after=AFTER,now=()=>performance.now(),wait=(f,ms)=>{setTimeout(f,ms)?.unref?.()}}={}){
  const {pipelineUtils}=backend,make=pipelineUtils.createRenderPipeline,held=new Set(),programs=new WeakMap(),stats={made:0,again:0,freed:0,get held(){return held.size}}
  let using=null,due=false
  function sweep(){
    due=false;const t=now()
    for(const h of held)if(!h.waiting&&t>=h.until){h.module=null;held.delete(h);stats.freed++}
    plan()
  }
  function plan(){if(!due&&held.size){due=true;wait(sweep,after/4)}}
  // Returns a function that gives the module of this text, made if need be, as a stage of a pipeline wants it. Keep the function, not what it gives.
  function text(code,label=''){
    const h={module:null,waiting:0,until:0,had:false}
    return ()=>{
      if(!h.module){h.module=backend.device.createShaderModule({code,label});held.add(h);stats[h.had?'again':'made']++;h.had=true}
      h.until=now()+after;using?.add(h);plan()
      return {module:h.module,entryPoint:'main'}
    }
  }
  // Runs f, which asks for a pipeline: the modules it takes stay until the promise it gives is kept, and the while after it.
  function during(f){
    const outer=using,mine=using=new Set()
    let there
    try{there=f()}finally{using=outer}
    if(there?.then&&mine.size){
      for(const h of mine)h.waiting++
      const end=()=>{const t=now()+after;for(const h of mine){h.waiting--;h.until=t}}
      there.then(end,end)
    }
    return there
  }
  backend.createProgram=function(program){
    const of=text(program.code,program.stage+(program.name?'_'+program.name:''))
    programs.set(program,of)
    Object.defineProperty(this.get(program),'module',{get:of,configurable:true,enumerable:true})
  }
  pipelineUtils.createRenderPipeline=function(o,promises){
    const n=promises?.length
    during(()=>{make.call(this,o,promises);return promises?.length>n?Promise.all(promises.slice(n)):null})
  }
  // of(program): what its text() gave, also when three.js has let the program go since.
  return {text,during,of:program=>programs.get(program),stats}
}
