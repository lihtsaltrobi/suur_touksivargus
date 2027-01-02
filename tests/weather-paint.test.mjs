// B2432: the stars, the clouds and the rain: their shaders in both of our own renderer's ways, and the sky's rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {T} from '../public/art.js'
import * as paint from '../public/weather-paint.js'
import {makeText} from '../public/own/text.js'
import {translator} from '../public/own/gl-text.js'
import {stars,sizeOf,lightOf,turnAt,showAt,washAt,seenAt,LATITUDE} from '../public/stars-rules.js'
import {moonPhase,phaseLight,moonShare,dayMs,moonDisc} from '../public/clock.js'
import {bodiesAt,bodiesShader,skyShader} from '../public/sky-rules.js'

test('each shader of the weather is a whole program, for WebGPU and for WebGL2',async()=>{
  const translate=await translator(await WebAssembly.compile(readFileSync(new URL('../public/tuum/tuum-gl.wasm',import.meta.url)))),x=makeText()
  const dome=new T.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 vWay;void main(){vWay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:skyShader+'\n'+bodiesShader+'\nvarying vec3 vWay;void main(){gl_FragColor=vec4(skyBodies(normalize(vWay),skyAt(vWay)),1.);\n#include <colorspace_fragment>\n}'})
  const all={dome,...Object.fromEntries(Object.entries(paint).filter(([,m])=>m.isShaderMaterial))}
  const none={hemi:[],sun:[],point:[],spot:[],probe:[]},scene=new T.Scene()
  for(const [name,m] of Object.entries(all)){
    const g=new T.PlaneGeometry(),asks=[...m.vertexShader.matchAll(/attribute (float|vec([234])) (\w+);/g)]
    for(const [,t,n,a] of asks)g.setAttribute(a,new T.BufferAttribute(new Float32Array(4*(+n||1)),+n||1))
    const o=new T.Mesh(g,m)
    for(const pass of [{kind:'colour',screen:true,tone:0,srgb:true,fog:null,lights:none},{kind:'colour',screen:false,tone:0,srgb:false,fog:null,lights:none}]){
      const p=x.programOf(m,o,scene,pass);assert.doesNotMatch(p.vertex+p.fragment,/@[a-z]\{|undefined|NaN|\[object/,name);assert.ok(p.attributes.length<=8,name)
      for(const [text,v] of [[p.vertex,true],[p.fragment,false]])assert.ok(translate(text,v,'main',true).pictures.length<=16,name)
    }
    if(m.uniforms&&name!=='dome')for(const [,u] of (m.vertexShader+m.fragmentShader).matchAll(/uniform \w+ (\w+);/g))assert.ok(u in m.uniforms,name+' lacks '+u)
  }
})
test('the stars stand where they do over Tallinn and turn about the Pole Star',()=>{
  const all=stars(),at=(s,m,season)=>turnAt(m,season).map(r=>r[0]*s.x+r[1]*s.y+r[2]*s.z) // x east, y up, z south
  assert.deepEqual(all,stars());assert.ok(all.length>600&&all.length<800)
  for(const s of all){assert.ok(Math.abs(Math.hypot(s.x,s.y,s.z)-1)<1e-9);assert.ok(sizeOf(s.mag)>0&&lightOf(s.mag)>0&&lightOf(s.mag)<=1)}
  const pole=all.find(s=>s.mag===2&&s.z>.999),seen=new Set()
  for(const season of ['winter','spring','summer','autumn'])for(let m=0;m<1440;m+=60){const [x,y,z]=at(pole,m,season);assert.ok(z<0&&Math.abs(Math.asin(y)-LATITUDE)<.02&&Math.abs(x)<.02)}
  const belt=all.find(s=>s.mag===1.7&&Math.abs(s.z)<.05),vega=all.find(s=>s.mag===0&&s.z>.6&&s.z<.64)
  assert.ok(at(belt,0,'winter')[1]>.3&&at(belt,0,'winter')[2]>.5,'Orion in the south of a winter night');assert.ok(at(belt,60,'summer')[1]<0)
  assert.ok(at(vega,60,'summer')[1]>.85,'Vega high in summer')
  // They go round the way the moon does: what stands in the south goes to the west.
  assert.ok(at(vega,120,'summer')[0]<at(vega,0,'summer')[0]);assert.ok(seen.size===0)
})
test('stars: none by day or under clouds, fewer among lamps, faint at the horizon',()=>{
  assert.equal(showAt({day:1}),0);assert.equal(showAt({day:0}),1);assert.equal(showAt({day:0,grey:1}),0);assert.equal(showAt({day:0,room:true}),0)
  const wild=washAt(0),town=washAt(24),count=w=>stars().filter(s=>seenAt(lightOf(s.mag),.7,w)>.05).length
  assert.ok(count(wild)>600&&count(town)<count(wild)/4&&count(town)>20,count(town)+' of '+count(wild))
  assert.ok(seenAt(1,.03,0)===0&&seenAt(1,.15,0)<seenAt(1,.5,0))
})
test('phase and moonlight go together: a full moon throws the most, a half one half of it, each waxing and waning alike',()=>{
  const phases=Array.from({length:8},(_,d)=>moonPhase(d*dayMs,0)),by=[...phases].sort((a,b)=>moonShare(a)-moonShare(b))
  for(let i=1;i<8;i++)assert.ok(phaseLight(by[i])>=phaseLight(by[i-1]))
  assert.ok(phaseLight(by[7])>1.3&&phaseLight(by[0])<phaseLight(by[7])*.62)
  const mean=phases.reduce((s,p)=>s+phaseLight(p),0)/8;assert.ok(mean>.95&&mean<1.15,'on the whole as light as before: '+mean)
  const night=c=>bodiesAt({sunUp:-.4,moonUp:moonDisc(60).y,day:0,cloud:c})
  assert.equal(night(0).halo,0);assert.ok(night(.3).halo>.8&&night(.3).moon>.3);assert.ok(night(1).moon<.01)
})
