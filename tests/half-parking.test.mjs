// B1618: cars half on the pavement along narrow two-way streets, and traffic and walkers keeping clear of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {HALF,reserve,halfStreet,halfSide,parkSeen,narrowed} from '../public/half-parking-rules.js'
import {places,bay} from '../public/kerb-parking-rules.js'
import {laneOffset,lanesOf,network,walk,walkerPath} from '../public/traffic.js'

const street=(o={})=>({name:'Linda',width:7,noise:50,limits:[[0,100,30]],line:[[0,0],[100,0]],...o})
const box=[-500,-500,500,500]

test('which streets park half on the pavement', () => {
  assert.ok(halfStreet(street()));assert.ok(halfStreet(street({width:8})))
  assert.equal(halfStreet(street({oneway:true})),false,'a one-way street parks at the kerb (B964)')
  assert.equal(halfStreet(street({width:11})),false,'wide enough for the kerb');assert.ok(bay(street({width:11}))>0)
  for(const o of [{name:undefined},{noise:70},{limits:[[0,100,60]]},{cycle:[1,0]},{bridge:true},{surface:'gravel'},{width:6}])assert.equal(halfStreet(street(o)),false,JSON.stringify(o))
})
test('one side for the whole street, whichever way its pieces run', () => {
  const w=street(),a=[0,0],b=[100,0],s=halfSide(w,a,b)
  assert.ok(s===1||s===-1);assert.equal(halfSide(w,b,a),-s,'the other way round: the other hand, the same kerb')
  assert.equal(halfSide(street({name:'Other one'}),a,b)*halfSide(street({name:'Kalevi'}),a,b)!==0,true)
})
test('the cars stand on that side, half past the kerb', () => {
  const w=street(),list=places(w,box),s=halfSide(w,w.line[0],w.line[1])
  assert.ok(list.length>=5,'cars: '+list.length)
  for(const q of list){
    assert.ok(q.half);assert.equal(q.side,s)
    assert.ok(Math.abs(Math.abs(q.z)-(w.width/2+HALF.onto))<1e-6,'half past the kerb line')
  }
  assert.equal(places(w,box,{pavement:()=>false}).length,0,'not where there is no pavement')
})
test('the traffic keeps clear of them: every lane along a parked side, at every width', () => {
  for(let width=HALF.from;width<HALF.to;width+=.25){
    const w=street({width}),e=network([w]).get('0,0')[0]
    for(const [from,to] of [[e.a,e.b],[e.b,e.a]]){
      const leg={from,to,width,oneway:false,lanes:0,park:parkSeen(e,from)},n=lanesOf(leg)
      const parked=halfSide(w,from,to)>0
      for(let k=0;k<n;k++){
        const off=laneOffset(leg,k)
        if(parked)assert.ok(off+HALF.half+HALF.clear<=width/2+HALF.onto-HALF.half+1e-9,`width ${width}: lane ${off.toFixed(2)} reaches the parked cars`)
        assert.ok(off-HALF.half>-.2,'stays on its own half')
      }
    }
  }
  assert.equal(narrowed(9,undefined,1.52),1.52);assert.ok(reserve>0)
})
test('the traffic legs carry the room, and walkers on that pavement keep further out', () => {
  const w=street(),nodes=network([w]),first=nodes.get('0,0')[0]
  const legs=walk(nodes,first,first.a,1,()=>true,500)
  assert.ok(legs[0].park,'a leg knows its parked side')
  const right=halfSide(w,first.a,first.b)>0,path=walkerPath(legs,0,()=>false)
  // The walker starts on its own (left) pavement; its distance from the middle line.
  const off=Math.abs(path[0][1])
  assert.ok(right?Math.abs(off-(w.width/2+.65))<1e-6:off>=w.width/2+HALF.onto+HALF.half+.3,'clear of the cars: '+off)
})
