// B2299: three.js's WebGL renderer is fetched only where it draws; everything else takes kit/shaded.js, which has no renderer in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import * as whole from '../public/vendor/three.module.min.js'

const root=new URL('../public/',import.meta.url),walk=(d='')=>readdirSync(new URL(d,root)).flatMap(f=>statSync(new URL(d+f,root)).isDirectory()?walk(d+f+'/'):/\.js$/.test(f)?[d+f]:[])
const files=walk().filter(f=>!/^vendor\/three/.test(f)).map(f=>[f,readFileSync(new URL(f,root),'utf8')])
test('only the clips of Vilks and webgl.js ask for the WebGL renderer, both when it is needed',()=>{
  const all=files.filter(([,t])=>/(from ?|import\()'[./]*(vendor\/)?three\.module\.min\.js'/.test(t)).map(([f])=>f).sort()
  assert.deepEqual(all,['vilks-art.js','webgl.js'])
  assert.doesNotMatch(readFileSync(new URL('webgl.js',root),'utf8'),/^import /m)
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
test('the shaders and their uniforms are the same things for both: what the game patches, the WebGL renderer draws with',()=>{
  for(const n of ['ShaderChunk','ShaderLib','UniformsLib'])assert.equal(T[n],whole[n],n)
})
