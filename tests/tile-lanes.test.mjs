// B1982: the stop lines, the lane grid and the zones of a tile are made in steps while it is built. In steps they are what
// their plain functions give in one go, and a step ends soon after its millisecond is over.
import test from 'node:test'
import assert from 'node:assert/strict'
import {begin} from '../public/build-steps.js'
import {network} from '../public/traffic.js'
import {stopLines,stopping} from '../public/jams-rules.js'
import {laneGrid,gridding,zonesOf,zoning} from '../public/overtake-rules.js'

// A town of 24 by 24 streets 60 m apart, every sixth a main road.
const ways=[]
for(let i=0;i<24;i++)for(const turned of [0,1]){
  const main=i%6===0,line=Array.from({length:24},(_,k)=>turned?[k*60,i*60]:[i*60,k*60])
  ways.push({line,width:main?14:7,lanes:main?4:2,name:(turned?'P':'I')+i,noise:main?70:50,cls:main?'primary':'residential'})
}
const nodes=network(ways)
const inSteps=job=>{let n=0;for(;;){begin();const r=job.next();if(r.done)return {n,value:r.value};n++}}
for(const [name,whole,steps] of [
  ['stop lines',()=>stopLines(nodes,(x,z)=>x>50),()=>stopping(nodes,(x,z)=>x>50)],
  ['lane grid',()=>laneGrid(nodes),()=>gridding(nodes)],
  ['zones',()=>zonesOf(nodes,[],x=>x<900),()=>zoning(nodes,[],x=>x<900)]
])test(name+' in steps are the same as in one go',()=>{
  const all=whole(),{value}=inSteps(steps());assert.deepEqual(value,all);assert.ok((all.map?.size??all.length)>10,'something is there')
  // A clock on which each question finds the millisecond over: the work stops at every place it may.
  const real=performance.now;let t=0;performance.now=()=>t+=2
  try{const {n,value}=inSteps(steps());assert.ok(n>=15,name+' only '+n+' steps');assert.deepEqual(value,all)}finally{performance.now=real}
})
