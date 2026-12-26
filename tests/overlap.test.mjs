import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {terrain} from '../public/streets.js'
import {pavement} from '../public/road-mesh.js'
import {code,decode} from '../public/asphalt-rules.js'
import {rankOf} from '../public/road-layers.js'
import {FORK,priority,owner,overlapRuns,forkPairs,inside,sides,clip} from '../public/overlap-rules.js'

// B981: a sharp V fork as OpenStreetMap draws a slip road leaving a main road: both centre lines leave one node 10
// degrees apart, so their strips overlap for some 40 m (7.5 m over the sine of 10 degrees), far past the B957 patch.
const deg=10*Math.PI/180
const main={line:[[-60,0],[0,0],[120,0]],width:8,lanes:2,oneway:true,name:'Laagna tee',noise:70}
const slip={line:[[0,0],[120*Math.cos(deg),120*Math.sin(deg)]],width:7,lanes:1,oneway:true,link:true,noise:70}
const close=(a,b,e=.01)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)

test('B981: the main road owns an overlap with its slip road, the wider road one with a narrower',()=>{
  assert.equal(owner(slip,main),main)
  assert.equal(owner(main,slip),main)
  const wide={line:[[0,0],[1,0]],width:10},narrow={line:[[0,0],[1,0]],width:7}
  assert.equal(owner(narrow,wide),wide)
  assert.ok(priority(main)>priority(slip))
})
test('B981: fork detection: a sharp fork overlaps for its whole length, a crossing or a road carrying on does not',()=>{
  const [[from,to]]=overlapRuns(slip,main)
  close(from,0,.01)
  // Their strips part where the centre lines are 7.5 m (+ a touch) apart.
  close(to,(7.5+FORK.touch)/Math.sin(deg),FORK.step+.01)
  const pairs=forkPairs([main,slip])
  assert.ok(pairs.get(main).has(slip)&&pairs.get(slip).has(main))
  // Across at a right angle, or at 50 degrees, wider than the fork angle.
  const across={line:[[-30,-50],[-30,50]],width:8}
  const wide={line:[[0,0],[120*Math.cos(50*Math.PI/180),120*Math.sin(50*Math.PI/180)]],width:7}
  assert.deepEqual(overlapRuns(across,main),[])
  assert.deepEqual(overlapRuns(wide,main),[])
  // Straight on from the end of another way: their strips touch end to end only.
  const on={line:[[120,0],[220,0]],width:8}
  assert.deepEqual(overlapRuns(on,main),[])
  assert.equal(forkPairs([main,across,wide,on]).size,0)
  // A short overlap (a wide angle near the limit) stays the junction patch's.
  assert.deepEqual(overlapRuns(slip,main,{...FORK,length:60}),[])
})
test('B981: the edges of a piece that run inside or against a partner are told apart from its outer edges',()=>{
  const point=(d,s)=>[d,-s] // along main, side -1 is +z, the slip road's side
  const runs=sides(point,0,80,8,[slip])
  // The right edge (bit 1) meets the slip road's asphalt once the slip road reaches a little past it, until the slip
  // road has moved away; the left edge never. At the node itself both lie on one line (the junction patch's).
  assert.deepEqual(runs.map(r=>r.meets),[0,1,0])
  const [,{from,to}]=runs
  close(from,(FORK.touch+.5)/Math.tan(deg),2.5)
  close(to,(main.width/2+FORK.touch+slip.width/2)/Math.tan(deg),2.5) // till the slip road no longer reaches the sample
  assert.ok(runs.every(r=>!(r.meets&2)))
})
test('B981: the street code carries which edges meet a fork partner beside its kerbs and wear, through a float32',()=>{
  for(const kerbs of [0,1,2,3])for(const meets of [0,1,2,3])for(const w of [.02,.37,.96]){
    const [v]=new Float32Array([code(w,kerbs,meets)]),d=decode(v)
    assert.equal(d.kerbs,kerbs);assert.equal(d.meets,meets);close(d.wear,w,1e-5)
  }
})
test('B981: line clipping cuts a line where it enters another strip, round ends included',()=>{
  const cap={a:[0,0],b:[10,0],r:2}
  assert.deepEqual(clip([-5,0],[15,0],[cap]).map(s=>s.map(v=>+v.toFixed(3))),[[0,.15],[.85,1]])
  assert.deepEqual(clip([-5,3],[15,3],[cap]),[[0,1]])
  assert.deepEqual(clip([2,1],[8,1],[cap]),[])
  // Across the round end: the disc of radius 2 round [10,0] covers x 10..12 on y=0 and less off it.
  const [[,t]]=clip([12,-5],[12,5],[{a:[0,0],b:[10,0],r:2.5}])
  close(t,(5-1.5)/10,.001)
  // Short leftovers go.
  assert.deepEqual(clip([-5,0],[15,0],[cap],.2),[])
})

// The fork laid as road-art.js lays ways: pieces of up to 10 m along each piece of the line.
function build(season){
  const t={x:0,z:0,g:new T.Group(),grid:Array(289).fill(0),ways:[main,slip]};t.height=(u,v)=>terrain(t,u,v)
  const road=pavement(t)
  for(const way of [slip,main]){
    for(let k=1;k<way.line.length;k++){
      const [x,z]=way.line[k-1],[u,v]=way.line[k],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
      const point=(d,side=0)=>[x+dx*d+dz*side,z+dz*d-dx*side],count=Math.ceil(len/10)
      for(let j=0;j<count;j++)road.add(point,len/count*(j+.5),len/count,way.width,-Infinity,Infinity,way,[0],31)
    }
  }
  road.finish()
  assert.equal(t.g.children.length,1,season) // one mesh, one draw call
  const g=t.g.children[0].geometry,{position:p,slush,paving,rank}=g.attributes,tris=[]
  for(let i=0;i<g.index.count;i+=3){
    const v=[0,1,2].map(j=>g.index.getX(i+j))
    tris.push({v,pts:v.map(n=>[p.getX(n),p.getZ(n)]),slush:v.map(n=>slush.getX(n)),code:paving.getX(v[0]),rank:rank.getX(v[0])})
  }
  return tris
}
const bary=([a,b,c],[x,z])=>{
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),l1=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(z-c[1]))/d,l2=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(z-c[1]))/d
  return [l1,l2,1-l1-l2]
}
const within=(tri,q)=>{const l=bary(tri.pts,q);return l.every(v=>v>-1e-9)}
// The across of the main road at a point, as its strips carry it (-1..1).
const acrossMain=([,z])=>-z/(main.width/2)
test('B981: in a fork no two surfaces lie on one spot, and the owner\'s wheel tracks run through the overlap',()=>{
  const tris=build('winter'),lanes=tris.filter(t=>t.rank===rankOf.surface&&t.slush.every(s=>Math.abs(s)<=1))
  // Whose a triangle is: the main road's carries its across.
  for(const t of lanes)t.main=t.slush.every((s,i)=>Math.abs(s-acrossMain(t.pts[i]))<.02)
  let overlap=0
  for(let x=1;x<70;x+=1.3)for(let z=-5;z<15;z+=.37){
    const q=[x,z],on=lanes.filter(t=>within(t,q))
    // (A way's own pieces meet with a few centimetres over each other, as they always have.)
    assert.ok(!(on.some(t=>t.main)&&on.some(t=>!t.main)),'two surfaces at '+q)
    if(inside(main,x,z,.2)&&inside(slip,x,z,.2)){
      overlap++
      // The main road's frame: its ruts, not the slip road's, so they never cross.
      const [t]=on,l=bary(t.pts,q),s=l[0]*t.slush[0]+l[1]*t.slush[1]+l[2]*t.slush[2]
      close(s,acrossMain(q),.02)
    }
  }
  assert.ok(overlap>50)
})
test('B981: kerb banks only along the outer edge of the fork\'s two carriageways together',()=>{
  const tris=build('winter')
  let checked=0
  for(const t of tris)for(let i=0;i<3;i++){
    const s=t.slush[i],[x,z]=t.pts[i]
    if(Math.abs(s)<.95||Math.abs(s)>1||t.rank!==rankOf.surface)continue
    // A carriageway's edge vertex inside the other's asphalt says its edge meets it (side -1 bit 1, +1 bit 2).
    // (Well inside: the edge is told in runs of about 2 m, from a point a little outside it.)
    const other=inside(main,x,z,.8)?main:inside(slip,x,z,.8)?slip:null
    const own=Math.abs(-z/(main.width/2)-s)<.02?main:slip
    if(!other||other===own)continue
    const c=decode(t.code)
    assert.ok(c&&(c.meets&(s<0?1:2)),'a bank inside the fork at '+[x.toFixed(1),z.toFixed(1)])
    assert.ok(!(c.kerbs&(s<0?1:2)),'a gutter inside the fork')
    checked++
  }
  assert.ok(checked>4)
})
test('B981: lines end at the outline of the fork, none runs inside the other carriageway',()=>{
  const tris=build('winter'),paint=tris.filter(t=>t.slush[0]===3)
  assert.ok(paint.length>20)
  for(const t of paint){
    const [x,z]=t.pts.reduce((m,q)=>[m[0]+q[0]/3,m[1]+q[1]/3],[0,0])
    // On one carriageway's asphalt only, or on both no more than a stroke's width in from the other's edge.
    assert.ok(!(inside(main,x,z,.15)&&inside(slip,x,z,.15)),'paint inside the overlap at '+[x.toFixed(2),z.toFixed(2)])
  }
})
