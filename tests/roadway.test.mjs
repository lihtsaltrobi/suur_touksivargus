import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Readable} from 'node:stream'
import {crossing,intrusion,onRoad,free,overlaps,fillers,stub,rectangle} from '../public/roadway.js'
import {indexBuildings} from '../server/land.mjs'
import {data,E,N,passage} from '../server/geo.mjs'

const square=(x,z,s=20)=>({line:[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]]})
const street=(line,width=7,more={})=>({line,width,...more})

test('a street through a house counts, a driveway ending at its wall does not',()=>{
  const house=square(0,0)
  assert.equal(overlaps([house],[street([[-30,10],[50,10]])]).through,1)
  assert.ok(onRoad(house,[street([[-30,10],[50,10]],5.5,{passage:false})]))
  // A driveway mapped 3 m into the garage, its first metres do not count.
  const drive=street([[10,-30],[10,3]],4)
  assert.ok(crossing(house,drive)<3)
  assert.deepEqual(overlaps([house],[drive]),{through:0,edge:0})
  // A wall 2 m into a 7 m street beside it is an edge overlap, 0.5 m is within the width estimate.
  assert.deepEqual(overlaps([house],[street([[-30,-1.5],[50,-1.5]])]),{through:0,edge:1})
  assert.deepEqual(overlaps([house],[street([[-30,-3],[50,-3]])]),{through:0,edge:0})
  assert.ok(Math.abs(intrusion(house,street([[-30,-1.5],[50,-1.5]]))-2)<1e-9)
})

test('passages, tunnels, bridges and paths pass a house',()=>{
  const house=square(0,0),line=[[-30,10],[50,10]]
  for(const way of [street(line,4,{passage:true}),street(line,7,{bridge:true}),street(line,2)])
    assert.deepEqual(overlaps([house],[way]),{through:0,edge:0})
  assert.equal(passage({highway:'service',tunnel:'building_passage'}),true)
  assert.equal(passage({highway:'service',covered:'no'}),false)
  assert.equal(passage({highway:'footway',layer:'-1'}),true)
  assert.equal(passage({highway:'service',service:'parking_aisle',level:'2'}),true)
  assert.equal(passage({highway:'service',level:'0'}),false)
})

test('a driveway into a courtyard crosses only the wall of the archway',()=>{
  const yard=[[2,2],[2,18],[18,18],[18,2],[2,2]]
  const block={...square(0,0),holes:[yard]}
  const drive=street([[10,-20],[10,14]],4,{passage:false})
  assert.ok(crossing(block,drive)<=2.5)
  assert.ok(!onRoad(block,[drive]))
  // Without the courtyard the same driveway runs 10 m into the house.
  assert.ok(onRoad(square(0,0),[drive]))
})

test('CityGML courtyards become holes and repeated bottom faces one building',async()=>{
  const face=(ring,h)=>'<gml:posList>'+ring.map(([x,z])=>[N-z,E+x,h].join(' ')).join(' ')+'</gml:posList>'
  const outer=[[0,0],[30,0],[30,30],[0,30],[0,0]],yard=[[10,10],[10,20],[20,20],[20,10],[10,10]]
  const doc='<core:cityObjectMember><bldg:measuredHeight uom="m">15</bldg:measuredHeight>'+
    face(outer,8)+face(yard,8)+face(yard,8)+face(yard,8)+face(outer,23)+'</core:cityObjectMember>'
  const tiles=await indexBuildings(Readable.from([doc]),E,N)
  assert.deepEqual(tiles.get('0,0'),[{line:outer,h:15,holes:[yard]}])
})

test('stand-in houses stand on free land, off the service roads beside Laagna tee',async()=>{
  // Real car ways around tile 20,1 from OSM; the bundled tile only knows Laagna tee itself.
  const real=JSON.parse(readFileSync(new URL('./roadway-lasnamae.json',import.meta.url))).ways
  const tile=await data('tile',20,1),names=tile.labels.filter(r=>r.length===4),addresses=tile.labels.filter(r=>r.length===6)
  const own=(x,z)=>Math.round(x/300)===20&&Math.round(z/300)===1
  const houses=fillers(addresses,tile.ways,names,own)
  assert.ok(houses.length>=5)
  assert.deepEqual(overlaps(houses,tile.ways),{through:0,edge:0})
  assert.equal(overlaps(houses,real).through,0)
  assert.ok(houses.every(h=>free(h,tile.ways,1)&&own(h.x,h.z)))
  // The old roadside rows, 18 m either side of the main road, often stood on those service roads.
  const rows=[]
  for(const {line} of tile.ways)for(let k=1;k<line.length;k++){
    const [x,z]=line[k-1],[u,v]=line[k],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
    for(let d=5;d<len;d+=30)for(const s of [-1,1])if(own(x+dx*d+dz*s*18,z+dz*d-dx*s*18))rows.push({line:rectangle(x+dx*d+dz*s*18,z+dz*d-dx*s*18,Math.atan2(dx,dz)+Math.PI/2,18,12)})
  }
  assert.ok(overlaps(rows,real).through>=rows.length/6)
  // A name label stands for its street even where the tile has no line for it.
  const [n]=names
  assert.ok(!free({line:rectangle(n[0],n[1],0,6,6)},[stub(n)]))
})
