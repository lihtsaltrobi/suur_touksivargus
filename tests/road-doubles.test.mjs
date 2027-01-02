// B2448: one road is laid once, whichever archives its tiles come from, so its asphalt keeps its width and its middle line runs on.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {spare,stretch}=await import('../server/spare-road.mjs')
const {rest}=await import('../server/far-streets.mjs')
const {data}=await import('../server/geo.mjs')
const {walk}=await import('../dev/road-lines.mjs')

const length=l=>l.reduce((s,p,k)=>k?s+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0)

test('B2448: of a line only what nothing else lies along is left',()=>{
  const line=[[0,0],[1000,0]],had=[{line:[[200,1],[500,1]]},{line:[[700,-50],[700,50]]},{line:[[800,20],[900,20]]}]
  const [a,b,...more]=spare(line,had,{off:3,cross:25});assert.equal(more.length,0)
  assert.ok(Math.abs(a[0])<1&&Math.abs(a[1]-200)<6&&Math.abs(b[0]-500)<6&&Math.abs(b[1]-1000)<1,JSON.stringify([a,b]))
  assert.deepEqual(spare(line,[{line:[[-10,0],[1010,0]]}],{off:3}),[])
  assert.deepEqual(spare(line,[],{off:3,inside:x=>x>300&&x<600,beyond:true}).map(r=>r.map(Math.round)),[[300,600]])
})
test('B2448: a stretch of a way keeps what is counted along it',()=>{
  const way={line:[[0,0],[100,0],[200,0]],width:7,limits:[[0,80,50],[80,200,90]],rural:[[0,200,0,.01]],turns:['left','right']}
  const w=stretch(way,60,200);assert.deepEqual(w.line,[[60,0],[100,0],[200,0]]);assert.deepEqual(w.limits,[[0,20,50],[20,140,90]]);assert.deepEqual(w.rural,[[0,140,0,.01]]);assert.deepEqual(w.turns,['left',0])
  assert.equal(stretch(way,0,200),way)
})
test('B2448: a street of the next tile goes on exactly where the one already there ends',()=>{
  const had=[{line:[[0,0],[300,.4]],width:7}],[w,...more]=rest({line:[[0,0],[150,0],[900,0]],width:7},had)
  assert.equal(more.length,0);assert.deepEqual(w.line[0],[300,.4]);assert.ok(Math.abs(length(w.line)-600)<1)
  assert.deepEqual(rest({line:[[0,0],[290,0]],width:7},had),[])
  const side={line:[[150,0],[150,200]],width:7};assert.deepEqual(rest(side,had),[side])
})
// The places the count over Estonia's highways (dev/road-lines.mjs) found: a line of the country's map or a whole way of another archive lay over
// the road; beside Kuressaare — Panga it is a lay-by that the middle line stopped at.
const places=[[83,152],[237,76],[183,393],[550,478],[86,130],[-172,176],[-441,407]]
test('B2448: no tile gets the same road twice',async()=>{
  for(const [i,j] of places){
    const t=await data('tile',i,j),own=t.ways.filter(w=>w.width>=5),x=i*300,z=j*300
    for(const w of t.reach)if(!w.bridge)for(const [a,b] of spare(w.line,own,{off:2.5,inside:(u,v)=>Math.abs(u-x)<150&&Math.abs(v-z)<150}).length?[]:[[0,0]])assert.fail('a street of the next tile lies on one of '+i+','+j+': '+w.line[0]+' '+b+a)
  }
})
test('B2448: along a highway the asphalt keeps its width and the middle line runs on',{timeout:240000},async()=>{
  for(const [i,j] of places){const {steps,gaps,metres}=await walk(i,j);assert.ok(metres>50,i+','+j);assert.deepEqual([steps,gaps],[[],[]],i+','+j)}
})
