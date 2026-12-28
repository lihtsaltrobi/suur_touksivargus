// B1674: the depth of the standing city first (WebGPU). The card works out the light of every wall it is handed, also of those
// a nearer house then covers: two thirds of the city's time on Narva mnt. When it knows beforehand how far the nearest thing
// in each pixel is, it leaves the hidden ones out. Under WebGL that would take every draw call twice; here the squares are
// recorded (webgpu-bundles.js), and a second recording of each with corners only costs the processor next to nothing.
//
// The same corners must come to the very same depth both times: the programs' position is @invariant (webgpu-patch.js), and
// the pipeline is three.js's own without its fragment half. A thing whose program leaves pixels out
// (the arch in a house, a fading fence) keeps that half up to where it asks (holesOnly). One that writes a depth of its own
// is not drawn beforehand; it is simply tested against the rest.
//
// Not on a phone: its card finds the hidden surfaces by itself, tile by tile, and a picture taken up again costs it dearly.
import {modules as pool} from './webgpu-modules.js'

const HOLES=/\bdiscard\b/,OWN=/@builtin\(\s*frag_depth\s*\)/
export const solid=(program,material)=>material.depthWrite&&material.depthTest&&!material.transparent&&!OWN.test(program.code)

// A program's text cut off after its last question whether a pixel is left out: nothing it works out later is wanted. The question
// often stands in a function (webgpu-patch.js patch_0). null: the text is not as three.js writes it.
export function holesOnly(code){
  const bodies=[],heads=/\bfn\s+(\w+)\s*\(/g
  for(let m;(m=heads.exec(code));){
    const from=code.indexOf('{',m.index);let i=from,deep=0
    do{if(code[i]==='{')deep++;else if(code[i]==='}')deep--;i++}while(deep&&i<code.length)
    bodies.push({name:m[1],from,to:i,gives:code.slice(m.index,from).includes('->')})
  }
  // Those that ask, and those that call them.
  const asks=new Set(['discard']),main=bodies.find(b=>b.name==='main'&&code.lastIndexOf('@fragment',b.from)>=0)
  const word=()=>new RegExp('\\b(?:'+[...asks].join('|')+')\\b')
  for(let before=0;asks.size!==before;){
    before=asks.size;const w=word()
    for(const b of bodies)if(b!==main&&w.test(code.slice(b.from,b.to)))asks.add(b.name)
  }
  const w=word()
  if(!main||!/return output;\s*\}$/.test(code.slice(main.from,main.to))||!w.test(code.slice(main.from,main.to)))return null
  // The end of the last statement of a body that asks.
  const last=({from,to})=>{
    let deep=0,at=from+1,end=to-1
    for(let i=from;i<to;i++){
      const c=code[i]
      if(c==='{')deep++;else if(c==='}')deep--
      if(deep===1&&(c===';'||c==='}')){if(w.test(code.slice(at,i+1)))end=i+1;at=i+1}
    }
    return end
  }
  let out=code
  for(const b of bodies.sort((a,b)=>b.from-a.from)){
    if(b===main)out=out.slice(0,last(b))+'\n\treturn output;\n}'+out.slice(b.to)
    else if(asks.has(b.name)&&!b.gives)out=out.slice(0,last(b))+'\n}'+out.slice(b.to)
  }
  return out
}

// modules: webgpu-modules.js, which lets the programs' modules go: none is kept here, nor in what is remembered of a pipeline.
export function depthFirst(backend,{phone=false,modules=pool(backend)}={}){
  const {device,pipelineUtils}=backend,make=pipelineUtils.createRenderPipeline
  const made=new WeakMap(),halves=new WeakMap(),stats={on:!phone,pipelines:0,waiting:0,played:0,alone:0}
  // What three.js asks the browser for, kept beside the pipeline.
  pipelineUtils.createRenderPipeline=function(o,promises){
    const one=device.createRenderPipeline,later=device.createRenderPipelineAsync
    const keep=({label,layout,primitive,depthStencil,multisample,vertex:{buffers}={}})=>made.set(o.pipeline,{label,layout,primitive,depthStencil,multisample,buffers})
    device.createRenderPipeline=function(d){keep(d);return one.call(this,d)}
    device.createRenderPipelineAsync=function(d){keep(d);return later.call(this,d)}
    try{return make.call(this,o,promises)}finally{device.createRenderPipeline=one;device.createRenderPipelineAsync=later}
  }
  const cut=new WeakMap()
  function holes(program){
    if(!cut.has(program)){const code=holesOnly(program.code);cut.set(program,code&&modules.text(code,'holes'))}
    return cut.get(program)
  }
  // The half pipeline of a thing: null when it has none, undefined while it is being made.
  function half(o){
    const p=o.pipeline;let h=halves.get(p)
    if(h)return h.pipeline
    const d=made.get(p)
    if(!d||!d.depthStencil||d.multisample?.count>1||!solid(p.fragmentProgram,o.material)){halves.set(p,{pipeline:null});return null}
    let fragment=null
    if(HOLES.test(p.fragmentProgram.code)){
      const of=holes(p.fragmentProgram)
      if(!of){halves.set(p,{pipeline:null});return null}
      fragment=of
    }
    halves.set(p,h={pipeline:undefined});stats.pipelines++;stats.waiting++
    modules.during(()=>device.createRenderPipelineAsync({label:'depth of '+d.label,layout:d.layout,vertex:{...modules.of(p.vertexProgram)?.(),buffers:d.buffers},primitive:d.primitive,depthStencil:d.depthStencil,
      ...fragment&&{fragment:{...fragment(),targets:[]}}})).then(x=>{h.pipeline=x},()=>{h.pipeline=null}).finally(()=>{stats.waiting--})
    return undefined
  }
  function put(e,things){
    let pipeline=null,index=null;const groups=[],corners=[]
    for(const {o} of things){
      const h=half(o),p=h&&o.getDrawParameters()
      if(!p)continue
      if(h!==pipeline)e.setPipeline(pipeline=h)
      for(const b of o.getBindings())if(groups[b.index]!==b.id){e.setBindGroup(b.index,backend.get(b).group);groups[b.index]=b.id}
      const at=o.getVertexBuffers();for(let i=0;i<at.length;i++)if(corners[i]!==at[i])e.setVertexBuffer(i,backend.get(corners[i]=at[i]).buffer)
      const x=o.getIndex()
      if(x){
        if(index!==x){e.setIndexBuffer(backend.get(x).buffer,x.array instanceof Uint16Array?'uint16':'uint32');index=x}
        e.drawIndexed(p.vertexCount,p.instanceCount,p.firstVertex,0,0)
      }else e.draw(p.vertexCount,p.instanceCount,p.firstVertex,0)
    }
  }
  // Records the corners of these things. null: some pipeline is not there yet; false: there is nothing to record.
  function record(things,ctx){
    let n=0,late=false
    for(const s of things){const h=half(s.o);if(h===undefined)late=true;else if(h)n++}
    if(late)return null
    if(!n)return false
    const e=device.createRenderBundleEncoder({label:'depth',colorFormats:[],depthStencilFormat:backend.utils.getCurrentDepthStencilFormat(ctx)})
    put(e,things)
    const bundle=e.finish();bundle.things=n
    return bundle
  }
  // Plays them: the picture's own pass is ended, theirs comes between, and the picture goes on over what is there.
  // alone: things without a recording.
  function play(bundles,ctx,alone=[]){
    const at=backend.get(ctx),d=at.descriptor,z=d.depthStencilAttachment
    backend.playOnes?.(at);at.currentPass.end()
    const over={view:z.view,depthLoadOp:'load',depthStoreOp:'store'}
    if(z.stencilLoadOp){over.stencilLoadOp='load';over.stencilStoreOp='store'}
    const pass=at.encoder.beginRenderPass({label:'depth first',colorAttachments:[],depthStencilAttachment:over})
    view(pass,ctx);if(bundles.length)pass.executeBundles(bundles);if(alone.length)put(pass,alone);pass.end()
    at.currentPass=at.encoder.beginRenderPass({...d,label:'the city',timestampWrites:undefined,colorAttachments:d.colorAttachments.map(a=>({...a,loadOp:'load'})),depthStencilAttachment:{...z,...over}})
    view(at.currentPass,ctx)
    at.currentSets={attributes:{},bindingGroups:[],pipeline:null,index:null}
    stats.played=bundles.length;stats.alone=alone.length
  }
  function view(pass,ctx){
    if(ctx.viewport){const v=ctx.viewportValue;pass.setViewport(v.x,v.y,v.width,v.height,v.minDepth,v.maxDepth)}
    if(ctx.scissor){const v=ctx.scissorValue;pass.setScissorRect(v.x,v.y,v.width,v.height)}
  }
  return {stats,record,play,able:ctx=>stats.on&&!!ctx.depth&&!(backend.utils.getSampleCountRenderContext(ctx)>1)}
}
