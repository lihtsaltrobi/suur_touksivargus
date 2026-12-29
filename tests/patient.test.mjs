// B1837: nothing waits for a shader program that the driver is still building (public/patient.js, patient-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gate,row,quiet,apart,late,shadeKind,patience} from '../public/patient-rules.js'
import {freezes,clean} from '../public/pace-rules.js'
import {LOOKS,lit} from '../public/stand-in-rules.js'

const never=()=>{throw new Error('asked the driver')},src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('a new program is not even asked about for a moment',()=>{
  assert.equal(gate().may(1000,1000,never,1,1000+quiet-1),false)
})
test('all waiting programs are asked about in one frame, then not for a while',()=>{
  const g=gate();let asked=0
  const no=()=>{asked++;return false},t=quiet
  assert.equal(g.may(0,0,no,1,t),false)
  assert.equal(g.may(0,0,()=>true,1,t+5),true)
  assert.equal(asked,1)
  assert.equal(g.may(0,0,never,2,t+16),false)
  assert.equal(g.may(0,0,()=>true,3,t+apart),true)
})
test('a program that never says it is ready is drawn with in the end, counted from when it was first wanted',()=>{
  const no=()=>false
  assert.equal(gate().may(0,5000,no,1,late+4999),false)
  assert.equal(gate().may(0,5000,no,1,late+5000),true)
})
test('things whose shadow needs another program are of different kinds',()=>{
  const g=(size=3,morphs=0,tangent)=>({attributes:{color:{itemSize:size},tangent},morphAttributes:morphs?{position:Array(morphs)}:{}})
  const all=[[{},g()],[{isInstancedMesh:true},g()],[{isInstancedMesh:true,instanceColor:{}},g()],[{isSkinnedMesh:true},g()],[{isBatchedMesh:true},g()],[{},g(4)],[{},g(3,1)],[{},g(3,2)],[{},g(3,0,{})]]
  assert.equal(new Set(all.map(a=>shadeKind(...a))).size,all.length)
  assert.equal(shadeKind({},{attributes:{},morphAttributes:{}}),shadeKind({},g()))
})
test('it is on in play and wired to the renderer, the kept shadow maps and the loading screen',()=>{
  assert.equal(patience.on,true)
  assert.match(src('view.js'),/cascades\(scene,sun,renderer\)\s+patient\(renderer,scene,redraw\)/)
  assert.match(src('loading.js'),/town\.rush\(true\);hurry\(true\);patience\.on=false/)
  assert.match(src('loading.js'),/town\.rush\(false\);hurry\(false\);patience\.on=true/)
})
test('the vendored three.js asks for the uniforms before it has touched the graphics card\'s state',()=>{
  const three=src('vendor/three.module.min.js'),at=three.search(/this\.renderBufferDirect=function/)
  assert.ok(at>0)
  const ask=three.indexOf('.getUniforms()'),use=three.indexOf('.useProgram(',ask)
  assert.ok(ask>0&&use>ask)
})
test('frames the game itself worked on for over a second reach the pace report',()=>{
  const f=freezes()
  f.add(20,0);f.add(1500,7);f.add(3000,12);f.add(900,-3)
  assert.deepEqual(f.take(),{froze:2,lag:3000,made:12})
  assert.deepEqual(f.take(),{froze:0,lag:0,made:0})
  assert.match(src('pace-rules.js'),/froze:\[0,600\],lag:\[0,60000\],made:\[0,1000\]/)
  assert.equal(typeof clean,'function')
})
test('B1982: the program that had to be asked is followed by the other built ones, for a moment only',()=>{
  let time=1000;const asked=[],set=new Set(),clock=()=>time
  const add=(name,{made=0,ready=true,gone=false,cost=1}={})=>{const w={q:{program:gone?undefined:{},isReady:()=>ready},made,ask(){asked.push(name);time+=cost;set.delete(w)}};set.add(w)}
  add('a');add('young',{made:time});add('building',{ready:false});add('gone',{gone:true});add('b');add('c');add('d')
  assert.equal(row(set,3,clock),3);assert.deepEqual(asked,['a','b','c'])
  assert.equal(set.size,3,'the released one is forgotten, the young, the building and the late one wait on')
  row(set,3,clock);assert.deepEqual(asked,['a','b','c','d'])
  assert.match(src('patient.js'),/own\.ask\(\)\s+if\(patience\.on\)stats\.rowed\+=row\(waiting\)/)
})
test("B1982: a house's walls are drawn plainly while their program is built, and wait as before where they were in the picture",()=>{
  const flat=(kind,up,sun,height)=>lit(LOOKS[kind],up,sun,height)[0]
  assert.ok(LOOKS.wall.lies===0,'no snow lies on a wall')
  assert.ok(flat('wall',[1,1,1],[0,0,0],0)<flat('ground',[1,1,1],[0,0,0],0),'an upright face sees less of the sky')
  assert.equal(lit(LOOKS.road,[1,1,1],[0,0,0],0)[0],1/Math.PI,'the road is lit as it was')
  // Both kinds of walls have one, made behind the loading screen like the others.
  assert.match(src('facades.js'),/material\?\?=stands\(relieved\(.*,'wall'\)/)
  assert.match(src('oldtown.js'),/walled=\(\[map,panes\]\)=>stands\(relieved\(.*,'wall'\)/)
  assert.match(src('stand-in.js'),/\['wall',\{map,vertexColors:true,side:T\.DoubleSide\}\]/)
  // Only roads and the ground never wait: walls that were shown keep the picture whole until the new program is there.
  assert.match(src('stand-in.js'),/under=material=>\{const kind=kinds\.get\(material\);return kind==='road'\|\|kind==='ground'\}/)
  assert.match(src('patient.js'),/shown\.has\(object\)&&!under\(material\)/)
  assert.match(src('unseen.js'),/filter\(m=>!under\(m\)\)/)
  // The shot tool waits until nothing is left out or drawn plainly any more.
  assert.match(readFileSync(new URL('../dev/shots.mjs',import.meta.url),'utf8'),/test\.patient\?\.programs,test\.patient\?\.held,/)
})
