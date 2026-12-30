// B2299: three.js's WebGL renderer is fetched only where it draws; everything else takes kit/shaded.js, which has no renderer in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import * as whole from '../public/vendor/three.module.min.js'

const root=new URL('../public/',import.meta.url),walk=(d='')=>readdirSync(new URL(d,root)).flatMap(f=>statSync(new URL(d+f,root)).isDirectory()?walk(d+f+'/'):/\.js$/.test(f)?[d+f]:[])
const files=walk().filter(f=>!/^vendor\/three/.test(f)).map(f=>[f,readFileSync(new URL(f,root),'utf8')])
test('only webgl.js asks for the WebGL renderer, when it is needed',()=>{
  const all=files.filter(([,t])=>/(from ?|import\()'[./]*(vendor\/)?three\.module\.min\.js'/.test(t)).map(([f])=>f).sort()
  assert.deepEqual(all,['webgl.js'])
  assert.doesNotMatch(readFileSync(new URL('webgl.js',root),'utf8'),/^import .*vendor/m)
  for(const [f,t] of files)if(f!=='webgl.js')assert.doesNotMatch(t,/^[^/]*(from ?|import\()'[^']*three\.shaders/m,f)
  for(const [f,t] of files)assert.doesNotMatch(t,/^import [^(].*vilks-art\.js/m,f)
})
test('every name the game takes of its classes is one of them, and only the old renderers know of three.js',()=>{
  let n=0
  for(const [f,t] of files){
    const code=t.replace(/\/\/.*$/gm,'')
    if(/^import [^\n]*\bT\b[^\n]* from/m.test(code))for(const [,name] of code.matchAll(/(?<![.\w$])T\.([A-Z]\w*)/g)){n++;assert.ok(name in T,f+': T.'+name)}
    if(!/^(vendor|kit)\//.test(f))assert.doesNotMatch(code,/three\.core|GLTFLoader|vendor\/three\.js/,f)
  }
  assert.ok(n>1000,'names: '+n)
})
test('what the game changes in a shader reaches our own pieces at once and three.js\'s when they come, in the same order',async()=>{
  const {webgl}=await import('../public/webgl.js'),shine={value:1},was=T.ShaderChunk.fog_fragment
  T.everywhere(({ShaderChunk:C,UniformsLib:U})=>{C.fog_fragment+='\n// one';U.fog.shine=shine})
  T.forWebGL(({ShaderChunk:C})=>{C.lights_pars_begin='// lights\n'+C.lights_pars_begin})
  assert.ok(T.ShaderChunk.fog_fragment.endsWith('// one'));assert.equal(T.ShaderChunk.lights_pars_begin,undefined);assert.ok(!whole.ShaderChunk.fog_fragment.includes('// one'))
  assert.equal((await webgl()).WebGLRenderer,whole.WebGLRenderer)
  T.everywhere(({ShaderChunk:C})=>{C.fog_fragment+='\n// two'})
  for(const C of [T.ShaderChunk,whole.ShaderChunk]){assert.match(C.fog_fragment,/\/\/ one\n\/\/ two$/);assert.equal(C.fog_fragment.split('// one').length,2)}
  assert.ok(whole.ShaderChunk.lights_pars_begin.startsWith('// lights\n'));assert.equal(whole.UniformsLib.fog.shine,T.UniformsLib.fog.shine)
  T.ShaderChunk.fog_fragment=was
})
test('every place a surface\'s patch hooks onto is in our own texts as in three.js\'s, in the same order',()=>{
  const of=s=>[...s.matchAll(/#include <(\w+)>/g)].map(m=>m[1]),asked=new Set()
  for(const [f,t] of files)if(!/^kit\//.test(f))for(const n of of(t))asked.add(n)
  for(const [k,q] of Object.entries(T.ShaderLib))for(const s of ['vertexShader','fragmentShader']){
    const own=of(q[s]),theirs=of(whole.ShaderLib[k][s].replace(/#if(def|.*defined \()? ?USE_(ENVMAP|DISPLACEMENTMAP)[^]*?#endif/g,'')) // (those parts are for what no surface here has)
    assert.deepEqual(own,theirs.filter(n=>own.includes(n)),k+' '+s)
    assert.deepEqual(theirs.filter(n=>asked.has(n)&&!own.includes(n)),[],k+' '+s)
  }
})
