// B1746: where a street's edges run: widenings and the islands between carriageways (street-edge-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {FLARE,ISLAND,flareAt,widthAt,flared,flareEnds,flares,filledAt} from '../public/street-edge-rules.js'
import {streetEdges,edges} from '../public/road-joins.js'
import {field} from '../public/kerb-rules.js'

const street=(line,width,more={})=>({line,width,...more})
test('the narrower street widens to the next one, smoothly, within 10-20 m',()=>{
  const a=street([[0,100],[0,0]],7),b=street([[0,0],[0,-100]],12)
  flares([a,b])
  assert.equal(b.flare,undefined);assert.equal(a.flare.length,1)
  assert.equal(widthAt(a,100),12);assert.equal(widthAt(a,50),7)
  const [start,end]=flareEnds(a);assert.equal(start,0);assert.ok(end>=FLARE.min&&end<=FLARE.max)
  for(let s=60;s<100;s++){const d=widthAt(a,s+1)-widthAt(a,s);assert.ok(d>=0&&d<1,s+': '+d)}
  assert.ok(flared(a,95,99)&&!flared(a,10,50))
})
test('a short street widens over half its length at most; a small difference, a bridge and a gravel road stay',()=>{
  const short=street([[0,8],[0,0]],7);flares([short,street([[0,0],[0,-50]],12)]);assert.equal(flareEnds(short)[1],4)
  for(const [w,more] of [[7.5,{}],[12,{bridge:true}],[12,{surface:'gravel'}]]){const a=street([[0,50],[0,0]],7,more);flares([a,street([[0,0],[0,-50]],w)]);assert.equal(a.flare,undefined)}
})
test('no widening on the side where another street leaves',()=>{
  const a=street([[0,50],[0,0]],7),b=street([[0,0],[0,-50]],12),c=street([[0,0],[50,0]],7)
  flares([a,b,c])
  // a runs towards -z: +x is its right (side -1).
  assert.equal(flareAt(a,50,-1),0);assert.equal(flareAt(a,50,1),2.5)
})
// Two carriageways of 7 m, their edges `gap` m apart, parting to `wide` m.
const pair=(gap,wide=gap)=>[street([[0,60],[0,-60]],7,{oneway:true}),street([[7+wide,-60],[7+gap,60]],7,{oneway:true})]
test('ground too narrow for an island is filled, a real median is whole',()=>{
  const narrow=pair(1.4),m=streetEdges(narrow,[],[0,0])
  assert.ok(m.islands.rings.every(r=>r.inner.every(([x,z])=>Math.abs(z)>55)),'no kerb in the gap');assert.ok(m.islands.fill.length)
  assert.ok(filledAt(narrow[0],60,-1));assert.equal(edges(narrow[0],60)&5,0)
  const wide=pair(4),n=streetEdges(wide,[],[0,0])
  assert.ok(n.islands.rings.length);assert.ok(!filledAt(wide[0],60,-1));assert.equal(edges(wide[0],60)&4,0)
})
test('an island that runs to a point ends round, its kerb flush there, and nothing stands on the filled ground',()=>{
  const ways=pair(0,8),{islands}=streetEdges(ways,[],[0,0])
  assert.equal(islands.tips.length,1)
  const [x,z]=islands.tips[0],raise=field({ways,edges,width:()=>2,tips:islands.tips})
  assert.ok(Math.abs(z)<60)
  assert.ok(raise(x,z)<.02,'at the tip '+raise(x,z));assert.equal(raise(3.7,50),0)
  // Every kerb piece is .5 m wide (and a little under the asphalt) and joins the next one.
  for(const {inner,outer} of islands.rings){
    assert.equal(inner.length,outer.length)
    for(let i=0;i<inner.length;i++){const d=Math.hypot(inner[i][0]-outer[i][0],inner[i][1]-outer[i][1]);assert.ok(d>.4&&d<1.2,'width '+d)}
  }
  assert.ok(ISLAND.wide>2*ISLAND.round)
})
test('the same tile gives the same islands each time (the grids are used again)',()=>{
  const once=()=>streetEdges(pair(0,8),[],[0,0]).islands,a=once();streetEdges(pair(1.4),[],[0,0]);assert.deepEqual(once(),a)
})
test('along a median the kerb stays flat at a bend, and an ordinary bend keeps its lift',()=>{
  const line=[[0,60],[0,0],[-20,-50]],out=[4.2*Math.cos(.19),-4.2*Math.sin(.19)]
  const alone=[street(line,7)];streetEdges(alone,[],[0,0])
  assert.ok(field({ways:alone,edges,width:()=>2})(...out)>.1)
  const ways=[street(line,7),street(line.map(([x,z])=>[x+14,z]),7)];streetEdges(ways,[],[0,0])
  assert.equal(field({ways,edges,width:()=>2})(...out),0)
})
