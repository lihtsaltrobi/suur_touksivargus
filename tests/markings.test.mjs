import test from 'node:test'
import assert from 'node:assert/strict'
import {crossings,stripes,stopLine,arms,turnsFrom,laneTurns,defaultTurns,arrowSpots,lampPosts,lampAt,lampTries,lampLit,bridgePieces,painted,zebra} from '../public/markings-rules.js'
import {junctions} from '../public/junctions.js'
import {asphalt} from '../public/streets.js'
import {lampLevel,own} from '../public/night-rules.js'
import {pointAt} from '../public/road-joins.js'

const plan=ways=>{const list=junctions(ways);return {list,zebras:crossings(list,asphalt(ways))}}
// Two 10 m two-way streets crossing at the origin, each a way through the junction's node.
const ew={line:[[-100,0],[0,0],[100,0]],width:10,oneway:false,lanes:0},ns={line:[[0,-100],[0,0],[0,100]],width:10,oneway:false,lanes:0}

test('B1539: a crossroads gets a zebra on each arm, just past the other street, with a stop line for its drivers',()=>{
  const {zebras}=plan([ew,ns])
  assert.equal(zebras.length,4)
  for(const z of zebras){
    const {p}=pointAt(z.way.line,z.near),d=Math.hypot(...p)
    // Clear of the other carriageway's 5 m half width and its 0.6 m margin, a metre off it.
    assert.ok(d>=5.6+zebra.margin-.01&&d<=5.6+zebra.margin+.6,`${d}`)
    assert.equal(Math.abs(z.far-z.near),zebra.long)
    // Stripes half a metre wide across the whole carriageway, inside its kerbs.
    const s=stripes(z)
    assert.equal(s.length,Math.floor((10-.4)/1))
    for(const q of s)for(const [x,y] of q)assert.ok(Math.min(Math.abs(x),Math.abs(y))<=5.01)
    // The stop line lies a metre beyond the stripes, on the right half for the drivers coming in.
    const stop=stopLine(z),{p:at,dir}=pointAt(z.way.line,z.stop),h=[-dir[0]*z.sign,-dir[1]*z.sign],r=[-h[1],h[0]]
    assert.ok(Math.abs(Math.abs(z.stop-z.far)-zebra.gap-zebra.stop/2)<1e-9)
    for(const [x,y] of stop)assert.ok((x-at[0])*r[0]+(y-at[1])*r[1]>=-1e-9)
  }
})
test('B1539: no zebras on tiny streets, footways or where only a driveway joins',()=>{
  const path={line:[[0,0],[0,60]],width:2},service={line:[[0,0],[0,-60]],width:4}
  assert.equal(plan([ew,path,service]).zebras.length,0)
  // A residential street of 5.5 m joining makes it a junction; the main street's arms get crossings, the small one none.
  const side={line:[[0,0],[0,80]],width:5.5,oneway:false,lanes:0}
  const {zebras}=plan([ew,side])
  assert.equal(zebras.length,2)
  assert.ok(zebras.every(z=>z.way===ew))
  assert.ok(!painted(side)&&!painted(path)&&painted(ew))
  // Cobbles carry no paint.
  assert.equal(plan([{...ew,surface:'sett'},{...ns,surface:'sett'}]).zebras.length,0)
})
test('B1539: a one-way street gets its stop line only where traffic drives towards the junction',()=>{
  const into={line:[[0,-80],[0,0]],width:8,oneway:true,lanes:2},away={line:[[0,0],[0,80]],width:8,oneway:true,lanes:2}
  const {zebras}=plan([ew,into,away])
  const a=zebras.find(z=>z.way===into),b=zebras.find(z=>z.way===away)
  assert.ok(a&&b)
  assert.ok(a.stop!=null&&stopLine(a))
  assert.equal(b.stop,null)
  assert.equal(stopLine(b),null)
})
test('B1539: arrows follow the turns a junction opens, left lane left and right lane right, none on one lane',()=>{
  // A 14 m street with two lanes each way ending at a T junction from the south (coming north, towards -z).
  const stem={line:[[0,80],[0,0]],width:14,oneway:false,lanes:4},{list}=plan([ew,stem])
  const j=list[0]
  assert.equal(arms(j).length,3)
  assert.equal(defaultTurns(stem,0,j),'L|R')
  // Heading north (-z) the right is +x: east is a right turn.
  assert.deepEqual([...turnsFrom([0,-1],[{dir:[1,0],out:true}])],['R'])
  assert.deepEqual([...turnsFrom([0,-1],[{dir:[1,0],out:false}])],[])
  // At a crossroads both lanes share the way on.
  const full={line:[[0,80],[0,0],[0,-80]],width:14,oneway:false,lanes:4},cross=plan([ew,full])
  assert.equal(laneTurns(2,new Set(['L','T','R'])),'LT|TR')
  assert.equal(laneTurns(3,new Set(['L','T','R'])),'L|T|R')
  assert.equal(laneTurns(1,new Set(['L','T','R'])),null)
  assert.equal(cross.zebras.filter(z=>z.way===full).length,2)
  // A one-lane street gets none, so a small street is left plain.
  const small={line:[[0,80],[0,0]],width:7,oneway:false,lanes:0}
  assert.equal(defaultTurns(small,0,plan([ew,small]).list[0]),null)
})
test('B1539: arrows stand in their lanes 3.5 m before the stop line, on the side the lane drives',()=>{
  const stem={line:[[0,80],[0,0]],width:14,oneway:false,lanes:4},{zebras,list}=plan([ew,stem])
  const z=zebras.find(z=>z.way===stem)
  assert.ok(z&&z.sign===-1)
  const spots=arrowSpots(stem,0,80,[{stop:z.stop,turns:defaultTurns(stem,0,list[0])},{}])
  assert.equal(spots.length,2)
  for(const s of spots){
    // Driving north (-z), 3.5 m on the far side of the stop line from the junction.
    assert.deepEqual(s.f.map(v=>Math.round(v)+0),[0,-1])
    assert.ok(Math.abs(s.p[1]-(80-z.stop+3.5))<1e-6)
    assert.ok(s.side>0) // right of the centre: x>0
  }
  const [left,right]=spots
  assert.equal(left.letters,'L');assert.equal(right.letters,'R')
  assert.ok(left.side<right.side)
  // OSM's turn lanes win over the defaults; a path or a short way gets none.
  assert.equal(arrowSpots({...stem,turns:['T|T','']},0,80,[{stop:z.stop,turns:'L|R'}])[0].letters,'T')
  assert.equal(arrowSpots({...stem,width:4},0,80,[{turns:'L|R'}]).length,0)
  assert.equal(arrowSpots(stem,0,12,[{turns:'L|R'}]).length,0)
})
test('B1539: street lamps line the main roads by the kerb, alternating sides, and none on small streets',()=>{
  assert.equal(lampPosts({line:[[0,0],[200,0]],width:5.5}).length,0)
  assert.equal(lampPosts({line:[[0,0],[200,0]],width:10,bridge:true}).length,0)
  const two=lampPosts({line:[[0,0],[300,0]],width:10,oneway:false})
  assert.ok(two.length>=7)
  for(const [i,l] of two.entries()){
    assert.ok(l.along>=9&&l.along<=291)
    assert.ok(Math.abs(Math.abs(l.z)-(5+.95))<1e-9)
    if(i)assert.equal(l.side,-two[i-1].side)
    // The arm reaches over the road: its head (1 m along a) is nearer the middle.
    assert.ok(Math.abs(l.z+Math.cos(l.a))<Math.abs(l.z))
  }
  // A one-way carriageway has them on its right, the outer side of a divided road: heading +x the right is +z.
  const one=lampPosts({line:[[0,0],[300,0]],width:8,oneway:true})
  assert.ok(one.length&&one.every(l=>l.side===-1&&l.z>0))
})
test('B1716: inside a town a named street of 5 m has lamps too; a taken spot has others near by, off the road',()=>{
  const line=[[0,0],[200,0]],lane={line,width:5.5,name:'Kase'}
  assert.ok(lampPosts(lane,34,true).length>=5);assert.equal(lampPosts(lane).length,0)
  for(const w of [{...lane,name:''},{...lane,width:4},{...lane,bridge:true},{...lane,surface:'gravel'}])assert.equal(lampLit(w,true),false,JSON.stringify(w))
  // The first spot is the old one, all are behind the kerb and none leaves a gap of more than two and a half spacings.
  assert.deepEqual(lampTries[0],[0,.95,false])
  for(const [on,back] of lampTries){
    assert.ok(back>.3&&back<5&&Math.abs(on)<=10)
    const l=lampAt({line,width:8},100+on,-1,back);assert.ok(Math.abs(l.z-(4+back))<1e-9&&Math.abs(l.x-100-on)<1e-9)
  }
})
test('B1539: every lamp lays its pool of light at night only',()=>{
  for(const l of lampPosts({line:[[0,0],[600,40]],width:12,oneway:false})){
    const seed=own(l.x,l.z)
    assert.equal(lampLevel(13*60,seed),0)
    assert.ok(lampLevel(21*60,seed)>.9)
    assert.ok(lampLevel(2*60,seed)>.9)
  }
})
test('B1539: an OSM bridge gets pillars every 16 m where it stands high, never on a road under it',()=>{
  const line=[[0,0],[100,0]],deckAt=()=>6,ground=x=>x<10||x>90?5:0
  const pieces=bridgePieces(line,deckAt,ground,x=>x>44&&x<56)
  assert.equal(pieces.length,50)
  const pillars=pieces.filter(p=>p.pillar)
  assert.ok(pillars.length>=4)
  for(const p of pillars)assert.ok(p.x>=10&&p.x<=90&&!(p.x>44&&p.x<56)&&p.gap>2.6)
  for(let i=1;i<pillars.length;i++)assert.ok(pillars[i].x-pillars[i-1].x>=16-1e-9)
  assert.equal(bridgePieces(line,()=>null,ground).length,0)
})
