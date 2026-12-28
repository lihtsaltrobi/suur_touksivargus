// B1982: a program's module on the card is held only while pipelines are made of it (webgpu-modules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {modules} from '../public/webgpu-modules.js'
import {depthFirst} from '../public/webgpu-depth.js'

// three.js's own two functions (vendor/three.webgpu.min.js), as short as they are, a clock of ours and a browser that answers when told.
function stage(){
  const data=new Map(),get=k=>{if(!data.has(k))data.set(k,{});return data.get(k)},asked=[],answers=[],timers=[];let time=0
  const device={createShaderModule:d=>{asked.push(d.label+':'+d.code);return {text:d.code}},createRenderPipeline:d=>({...d}),createRenderPipelineAsync:d=>new Promise((yes,no)=>answers.push({d,yes:()=>yes({label:d.label}),no}))}
  const backend={device,get,pipelineUtils:{createRenderPipeline(o,promises){
    const d={label:'p',layout:{},vertex:Object.assign({},get(o.pipeline.vertexProgram).module,{buffers:[1]}),fragment:Object.assign({},get(o.pipeline.fragmentProgram).module,{targets:[2]}),primitive:{},depthStencil:{}}
    if(!promises)get(o.pipeline).pipeline=device.createRenderPipeline(d)
    else promises.push(device.createRenderPipelineAsync(d).then(p=>{get(o.pipeline).pipeline=p},()=>{}))
  }}}
  const m=modules(backend,{after:20000,now:()=>time,wait:(f,ms)=>timers.push({f,at:time+ms})})
  const pass=async ms=>{for(const to=time+ms;;){timers.sort((a,b)=>a.at-b.at);const t=timers[0];if(!t||t.at>to){time=to;break}timers.shift();time=t.at;t.f()}await new Promise(r=>setTimeout(r,0))}
  const program=(stage,code)=>{const p={stage,code,name:''};backend.createProgram(p);return p}
  return {backend,m,asked,answers,timers,pass,program,get}
}
test('a module is made with the first pipeline of its program, once, and let go a while after the last',async()=>{
  const {backend,m,asked,timers,pass,program}=stage(),v=program('vertex','V'),f=program('fragment','F'),g=program('fragment','G')
  assert.deepEqual(asked,[],'not before a pipeline asks')
  const make=(...of)=>backend.pipelineUtils.createRenderPipeline({pipeline:{vertexProgram:of[0],fragmentProgram:of[1]}},null)
  make(v,f);assert.deepEqual(asked,['vertex:V','fragment:F'])
  await pass(15000);make(v,g);assert.deepEqual(asked,['vertex:V','fragment:F','fragment:G']);assert.equal(m.stats.held,3)
  await pass(10000);assert.equal(m.stats.held,2,'F alone is old enough')
  await pass(15000);assert.equal(m.stats.held,0);assert.equal(m.stats.freed,3);assert.equal(timers.length,0,'no clock runs when there is nothing to let go')
  make(v,f);assert.deepEqual(asked.slice(3),['vertex:V','fragment:F'],'asked again, made again from the same text');assert.deepEqual([m.stats.made,m.stats.again],[3,2])
})
test('while the browser is still making a pipeline its modules stay, also when it fails',async()=>{
  for(const end of ['yes','no']){
    const {backend,m,answers,pass,program,get}=stage(),promises=[],pipeline={vertexProgram:program('vertex','V'),fragmentProgram:program('fragment','F')}
    backend.pipelineUtils.createRenderPipeline({pipeline},promises);assert.equal(promises.length,1)
    await pass(120000);assert.equal(m.stats.held,2)
    answers[0][end](Error('no'));await pass(0);await pass(19000);assert.equal(m.stats.held,2,'a while longer')
    await pass(8000);assert.equal(m.stats.held,0);assert.equal(!!get(pipeline).pipeline,end==='yes')
  }
})
test('the depth of a square asks for the modules anew and keeps none',async()=>{
  const {backend,m,asked,answers,pass,program}=stage(),HOLED='@fragment\nfn main( ) -> O {\n\tif ( a ) { discard; }\n\tx = light();\n\treturn output;\n}'
  backend.utils={getCurrentDepthStencilFormat:()=>'d',getSampleCountRenderContext:()=>1};backend.device.createRenderBundleEncoder=()=>({setPipeline(){},draw(){},finish:()=>({})})
  const depth=depthFirst(backend,{modules:m}),pipeline={vertexProgram:program('vertex','V'),fragmentProgram:program('fragment',HOLED)}
  const o={pipeline,material:{depthWrite:true,depthTest:true},getDrawParameters:()=>({vertexCount:3,instanceCount:1,firstVertex:0}),getBindings:()=>[],getVertexBuffers:()=>[],getIndex:()=>null}
  backend.pipelineUtils.createRenderPipeline(o,null);await pass(30000);assert.equal(m.stats.held,0)
  assert.equal(depth.record([{o}],{}),null)
  assert.equal(asked.length,4);assert.equal(asked[2],'vertex:V');assert.match(asked[3],/^holes:/);assert.doesNotMatch(asked[3],/light/)
  assert.deepEqual([answers[0].d.vertex.module.text,answers[0].d.vertex.entryPoint,answers[0].d.vertex.buffers,answers[0].d.fragment.targets],['V','main',[1],[]])
  answers[0].yes();await pass(0);assert.equal(depth.record([{o}],{}).things,1);await pass(30000);assert.equal(m.stats.held,0)
})
test('three.js still asks for a module where this stands in its way, and nobody of ours makes one elsewhere',()=>{
  const three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  assert.match(three,/createProgram\(e\)\{this\.get\(e\)\.module=\{module:this\.device\.createShaderModule\(\{code:e\.code,label:e\.stage\+\(""!==e\.name\?`_\$\{e\.name\}`:""\)\}\),entryPoint:"main"\}\}/)
  assert.equal(three.match(/\.module\b(?=[;,])/g).length,3,'read for the two stages of a picture and for a computation')
  const root=new URL('../public/',import.meta.url),of=readdirSync(root).filter(f=>f.endsWith('.js')&&/createShaderModule/.test(readFileSync(new URL(f,root),'utf8')))
  assert.deepEqual(of,['webgpu-modules.js'])
})
