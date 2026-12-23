// B1925: no strips of grass between pavements and footpaths that nearly meet.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gaps,GAP} from '../public/pavement-gap-rules.js'

const run=(...a)=>{const g=gaps(...a);let r;do r=g.next();while(!r.done);return r.value}
const box=(x,z,w,d,more={})=>({poly:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],...more})
const inside=(poly,x,z)=>{let a=0;for(let k=0;k<poly.length;k++){const [p,q]=poly[k],[u,v]=poly[(k+1)%poly.length],c=(u-p)*(z-q)-(v-q)*(x-p);if(Math.abs(c)<1e-9)continue;if(a&&Math.sign(c)!==a)return false;a=Math.sign(c)}return true}
// The share of a square, sampled every 5 cm, that neither a piece nor the filling covers.
const bare=(pieces,found,x0,x1,z0,z1)=>{let n=0,open=0;for(let x=x0+.025;x<x1;x+=.05)for(let z=z0+.025;z<z1;z+=.05){n++;if(![...pieces,...found].some(p=>inside(p.poly,x,z)))open++}return open/n}

test('a strip between two pavements narrower than the limit is paved, a wider one stays grass',()=>{
  const narrow=[box(0,0,8,2),box(0,2+GAP.wide-.1,8,2)],wide=[box(0,0,8,2),box(0,2+GAP.wide+.1,8,2)]
  assert.equal(bare(narrow,run(narrow),0,8,1,4),0)
  assert.equal(run(wide).length,0)
})
test('a slit of one centimetre is found as well, and pieces that overlap get nothing',()=>{
  const slit=[box(0,0,4,2),box(0,2.01,4,2)]
  assert.ok(run(slit).length)
  assert.equal(run([box(0,0,4,2),box(0,1.9,4,2)]).length,0)
})
test('the slices of a pavement round a bend leave no wedges between them',()=>{
  // Slices of the paving to a house, each in its own frame along the outside of a bend; a wall's paving runs past them.
  const slices=[]
  for(let k=0;k<8;k++){const a=k*.12,c=Math.cos(a),s=Math.sin(a),at=(r,o)=>[r*s+o*c,-r*c+o*s];slices.push({poly:[at(10,-.6),at(10,.6),at(13,.6),at(13,-.6)]})}
  const before=(()=>{let n=0;for(let a=.02;a<.82;a+=.004)for(let r=10.2;r<12.95;r+=.05)if(!slices.some(p=>inside(p.poly,r*Math.sin(a),-r*Math.cos(a))))n++;return n})()
  const found=run(slices)
  let after=0;for(let a=.02;a<.82;a+=.004)for(let r=10.2;r<12.95;r+=.05)if(![...slices,...found].some(p=>inside(p.poly,r*Math.sin(a),-r*Math.cos(a))))after++
  assert.ok(before>200,'the wedges are there without it: '+before)
  assert.ok(after<before*.03,`${after} of ${before} left`)
})
test('nothing joins a deck to the path under it, nor paves a neighbour tile',()=>{
  const deck=box(0,2.3,8,2,{high:true,y:()=>6}),path=box(0,0,8,2,{y:()=>0})
  assert.equal(run([deck,path]).length,0)
  assert.ok(run([{...deck,y:()=>.05},path]).length)
  const two=[box(0,0,8,2),box(0,2.3,8,2)]
  assert.ok(run(two,{own:x=>x<4}).every(f=>Math.min(...f.poly.map(p=>p[0]))<4))
})
