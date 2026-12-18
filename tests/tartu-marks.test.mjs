import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parse,entry,owner,replaces,covers,churchPlan,distance} from '../public/landmark-rules.js'
import {columnsOf} from '../public/townhouse-rules.js'
import {within,around,carriageway,crossing,onRoad,intrusion} from '../public/roadway.js'
import {business,chains} from '../public/parody-names.js'
import {parody,invent} from '../server/parody.mjs'
import {data,venues,project} from '../server/geo.mjs'

const json=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+name,import.meta.url))))
const list=parse(json),get=id=>list.find(e=>e.id===id)
const tartu={
  raekoda:'osm:way/30236407',ulikool:'osm:way/245967087',toom:'osm:relation/68815',jaani:'osm:way/30232915',kaubamaja:'osm:way/30235841'
}
// Where OSM has each one (lon, lat of the middle of the way's box), as a check that the outline is the real one.
const real={raekoda:[26.72178,58.38000],ulikool:[26.71954,58.38104],toom:[26.71500,58.38026],jaani:[26.72015,58.38266],kaubamaja:[26.72741,58.37792]}

test('B1607: Tartu raekoda, the university main building, Toomkiriku varemed, Jaani kirik and a glass store stand on their real outlines',()=>{
  for(const [k,id] of Object.entries(tartu)){
    const e=get(id),[x,z]=project(real[k])
    assert.ok(e,k)
    assert.ok(Math.abs(x-e.middle[0])<6&&Math.abs(z-e.middle[1])<6,k+' is not where OSM has it')
  }
  // The town hall: pink plaster under a hipped roof, a clock tower out of the roof inside the house, its door on the
  // wall facing the square, and the fountain on the square in front of it.
  const r=get(tartu.raekoda),tw=r.house.tower,[b]=r.house.blocks
  assert.ok(within(r.outline,tw.x,tw.z)&&tw.h>b.h+b.hip.top+2&&tw.tip>tw.h&&tw.clock)
  assert.ok(r.house.doors.length===1&&!within(r.outline,r.house.doors[0].x+r.house.doors[0].nx,r.house.doors[0].z+r.house.doors[0].nz))
  const f=r.fountain,d=r.house.doors[0]
  assert.ok(!within(r.outline,f.x,f.z)&&distance(r.outline,f.x,f.z)>f.r+5)
  assert.ok((f.x-d.x)*d.nx+(f.z-d.z)*d.nz>10,'the fountain stands in front of the door')
  assert.ok(covers([r],f.x,f.z)&&covers([r],f.x+f.r,f.z),'no tree or bench in the fountain')
  // The university: white walls and a portico of six columns in front of the wall with the main door, under a pediment.
  const u=get(tartu.ulikool),p=u.house.portico,cols=columnsOf(p)
  assert.equal(cols.length,6);assert.equal(u.wall,'#f1efe9')
  for(const [x,z] of cols)assert.ok(!within(u.outline,x,z)&&distance(u.outline,x,z)<p.depth+.5&&distance(u.outline,x,z)>.5)
  assert.ok(Math.hypot(u.house.doors[0].x-p.x,u.house.doors[0].z-p.z)<3,'the main door is behind the portico')
  assert.ok(p.rise>2&&p.w>18)
  // The cathedral ruin: two towers cut off flat at the west front, the nave roofless and its choir under a roof, in red brick.
  const t=get(tartu.toom).church,tp=churchPlan(t)
  assert.ok(!t.spire&&t.gothic&&t.ruin>t.length/2&&t.ruin<t.length&&t.apse>0)
  assert.equal(tp.towers.length,2)
  for(const tower of tp.towers)assert.ok(within(get(tartu.toom).outline,...tower.middle))
  assert.ok(t.axis[0]>.99,'the nave runs east from the west towers')
  // Jaani kirik: red brick gothic with one west tower and a spire, the nave as high as LoD2 has it.
  const j=get(tartu.jaani),jc=j.church,[jt]=churchPlan(jc).towers
  assert.ok(jc.single&&jc.gothic&&jc.spire&&j.wall==='#a24f39')
  assert.ok(within(j.outline,...jt.middle)&&jc.towers[2]>55&&jc.ridge>26)
  // The department store: a glass block under a made-up name.
  const k=get(tartu.kaubamaja)
  assert.ok(k.facades.length>=4&&k.facades.every(q=>q.glass>=.8))
  assert.ok(k.signs.every(s=>!/kaubamaja/i.test(s.text))&&k.entrances.every(d=>!d.sign||!/kaubamaja/i.test(d.sign)))
  assert.ok(!/kaubamaja/i.test(k.name))
})
test('B1607: no Tartu landmark stands on a street, and the generic blocks under them give way',async()=>{
  for(const [k,id] of Object.entries(tartu)){
    const e=get(id),[ox,oz]=owner(e.middle),i=ox/300,j=oz/300,ways=[]
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)ways.push(...(await data('tile',a,b)).ways)
    const foot={line:e.outline}
    assert.ok(!onRoad(foot,ways),k+' is on a road')
    for(const w of around(foot,ways).filter(carriageway))assert.ok(crossing(foot,w,0)<1,k+' has '+(w.name||'a street')+' running through it')
    if(e.fountain)for(const w of around({line:e.fountain.line},ways).filter(carriageway))assert.equal(intrusion({line:e.fountain.line},w),0)
    const tile=await data('tile',i,j)
    assert.ok(tile.landmarks?.[id],k+' rides with its tile')
    assert.ok(!tile.blocks.some(b=>!replaces(list,b.line)&&within(e.outline,...b.line[0])&&b.line.every(p=>within(e.outline,...p)||distance(e.outline,...p)<1)),k+' still has a block inside it')
  }
})
test('B1607: a church ruin or a tower and portico that cannot be drawn are refused',()=>{
  const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]
  const ch=more=>({h:20,outline:sq(0,0,20),church:{front:[[-20,-20],[-20,20]],nave:[40,12,20],towers:[8,20,20],spire:false,...more}})
  assert.ok(entry('ehr:1',ch({ruin:20})).church.ruin===20)
  assert.throws(()=>entry('ehr:1',ch({ruin:60})),/ruin/)
  assert.throws(()=>entry('ehr:1',ch({spire:true})),/rise/)
  const house=more=>({h:10,outline:sq(0,0,10),house:{floors:3,roof:'flat',...more}})
  assert.throws(()=>entry('ehr:1',house({tower:{at:[30,0],h:20,tip:25}})),/outside/)
  assert.throws(()=>entry('ehr:1',house({tower:{at:[0,0],h:11,tip:25}})),/rise/)
  assert.throws(()=>entry('ehr:1',house({portico:{at:[10,0],w:40}})),/portico/)
  assert.throws(()=>entry('ehr:1',{...house(),fountain:{at:[2,0]}}),/fountain/)
})
test('B1607: Tartu centre gets the shops and places OSM has, every business under a made-up name',()=>{
  const added=read('town-places.json.gz').places,[cx,cz]=project([26.7224,58.3802])
  const before=[...read('places.json.gz'),...read('stations.json.gz').places].filter(q=>Math.hypot(q.x-cx,q.z-cz)<1000).length
  const now=[...venues.values()].filter(q=>Math.hypot(q.x-cx,q.z-cz)<1000).length
  assert.ok(added.length>150&&now>=before+150&&now>250,before+' → '+now)
  const firms=added.filter(q=>business.includes(q.kind)),realNames=new Set(added.map(q=>q.name.toLowerCase()))
  assert.ok(firms.length>120)
  for(const q of firms){
    const shown=venues.get('place-'+q.id)
    assert.ok(shown.name&&!realNames.has(shown.name.toLowerCase()),q.name+' shows as '+shown.name)
    assert.ok(!chains.some(c=>c.match.test(shown.name)),shown.name+' looks like a real chain')
    assert.ok(!shown.site&&!shown.url)
    assert.deepEqual([shown.x,shown.z,shown.kind],[q.x,q.z,q.kind])
  }
  // A chain keeps its parody colours; an unknown shop gets the same invented name every time, no word of the real one.
  assert.equal(parody({id:-5,kind:'pood',name:'Rimi'},'invent').name,'Rimpsu')
  const q={id:-12345,kind:'toitlustus',name:'Toome Kohvik'}
  assert.equal(invent(q),invent({...q}));assert.ok(!/toome|kohvik/i.test(invent(q)))
  // Schools and churches keep their names; no tile holds more places than Tallinn's busiest.
  for(const q of added.filter(q=>!business.includes(q.kind)))assert.equal(venues.get('place-'+q.id).name,q.name)
  const perTile=new Map()
  for(const q of venues.values()){const k=Math.round(q.x/300)+','+Math.round(q.z/300);perTile.set(k,(perTile.get(k)||0)+1)}
  for(const q of added)assert.ok(perTile.get(Math.round(q.x/300)+','+Math.round(q.z/300))<=50)
})
