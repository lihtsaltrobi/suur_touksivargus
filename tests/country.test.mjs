// B2264, B2266: the countryside is no town: place-rules.js, server/settled.mjs and what asks them, on the shipped tiles.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../public/place-rules.js'
import {placeAt,runsOf,typeOf,levelOf} from '../server/settled.mjs'
import {data,bundled} from '../server/geo.mjs'
import {project} from '../public/projection.js'
import {smoothWays} from '../public/smooth-rules.js'
import {pushApart,edges} from '../public/road-joins.js'
import {kerbs} from '../public/streets.js'
import {clearVerge} from '../public/clearings.js'
import {distance,inside} from '../public/shapes.js'
import {sites as boards} from '../public/ads.js'
import {sites as others} from '../public/ad-sites-rules.js'
import {tagsOf} from '../public/ads-rules.js'
import {labelsAt} from '../public/areas.js'
import {look} from '../public/road-surface.js'
import {spots,YARD,members} from '../public/chats-rules.js'

const all=g=>{const out=[];for(let r;!(r=g.next()).done;);return out}
async function tileAt(x,z){
  const i=Math.round(x/300),j=Math.round(z/300)
  if(!bundled(i,j))return null
  const tile=await data('tile',i,j),joined=pushApart(smoothWays([...tile.ways,...tile.reach||[]])),n=tile.ways.length
  return {...tile,x:i*300,z:j*300,ways:joined.ways.slice(0,n),reach:joined.ways.slice(n),rails:tile.rails||[],stops:tile.stops||[],areas:tile.areas||[],
    sea:tile.sea||[],ponds:tile.ponds||[],solids:[],rides:[],things:[],posts:[],platforms:[],signals:[],crossWalks:[],plates:[],height:()=>0}
}
// The middles of places dev/country-check.mjs drew: villages, gravel roads, main highways; and towns.
const country=[[101098,8403],[-111301,119988],[98461,126087],[55511,41113],[66031,43446],[100212,178832],[54646,88870],[123346,122764],[86011,49896],[92024,34131],
  [5372,11242],[92312,97078],[75306,-3050],[98642,107042],[123995,163982],[67392,79053],[134692,-320]]
const towns=[[24.7470,59.4335],[24.8350,59.4370],[26.7225,58.3801],[24.4990,58.3850]].map(project)
const lots=[];for(const [x,z] of country){const t=await tileAt(x,z);if(t)lots.push(t)}
const city=[];for(const [x,z] of towns){const t=await tileAt(x,z);if(t)city.push(t)}
const limitAt=(w,s)=>(w.limits||[]).find(([a,b])=>s>=a-.5&&s<=b+.5)?.[2]

test('the kind of a settlement by its name',()=>{
  for(const [name,kind] of [['Raikküla','küla'],['Andineeme küla','küla'],['Peetri alevik','alevik'],['Paikuse alev','alevik'],['Tallinn','linn'],['Rakvere linn','linn']])assert.equal(typeOf(name),kind,name)
  const label=n=>tagsOf(['x maakond',n])[0]
  assert.equal(label('Raikküla'),'country');assert.equal(label('Andineeme küla'),'country')
  assert.equal(label('Peetri alevik'),'town');assert.equal(label('Rakvere linn'),'town')
})
test('towns are towns, fields are open, a village lies between',()=>{
  for(const [x,z] of towns)assert.deepEqual(placeAt(x,z),{kind:P.TOWN,share:1})
  const forest=placeAt(86011,49896);assert.equal(forest.kind,P.OPEN);assert.ok(forest.share<.05)
  assert.ok(levelOf(1)===15&&levelOf(0)===1)
  for(const t of city)for(const w of t.ways)assert.equal(w.rural,undefined)
})
test('the runs of a way cover it without gaps, a corner of a few metres is no place',()=>{
  const at=x=>({kind:x<200?P.OPEN:x<215?P.TOWN:x<600?P.VILLAGE:P.OPEN,share:.1}),runs=runsOf([[0,0],[1000,0]],x=>at(x))
  assert.equal(runs[0][0],0);assert.equal(runs.at(-1)[1],1000)
  for(let k=1;k<runs.length;k++)assert.equal(runs[k][0],runs[k-1][1])
  assert.deepEqual(runs.map(r=>r[2]),[P.OPEN,P.VILLAGE,P.OPEN])
  assert.equal(runsOf([[0,0],[500,0]],()=>({kind:P.TOWN,share:1})),null)
  const way={rural:runs};assert.equal(P.kindAt(way,-1),P.OPEN);assert.equal(P.kindAt(way,1001),P.OPEN);assert.equal(P.kindAt({},5),P.TOWN)
})
test('what belongs where',()=>{
  const way=(kind,o={})=>({width:7,line:[[0,0],[100,0]],rural:[[0,100,kind,.2]],...o}),gravel={surface:'gravel'}
  assert.ok(!P.zebraFits(way(P.VILLAGE),50)&&!P.zebraFits(way(P.OPEN),50)&&P.zebraFits(way(P.SMALL),50)&&P.zebraFits({width:7},50))
  assert.ok(!P.zebraFits(way(P.SMALL,{limits:[[0,100,70]]}),50)&&!P.zebraFits({width:7,limits:[[0,100,70]]},50)&&!P.zebraFits(gravel,50))
  assert.equal(P.advertsAt(way(P.OPEN),50),0);assert.equal(P.advertsAt(way(P.VILLAGE),50),0);assert.equal(P.advertsAt(way(P.SMALL),50),1)
  assert.equal(P.advertsAt(way(P.OPEN,{road:0}),50),P.BOARDS);assert.equal(P.advertsAt(way(P.OPEN,{road:0,...gravel}),50),0)
  assert.ok(P.peopleAt(way(P.VILLAGE,gravel),50)<P.peopleAt(way(P.VILLAGE),50)&&P.peopleAt({},5)===1)
  assert.equal(edges(way(P.OPEN),50)&12,0);assert.equal(edges(way(P.OPEN),50)&96,96);assert.equal(edges({width:7,line:[[0,0],[100,0]]},50)&12,12)
  assert.ok(P.lampAtPlace(way(P.OPEN),50,0,0,0,[{x:10,z:0}])&&!P.lampAtPlace(way(P.OPEN),50,0,0,0,[{x:90,z:0}]))
})
test('no advert stands on a carriageway or beside a gravel road',()=>{
  assert.ok(lots.length>10,'tiles: '+lots.length);let n=0
  for(const t of [...lots,...city]){
    let r=boards(t,clearVerge,distance),q;while(!(q=r.next()).done);
    const list=[...t.ads=q.value,...others(t,{clearVerge,distance,inside,tagsAt:(x,z)=>tagsOf(labelsAt(t.areas,x,z))})];n+=list.length
    for(const a of list)for(const w of [...t.ways,...t.reach])if(w.width>=4&&!w.bridge&&!w.tunnel){
      const d=distance(w.line,a.x,a.z);assert.ok(d>=w.width/2,`${a.x},${a.z} on a road`)
      if(!look(w).paved&&t.ways.includes(w))assert.ok(d>=w.width/2+7.9,`${a.x},${a.z} by gravel`)
    }
  }
  assert.ok(n>5,'adverts in all: '+n)
})
test('no zebra on a road over 50 km/h, on gravel or in a village, without the map',()=>{
  let made=0
  for(const t of [...lots,...city])for(const z of kerbs(t).zebras){
    if((t.crossings||[]).some(c=>Math.hypot(c[0]-z.p[0],c[1]-z.p[1])<20))continue
    const s=(z.near+z.far)/2;made++
    assert.ok(look(z.way).paved&&P.streetAt(z.way,s)&&!(limitAt(z.way,s)>50),`${z.p} ${JSON.stringify(z.way.rural)} ${limitAt(z.way,s)}`)
  }
  assert.ok(made>0)
})
test('people of the country stand in the yards, off the roads, the same for everybody',()=>{
  let n=0
  for(const t of lots){
    const a=spots(t,edges,'summer'),b=spots({...t,blocks:[...t.blocks||[]]},edges,'summer');assert.deepEqual(a,b)
    for(const s of a.filter(s=>s.yard)){
      n++;for(const q of members(s))for(const w of t.ways)assert.ok(distance(w.line,q.x,q.z)>w.width/2+.5)
      assert.ok(!(t.blocks||[]).some(h=>inside({line:h.line,minX:-1/0,maxX:1/0,minZ:-1/0,maxZ:1/0},s.x,s.z,0)))
    }
    assert.ok(a.filter(s=>s.yard).length<=(t.blocks||[]).length*YARD.share*2.2*2+2)
  }
  assert.ok(n>0)
  for(const t of city)assert.ok(!spots(t,edges,'summer').some(s=>s.yard))
})
