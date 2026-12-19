import test from 'node:test'
import assert from 'node:assert/strict'
import {strength,roadFactor,band,fade,dirty,cached,TYPE_GRIME,STYLE_GRIME,ROAD,BAND,glsl,TINT} from '../public/grime-rules.js'
import {grimy} from '../public/grime.js'
import {facades} from '../public/facades.js'

test('B1243 old, Soviet and industrial walls get the most grime, a new glass office the least',()=>{
  const by=k=>strength(k,0)
  assert.ok(by({type:'panel9'})>by({type:'functionalist'})&&by({type:'functionalist'})>by({type:'newbuild'}))
  assert.ok(by({style:12})>by({style:5})&&by({style:5})>by({style:0})&&by({style:0})>by({style:4}))
  assert.ok(by({type:'farmbuilding'})>=by({type:'khrushchovka'}))
  assert.ok(by({style:4})<.3&&by({type:'newbuild'})<.3,'glass stays nearly clean')
  // An unknown look gets a middling value; every value stays 0..1.
  assert.equal(by({}),.6)
  for(const v of [...Object.values(TYPE_GRIME),...Object.values(STYLE_GRIME)])assert.ok(v>0&&v<=1)
})
test('B1243 a wall by the road is dirtier than one far from it',()=>{
  assert.equal(roadFactor(0),1)
  assert.equal(roadFactor(ROAD.near),1)
  assert.equal(roadFactor(ROAD.far),ROAD.least)
  assert.equal(roadFactor(Infinity),ROAD.least)
  for(let d=0;d<40;d+=.5)assert.ok(roadFactor(d+.5)<=roadFactor(d)+1e-12)
  assert.ok(strength({type:'panel9'},1)>strength({type:'panel9'},20)&&strength({type:'panel9'},20)>strength({type:'panel9'},50))
})
test('B1243 the band runs 0.4-1.2 m up and fades upward to nothing',()=>{
  assert.equal(band(0),BAND.low)
  assert.ok(Math.abs(band(1)-1.2)<1e-9)
  assert.equal(band(5),band(1))
  for(const k of [.2,.5,.9])for(const n of [0,.5,1]){
    // Darkest at the foot, never brighter higher up, nothing above the highest edge.
    let last=Infinity
    for(let r=-.5;r<2;r+=.02){const a=fade(r,k,n);assert.ok(a<=last+1e-12&&a>=0);last=a}
    assert.ok(fade(-.2,k,n)>0&&fade(band(k)*1.31,k,n)===0)
  }
  // The edge wanders with the noise: a higher top where n is larger.
  assert.ok(fade(.5,.8,1)>fade(.5,.8,0))
  assert.equal(fade(0,0),0)
  // Subtle: even the dirtiest wall at the ground keeps more than half of its colour.
  const [r,g,b]=dirty([1,1,1],0,1)
  assert.ok(r>.5&&g>.5&&b>.5&&r>b,'a brownish grey')
  assert.deepEqual(dirty([.5,.5,.5],3,1),[.5,.5,.5])
  assert.ok(TINT[0]>TINT[2])
})
test('B1243 the street distance is asked once per cell',()=>{
  let asked=0
  const near=cached((x,z)=>{asked++;return Math.hypot(x,z)},6)
  near(1,1);near(2,-2);near(.5,2.9)
  assert.equal(asked,1)
  near(30,0);assert.equal(asked,2)
  assert.equal(near(30.4,1),30)
})
test('B1243 the shader patch chains the material\'s own and keeps its program key apart',()=>{
  let ran=0
  const m={onBeforeCompile(){ran++},customProgramCacheKey:()=>'own'}
  grimy(m)
  const s={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>'}
  m.onBeforeCompile(s)
  assert.equal(ran,1)
  assert.match(m.customProgramCacheKey(),/^b1243own$/)
  assert.match(s.vertexShader,/attribute vec2 grime/)
  assert.match(s.fragmentShader,/grimeFade/)
  assert.ok(s.uniforms.uGrimeSnow)
  assert.match(glsl,/float grimeFade/)
})
test('B1243 walls carry their ground and strength, roofs none',()=>{
  const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const f=facades(),line=[[0,0],[20,0],[20,12],[0,12],[0,0]]
  f.streets((x,z)=>z<1?0:40)
  f.add(line,5,15,undefined)
  let geo
  f.finish({add:m=>{geo=m.geometry}})
  const g=geo.attributes.grime,pos=geo.attributes.position,normal=geo.attributes.normal
  assert.equal(g.count,pos.count)
  let street=0,back=0,roof=0
  for(let i=0;i<g.count;i++){
    if(Math.abs(normal.getY(i))>.9){roof=Math.max(roof,g.getY(i));continue}
    if(g.getY(i))assert.equal(g.getX(i),5) // a shop's canopy has none
    if(pos.getZ(i)===0)street=Math.max(street,g.getY(i));else if(pos.getZ(i)===12)back=Math.max(back,g.getY(i))
  }
  assert.equal(roof,0)
  assert.ok(street>back&&back>0,'the street wall is dirtier')
})
