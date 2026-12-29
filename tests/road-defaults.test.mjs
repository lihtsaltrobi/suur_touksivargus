import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {roadDefaults,deckEnds,lift,railLift} from '../server/road-defaults.mjs'
import {archiveWays,tracksAt,measuredLines} from '../server/geo.mjs'
import {prepare,abutment,nearest} from '../public/grades.js'
import {terrain,road,deck,datum} from '../public/streets.js'

// A flat tile at 8 m away from the office: a road along z = 0 on a 30 m bridge over x 585…615, and a street
// along x = 600 under it.
const flat=()=>Array(289).fill(8)
const approachW=[[300,0],[585,0]],bridgeW=[[585,0],[615,0]],approachE=[[615,0],[900,0]],under=[[600,-300],[600,300]]
const ways=()=>[{line:approachW,width:7},{line:bridgeW,width:7,bridge:true},{line:approachE,width:7},{line:under,width:7}]
const y=h=>h-datum,near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps
const at=(o={})=>roadDefaults({ways:(i,j)=>i===2&&j===0?(o.ways||ways)():[],grid:async()=>flat(),...o})

test('a road bridge over a street gets a deck 5.5 m over it, ramps on both sides and the street kept down',async()=>{
  const lines=await at()(2,0),kinds=lines.map(g=>g.kind).sort()
  assert.deepEqual(kinds,['deck','ground','ground','road'])
  const top=lines.find(g=>g.kind==='deck')
  assert.equal(top.line[0][2],8+lift)
  assert.deepEqual(top.line.map(p=>p[0]),[577,585,615,623],'the deck runs on 8 m over each abutment')
  assert.ok(lines.every(g=>g.default&&g.id===top.id))
  const t={x:600,z:0,grid:flat(),grades:prepare(lines,datum),ways:ways()},[w,b,e,u]=t.ways
  assert.ok(near(deck(t,600,0,b),y(13.5)),'the bridge way on the deck')
  assert.ok(near(road(t,600,0),y(8)),'the street under it at its ground')
  assert.ok(deck(t,600,0,b)-(road(t,600,0)??terrain(t,600,0))>=4.5)
  assert.equal(deck(t,600,-6,u),null,'the street does not ride the deck')
  assert.ok(near(deck(t,580,0,w),y(13.5)),'the approach rides the deck over the abutment')
  assert.equal(abutment(t.grades,u,600,-6),null)
  assert.ok(near(terrain(t,580,0),y(13.5),.01),'the ramp holds the deck height past the abutment')
  assert.ok(terrain(t,540,0)<y(13.5)&&terrain(t,540,0)>y(8),'half way down the ramp')
  assert.ok(near(terrain(t,480,0),y(8)),'the ramp meets the ground')
  assert.ok(near(terrain(t,600,-30),y(8)-.15,.01),'the street keeps to the ground away from the bridge')
  // No step where the approach leaves the deck for the ramp, nor along the street under it.
  for(let x=520;x<585;x+=.25)assert.ok(Math.abs((deck(t,x+.25,0,w)??terrain(t,x+.25,0))-(deck(t,x,0,w)??terrain(t,x,0)))<.3,'step at '+x)
  for(let z=-40;z<40;z+=.25)assert.ok(Math.abs((road(t,600,z+.25)??terrain(t,600,z+.25))-(road(t,600,z)??terrain(t,600,z)))<.3,'step under at '+z)
})

test('a measured crossing wins, a bridge over nothing gets no default, an unknown ground is asked again',async()=>{
  assert.deepEqual(await at({measured:[{kind:'deck',width:10,line:[[600,-5,20],[600,5,20]]}]})(2,0),[])
  assert.deepEqual(await at({ways:()=>ways().slice(0,3)})(2,0),[],'over water')
  let known=false
  const later=at({grid:async()=>known?flat():null})
  assert.deepEqual(await later(2,0),[])
  known=true
  assert.equal((await later(2,0)).length,4)
  assert.deepEqual(await at()(5,0),[],'out of reach')
})

test('a deck clears a railway by 6.5 m, high abutments need no default',async()=>{
  const rail=await at({ways:()=>ways().slice(0,3),rails:(i,j)=>i===2&&j===0?[under]:[]})(2,0)
  assert.equal(rail.find(g=>g.kind==='deck').line[0][2],8+railLift)
  // A bridge over a cutting: the model stands 15 m at the abutments and 8 m along the street.
  const cutting=flat().map((h,k)=>k%17===8?h:15)
  assert.deepEqual(await at({grid:async()=>cutting})(2,0),[])
})

// B1425: the crossings in the ring road and East Tallinn groups the rule fixes, on a flat ground (the real one comes
// from the elevation service): each gets a default deck over a cut through it, 4.5 m or more above.
const fixed={ring:[[8662,9555],[8411,9245],[-12109,13711],[-2662,13911],[7974,8703],[6286,6617],[13433,16349],[11556,13812],[13482,16328],
  [9009,8838],[10036,7260],[1894,12977],[-5128,13745],[5223,11318],[-5666,13812],[2053,8992]],
  east:[[10594,1328],[10398,3353],[6103,1820],[13868,-1970],[13975,-2043],[16783,-1728],[5250,1137],[14002,-1542],[15571,-6929],
  [13536,-5165],[13606,-5107],[13172,-5420],[15398,-6896],[15659,-6899],[14130,-2148],[9877,-653],[9787,-617]]}
const segs=(a,b)=>{
  const out=[]
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
    const [p,q]=[a[i-1],a[i]],[r,s]=[b[j-1],b[j]],den=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0])
    if(!den)continue
    const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/den,u=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/den
    if(t>=0&&t<=1&&u>=0&&u<=1)out.push([p[2]+(q[2]-p[2])*t,r[2]+(s[2]-r[2])*u])
  }
  return out
}
test('the ring road and East Tallinn bridges get default decks that clear the roads under them',async()=>{
  const lookup=roadDefaults({ways:archiveWays,rails:tracksAt,grid:async()=>flat(),measured:measuredLines})
  for(const [group,sites] of Object.entries(fixed))for(const [x,z] of sites){
    const lines=await lookup(Math.round(x/300),Math.round(z/300))
    const decks=lines.filter(g=>g.kind==='deck'&&nearest(g.line,x,z).d<60),cuts=lines.filter(g=>g.kind==='road')
    const over=decks.flatMap(d=>cuts.flatMap(c=>segs(d.line,c.line)))
    assert.ok(over.length,group+' '+x+','+z+' has a deck over a cut')
    for(const [a,b] of over)assert.ok(a-b>=4.5,group+' '+x+','+z+' clearance '+(a-b))
  }
})

test('the measured crossings keep their lines and get no default deck',async()=>{
  const lookup=roadDefaults({ways:archiveWays,rails:tracksAt,grid:async()=>flat(),measured:measuredLines})
  for(const [x,z] of [[-211,3946],[446,2093],[-6844,11196],[-8902,14039],[3642,342],[5187,-159],[7512,-512],[2944,1577],[-4993,1772]]){
    const lines=await lookup(Math.round(x/300),Math.round(z/300))
    assert.ok(!lines.some(g=>g.kind==='deck'&&nearest(g.line,x,z).d<40),'measured '+x+','+z)
  }
})

// B1425: the crossings the rule cannot see (an OSM tunnel under a road with no bridge, a 4 m way under a viaduct),
// measured from LiDAR: each deck at least 4.5 m over the road under it.
test('the measured B1425 underpasses clear the roads under them',()=>{
  const {fixes}=JSON.parse(readFileSync(new URL('../server/grades.json',import.meta.url)))
  for(const id of ['kanama-ring-underpass','lagedi-venekula-underpass','kadaka-kitsaroopa-viaduct']){
    const f=fixes.find(f=>f.id===id),roads=f.lines.filter(g=>g.kind==='road'),over=f.lines.filter(g=>g.kind==='deck').flatMap(d=>roads.flatMap(r=>segs(d.line,r.line)))
    assert.ok(over.length,id+' crosses')
    for(const [a,b] of over)assert.ok(a-b>=4.5,id+' clearance '+(a-b).toFixed(2))
  }
})
test('B2060: real banks at both ends: the deck lies on them, not a hill higher',async()=>{
  // Banks of 5.1 m: the deck lies on them, 5.1 m over the street. Banks of 4 m: 5 m over it, not 5.5.
  for(const [bank,want] of [[13.1,13.1],[12,13]]){
    const banks=flat().map((h,k)=>{const x=k%17;return x!==8&&x>=4&&x<=12?bank:8})
    const lines=(await at({grid:async()=>banks})(2,0)).filter(g=>g.kind!=='road')
    assert.equal(lines.length,3)
    for(const g of lines)for(const p of g.line)assert.ok(near(p[2],want,.01),g.kind+' at '+p[2])
  }
})
test('B2060: a deck between banks of two heights falls from one to the other, no hill at the lower one',()=>{
  const line=[[0,0],[60,0]],own={need:13,high:[16,14]}
  assert.deepEqual(deckEnds(line,own),[16,14])
  assert.deepEqual(deckEnds(line,{need:13,high:[16,8]}),[16,13])
  assert.deepEqual(deckEnds([[0,0],[20,0]],{need:13,high:[16,8]}),[16,15],'no steeper than 5 %')
  // Two side by side, drawn in opposite directions, lie as one.
  const other=[[60,12],[0,12]],two={need:13.5,high:[14.5,15]}
  assert.deepEqual(deckEnds(line,own,[[other,two]]),[16,14.5]);assert.deepEqual(deckEnds(other,two,[[line,own]]),[14.5,16])
})

test('B2097: a measured deck is laid as it was measured, falling to its low end, and a street of its own profile needs no cut',async()=>{
  const top=[[577,0,14.5],[600,0,14],[623,0,12.4]],lines=await at({tops:[top]})(2,0),decks=lines.filter(g=>g.kind==='deck')
  assert.deepEqual(decks.map(g=>g.line),[top]);assert.deepEqual(decks[0].abut,[8,8])
  assert.deepEqual(lines.filter(g=>g.kind==='ground').map(g=>g.line[0][2]).sort(),[12.4,14.5],'each ramp as high as its own end')
  const back=await at({tops:[top.toReversed()]})(2,0)
  assert.deepEqual(back.find(g=>g.kind==='deck').line,top,'whichever way it was packed')
  // Too low over the street, or another bridge's: the default as before.
  for(const tops of [[top.map(([x,z,h])=>[x,z,h-3])],[top.map(([x,z,h])=>[x,z+12,h])]])
    assert.equal((await at({tops})(2,0)).find(g=>g.kind==='deck').line[0][2],8+lift)
  // The street under it lies lower than the coarse ground has it: that makes the room, and it brings its own line.
  const street={w:8,edge:2,blend:[9,9],line:[[600,-60,5],[600,60,5]]},low=await at({tops:[top.map(([x,z,h])=>[x,z,h-3])],streets:[street]})(2,0)
  assert.equal(low.find(g=>g.kind==='deck').line[0][2],11.5)
  assert.deepEqual(low.filter(g=>g.kind==='road').map(g=>[g.name,g.line,g.shoulder]),[['street',street.line,2]])
  const t={x:600,z:0,grid:flat(),grades:prepare(low,datum),ways:ways()}
  assert.ok(near(road(t,600,0),y(5))&&terrain(t,600,0)<y(5),'the street and the ground under it')
})

test('B2097: the packed heights: Hoidla tee falls to the street at its west end, the slip road of Laagna tee stays under the Smuuli bridges',()=>{
  const {tops,streets}=JSON.parse(gunzipSync(readFileSync(new URL('../server/viaducts.json.gz',import.meta.url))))
  const on=(lines,x,z)=>lines.map(l=>nearest(l.map(p=>[...p,0]),x,z)).filter(p=>p?.d<1).map(p=>p.h)
  assert.ok(near(on(tops,15308,-6824)[0],9.6,.4)&&near(on(tops,15584,-6927)[0],16.9,.4))
  assert.ok(near(on(streets.map(s=>s.line),5187,-140)[0],34.3,.3))
  assert.ok(tops.length>100&&tops.every(l=>l.every(p=>p.length===3&&p.every(Number.isFinite))))
  assert.ok(streets.every(s=>s.line.length>1&&s.w>5&&s.edge>=.5&&s.blend.length===2&&s.line.every(p=>p.every(Number.isFinite))))
})
