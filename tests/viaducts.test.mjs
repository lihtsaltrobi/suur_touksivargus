// B958: the classes of grade-separated crossings tools/grade-audit.mjs found broken, each on a flat synthetic tile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {roadDefaults,deckHalf,lift} from '../server/road-defaults.mjs'
import {prepare,carrier,shape,surface} from '../public/grades.js'
import {terrain,road,deck,footing,start,datum,kerb} from '../public/streets.js'

const flat=()=>Array(289).fill(8)
const y=h=>h-datum
const at=(ways,o={})=>roadDefaults({ways:(i,j)=>i===2&&j===0?ways:[],grid:async()=>flat(),...o})
const tile=(ways,lines)=>{const t={x:600,z:0,grid:flat(),grades:prepare(lines,datum),ways};t.height=(x,z,h,a)=>footing(t,x,z,h,a);return t}
// A car driven along a polyline half a metre at a time like traffic (footing at its own height, started with its
// heading): the heights and the largest step between two.
function drive(t,path){
  const pts=[]
  for(let k=1;k<path.length;k++){
    const [a,b]=[path[k-1],path[k]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5)
    for(let m=k===1?0:1;m<=n;m++)pts.push([a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n,Math.atan2(b[0]-a[0],b[1]-a[1])])
  }
  let h,step=0
  const ys=pts.map(([x,z,a])=>{const v=t.height(x,z,h,a);if(h!==undefined)step=Math.max(step,Math.abs(v-h));return h=v})
  return {ys,step,pts}
}
const under=[[600,-300],[600,300]]

test('a car leaving a default deck along a road that bends off its line meets the ramp at the deck height',async()=>{
  // The bridge along z = 0 over x 585…615; east of it the road bends 35 degrees off the deck's line at once.
  const bend=[[615,0],[615+60*Math.cos(.6),60*Math.sin(.6)],[615+200*Math.cos(.6),200*Math.sin(.6)]]
  const ways=[{line:[[300,0],[585,0]],width:7},{line:[[585,0],[615,0]],width:7,bridge:true},{line:bend,width:7},{line:under,width:7}]
  const t=tile(ways,await at(ways)(2,0))
  const run=drive(t,[[560,0],[585,0],...bend.slice(0,2)])
  assert.ok(run.step<.3,'step '+run.step.toFixed(2))
  const top=Math.max(...run.ys)
  assert.ok(Math.abs(top-y(8+lift))<.01,'over the deck '+top)
})

test('a short ramp from a high abutment runs on until the ground it ends on, no steeper than the grade',async()=>{
  // The model stands 5.5 m higher east of x 600 for one column of samples: the east abutment is high, the road
  // on east of it falls back to 8 m.
  const grid=flat().map((h,k)=>k%17===9||k%17===10?h+5:h)
  const ways=[{line:[[300,0],[585,0]],width:7},{line:[[585,0],[615,0]],width:7,bridge:true},{line:[[615,0],[900,0]],width:7},{line:under,width:7}]
  const lines=await roadDefaults({ways:(i,j)=>i===2&&j===0?ways:[],grid:async()=>grid})(2,0)
  const east=lines.filter(g=>g.kind==='ground'&&g.line[0][0]>=614)
  assert.ok(east.length,'a ramp east')
  for(const g of east){
    const length=g.line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-g.line[k-1][0],p[1]-g.line[k-1][1]):0,0)
    assert.ok(length>=40,'ramp '+length.toFixed(0)+' m')
  }
})

test('pavement bridges beside a car bridge share its deck: wide enough for them, the street under stays down',async()=>{
  const side=z=>({line:[[585,z],[615,z]],width:2.9,bridge:true})
  const ways=[{line:[[300,0],[585,0]],width:7},{line:[[585,0],[615,0]],width:7,bridge:true},{line:[[615,0],[900,0]],width:7},{line:under,width:7},side(7),side(-7)]
  assert.ok(Math.abs(deckHalf(ways[1],ways)-(7+1.45+.5))<.06,'half '+deckHalf(ways[1],ways))
  assert.equal(deckHalf(ways[1],ways.slice(0,4)),4.5,'no pavement bridges: the carriageway and a metre')
  assert.equal(deckHalf({...ways[1],drawn:12},ways.slice(0,4)),7,'B1927: as wide as the page draws the street')
  // A footbridge crossing it, or one 20 m off, is no pavement of it.
  assert.equal(deckHalf(ways[1],[...ways.slice(0,4),{line:[[600,-20],[600,20]],width:2.9,bridge:true},{line:[[585,20],[615,20]],width:2.9,bridge:true}]),4.5)
  const lines=await at(ways)(2,0),t=tile(ways,lines),top=lines.find(g=>g.kind==='deck')
  assert.ok(Math.abs(top.width-2*(7+1.45+.5))<.2,'deck '+top.width)
  for(const s of ways.slice(4)){
    assert.equal(carrier(t.grades,s),t.grades.find(g=>g.kind==='deck'),'the pavement bridge rides the deck')
    assert.ok(Math.abs(deck(t,600,s.line[0][1],s)-y(8+lift))<1e-6,'the pavement on the deck')
  }
  // The street under it: driven through, it stays on the ground under the pavements too.
  const run=drive(t,[[600,-60],[600,60]])
  assert.ok(Math.max(...run.ys)<y(8)+.01&&run.step<.3,'under '+Math.max(...run.ys).toFixed(2))
})

test('a 4 m track under a street-wide bridge gets the deck when the bridge crosses no water',async()=>{
  const ways=[{line:[[300,0],[585,0]],width:7},{line:[[585,0],[615,0]],width:7,bridge:true},{line:[[615,0],[900,0]],width:7},{line:under,width:4,surface:'gravel'}]
  const dry=await at(ways,{water:async()=>[]})(2,0)
  assert.ok(dry.some(g=>g.kind==='deck'),'a deck over the track')
  const t=tile(ways,dry)
  assert.ok(deck(t,600,0,ways[1])-(road(t,600,0)??terrain(t,600,0))>=4.5)
  // Over a river (a pond ring round the bridge's middle), with unknown water, or with nobody asking: no default.
  const river=[[[595,-50,605,-50,605,50,595,50]]]
  assert.deepEqual(await at(ways,{water:async()=>river})(2,0),[])
  assert.deepEqual(await at(ways,{water:async()=>null})(2,0),[])
  assert.deepEqual(await at(ways)(2,0),[])
  // A 4 m service bridge over a 4 m way stays as it was (car parks, yards).
  const yard=[{line:[[585,0],[615,0]],width:4,bridge:true},{line:under,width:4}]
  assert.deepEqual(await at(yard,{water:async()=>[]})(2,0),[])
})

test('a car passing under a low footbridge keeps to its road; a walker on the footbridge stays on it',()=>{
  // A road along x = 600 cut 1 m into the ground under a footbridge whose ends stand on the ground beside it.
  const grid=flat().map((h,k)=>k%17===8?h-1:h)
  const foot={line:[[560,0],[640,0]],width:2,bridge:true},street={line:[[600,-300],[600,300]],width:7}
  const t={x:600,z:0,grid,grades:[],ways:[foot,street]}
  const low=terrain(t,600,0),span=deck(t,600,0,foot)
  assert.ok(span-low>kerb&&span-low<1.2,'the footbridge '+(span-low).toFixed(2)+' m over the road')
  let h
  for(let z=-40;z<=40;z+=.5){const v=footing(t,600,z,h);if(h!==undefined)assert.ok(Math.abs(v-h)<.3,'step at '+z);h=v}
  assert.ok(Math.abs(footing(t,600,0,low)-low)<1e-9,'under the footbridge')
  assert.ok(Math.abs(footing(t,600,0,span)-span)<1e-9,'on it')
  h=undefined
  for(let x=555;x<=645;x+=.5){const v=footing(t,x,0,h);if(h!==undefined)assert.ok(Math.abs(v-h)<.3,'walk step at '+x);h=v}
  assert.ok(Math.abs(h-y(8))<.01)
})

test('starting out under a viaduct a car stays on its road, on the deck one heading along it rides it',async()=>{
  const ways=[{line:[[300,0],[585,0]],width:7},{line:[[585,0],[615,0]],width:7,bridge:true},{line:[[615,0],[900,0]],width:7},{line:under,width:7}]
  const t=tile(ways,await at(ways)(2,0)),ground=road(t,600,0)??terrain(t,600,0),top=deck(t,600,0,ways[1])
  assert.ok(top-ground>=4.5)
  assert.ok(Math.abs(footing(t,600,0,undefined,0)-ground)<1e-9,'heading along the street under it (z)')
  assert.ok(Math.abs(footing(t,600,0,-Infinity,Math.PI)-ground)<1e-9,'back from a trip, heading the other way')
  assert.ok(Math.abs(footing(t,600,0,undefined,Math.PI/2)-top)<1e-9,'heading along the bridge (x)')
  assert.ok(Math.abs(start(t,600,1,-Math.PI/2)-top)<1e-9)
  // Without a heading a fixed spot keeps the old rule.
  assert.equal(footing(t,600,0),footing(t,600,0,null))
})

test('a smoothed profile beside a ramp leaves the ramp up across its verge, without a step',()=>{
  // A profile along z = 0 (half 5.5, verge to 10 m) at 8 m and a ramp's ground line along z = 12 at 10 m.
  // B1939: at a bridge's own ramp (default) all of the other carriageway stands on it.
  for(const own of [false,true]){
  const lines=prepare([{kind:'road',smooth:true,width:11,blend:0,line:[[300,0,8],[900,0,8]]},{kind:'ground',default:own,width:9,blend:0,line:[[300,12,10],[900,12,10]]}],0)
  let prev=null
  for(let z=0;z<=16;z+=.25){
    const g=shape(lines,600,z,8),s=surface(lines,'road',600,z,8,g),h=s??g
    assert.ok(h>=g,'under the ground at z '+z)
    if(prev!=null)assert.ok(Math.abs(h-prev)<(own?.5:.25),'step at z '+z+': '+prev.toFixed(2)+' → '+h.toFixed(2))
    prev=h
  }
  assert.ok(Math.abs((surface(lines,'road',600,0,8,shape(lines,600,0,8))??0)-8)<.01,'the carriageway keeps its profile')
  assert.ok(shape(lines,600,9.5,8)>9.5,'the ramp holds across the verge')
  if(own)assert.ok(shape(lines,600,8,8)>9.99,'and carries its street from edge to edge')
  }
})
