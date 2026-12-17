import test from 'node:test'
import assert from 'node:assert/strict'
import {network,sane,heading,outward,circuit,edgeBetween} from '../public/traffic.js'

const key=([x,z])=>x+','+z
const dot=(l,m)=>{const a=[l.to[0]-l.from[0],l.to[1]-l.from[1]],b=[m.to[0]-m.from[0],m.to[1]-m.from[1]];return (a[0]*b[0]+a[1]*b[1])/Math.hypot(...a)/Math.hypot(...b)}

test('no turning back sharper than 135° at a node, unless it is a dead end',()=>{
  const at=[0,0],back={a:[0,0],b:[2,-10],len:10},right={a:[0,0],b:[10,0],len:10}
  assert.deepEqual(sane([0,-10],key(at),[back,right]),[right])
  assert.deepEqual(sane([0,-10],key(at),[back]),[back])
})
test('no U-turn made of two turns: the heading up to 60 m back counts too',()=>{
  // Came west, turned south a few metres ago; turning east now would be a U-turn round a short link.
  let ref=heading([null,0,null],[40,0],[0,0]);ref=heading(ref,[0,0],[0,8])
  const east={a:[0,8],b:[30,8],len:30},south={a:[0,8],b:[0,40],len:32}
  assert.deepEqual(sane([0,0],key([0,8]),[east,south],[ref[0],ref[2]]),[south])
})
// A two-way road from the north parts at the origin into a one-way pair; a cross street joins their far
// ends. Round trips may go round that loop but never turn from one carriageway into the other at the fork.
const ways=[
  {line:[[0,100],[0,0]],width:15},
  {line:[[0,0],[6,-30],[12,-150]],width:8,oneway:true},
  {line:[[-12,-150],[-6,-30],[0,0]],width:7,oneway:true},
  {line:[[12,-150],[-12,-150]],width:7},
  {line:[[12,-150],[80,-150]],width:7},{line:[[-12,-150],[-80,-150]],width:7},
]
test('round trips through a split never turn back from one carriageway into the other',()=>{
  const nodes=network(ways),fit=e=>e.width>=5
  for(let seed=0;seed<24;seed++)for(const [a,b] of [[[-6,-30],[0,0]],[[0,100],[0,0]],[[6,-30],[12,-150]]]){
    const first=edgeBetween(nodes,a,b),legs=outward(nodes,first,a,seed,fit,400),trip=circuit(nodes,legs,fit)
    assert.ok(trip,'a way home from '+a+' seed '+seed)
    const real=trip.filter(l=>!l.link)
    for(let i=1;i<real.length;i++){
      const at=real[i].from,ends=(nodes.get(key(at))||[]).filter(fit).length
      if(ends>1)assert.ok(dot(real[i-1],real[i])>-.7,`turn back at ${at} (seed ${seed})`)
    }
  }
})
