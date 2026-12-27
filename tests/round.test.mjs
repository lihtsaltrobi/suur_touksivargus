// B1982: the numbers and colours of every picture without text and lists give what they gave.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixed3,fixed4} from '../public/round.js'
import {mix,skyAt,cloudsAt} from '../public/sky-rules.js'
import {sunColor,golden} from '../public/light-rules.js'

test('rounded as toFixed rounds',()=>{
  let k=11;const r=()=>(k=k*16807%2147483647)/2147483647
  for(let i=0;i<20000;i++){const v=(r()-.5)*(i%2?2:900);assert.ok(Math.abs(fixed4(v)-+v.toFixed(4))<1e-9&&Math.abs(fixed3(v)-+v.toFixed(3))<1e-9,String(v))}
  assert.equal(fixed4(0),0);assert.equal(fixed4(.76),.76)
})
test('two colours mixed as before',()=>{
  const old=(a,b,t)=>{const c=[16,8,0].map(s=>Math.round(((a>>s)&255)+(((b>>s)&255)-((a>>s)&255))*Math.max(0,Math.min(1,t))));return (c[0]<<16)|(c[1]<<8)|c[2]}
  for(let i=0;i<5000;i++){const a=(i*7919*31)&0xffffff,b=(i*104729)&0xffffff,t=(i%130-10)/100;assert.equal(mix(a,b,t),old(a,b,t))}
})
test('the sky, the clouds and the sun ask for no text',()=>{
  const was=Number.prototype.toFixed;let n=0
  Number.prototype.toFixed=function(d){n++;return was.call(this,d)}
  try{for(let m=0;m<1440;m+=7){const day=m/1440;skyAt({day,cloud:.4});cloudsAt({day,cloud:.4});sunColor(m,day);golden(m)}}finally{Number.prototype.toFixed=was}
  assert.equal(n,0)
})
