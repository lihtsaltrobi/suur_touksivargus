// B1982: a material worn by plain things, figures and instances by turns keeps the program of each (public/turns.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {turns,fields} from '../public/turns.js'

const g={attributes:{},morphAttributes:{}},plain={},many={isInstancedMesh:true},folk={isSkinnedMesh:true}
// three.js's part: the state is made for the object when it does not fit it.
const world=()=>{
  const own={},uniforms={},m={version:0};let looked=0
  const turn=turns({get:()=>own}),programs=new Map()
  return {own,m,turn,get looked(){return looked},draw(o){
    const back=turn(m,o,g)
    if(own.__version!==m.version||own.instancing!==!!o.isInstancedMesh||own.skinning!==!!o.isSkinnedMesh){
      looked++;const k=[m.version,!!o.isInstancedMesh,!!o.isSkinnedMesh].join()
      if(!programs.has(k))programs.set(k,{program:{},k})
      Object.assign(own,{currentProgram:programs.get(k),uniformsList:[k],__version:m.version,instancing:!!o.isInstancedMesh,skinning:!!o.isSkinnedMesh,uniforms})
    }
    return back
  }}
}
test('each kind of wearer has its program looked up once, whatever their turns',()=>{
  const w=world()
  for(let i=0;i<5;i++)for(const o of [plain,many,folk]){w.draw(o);assert.equal(w.own.currentProgram.k,[0,o===many,o===folk].join());assert.deepEqual(w.own.uniformsList,[w.own.currentProgram.k])}
  assert.equal(w.looked,3)
})
test('a changed material, a released program and another set of values are not brought back',()=>{
  const w=world();w.draw(plain);w.draw(many);w.m.version++
  w.draw(plain);w.draw(many);assert.equal(w.looked,4);assert.equal(w.own.currentProgram.k,'1,true,false')
  w.draw(plain);w.own.currentProgram.program=undefined;w.draw(many);assert.equal(w.draw(plain),false,'released')
  const v=world();v.draw(plain);v.draw(many);v.own.uniforms={};assert.equal(v.draw(plain),false,'other values')
  const u=world();u.draw(plain);delete u.own.currentProgram;assert.equal(u.turn(u.m,many,g),false,'thrown away')
})
test('the vendored three.js keeps no more of a material than is put back',()=>{
  const three=readFileSync(new URL('../public/vendor/three.module.min.js',import.meta.url),'utf8')
  const at=three.indexOf('.outputColorSpace=t.outputColorSpace,'),common=three.slice(at-3,three.indexOf('}',at))
  const names=[...common.matchAll(/\bn\.(\w+)=t\./g)].map(q=>q[1]);assert.ok(names.length>=16,common)
  for(const n of names)assert.ok(fields.includes(n),n)
  const make=three.slice(three.lastIndexOf('.environment=',three.indexOf('.needsLights=function(e)'))-10,at),i=new Set([...make.matchAll(/\bi\.(\w+)=(?!=)/g)].map(q=>q[1]))
  for(const n of ['environment','fog','envMap','envMapRotation','needsLights','lightsStateVersion','currentProgram','uniformsList'])assert.ok(i.has(n)&&fields.includes(n),n+' '+[...i])
  for(const n of i)assert.ok(fields.includes(n)||['uniforms','programs','lightProbeGrid'].includes(n),n)
  assert.match(readFileSync(new URL('../public/straight.js',import.meta.url),'utf8'),/turn\(material,object,geometry\)/)
})
