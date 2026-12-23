import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {prepare,carrier,nearest} from '../public/grades.js'
import {datum,deck,footing,terrain} from '../public/streets.js'
import {ribbonOf,stations,railed,onDeck} from '../public/deck-ribbon.js'
import {deckPieces} from '../public/piers.js'
import {roadDecks} from '../public/road-deck.js'
import {waterBridges} from '../public/water-bridges.js'
import {safePost} from '../public/addresses.js'
import {finish} from '../public/build-steps.js'
import {data} from '../server/geo.mjs'

const flat=(ways,grades,h=8)=>({x:600,z:0,grid:Array(289).fill(h),ways,g:new T.Group(),solids:[],rails:[],grades:prepare(grades,datum)})
// The heights of the drawn triangles over x,z.
function over(t){
  const p=t.g.children[0].geometry.attributes.position,idx=t.g.children[0].geometry.index
  return (x,z)=>{
    const out=[]
    for(let n=0;n<idx.count;n+=3){
      const [a,b,c]=[0,1,2].map(e=>{const i=idx.getX(n+e);return [p.getX(i),p.getY(i),p.getZ(i)]}),d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
      if(Math.abs(d)<1e-7)continue
      const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d
      if(u>-1e-4&&w>-1e-4&&u+w<1.0001)out.push(u*a[1]+w*b[1]+(1-u-w)*c[1])
    }
    return out
  }
}
// B1771: a viaduct on a bend of 90 m radius, its line measured every 5.7 m as in grades.json, 7 m over the ground.
const arc=Array.from({length:22},(_,i)=>{const a=i*5.7/90;return [540+90*Math.sin(a),-40+90*(1-Math.cos(a)),15]})
test('a curved viaduct is one body: beam and both railings without a gap, pieces that meet share their corners',()=>{
  const way={line:arc.map(p=>p.slice(0,2)),width:8,bridge:true},t=flat([way],[{kind:'deck',width:10,blend:[0,0],line:arc}]),g=t.grades[0]
  finish(roadDecks(t))
  assert.equal(t.g.children.length,1,'one mesh')
  const hits=over(t),y=15-datum
  for(let i=1;i<arc.length;i++)for(let f=.02;f<1;f+=.07){
    const [a,b]=[arc[i-1],arc[i]],x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l]
    for(const o of [0,3.8,-3.8])assert.ok(hits(x+n[0]*o,z+n[1]*o).some(h=>h<y&&h>y-1.5),'beam at '+i+' '+f.toFixed(2)+' '+o)
    for(const s of [1,-1])assert.ok([...Array(50).keys()].some(k=>hits(x+n[0]*s*(4+k*.07),z+n[1]*s*(4+k*.07)).some(h=>h>y+.8)),'railing at '+i+' side '+s)
  }
  const at=stations(t,ribbonOf(t,g),4),pieces=deckPieces(t,g,(x,z)=>terrain(t,x,z))
  assert.equal(pieces.length,at.length-1,'the pieces fill the line')
  for(const p of pieces)assert.ok(Math.hypot((at[p.i].x+at[p.i+1].x)/2-p.x,(at[p.i].z+at[p.i+1].z)/2-p.z)<1e-6)
  // The corners at each station are in the mesh for the piece before it and the one after.
  const q=t.g.children[0].geometry.attributes.position,key=(x,y,z)=>[x,y,z].map(v=>v.toFixed(2)).join(),seen=new Map()
  for(let i=0;i<q.count;i++){const k=key(q.getX(i),q.getY(i),q.getZ(i));seen.set(k,(seen.get(k)||0)+1)}
  for(const p of at.slice(1,-1))for(const e of p.sides)assert.ok(seen.get(key(e.x,p.y-.1,e.z))>=4,'shared corner')
})
// B1777: a deck that parts into two branches, 9 degrees to each side, their measured heights 30 cm apart past the fork.
const branch=(k,dh)=>({kind:'deck',width:10,blend:[0,0],line:[[600,0,15],...Array.from({length:15},(_,i)=>[600+(i+1)*5.7,k*(i+1)*5.7*.16,15+dh])]})
const forked=()=>{
  const stem={kind:'deck',width:10,blend:[0,0],line:[[500,0,15],[600,0,15]]},grades=[stem,branch(1,.3),branch(-1,0)]
  return flat(grades.map(g=>({line:g.line.map(p=>p.slice(0,2)),width:7,bridge:true})),grades)
}
test('at a fork no railing stands on a branch, the decks are one surface and the wedge between them is closed',()=>{
  const t=forked();finish(roadDecks(t));const hits=over(t),[stem,a,b]=t.ways
  for(const w of t.ways)for(let i=1;i<w.line.length;i++)for(let f=.05;f<1;f+=.1)for(const o of [-3.2,-1.5,0,1.5,3.2]){
    const [p,q]=[w.line[i-1],w.line[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1]),x=p[0]+(q[0]-p[0])*f+(q[1]-p[1])/l*o,z=p[1]+(q[1]-p[1])*f-(q[0]-p[0])/l*o,y=deck(t,x,z,w)
    assert.ok(!hits(x,z).some(h=>h>y+.3),'nothing on the carriageway at '+x.toFixed(1)+','+z.toFixed(1))
    // Both branches give one height where both lie, so no step or hole from one to the other.
    for(const v of [a,b])if(nearest(v.line.map(p=>[...p,0,0]),x,z).d<3.5)assert.ok(Math.abs(deck(t,x,z,v)-y)<.02,'one height')
  }
  // The outer edges keep their railing; the wedge between the branches has a floor until it is 3 m wide.
  for(const g of t.grades.slice(1)){
    const at=stations(t,ribbonOf(t,g),4),out=g.line.at(-1)[1]>0?1:0
    for(let i=3;i<at.length;i++)assert.ok(railed(at[i-1],at[i],out),'outer railing at '+at[i].x)
    assert.ok(at.some(p=>p.sides[1-out].open===1),'a filled wedge')
    assert.ok(railed(at.at(-2),at.at(-1),1-out),'the inner railing begins past it')
  }
  let floor=0
  for(let x=604;x<636;x+=1){assert.ok(hits(x,0).some(h=>Math.abs(h-(15-datum))<.6),'a floor at '+x);floor++}
  assert.ok(floor>30)
})
test('one drives from branch to branch over the wedge and onto the pavement without falling through or a step',()=>{
  const t=forked();finish(roadDecks(t))
  let y=15-datum,last=y,step=0
  for(let x=560;x<=640;x+=.25){const s=Math.max(0,Math.min(1,(x-600)/25)),z=x<612?0:Math.sin((x-612)/6)*Math.min(3,(x-612)*.16);y=footing(t,x,z,y);step=Math.max(step,Math.abs(y-last));last=y}
  assert.ok(step<.12&&y>15-datum-.05,'step '+step.toFixed(2)+' at '+y.toFixed(2))
  assert.ok(onDeck(t,t.grades[0],550,4.4)&&!onDeck(t,t.grades[0],550,9))
})
// The place Rob showed: Järvevana tee and its links part over Peterburi tee (grades.json peterburi-tee-tunnel).
test('Järvevana tee at its fork: no railing on any carriageway, no metre without a beam',async()=>{
  const tile=await data('tile',6,7),t={...tile,x:1800,z:2100,grid:Array(289).fill(27),g:new T.Group(),solids:[],grades:prepare(tile.grades,datum)}
  finish(roadDecks(t))
  const hits=over(t),near=t.ways.filter(w=>w.width>=6&&carrier(t.grades,w)&&w.line.some(p=>Math.hypot(p[0]-1868,p[1]-2085)<40))
  assert.ok(near.length>=3)
  let on=0,all=0,open=0
  for(const w of near)for(let i=1;i<w.line.length;i++)for(let f=.1;f<1;f+=.2){
    const [p,q]=[w.line[i-1],w.line[i]],x=p[0]+(q[0]-p[0])*f,z=p[1]+(q[1]-p[1])*f,l=Math.hypot(q[0]-p[0],q[1]-p[1])||1
    if(Math.hypot(x-1868,z-2085)>45||Math.abs(x-1800)>148||Math.abs(z-2100)>148)continue
    const y=deck(t,x,z,w);all++
    if(!hits(x,z).some(h=>h<y&&h>y-1.6))open++
    for(const o of [-2.8,0,2.8])if(hits(x+(q[1]-p[1])/l*o,z-(q[0]-p[0])/l*o).some(h=>h>y+.5&&h<y+1.5))on++
  }
  assert.ok(all>20);assert.equal(open,0,open+' of '+all+' without a beam');assert.equal(on,0,'railing on the carriageway')
})
test('an OSM bridge over water has one deck with its handrails, both ends closed',()=>{
  const line=[[570,0],[590,4],[612,3],[630,-4]],t=flat([{line,width:4,bridge:true}],[]);t.ponds=[[[585,-60,615,-60,615,60,585,60]]]
  waterBridges(t)
  const hits=over(t),at=stations(t,ribbonOf(t,t.ways[0]),4)
  assert.equal(t.g.children.length,1)
  for(let i=1;i<line.length;i++)for(let f=.03;f<1;f+=.06){const x=line[i-1][0]+(line[i][0]-line[i-1][0])*f,z=line[i-1][1]+(line[i][1]-line[i-1][1])*f;assert.ok(hits(x,z).length,'deck at '+x.toFixed(1))}
  assert.ok(at.length>8)
})
test('by a viaduct a street sign stands behind the pavement, not on the asphalt at the edge',()=>{
  const t={x:0,z:0,solids:[],rails:[],ways:[{line:[[-100,50],[100,50]],width:8}]},off=(line,x,z)=>Math.abs(z-line[0][1]),no=()=>false
  assert.ok(safePost(t,40,55.5,no,off),'elsewhere as before')
  assert.ok(!safePost(t,40,55.5,no,off,()=>2.2));assert.ok(safePost(t,40,57.5,no,off,()=>2.2))
})
test('B1923 the thin bars of a railing are drawn but cast no shadow; the beam and the parapet do',()=>{
  const t=flat([{line:arc.map(p=>p.slice(0,2)),width:8,bridge:true}],[{kind:'deck',width:10,blend:[0,0],line:arc}])
  finish(roadDecks(t))
  const m=t.g.children[0],{geometry:g}=m,p=g.attributes.position,all=g.index.count
  const top=(from,to)=>{let y=-1e9;for(let i=from;i<to;i++)y=Math.max(y,p.getY(g.index.getX(i)));return y}
  assert.ok(m.castShadow);m.onBeforeShadow()
  const {count}=g.drawRange,y=15-datum
  assert.ok(count>0&&count<all,'only a part casts')
  assert.ok(Math.abs(top(0,count)-(y+.9))<.02,'up to the top of the concrete, '+(top(0,count)-y))
  assert.ok(Math.abs(top(count,all)-(y+1.2))<.02,'the steel bar comes after it')
  m.onAfterShadow();assert.equal(g.drawRange.count,Infinity,'all of it is drawn')
})
