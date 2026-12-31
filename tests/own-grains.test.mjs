import test from 'node:test'
import assert from 'node:assert/strict'
import {numbers,fromTable,size,most} from '../public/own/grains.js'

const noise='fn g_varNoise(g_p:vec2<f32>)->f32{var g_i:vec2<f32>=floor(g_p);\n{let s=1.;}\nreturn mix(1.,2.,3.);\n}\n'
test('B2358: a pixel program reads its noise from one picture',()=>{
  const out=fromTable(noise+'fn after(){}\nfn main(){let a=g_varNoise(b);}')
  assert.match(out,/fn g_varNoise\(g_p:vec2<f32>\)->f32\{let i=floor\(g_p\).*@t\{grains\},@s\{grains\}.*\n\}\nfn after/)
  assert.doesNotMatch(out,/mix\(1/)
})
test('B2358: nothing changes when the noise is not called or there is no picture to spare',()=>{
  assert.equal(fromTable(noise+'fn main(){}'),noise+'fn main(){}')
  const full=noise+'fn main(){let a=g_varNoise(b);'+Array.from({length:most},(_,i)=>`@t{p${i}}`).join()+'}'
  assert.equal(fromTable(full),full)
})
test('B2358: the numbers are even and the same every time',()=>{
  const a=numbers(256),b=numbers(256);assert.deepEqual(a,b)
  assert.ok(Math.abs(a.reduce((x,y)=>x+y,0)/a.length-127.5)<1)
  // neighbours along and across have nothing in common
  for(const step of [1,256]){let s=0;for(let i=step;i<a.length;i++)s+=(a[i]-127.5)*(a[i-step]-127.5);assert.ok(Math.abs(s/a.length/5461)<.02,'step '+step)}
  assert.equal(size&(size-1),0)
})
