// B1982: what WebGPU's side remembers of things that are gone (webgpu-holds.js, webgpu-lean.js, webgpu-bundles.js, prims-art.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {holds} from '../public/webgpu-holds.js'
import * as T from '../public/vendor/three.module.min.js'

// three.js's own place for a picture, as it is in three.webgpu.min.js (kS, Fw).
const kinds=()=>{
  class Binding{constructor(name){this.name=name}clone(){return Object.assign(new this.constructor,this)}}
  class Sampler extends Binding{
    constructor(name,t){super(name);this._texture=null;this._onTextureDispose=()=>{this.generation=null;this.version=0};this.texture=t;this.version=t?t.version:0;this.generation=null;this.isSampler=true}
    set texture(t){if(this._texture!==t){this._texture?.removeEventListener('dispose',this._onTextureDispose);this._texture=t;this.generation=null;this.version=0;this._texture?.addEventListener('dispose',this._onTextureDispose)}}
    get texture(){return this._texture}
    update(){const {texture:t,version:v}=this;return v!==t.version&&(this.version=t.version,true)}
    clone(){const e=super.clone();e._texture=null;e._onTextureDispose=()=>{e.generation=null;e.version=0};e.texture=this.texture;return e}
  }
  class Node extends Sampler{
    constructor(name,node,group){super(name,node?node.value:null);this.textureNode=node;this.groupNode=group}
    update(){const {textureNode:e}=this;return this.texture!==e.value?(this.texture=e.value,true):super.update()}
  }
  return Node
}
const ears=t=>t._listeners?.dispose?.length??0
const setup=()=>{
  const Kind=kinds(),nodes={_createNodeBuilderState(b){return {computeShader:b.compute??null,bindings:b.bindings,createBindings(){return this.bindings.map(g=>g.bindings[0].groupNode.shared?g:{bindings:g.bindings.map(q=>q.clone())})}}}}
  const stats=holds({_nodes:nodes})
  return {Kind,nodes,stats,own:{shared:false},all:{shared:true}}
}
test('a kept program does not keep the picture of the first one that wore it',()=>{
  const {Kind,nodes,own}=setup(),dead=new T.Texture(),live=new T.Texture(),node={value:dead},q=new Kind('map',node,own)
  dead.version=live.version=3
  const state=nodes._createNodeBuilderState({bindings:[{bindings:[q]}]})
  const [{bindings:[a]}]=state.createBindings();assert.equal(a.texture,dead);assert.equal(q.texture,null,'only the pattern stays')
  node.value=live // as its node is set for the next thing, before that one's places are made
  const [{bindings:[b]}]=state.createBindings();assert.equal(b.texture,live,'and never the dead one, which would go to the card anew')
  assert.equal(b.version,0);assert.equal(b.update(),true);assert.equal(b.update(),false);assert.equal(a.texture,dead)
  assert.equal(ears(dead),1);assert.equal(ears(live),1)
})
test('one ear for a picture, however many wear it; each is told when it ends, and none that has changed',()=>{
  const {Kind,nodes,own}=setup(),one=new T.Texture(),two=new T.Texture(),node={value:one};one.version=two.version=1
  const state=nodes._createNodeBuilderState({bindings:[{bindings:[new Kind('map',node,own)]}]}),list=Array.from({length:500},()=>state.createBindings()[0].bindings[0])
  assert.equal(ears(one),1)
  for(const b of list){b.update();b.generation=7}
  node.value=two;assert.equal(list[0].update(),true);list[0].update();list[0].generation=8;assert.equal(ears(two),1);node.value=one
  one.dispose()
  assert.equal(list[0].version,1);assert.equal(list[0].generation,8)
  for(const b of list.slice(1)){assert.equal(b.version,0);assert.equal(b.generation,null);assert.equal(b.update(),true)}
  two.dispose();assert.equal(list[0].generation,null)
})
test('what all share, and what counts on the card, stays as three.js made it',()=>{
  const {Kind,nodes,all,own}=setup(),t=new T.Texture(),q=new Kind('sky',{value:t},all),state=nodes._createNodeBuilderState({bindings:[{bindings:[q]}]})
  assert.equal(q.texture,t);assert.equal(state.createBindings()[0].bindings[0],q)
  const c=new Kind('in',{value:t},own);nodes._createNodeBuilderState({compute:'x',bindings:[{bindings:[c]}]});assert.equal(c.texture,t)
})
test('the recordings that make the smaller sizes of a picture stay only with one that is sent again',()=>{
  const data=new Map(),made=[],wall=new String('wall'),signs=new String('signs'),sizes={get:t=>data.get(t)??data.set(t,{}).get(t),generateMipmaps(t,how,layer=0){const d=this.get(t);d.layers??=[];if(!d.layers[layer])made.push(t+layer);d.layers[layer]??=['a size']}}
  const stats=holds({_nodes:{_createNodeBuilderState(){}},backend:{device:{},textureUtils:{_getPassUtils:()=>sizes}}})
  sizes.generateMipmaps(wall,{});sizes.generateMipmaps(wall,{},1);assert.deepEqual(data.get(wall).layers.filter(Boolean),[])
  for(let i=0;i<5;i++)sizes.generateMipmaps(signs,{})
  assert.equal(data.get(signs).layers[0].length,1);assert.deepEqual(made,['wall0','wall1','signs0','signs0']);assert.equal(stats.sizes,3)
})
const text=n=>readFileSync(new URL('../public/'+n,import.meta.url),'utf8')
test('wired: by three.js as it is now',()=>{
  const W=text('vendor/three.webgpu.min.js')
  assert.match(W,/_onTextureDispose=\(\)=>\{this\.generation=null,this\.version=0\}/);assert.match(W,/clone\(\)\{const e=super\.clone\(\);return e\._texture=null/)
  assert.match(W,/i\.layers\[r\]\|\|this\._mipmapCreateBundles\(e,t,r\)/);assert.match(W,/_getPassUtils\(\)\{let e=this\._passUtils/)
  assert.match(W,/_createNodeBuilderState\(e\)\{return new/);assert.equal(W.match(/\.instancedMesh\b/g).length,1,'three.js writes it and never reads it')
  assert.match(text('webgpu-patch.js'),/renderer\.holds=holds\(renderer\)/)
  assert.match(text('webgpu-patch.js'),/for\(const \[k,q\] of begun\)\{if\(q===j\|\|at-q\.asked<STALE\)break;begun\.delete\(k\)\}/,'a half-made program nobody asks for goes, the longest forgotten first')
})
