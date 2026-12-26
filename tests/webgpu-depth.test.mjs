import test from 'node:test'
import assert from 'node:assert/strict'
import {depthFirst,holesOnly,solid} from '../public/webgpu-depth.js'

const HOUSE=`
struct OutputStruct{@location( 0 ) color:vec4<f32>};var<private> output:OutputStruct;
fn far(a:f32)->f32{if(a>1.){return 1.;}return a;}
fn patch_0(){g_colour=vec4<f32>(1.);
for(var i=0;i<4;i++){if(inArch(i)){discard;}}
g_colour=dear(g_colour);
}
fn patch_1(){g_colour=haze(g_colour);
}
@fragment
fn main( @location( 0 ) at : vec3<f32> ) -> OutputStruct {
	var x : f32;
	g_at = at;
	patch_0();
	x = light();
	patch_1();
	output.color = g_colour;
	return output;
}
`
test('a program is cut off after its last question whether the pixel is left out',()=>{
  const c=holesOnly(HOUSE)
  assert.match(c,/g_at = at;\s*patch_0\(\);\s*return output;\s*\}\s*$/)
  assert.match(c,/discard;\}\}\s*\}\s*fn patch_1/,'the function that asks ends there too')
  assert.doesNotMatch(c,/dear|light\(\)/)
  assert.match(c,/fn far\(a:f32\)->f32\{if\(a>1\.\)\{return 1\.;\}return a;\}/,'the others stay as they are')
  const straight=holesOnly(HOUSE.replace('patch_0();','if ( ( g_colour.w <= 0.5 ) ) { discard; }').replace('discard;}}','}}'))
  assert.match(straight,/\{ discard; \}\s*return output;\s*\}\s*$/)
})
test('a text that is not as expected is not cut',()=>{
  assert.equal(holesOnly('fn main(){discard;}'),null)
  assert.equal(holesOnly(HOUSE.replace('return output;','return other;')),null)
  assert.equal(holesOnly(HOUSE.replace('discard;','')),null)
})
test('what is seen through, does not hide or writes a depth of its own is not drawn beforehand',()=>{
  const m={depthWrite:true,depthTest:true,transparent:false},p={code:HOUSE}
  assert.ok(solid(p,m))
  for(const no of [{depthWrite:false},{depthTest:false},{transparent:true}])assert.ok(!solid(p,{...m,...no}))
  assert.ok(!solid({code:'@builtin( frag_depth ) d : f32'},m))
})

function stage(){
  const log=[],data=new Map(),get=k=>{if(!data.has(k))data.set(k,{});return data.get(k)}
  const pass=name=>({setPipeline:p=>log.push(name+' pipeline '+p.label),setBindGroup(){},setVertexBuffer(){},setIndexBuffer(){},setViewport(){},setScissorRect(){},
    draw:n=>log.push(name+' draw '+n),drawIndexed:n=>log.push(name+' draw '+n),executeBundles:b=>log.push(name+' plays '+b.length),end:()=>log.push(name+' ends'),finish:()=>({})})
  const device={createShaderModule:d=>d,createRenderPipeline:d=>({...d}),createRenderPipelineAsync:async d=>({...d}),createRenderBundleEncoder:()=>pass('bundle')}
  const backend={device,get,utils:{getCurrentDepthStencilFormat:()=>'depth24plus',getSampleCountRenderContext:c=>c.samples??1},
    pipelineUtils:{createRenderPipeline(o){get(o.pipeline).pipeline=device.createRenderPipeline({label:o.name,layout:{},vertex:{},fragment:{},primitive:{},depthStencil:{format:'depth24plus'}})}}}
  const thing=(name,code='fn main(){}',material={})=>({o:{name,object:{},pipeline:{fragmentProgram:{code}},material:{depthWrite:true,depthTest:true,transparent:false,...material},
    getDrawParameters:()=>({vertexCount:name.length,instanceCount:1,firstVertex:0}),getBindings:()=>[],getVertexBuffers:()=>[],getIndex:()=>null}})
  return {log,backend,thing,pass,depth:depthFirst(backend)}
}
const soon=()=>new Promise(r=>setTimeout(r,0))
test('a square is recorded once its pipelines are there, without those that are not solid',async()=>{
  const {log,backend,thing,depth}=stage(),all=[thing('wall'),thing('arch',HOUSE),thing('own','@builtin( frag_depth ) d : f32')]
  for(const s of all)backend.pipelineUtils.createRenderPipeline(s.o)
  assert.equal(depth.record(all,{}),null,'still being made');await soon()
  assert.equal(depth.stats.waiting,0);assert.equal(depth.record(all,{}).things,2)
  assert.deepEqual(log,['bundle pipeline depth of wall','bundle draw 4','bundle pipeline depth of arch','bundle draw 4'])
  assert.equal(depth.record([all[2]],{}),false)
})
test('the depth comes between: the picture goes on over what it has, in a pass of its own',()=>{
  const {log,backend,pass,depth}=stage(),ctx={},at=backend.get(ctx),asked=[]
  at.descriptor={colorAttachments:[{view:1,loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:2,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1}}
  at.currentPass=pass('first');at.encoder={beginRenderPass:d=>{asked.push(d);return pass(d.label)}}
  depth.play([{},{}],ctx)
  assert.deepEqual(log,['first ends','depth first plays 2','depth first ends'])
  assert.deepEqual(asked.map(d=>[d.colorAttachments.map(a=>a.loadOp),d.depthStencilAttachment.depthLoadOp]),[[[],'load'],[['load'],'load']])
  assert.equal(at.descriptor.colorAttachments[0].loadOp,'clear','the next picture is cleared as before')
})
test('not with several samples a pixel, not without a depth, and not on a phone',()=>{
  const {depth,backend}=stage()
  assert.ok(!depthFirst(backend,{phone:true}).able({depth:true}))
  assert.ok(depth.able({depth:true}));assert.ok(!depth.able({depth:true,samples:4}));assert.ok(!depth.able({depth:false}))
})
test('a thing without a recording is drawn into the same pass, after the recordings',async()=>{
  const {log,backend,thing,pass,depth}=stage(),ctx={},at=backend.get(ctx),wall=thing('wall')
  backend.pipelineUtils.createRenderPipeline(wall.o);depth.record([wall],{});await soon();log.length=0
  at.descriptor={colorAttachments:[],depthStencilAttachment:{view:2}};at.currentPass=pass('first');at.encoder={beginRenderPass:d=>pass(d.label)}
  depth.play([{}],ctx,[wall])
  assert.deepEqual(log,['first ends','depth first plays 1','depth first pipeline depth of wall','depth first draw 4','depth first ends'])
})
